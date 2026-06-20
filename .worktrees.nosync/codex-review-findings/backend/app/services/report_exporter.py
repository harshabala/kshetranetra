import io

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.models.chat import ChatMessage
from app.models.scenario import Scenario
from app.models.simulation import SimulationRun
from app.services.playback import build_step_payloads


class ReportExporter:
    def build_markdown(
        self,
        scenario: Scenario,
        run: SimulationRun,
        events: list,
        chat_messages: list[ChatMessage],
    ) -> str:
        steps = build_step_payloads(events)
        actors = scenario.world_state_snapshot.get("actors", []) if scenario.world_state_snapshot else []
        actor_names = ", ".join(actor["country"]["name"] for actor in actors) or "Unknown"
        outcome_summary = run.outcome_summary or {}

        lines = [
            "# KshetraNetra Simulation Report",
            "",
            "## Scenario",
            f"- Prompt: {scenario.prompt_text}",
            f"- Actors: {actor_names}",
            f"- Scenario status: {scenario.status}",
            f"- Run number: {run.run_number}",
            f"- Time resolution: {scenario.time_resolution}",
            f"- Started at: {run.started_at.isoformat()}",
            f"- Completed at: {run.completed_at.isoformat() if run.completed_at else 'In progress'}",
            "",
            "## Outcome Summary",
        ]

        if outcome_summary:
            for key, value in outcome_summary.items():
                lines.append(f"- {key.replace('_', ' ').title()}: {value}")
        else:
            lines.append("- Outcome summary not available.")

        lines.extend(["", "## Timeline"])

        if not steps:
            lines.append("- No simulation events recorded.")
        else:
            for step in steps:
                lines.append(f"### {step['sim_time']}")
                for event in step["events"]:
                    actors_text = ", ".join(event.get("actors", [])) or "N/A"
                    lines.append(
                        f"- [{event['event_type']}] {event['description']} (Actors: {actors_text})"
                    )

        lines.extend(["", "## Analyst Chat"])

        if not chat_messages:
            lines.append("- No chat interactions recorded.")
        else:
            for message in chat_messages:
                label = "User" if message.role == "user" else "Assistant"
                lines.append(f"- {label}: {message.content}")

        return "\n".join(lines)

    def build_pdf(
        self,
        scenario: Scenario,
        run: SimulationRun,
        events: list,
        chat_messages: list[ChatMessage],
    ) -> bytes:
        steps = build_step_payloads(events)
        actors = (
            scenario.world_state_snapshot.get("actors", [])
            if scenario.world_state_snapshot
            else []
        )
        actor_names = (
            ", ".join(actor["country"]["name"] for actor in actors) or "Unknown"
        )
        outcome_summary = run.outcome_summary or {}

        buf = io.BytesIO()

        # Colors
        bg_color = HexColor("#0a0f0a")
        green = HexColor("#00ff41")
        amber = HexColor("#ffbf00")
        white = HexColor("#e0e0e0")

        doc = SimpleDocTemplate(
            buf,
            pagesize=A4,
            leftMargin=20 * mm,
            rightMargin=20 * mm,
            topMargin=20 * mm,
            bottomMargin=20 * mm,
        )

        # Styles
        styles = getSampleStyleSheet()
        title_style = ParagraphStyle(
            "HUDTitle",
            parent=styles["Title"],
            textColor=green,
            fontSize=18,
            leading=22,
            spaceAfter=10,
        )
        heading_style = ParagraphStyle(
            "HUDHeading",
            parent=styles["Heading2"],
            textColor=amber,
            fontSize=13,
            leading=16,
            spaceAfter=6,
            spaceBefore=14,
        )
        body_style = ParagraphStyle(
            "HUDBody",
            parent=styles["Normal"],
            textColor=white,
            fontSize=9,
            leading=12,
        )
        small_style = ParagraphStyle(
            "HUDSmall",
            parent=styles["Normal"],
            textColor=white,
            fontSize=8,
            leading=10,
        )

        story: list = []

        # Title
        story.append(Paragraph("KSHETRANETRA SIMULATION REPORT", title_style))
        story.append(Spacer(1, 6))

        # Metadata
        story.append(Paragraph("SCENARIO OVERVIEW", heading_style))
        completed = (
            run.completed_at.isoformat() if run.completed_at else "In progress"
        )
        meta_lines = [
            f"Prompt: {_esc(scenario.prompt_text)}",
            f"Actors: {_esc(actor_names)}",
            f"Status: {scenario.status}",
            f"Run: #{run.run_number}",
            f"Time resolution: {scenario.time_resolution}",
            f"Started: {run.started_at.isoformat()}",
            f"Completed: {completed}",
        ]
        for line in meta_lines:
            story.append(Paragraph(line, body_style))
        story.append(Spacer(1, 4))

        # Outcome summary
        story.append(Paragraph("OUTCOME SUMMARY", heading_style))
        if outcome_summary:
            for key, value in outcome_summary.items():
                label = key.replace("_", " ").title()
                story.append(Paragraph(f"{label}: {value}", body_style))
        else:
            story.append(Paragraph("Outcome summary not available.", body_style))

        # Timeline table
        story.append(Paragraph("EVENT TIMELINE", heading_style))
        if not steps:
            story.append(Paragraph("No simulation events recorded.", body_style))
        else:
            table_data = [["Step", "Time", "Type", "Description", "Actors"]]
            for step in steps:
                for ev in step["events"]:
                    actors_text = ", ".join(ev.get("actors", [])) or "N/A"
                    table_data.append([
                        str(step["step_number"]),
                        str(step["sim_time"]),
                        ev.get("event_type", ""),
                        _esc(ev.get("description", "")),
                        actors_text,
                    ])

            # Wrap description column in Paragraphs so long text wraps
            for i in range(1, len(table_data)):
                table_data[i][3] = Paragraph(table_data[i][3], small_style)

            col_widths = [30, 50, 60, 260, 60]
            tbl = Table(table_data, colWidths=col_widths, repeatRows=1)
            tbl.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), HexColor("#1a2f1a")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), amber),
                    ("TEXTCOLOR", (0, 1), (-1, -1), white),
                    ("FONTSIZE", (0, 0), (-1, -1), 8),
                    ("GRID", (0, 0), (-1, -1), 0.5, HexColor("#224422")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("TOPPADDING", (0, 0), (-1, -1), 3),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                ])
            )
            story.append(tbl)

        # Chat
        story.append(Paragraph("ANALYST CHAT LOG", heading_style))
        if not chat_messages:
            story.append(
                Paragraph("No chat interactions recorded.", body_style)
            )
        else:
            for message in chat_messages:
                label = "USER" if message.role == "user" else "ASSISTANT"
                story.append(
                    Paragraph(
                        f"<b>{label}:</b> {_esc(message.content)}", body_style
                    )
                )

        # Build with dark background
        def on_page(canvas, doc):
            canvas.saveState()
            canvas.setFillColor(bg_color)
            canvas.rect(0, 0, A4[0], A4[1], fill=True, stroke=False)
            canvas.restoreState()

        doc.build(story, onFirstPage=on_page, onLaterPages=on_page)
        return buf.getvalue()


def _esc(text: str) -> str:
    """Escape XML special characters for ReportLab Paragraphs."""
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )
