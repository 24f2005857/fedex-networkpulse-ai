# FedEx NetworkPulse AI — Level 2

**Agentic AI for logistics-network anomaly detection, evidence-based investigation and human-governed remediation review**

> **Prototype notice:** This is a synthetic logistics-network monitoring and investigation prototype. It is not connected to FedEx internal systems, production telemetry or live operational infrastructure.

## Project overview

FedEx NetworkPulse AI demonstrates a traceable workflow from hub telemetry to anomaly detection, investigation and a structured package for human review.

Implemented backend capabilities in the source snapshot:
- Synthetic telemetry scenarios and direct telemetry ingestion.
- Threshold-based anomaly detection and severity classification.
- Incident creation, updates, resolution and anomaly lifecycle history.
- Standard deterministic investigation using current telemetry and historical normal-event baselines.
- AI-assisted investigation orchestrated by LangGraph, with supplementary local Ollama explanation.
- Deterministic hypothesis scoring and an evidence-relationship graph.
- Structured investigation audit records.
- Approval-package generation, decision history and JSON/text export.
- A safety boundary: human decisions are recorded; remediation is not executed.

The thresholds, scenario data and evidence scores are illustrative engineering choices, not official FedEx operating standards.

## Problem and proposed approach

Logistics operations depend on parcel scanning, processing throughput and backlog control. When these indicators deviate from expected ranges, teams need to detect the deviation, inspect supporting evidence and document a response for authorised review.

NetworkPulse AI demonstrates:
1. **Observe** — collect or generate hub telemetry.
2. **Detect** — compare metrics with configured thresholds.
3. **Record** — create/update an incident and append lifecycle history.
4. **Investigate** — select source telemetry, collect evidence and compare hypotheses.
5. **Explain** — optionally generate supplementary text using a local LLM.
6. **Prepare** — create an approval package with recommendation, risk, impact, validation and rollback information.
7. **Review** — record a human decision; no operational action is executed.

## Repository layout

```text
fedex-networkpulse-ai/
├── backend/
│   ├── app/
│   │   ├── agents/       # LangGraph investigation workflow
│   │   ├── api/routes/   # FastAPI routes
│   │   ├── models/       # SQLAlchemy models
│   │   ├── schemas/      # Pydantic schemas
│   │   ├── services/     # Detection, scoring, investigation, approval
│   │   ├── database.py
│   │   └── main.py
│   ├── tests/
│   └── requirements.txt
├── frontend/
│   ├── src/components/
│   ├── src/pages/
│   ├── src/services/api.ts
│   ├── src/data/         # Includes mock-data modules
│   └── package.json
├── docs/
│   ├── api-contract.md
│   └── architecture.md
└── README.md
```

The frontend contains React pages/components and an API service. The checked snapshot also contains mock-data modules; confirm the final screen-by-screen API integration state against the team's integration branch and QA handoff.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Charts / icons | Recharts, Lucide React |
| Linting | Oxlint |
| Backend API | Python, FastAPI |
| Validation | Pydantic |
| ORM / database | SQLAlchemy, SQLite |
| Investigation orchestration | LangGraph |
| Local LLM | Ollama, `qwen2.5:1.5b` |
| HTTP client | HTTPX |
| API transport | REST / JSON |
| Backend tests | pytest suite in `backend/tests/` |

## Telemetry and anomaly rules

Thresholds are centralised in `backend/app/services/causal_graph.py`:

| Metric | Unit | Breach condition |
|---|---|---|
| Scan success rate | % | Below 90.0 |
| Processing rate | parcels/hour | Below 800.0 |
| Parcel backlog | parcels | Above 300 |

These are prototype thresholds, not official FedEx service-level limits.

The scenario service defines:
- `normal`: scan success 98.6%, processing 1,250 parcels/hour, backlog 120.
- `scanning_failure`: for seeded hub `BLR01`, scan success 72.4%, processing 640 parcels/hour, backlog 420; other seeded hubs receive the normal reading.

Seeded hubs: Chennai (`MAA01`), Bengaluru (`BLR01`), Mumbai (`BOM01`) and Delhi (`DEL01`).

## Investigation and AI behaviour

The standard investigation selects the incident's latest anomalous event when valid, otherwise the latest anomalous event for the same hub. It stores the three current measurements and, when available, averages up to 20 earlier normal telemetry events from that hub as baseline evidence.

Configured hypotheses:
- Scanning system degradation
- Processing capacity constraint
- Parcel backlog congestion

Scoring uses a primary-indicator weight of 0.70 and supporting-indicator weights of 0.15 each, with normalised deviation ranges. A hypothesis is supported when its primary metric breaches its configured threshold. The score is a heuristic evidence score from 0–1, **not a calibrated probability**.

