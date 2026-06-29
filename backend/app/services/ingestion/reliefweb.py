import logging
import httpx
from datetime import datetime, timezone

from app.services.ingestion.base import IngestionResult, SourceRecord

logger = logging.getLogger(__name__)

async def fetch_reliefweb_reports(limit: int = 20) -> IngestionResult:
    """Fetch recent humanitarian reports and disasters from UN ReliefWeb."""
    result = IngestionResult(source="reliefweb", entity_type="humanitarian")
    
    # We query reports sorted by date, possibly filtering by 'disaster' or 'conflict'
    url = "https://api.reliefweb.int/v1/reports"
    params = {
        "appname": "KshetraNetra",
        "limit": limit,
        "preset": "latest",
        "profile": "full",
        # Example query to focus on conflict/disasters
        "query[value]": "primary_country.iso3:*",
    }
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
            
            for item in data.get("data", []):
                fields = item.get("fields", {})
                
                # Try to extract the primary country ISO3
                primary_country = fields.get("primary_country", {})
                iso3 = primary_country.get("iso3", "").lower() if primary_country else None
                country_name = primary_country.get("name", "") if primary_country else None
                
                title = fields.get("title", "")
                body = fields.get("body-html", "") or fields.get("body", "")
                
                record = SourceRecord(
                    source="reliefweb",
                    entity_type="humanitarian",
                    external_id=str(item.get("id")),
                    country_iso_code=iso3,
                    country_name=country_name,
                    metrics={
                        "title": title,
                        "url": fields.get("url", ""),
                    },
                    raw=fields
                )
                result.records.append(record)
                
            logger.info(f"Fetched {len(result.records)} humanitarian reports from ReliefWeb.")
    except Exception as e:
        logger.error(f"Error fetching ReliefWeb data: {e}")
        result.errors.append(str(e))
        
    return result
