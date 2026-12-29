# FedEx NetworkPulse AI — System Architecture

**Document type:** Hackathon submission architecture reference  
**Level:** 2  
**Branch:** `feature/level2-remediation-engine`  
**Source commit:** `dc719d01e298bbf6c9aaec076199a488342417bf`  
**Baseline:** 29 December 2026

## 1. Purpose and scope

This document describes the implementation in the referenced repository snapshot. NetworkPulse AI is a synthetic logistics-network monitoring and investigation prototype. It demonstrates hub telemetry ingestion/generation, anomaly detection, incident lifecycle tracking, evidence-based investigation and a human-review approval package. It is not connected to FedEx internal systems and does not execute production operational changes.

## 2. Architectural principles

1. Evidence before explanation.
2. Deterministic rules and scoring remain authoritative.
3. The LLM is a supplementary language component.
4. Telemetry, incidents, investigations, evidence and audit records are persisted.
5. Human decisions are recorded; remediation is not executed.
6. Scores and graph relationships are presented with explicit uncertainty.

## 3. High-level architecture

```mermaid
flowchart TB
  U[Operator / Demo User] --> FE[React + TypeScript + Vite]
  FE <-->|HTTP / JSON| API[FastAPI REST API]
  API --> SIM[Synthetic Scenario Service]
  API --> ING[Telemetry Ingestion]
  SIM --> DET[Anomaly Detection]
  ING --> DET
  DET --> INC[Incident Lifecycle + History]
  API --> INV[Investigation Service]
  INV --> SCORE[Deterministic Hypothesis Scoring]
  INV --> LG[LangGraph Workflow]
  LG --> SCORE
  LG -. supplementary explanation .-> OLLAMA[Ollama qwen2.5:1.5b]
  API --> GRAPH[Evidence Relationship Graph]
  API --> AP[Approval Package Service]
  AP --> REVIEW[Human Decision Record]
  API --> ORM[SQLAlchemy]
  SIM --> ORM
  ING --> ORM
  DET --> ORM
  INC --> ORM
  INV --> ORM
  AP --> ORM
  REVIEW --> ORM
  ORM <--> DB[(SQLite networkpulse.db)]
```

This is a logical view; not every request invokes every component. Standard investigations use deterministic services. The AI investigation route invokes LangGraph and the optional Ollama explanation call.

## 4. Runtime components

### Frontend
- React 19, TypeScript and Vite.
- Recharts for charting; Lucide React for icons.
- Central API client: `frontend/src/services/api.ts`.
- `VITE_API_BASE_URL` optionally configures the API base URL.
- Vite development proxy forwards `/api` to `http://127.0.0.1:8000`.

The inspected source includes mock-data modules as well as API client functions. Final screen-by-screen live integration should be confirmed after the frontend integration/QA handoff.

### Backend
- FastAPI application: `backend/app/main.py`.
- SQLAlchemy ORM and SQLite.
- Pydantic request/response schemas.
- Services for telemetry, anomaly detection, hypothesis scoring, investigation, evidence graph and approval packages.
- LangGraph orchestrates AI-assisted investigation stages.
- HTTPX calls local Ollama.

### Local LLM
- Endpoint: `http://localhost:11434/api/generate`
- Model: `qwen2.5:1.5b`
- Non-streaming request; temperature 0.1; `num_predict` 250; timeout 45 seconds.

The LLM is optional to the deterministic result. Failure or invalid output is recorded as LLM status; it does not replace the deterministic diagnosis.

## 5. Telemetry and anomaly flow

Two implemented telemetry paths:

1. `POST /api/simulation/scenario` accepts `normal` or `scanning_failure` and generates one reading for each seeded hub.
2. `POST /api/hubs/{hub_id}/telemetry` accepts `scan_success_rate`, `processing_rate` and `backlog` for one hub.

Telemetry is persisted as `TelemetryEvent`.

Threshold definitions are shared from `backend/app/services/causal_graph.py`:

| Metric | Threshold | Breach |
|---|---:|---|
| Scan success rate | 90.0% | Below |
| Processing rate | 800 parcels/hour | Below |
| Parcel backlog | 300 parcels | Above |

A telemetry event is anomalous when at least one configured metric breaches its threshold. The anomaly service classifies severity and creates or updates the hub's unresolved incident. When an incident is resolved, a later anomaly can start a new incident lifecycle.