The LangGraph AI path runs evidence, deterministic hypothesis scoring and diagnosis stages. Ollama (`qwen2.5:1.5b`) at `http://localhost:11434/api/generate` generates supplementary explanation text. It cannot override the deterministic diagnosis. If unavailable or invalid, the deterministic result remains authoritative.

The evidence graph shows relationships and support, not confirmed physical causation.

## Approval and safety

Approval packages contain diagnosis, hypothesis, evidence, recommendation, risk/impact, validation and rollback information.

Decision states: `pending`, `approved`, `rejected`, `changes_requested`.

Safety boundary:
- `requires_human_approval` is true.
- `execution_enabled` is false.
- Decisions are recorded only; no operational remediation is executed.
- The current prototype does not authenticate reviewer identity; reviewer text is supplied in the request.

## Local development setup

Prerequisites: Python compatible with `backend/requirements.txt` (development used Python 3.13.14), Node.js/npm, Git. Ollama is optional unless the supplementary explanation path is needed.

### Backend (PowerShell)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

SQLite is configured as `sqlite:///./networkpulse.db`, relative to the backend working directory. Startup creates registered tables, applies the included SQLite investigation-column migration and seeds four demonstration hubs.

- Health: `http://127.0.0.1:8000/api/health`
- OpenAPI: `http://127.0.0.1:8000/openapi.json`
- Swagger: `http://127.0.0.1:8000/docs`

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to `http://127.0.0.1:8000`. `VITE_API_BASE_URL` can override the API base URL.

Scripts: `npm run dev`, `npm run build`, `npm run lint`, `npm run preview`.

### Optional local LLM

```powershell
ollama pull qwen2.5:1.5b
```

Ollama must be running locally. Standard deterministic investigations do not require it.

## API overview

All endpoints are registered under `/api`.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health/version |
| GET | `/hubs` | List hubs |
| POST | `/hubs/{hub_id}/telemetry` | Ingest and evaluate telemetry |
| GET | `/events` | Recent telemetry events |
| POST | `/simulation/scenario` | Generate synthetic scenario |
| GET | `/incidents` | List incidents |
| GET | `/incidents/{incident_id}` | Incident details |
| POST | `/incidents/{incident_id}/resolve` | Mark resolved and record history |
| POST | `/incidents/{incident_id}/investigate` | Standard investigation |
| POST | `/incidents/{incident_id}/ai-investigate` | AI-assisted investigation |
| GET | `/investigations/{investigation_id}` | Retrieve investigation |
| GET | `/investigations/{investigation_id}/graph` | Evidence relationship graph |
| GET | `/anomaly-events` | Filter anomaly/lifecycle history |
| POST | `/incidents/{incident_id}/approval-packages` | Generate approval package |
| GET | `/incidents/{incident_id}/approval-packages` | List incident packages |
| GET | `/approval-packages/{package_id}` | Retrieve package |
| POST | `/approval-packages/{package_id}/decisions` | Record review decision |
| GET | `/approval-packages/{package_id}/history` | Decision history |
| GET | `/approval-packages/{package_id}/export` | JSON/text export |

The running branch's `/openapi.json` is authoritative for exact schemas and validation.

## Data model summary

SQLAlchemy models: `Hub`, `TelemetryEvent`, `Incident`, `Investigation`, `EvidenceRecord`, `Hypothesis`, `InvestigationAuditRecord`, `AnomalyEventRecord`, `ApprovalPackage` and `ApprovalDecisionRecord`.

## Known limitations

1. Synthetic data only; no FedEx internal or production data connection.
2. Thresholds are illustrative and not official operating limits.
3. Only three operational hypotheses are configured.
4. Scores are heuristic, not calibrated probabilities.
5. Evidence relationships do not prove physical causation.
6. LLM output is supplementary; deterministic diagnosis is authoritative.
7. No automatic remediation is implemented.
8. Reviewer identity is not authenticated by this prototype.
9. SQLite is local prototype persistence, not a production high-availability design.
10. Frontend mock-data modules remain in this source snapshot; document final integration after QA.

## Team

- **Harish B. — Team Lead / Backend:** backend architecture, telemetry processing, anomaly detection, investigation services, approval workflow and documentation.
- **Nithya — Frontend / Integration and QA:** frontend development, API integration, interface validation and coordinated end-to-end testing.

Update if final submission role allocation differs.

## Source baseline

- Repository: `24f2005857/fedex-networkpulse-ai`
- Branch: `feature/level2-remediation-engine`
- Commit: `dc719d01e298bbf6c9aaec076199a488342417bf`
- Baseline date: 29 December 2026

This document describes that source snapshot. Refresh the commit reference and implementation claims after later integration changes.
