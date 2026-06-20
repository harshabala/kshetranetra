# KshetraNetra API Documentation

RESTful API specification based on the FastAPI backend routers. The API is hosted at `/api/v1` and utilizes Bearer Token authentication for secured endpoints.

## Base URL
`http://localhost:8000/api/v1`

---

## 1. Scenarios (`/scenarios`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scenarios` | List all scenarios |
| POST | `/scenarios` | Create a new scenario |
| GET | `/scenarios/{id}` | Get scenario details |
| PUT | `/scenarios/{id}` | Update a scenario |
| DELETE | `/scenarios/{id}` | Delete a scenario |

## 2. Shared Scenarios (`/shared`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/shared/{scenario_id}` | Generate a shareable link for a scenario |
| GET | `/shared/{share_id}` | Retrieve a scenario by its share ID |

## 3. Simulation Runs (`/runs`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scenarios/{scenario_id}/runs` | List simulation runs for a scenario |
| POST | `/scenarios/{scenario_id}/runs` | Start a new simulation run |
| GET | `/runs/{run_id}` | Get simulation run details and events |
| POST | `/runs/{run_id}/step` | Step the simulation forward |
| DELETE | `/runs/{run_id}` | Abort/Delete a simulation run |

## 4. Map Layers & Annotations (`/map-layers`, `/annotations`, `/drawings`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/map-layers` | Get available terrain and tactical map layers |
| GET | `/scenarios/{scenario_id}/annotations` | Get all pinned annotations on the tactical map |
| POST | `/scenarios/{scenario_id}/annotations` | Pin a new annotation to the map |
| DELETE | `/annotations/{annotation_id}` | Remove a map annotation |
| GET | `/scenarios/{scenario_id}/drawings` | Get collaborative tactical drawings |
| POST | `/scenarios/{scenario_id}/drawings` | Save new GeoJSON drawing data |

## 5. Inventory & Forces (`/inventory`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/inventory/countries` | Get list of available countries |
| GET | `/inventory/equipment` | Get equipment models and specifications |
| POST | `/scenarios/{scenario_id}/forces` | Assign force structure to a scenario |

## 6. AI Agent Chat (`/chat`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/scenarios/{scenario_id}/chat` | Get AI chat history |
| POST | `/scenarios/{scenario_id}/chat` | Send a message to the simulation LLM |

## 7. Templates & Admin (`/templates`, `/admin`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/templates` | Get predefined scenario templates |
| POST | `/templates` | Save a scenario as a template |
| GET | `/admin/metrics` | Get system usage and model inference metrics |
| POST | `/admin/scenarios/bulk-delete` | Bulk delete abandoned scenarios |

> **Note:** For full JSON Schema and interactive testing, run the backend server and navigate to `http://localhost:8000/docs` to view the generated Swagger UI.