The `scanning_failure` demonstration reading for `BLR01` is 72.4% scan success, 640 parcels/hour processing and backlog 420. Other seeded hubs receive the normal values: 98.6%, 1,250 parcels/hour and backlog 120.

Seeded hubs are Chennai (`MAA01`), Bengaluru (`BLR01`), Mumbai (`BOM01`) and Delhi (`DEL01`). These are synthetic demonstration records.

## 6. Incident lifecycle and anomaly history

An incident belongs to a hub and stores its latest telemetry event, title, summary, severity, status and timestamps.

- New anomaly with no unresolved incident: create an incident.
- Further anomaly for an unresolved incident: update that incident.
- Resolve endpoint: mark status `resolved`, update timestamp and append an `incident_resolved` history event.
- Resolution records a status decision; it does not prove a physical repair or execute a fix.

`AnomalyEventRecord` stores hub/event/incident references, event type, category, severity, breached metrics, metric values, summary and timestamp.

`GET /api/anomaly-events` supports `hub_id`, `incident_id`, `event_type`, `limit` (1–500, default 100) and `offset` (default 0). Results are newest-first.

## 7. Investigation pipeline

### Source-event selection
The investigation service uses the incident's latest event if it belongs to the same hub and is anomalous. Otherwise it searches for the latest anomalous event for that hub. If no anomalous telemetry exists, investigation cannot proceed.

### Evidence collection
The service records current scan success, processing rate and backlog. It also selects up to 20 earlier normal events for the same hub, no later than the selected anomaly timestamp. If present, arithmetic averages are stored as historical baselines. These are simple means, not forecasts or seasonally adjusted baselines.

### Hypothesis scoring
Configured hypotheses:

| Hypothesis | Primary indicator | Supporting indicators |
|---|---|---|
| Scanning system degradation | Scan success rate | Processing rate, backlog |
| Processing capacity constraint | Processing rate | Backlog, scan success rate |
| Parcel backlog congestion | Backlog | Processing rate, scan success rate |

Weights: primary 0.70; each supporting indicator 0.15. Normalisation ranges: 30 percentage points for scan success, 800 parcels/hour for processing and 900 parcels for backlog. The score is clamped to 0–1 and rounded to four decimals. A hypothesis is supported when its primary indicator breaches its configured threshold.

The `confidence` field is a heuristic evidence score, not a calibrated probability or a measured probability of physical cause.

### LangGraph AI-assisted path

```mermaid
flowchart LR
  A[Evidence Agent] --> B[Hypothesis Agent]
  B --> C[Diagnosis Agent]
  C --> D[End]
  C -. constrained evidence .-> E[Ollama]
  E -. optional text .-> F[LLM explanation field]
```

- Evidence agent formats observed metrics and thresholds.
- Hypothesis agent calls deterministic scoring.
- Diagnosis agent chooses the highest-scoring supported hypothesis, or returns an inconclusive diagnosis.
- Ollama receives evidence/hypothesis data as data, not instructions, and produces supplementary text.

The deterministic diagnosis and score remain authoritative. The investigation stores `diagnosis_source`, `llm_status`, `llm_model` and a separate `llm_explanation`.

### Evidence relationship graph
`GET /api/investigations/{investigation_id}/graph` returns telemetry-event, incident, metric and hypothesis nodes, plus edges for event association, measurement membership, primary indicators and supporting indicators. The response sets `causation_confirmed` to false. The graph is an evidence map, not proof of physical causation.

### Investigation audit
`InvestigationAuditRecord` stores investigation ID, event type, structured JSON details and timestamp. Events include investigation start, telemetry selection, evidence collection, hypothesis scoring, diagnosis establishment/completion and AI/LLM execution metadata. These are structured records of application operations and evidence references, not private model reasoning.

## 8. Recommendation and human approval

The approval service builds a persisted package using incident, investigation, evidence, hypotheses and hub records.

Package content includes identifiers, hub/method, diagnosis, primary hypothesis, evidence and heuristic score, recommendation, risk, impact, validation plan, rollback plan and approval history.

Decision values: `pending`, `approved`, `rejected`, `changes_requested`. The route prevents another decision after `approved` or `rejected`; `changes_requested` is not final under that guard.

Safety flags:
- `requires_human_approval = true`
- `execution_enabled = false`

The decision endpoint stores the decision, reviewer text and comment. It does not call an infrastructure API, alter equipment/configuration or execute remediation. Reviewer identity is supplied in the request and is not authenticated by this prototype. Production use would require authentication, role-based authorization and stronger audit controls.

