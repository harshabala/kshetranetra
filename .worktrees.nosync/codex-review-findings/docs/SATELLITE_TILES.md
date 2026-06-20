# KshetraNetra Satellite Imagery & Tactical Map Tiles

This report documents free and commercial terrain map tile sources (XYZ) available for integration into Leaflet or Globe.gl.

## 1. Primary Satellite Providers
| Provider | Coverage | Resolution | Free Tier Limits | License |
| :--- | :--- | :--- | :--- | :--- |
| **Mapbox Satellite** | Global | ~0.5m (Maxar/Nearmap blend) | 50,000 loads/mo | Commercial (Requires token) |
| **Esri World Imagery** | Global | ~1m (Clarity) | Unlimited (non-commercial) | Restrictive (No massive scraping) |
| **Google Satellite** | Global | ~0.15m (Maxar) | N/A (Directly illegal via XYZ) | Strictly barred outside Google Maps SDK |
| **Sentinel-2 (Copernicus)**| Global | 10m | 100% Free (AWS Registry) | Open Source (CC-BY) |
| **Planet Labs** | Global | 3m (daily update) | 14-day trial / Education | Paywalled. 14-day cadence minimum |
| **Maxar Open Data** | Conflict Zones | ~0.3m (tasked) | Event-based (Natural disasters/war) | CC-BY Non-Commercial |
| **OpenAerialMap** | Sporadic | Drone-level | 100% Free | CC-BY |
| **Bing Maps Aerial** | Global | ~0.5m | 125,000 transactions/yr | Commercial (Requires token) |
| **HERE Satellite** | Global | ~1m | 30,000 transactions/mo | Freemium |
| **MapTiler Satellite** | Global | ~0.5m | 100,000 requests/mo | Freemium (Token required) |

## 2. Topographic & Terrain Tile Providers
| Provider | URL Template Example | Description | License |
| :--- | :--- | :--- | :--- |
| **Thunderforest Landscape** | `https://tile.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=...` | Highly detailed contours and forests. | Freemium (150K/mo) |
| **OpenTopoMap** | `https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png` | Free SRTM-based topographic lines. | ODbL (Free) |
| **Stamen Terrain** | *(Now hosted via Stadia Maps)* `https://tiles.stadiamaps.com/tiles/stamen_terrain/{z}/{x}/{y}.jpg` | Iconic hillshading and natural vegetation colors. | Freemium (200K/mo) |

## 3. Google Satellite (Legality)
It is a common anti-pattern to reverse engineer `mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}` for direct XYZ use in Leaflet. **This strictly violates Google's Terms of Service.** For a commercial or defense application, utilizing this endpoint will result in immediate IP blocking. Use Esri World Imagery (for free tiers) or Mapbox.

## 4. Example Code (Leaflet Integration for Esri)
Esri World Imagery is generally the highest quality, most reliable free-for-dev XYZ layer available without an explicit API key.
```javascript
import { TileLayer } from "react-leaflet";

<TileLayer
  attribution='&copy; <a href="https://www.esri.com/">Esri</a>, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
  url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
  maxZoom={19}
/>
```

## 5. Military-Specific Overlays
*   **MGRS Grids:** Integrating the Military Grid Reference System requires a dynamic canvas overlay rather than static tiles, calculating the string format (e.g., `4QFJ 1234 5678`) based on Web Mercator to UTM projection math at high zoom levels (z > 10). Libraries like `leaflet-mgrs-graticule` exist for this.
*   **NATO APP-6 / MIL-STD-2525:** Instead of serving these as map tiles, these should be rendered as discrete SVG markers `L.icon()` representing GeoJSON points.
*   **Terrain Classification:** For actual gameplay routing (identifying "Jungle" vs "Urban"), visual tiles aren't enough. GeoJSON polygon bounds covering urban areas or elevation Data (SRTM 30m) must be loaded server-side to calculate movement penalties.
