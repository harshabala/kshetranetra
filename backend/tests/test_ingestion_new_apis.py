import pytest
import httpx
from unittest.mock import patch, AsyncMock
from datetime import datetime, timezone
import json

from app.services.ingestion.opensky import fetch_opensky_flights
from app.services.ingestion.weather import fetch_weather_impacts
from app.services.ingestion.reliefweb import fetch_reliefweb_reports

@pytest.mark.asyncio
async def test_fetch_opensky_flights():
    mock_data = {
        "time": 1700000000,
        "states": [
            [
                "e4895a", "B738    ", "Brazil", 1700000000, 1700000000, 
                -47.92, -15.86, 10000, False, 250.0, 180.0, 0, None, 10100, None, False, 0
            ]
        ]
    }
    
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_response = httpx.Response(200, json=mock_data, request=httpx.Request("GET", "https://opensky-network.org/api/states/all"))
        mock_get.return_value = mock_response
        
        result = await fetch_opensky_flights()
        assert result.source == "opensky"
        assert result.entity_type == "flight"
        assert len(result.records) == 1
        assert result.records[0].country_name == "Brazil"
        assert result.records[0].metrics["callsign"] == "B738"
        assert result.records[0].metrics["altitude_m"] == 10000

@pytest.mark.asyncio
async def test_fetch_weather_impacts():
    mock_data = {
        "current": {
            "time": "2026-06-23T00:00",
            "temperature_2m": 25.5,
            "precipitation": 0.0,
            "weather_code": 1,
            "cloud_cover": 20,
            "wind_speed_10m": 15.0
        }
    }
    
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_response = httpx.Response(200, json=mock_data, request=httpx.Request("GET", "https://api.open-meteo.com/v1/forecast"))
        mock_get.return_value = mock_response
        
        result = await fetch_weather_impacts()
        assert result.source == "openmeteo"
        assert result.entity_type == "weather"
        assert len(result.records) > 0
        assert result.records[0].metrics["temperature_c"] == 25.5

@pytest.mark.asyncio
async def test_fetch_reliefweb_reports():
    mock_data = {
        "data": [
            {
                "id": "123456",
                "fields": {
                    "title": "Humanitarian crisis in region X",
                    "primary_country": {
                        "iso3": "ind",
                        "name": "India"
                    },
                    "body": "Report body here"
                }
            }
        ]
    }
    
    with patch("httpx.AsyncClient.get", new_callable=AsyncMock) as mock_get:
        mock_response = httpx.Response(200, json=mock_data, request=httpx.Request("GET", "https://api.reliefweb.int/v1/reports"))
        mock_get.return_value = mock_response
        
        result = await fetch_reliefweb_reports()
        assert result.source == "reliefweb"
        assert result.entity_type == "humanitarian"
        assert len(result.records) == 1
        assert result.records[0].country_iso_code == "ind"
        assert result.records[0].metrics["title"] == "Humanitarian crisis in region X"

