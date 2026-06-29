import logging
import httpx
from datetime import datetime, timezone

from app.services.ingestion.base import IngestionResult, SourceRecord

logger = logging.getLogger(__name__)

# Key locations to monitor weather (strategic choke points, active conflict zones)
STRATEGIC_LOCATIONS = {
    "Kyiv": (50.4501, 30.5234),
    "Taipei": (25.0330, 121.5654),
    "Hormuz": (26.5667, 56.2500),
    "Suez": (29.9333, 32.5500),
    "Gaza": (31.5000, 34.4667),
}

async def fetch_weather_impacts() -> IngestionResult:
    """Fetch weather data for key strategic locations from Open-Meteo."""
    result = IngestionResult(source="openmeteo", entity_type="weather")
    
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            for name, (lat, lon) in STRATEGIC_LOCATIONS.items():
                # Fetch current weather: temp, wind, precipitation, cloud cover
                url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m"
                
                resp = await client.get(url)
                resp.raise_for_status()
                data = resp.json()
                
                current = data.get("current", {})
                
                record = SourceRecord(
                    source="openmeteo",
                    entity_type="weather",
                    external_id=f"weather_{name}_{current.get('time')}",
                    metrics={
                        "location_name": name,
                        "latitude": lat,
                        "longitude": lon,
                        "temperature_c": current.get("temperature_2m"),
                        "precipitation_mm": current.get("precipitation"),
                        "cloud_cover_percent": current.get("cloud_cover"),
                        "wind_speed_kmh": current.get("wind_speed_10m")
                    },
                    raw=data
                )
                result.records.append(record)
                
            logger.info(f"Fetched weather for {len(result.records)} strategic locations.")
    except Exception as e:
        logger.error(f"Error fetching Open-Meteo data: {e}")
        result.errors.append(str(e))
        
    return result
