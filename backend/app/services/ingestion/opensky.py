import logging
from datetime import datetime, timezone
import httpx

from app.services.ingestion.base import IngestionResult, SourceRecord

logger = logging.getLogger(__name__)

OPENSKY_URL = "https://opensky-network.org/api/states/all"


async def fetch_opensky_flights(lamin: float = 20.0, lomin: float = 30.0, lamax: float = 50.0, lomax: float = 50.0) -> IngestionResult:
    """Fetch flights from OpenSky Network within a bounding box (default: Middle East approx)."""
    result = IngestionResult(source="opensky", entity_type="flight")
    
    # Bounding box params
    params = {
        "lamin": lamin,
        "lomin": lomin,
        "lamax": lamax,
        "lomax": lomax
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(OPENSKY_URL, params=params)
            resp.raise_for_status()
            data = resp.json()
            
            states = data.get("states")
            if not states:
                result.warnings.append("No flights found in OpenSky response.")
                return result
                
            for state in states:
                # OpenSky format: [icao24, callsign, origin_country, time_position, last_contact, longitude, latitude, baro_altitude, on_ground, velocity, true_track, vertical_rate, sensors, geo_altitude, squawk, spi, position_source]
                if len(state) < 14:
                    continue
                    
                icao24 = state[0]
                callsign = state[1].strip() if state[1] else "UNKNOWN"
                origin_country = state[2]
                lon = state[5]
                lat = state[6]
                altitude = state[7]
                velocity = state[9]
                
                if lat is None or lon is None:
                    continue
                    
                record = SourceRecord(
                    source="opensky",
                    entity_type="flight",
                    external_id=icao24,
                    country_name=origin_country,
                    metrics={
                        "callsign": callsign,
                        "altitude_m": altitude,
                        "velocity_mps": velocity
                    },
                    raw={"state_vector": state}
                )
                result.records.append(record)
                
            logger.info(f"Fetched {len(result.records)} flights from OpenSky.")
    except Exception as e:
        logger.error(f"Error fetching OpenSky data: {e}")
        result.errors.append(str(e))
        
    return result