## 9. Persistence model

| Table/model | Purpose |
|---|---|
| `hubs` / `Hub` | Seeded hub metadata |
| `telemetry_events` / `TelemetryEvent` | Metric snapshots |
| `incidents` / `Incident` | Anomaly lifecycle |
| `investigations` / `Investigation` | Investigation result and metadata |
| `evidence_records` / `EvidenceRecord` | Current and baseline evidence |
| `hypotheses` / `Hypothesis` | Candidate explanations and scores |
| `investigation_audit_records` / `InvestigationAuditRecord` | Structured investigation events |
| `anomaly_event_records` / `AnomalyEventRecord` | Anomaly and incident history |
| `approval_packages` / `ApprovalPackage` | Human-review package |
| `approval_decision_records` / `ApprovalDecisionRecord` | Decision history |

Database URL: `sqlite:///./networkpulse.db`. It is relative to the backend process working directory. Startup creates registered tables and applies explicit SQLite migrations for investigation metadata. This is local prototype persistence, not a production availability design.

## 10. API surface

All routes are under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health/version |
| GET | `/hubs` | List hubs |
| POST | `/hubs/{hub_id}/telemetry` | Ingest telemetry |
| GET | `/events` | List recent telemetry |
| POST | `/simulation/scenario` | Generate scenario |
| GET | `/incidents` | List incidents |
| GET | `/incidents/{incident_id}` | Incident details |
| POST | `/incidents/{incident_id}/resolve` | Mark resolved |
| POST | `/incidents/{incident_id}/investigate` | Standard investigation |
| POST | `/incidents/{incident_id}/ai-investigate` | AI-assisted investigation |
| GET | `/investigations/{investigation_id}` | Retrieve investigation |
| GET | `/investigations/{investigation_id}/graph` | Evidence graph |
| GET | `/anomaly-events` | Filter lifecycle history |
| POST | `/incidents/{incident_id}/approval-packages` | Create package |
| GET | `/incidents/{incident_id}/approval-packages` | List packages |
| GET | `/approval-packages/{package_id}` | Retrieve package |
| POST | `/approval-packages/{package_id}/decisions` | Record decision |
| GET | `/approval-packages/{package_id}/history` | Decision history |
| GET | `/approval-packages/{package_id}/export` | JSON/text export |

The running branch's `/openapi.json` is authoritative for exact schemas and validation.

## 11. Security and limitations

- Synthetic telemetry and hub records only.
- Prototype thresholds and a limited set of three hypotheses.
- Heuristic scores are not calibrated probabilities.
- Evidence graph does not establish physical causation.
- LLM output is supplementary and constrained; deterministic diagnosis remains authoritative.
- No automatic remediation.
- Reviewer authentication is not implemented.
- SQLite is local persistence, not production high availability.
- The inspected API uses HTTP request/response; continuous streaming is not implemented.
- Frontend mock-data modules exist in the inspected branch; final live integration is subject to team QA.

## 12. Source map

| Concern | Source |
|---|---|
| FastAPI startup/router registration | `backend/app/main.py` |
| SQLite/schema migration | `backend/app/database.py` |
| Telemetry ingestion | `backend/app/api/routes/hubs.py` |
| Synthetic scenarios | `backend/app/api/routes/simulation.py`, `backend/app/services/telemetry.py` |
| Thresholds/evidence graph | `backend/app/services/causal_graph.py` |
| Anomaly/incident lifecycle | `backend/app/services/anomaly_detection.py`, `backend/app/api/routes/incidents.py` |
| Hypothesis scoring | `backend/app/services/hypothesis_scoring.py` |
| Investigation/audit | `backend/app/services/investigation.py` |
| LangGraph/Ollama | `backend/app/agents/investigation_graph.py`, `backend/app/services/llm_service.py` |
| Approval package | `backend/app/services/approval.py`, `backend/app/api/routes/approvals.py` |
| Anomaly history API | `backend/app/api/routes/anomaly_events.py` |
| Frontend API client/proxy | `frontend/src/services/api.ts`, `frontend/vite.config.ts` |

## 13. Summary

The architecture separates telemetry observation, deterministic anomaly detection, evidence-based diagnosis, optional language generation and human decision recording. The key design property is that neither an LLM explanation nor an approval record becomes an executed operational change.
