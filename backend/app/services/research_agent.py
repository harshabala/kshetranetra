"""Safe, deterministic live-intelligence refresh for curated scenario dyads."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, date, datetime
from os import getenv
from urllib.parse import urlsplit

from sqlalchemy.orm import Session

from app.models.knowledge import IntelReport
from app.services.ingestion.base import NewsContextBundle, NewsContextQuery
from app.services.ingestion.news import NewsContextRetriever
from app.services.safe_fetch import validate_url
from app.prompts import load_prompt
from app.services.llm_adapter import create_llm_adapter


@dataclass(frozen=True)
class RefreshResult:
    status: str
    dyad: str
    report_id: str | None = None
    article_count: int = 0


@dataclass(frozen=True)
class IntelFreshness:
    label: str
    staleness_days: int | None
    collected_on: date | None


def _canonical_dyad(dyad: str) -> str:
    parts = [part.strip().upper() for part in dyad.split("-") if part.strip()]
    if len(parts) != 2 or len(set(parts)) != 2 or any(len(part) != 3 for part in parts):
        raise ValueError("dyad must contain two ISO-3 codes, e.g. IND-CHN")
    return "-".join(parts)


def _collect_news(dyad: str) -> NewsContextBundle:
    countries = {"CHN": "China", "IND": "India", "PAK": "Pakistan", "TWN": "Taiwan", "RUS": "Russia", "USA": "United States", "IRN": "Iran", "ISR": "Israel"}
    codes = dyad.split("-")
    return NewsContextRetriever.from_env().collect(NewsContextQuery(
        country_codes=tuple(codes), country_names=tuple(countries.get(code, code) for code in codes),
        keywords=("border", "security", "military"), max_items=10, lookback_days=31, label=dyad,
    ))


_SOURCE_LICENSES = {
    "rss": "publisher_terms",
    "newsapi": "newsapi_terms",
}


def _is_permitted_https_url(value: str) -> bool:
    """Accept externally citable HTTPS URLs, optionally constrained by operators.

    The allow-list is deliberately opt-in: an empty development configuration
    still accepts lawful public feeds, while production can restrict ingestion
    to reviewed publishers with ``INTEL_ALLOWED_SOURCE_HOSTS``.
    """
    clean_val = value.strip()
    try:
        validate_url(clean_val, resolve_dns=False)
    except Exception:
        return False
    parsed = urlsplit(clean_val)
    if parsed.scheme.lower() != "https" or not parsed.hostname or parsed.username or parsed.password:
        return False
    allowed = {host.strip().lower() for host in getenv("INTEL_ALLOWED_SOURCE_HOSTS", "").split(",") if host.strip()}
    return not allowed or parsed.hostname.lower() in allowed


def _events_with_provenance(bundle: NewsContextBundle, canonical: str) -> list[dict]:
    events: list[dict] = []
    for article in bundle.articles:
        source_url = article.url or article.source_url
        if (
            article.source_kind not in _SOURCE_LICENSES
            or not article.source_name.strip()
            or not article.title.strip()
            or not _is_permitted_https_url(source_url)
            or not _is_permitted_https_url(article.source_url)
        ):
            continue
        events.append({
            "date": article.published_at.date().isoformat() if article.published_at else None,
            "summary": article.summary or article.title,
            "title": article.title,
            "source_name": article.source_name,
            "source_url": source_url,
            "source_kind": article.source_kind,
            "license_basis": _SOURCE_LICENSES[article.source_kind],
            "actors": canonical.split("-"),
        })
    return events


def refresh_dyad_intelligence(db: Session, dyad: str) -> RefreshResult:
    """Collect citable items and idempotently upsert today's digest.

    This intentionally does not let an LLM modify ontology records. Live input
    remains an auditable report until a human review path is added.
    """
    canonical = _canonical_dyad(dyad)
    bundle = _collect_news(canonical)
    if not bundle.articles:
        return RefreshResult("skipped_no_sources", canonical)
    events = _events_with_provenance(bundle, canonical)
    if not events:
        return RefreshResult("skipped_no_citable_sources", canonical)
    today = datetime.now(UTC).date()
    report = db.query(IntelReport).filter_by(dyad=canonical, report_date=today).one_or_none()
    headline = f"{canonical} intelligence digest — {today.isoformat()}"
    body = "\n".join(f"- {event['summary']} ([source]({event['source_url']}))" for event in events)
    if report is None:
        report = IntelReport(dyad=canonical, report_date=today, headline=headline, body_md=body, events=events, staleness_days=0)
        db.add(report)
    else:
        report.headline, report.body_md, report.events, report.staleness_days = headline, body, events, 0
    db.commit()
    db.refresh(report)
    return RefreshResult("refreshed", canonical, str(report.id), len(events))


def intel_freshness(db: Session, dyad: str, *, now: datetime | None = None) -> IntelFreshness:
    """Return a report's computed freshness without mutating operational data.

    This is called by the player-facing status endpoint, often during UI
    renders.  Recording a check here would turn a harmless GET into a database
    write and needlessly contend with refresh jobs.
    """
    canonical = _canonical_dyad(dyad)
    report = db.query(IntelReport).filter_by(dyad=canonical).order_by(IntelReport.report_date.desc()).first()
    if report is None:
        return IntelFreshness("UNAVAILABLE", None, None)
    today = (now or datetime.now(UTC)).date()
    days = max(0, (today - report.report_date).days)
    return IntelFreshness("FRESH" if days <= 30 else "STALE", days, report.report_date)


class ResearchAgent:
    """Compatibility wrapper retained for existing research-chat callers."""
    def __init__(self):
        self.adapter = create_llm_adapter()

    def answer(self, question: str, simulation_state: dict, recent_events: list[dict]) -> dict:
        from app.services.prompt_safety import wrap_user_content

        wrapped_question = wrap_user_content(question, label="USER_QUESTION")
        context = f"CURRENT SIMULATION STATE:\n{simulation_state}\n\nRECENT EVENTS:\n{recent_events[-5:]}\n\nUSER QUESTION:\n{wrapped_question}"
        return self.adapter.complete(messages=[{"role": "user", "content": context}], system_prompt=load_prompt("research/chat"))
