import logging
import httpx
from datetime import datetime, timezone

from app.services.ingestion.base import IngestionResult, SourceRecord
from app.config import settings

logger = logging.getLogger(__name__)

async def fetch_firms_thermal(area_coords: str = "world") -> IngestionResult:
    """Fetch thermal anomalies from NASA FIRMS API."""
    result = IngestionResult(source="firms", entity_type="thermal")
    
    if not settings.firms_api_key:
        logger.warning("No FIRMS API key provided. Skipping thermal anomaly ingestion.")
        result.warnings.append("Missing FIRMS API key")
        return result
        
    # Example URL: https://firms.modaps.eosdis.nasa.gov/api/area/csv/[MAP_KEY]/VIIRS_SNPP_NRT/world/1
    url = f"https://firms.modaps.eosdis.nasa.gov/api/area/csv/{settings.firms_api_key}/VIIRS_SNPP_NRT/{area_coords}/1"
    
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            
            lines = resp.text.strip().split("\n")
            if len(lines) <= 1:
                return result
                
            headers = lines[0].split(",")
            
            # Limit to 500 records max
            for line in lines[1:501]:
                cols = line.split(",")
                if len(cols) != len(headers):
                    continue
                    
                data = dict(zip(headers, cols))
                
                # Check confidence level (n, l, h for VIIRS)
                if data.get("confidence") in ("n", "l"):
                    continue # Skip low/nominal confidence to reduce noise
                    
                record = SourceRecord(
                    source="firms",
                    entity_type="thermal",
                    external_id=f"{data.get('latitude')}_{data.get('longitude')}_{data.get('acq_time')}",
                    metrics={
                        "latitude": float(data.get("latitude", 0)),
                        "longitude": float(data.get("longitude", 0)),
                        "brightness": float(data.get("bright_ti4", 0)),
                        "frp": float(data.get("frp", 0))
                    },
                    raw=data
                )
                result.records.append(record)
                
            logger.info(f"Fetched {len(result.records)} thermal anomalies from NASA FIRMS.")
    except Exception as e:
        logger.error(f"Error fetching FIRMS data: {e}")
        result.errors.append(str(e))
        
    return result
