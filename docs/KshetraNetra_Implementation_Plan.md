# KshetraNetra – War Simulation Platform
## Execution Implementation Plan (v1.0)

---

## 0. Overview

KshetraNetra is a real-world data-driven geopolitical war simulation platform.

Core question:
**“Given the current state of the world, what happens if conflict starts?”**

---

## 1. System Architecture

### High-Level Flow

[Ingestion] → [World State] → [Scenario Engine] → [Simulation Engine] → [Visualization]

---

## 2. Core Services

### 2.1 Ingestion Service
- Parses news, datasets, reports
- Converts to structured events

Tech:
- Python (FastAPI, Celery)
- Kafka (optional later)

---

### 2.2 World State Service (Core)
- Stores current global state

Tech:
- PostgreSQL (core data)
- Neo4j (relationships)

---

### 2.3 Scenario Engine
- Converts world state into conflict scenarios

---

### 2.4 Simulation Engine
- Runs day-by-day simulation

Tech:
- Python (NumPy)
- Upgrade to Rust later if needed

---

### 2.5 Visualization API
- Serves results to frontend

---

### 2.6 Frontend
- React + Mapbox / Leaflet

---

## 3. Data Model

### Country
- id
- name
- GDP
- defense_budget
- readiness_score
- political_alignment

### Military Inventory
- country_id
- category
- count
- quality_score
- last_updated

### Relationships (Graph)
- alliances
- hostility
- dependencies

### Events
- timestamp
- type
- impact_score
- confidence_score

---

## 4. Data Ingestion Pipeline

RSS → Parser → LLM → Structured Event → Database

Key Rule:
- Always store raw + processed data
- Add confidence score

---

## 5. World State Engine

Derived metrics:
- Military Power Score
- Tension Score
- War Probability

---

## 6. Trigger Engine

Hybrid:
- Rule-based
- Probabilistic

Example:
IF hostility > 70 AND troop movement high → escalation

---

## 7. Simulation Engine

Loop:
for day:
- move units
- resolve combat
- update supply
- log events

Combat (MVP):
- Lookup tables
- No complex physics

---

## 8. Example Flow

1. News event detected
2. World state updated
3. Trigger fires
4. Scenario created
5. Simulation runs
6. Output visualized

---

## 9. Build Plan

### Week 1–2
- Database schema
- Static data ingestion

### Week 3–4
- Simulation engine (CLI)

### Week 5–6
- Visualization (map)

### Week 7–8
- Basic news ingestion
- Trigger engine

---

## 10. Team

- Backend: 1–2
- Data: 1
- Frontend: 1
- PM: 1

---

## 11. Simplifications

- No real-time system
- No ML initially
- No global scale
- No complex physics

---

## 12. Risks

- Data inconsistency
- Overfitting to open-source data
- Over-engineering too early

---

## 13. Guiding Principles

- Build fast
- Use real data
- Simplify aggressively
- Iterate based on output quality

---

## 14. Final Note

This system is a probabilistic model of reality.

Accuracy improves over time via iteration and calibration.
