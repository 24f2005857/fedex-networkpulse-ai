@'
# FedEx NetworkPulse AI

## SortFlow Sentinel

IITM FedEx SMART Center Hackathon - Level 2

An intelligent logistics monitoring, evidence-based investigation and human-controlled remediation recommendation prototype.

## Team

| Member | Role |
|---|---|
| Harish | Team Leader - Backend and AI Engineering |
| Nithya | Member 2 - Frontend, Approval Center and QA |

## Key Features

- Operational dashboard and telemetry ingestion
- Anomaly detection and incident management
- Anomaly event history
- Standard and hybrid AI investigation
- Evidence-based hypothesis scoring
- Investigation audit trail
- Evidence relationship graph
- Remediation recommendations
- Risk and impact assessment
- Validation and rollback plans
- Human approval workflow
- Approval history and JSON/text exports
- Responsive frontend

## Level 2 Workflow

Telemetry -> Anomaly Detection -> Incident Management -> Investigation -> Evidence and Hypotheses -> Remediation Recommendation -> Human Approval

The system stops at the recorded human decision. Remediation execution is disabled.

## Technology Stack

Frontend: React, TypeScript, Vite, Recharts, Lucide React.

Backend: Python, FastAPI, SQLAlchemy, SQLite, LangGraph, Ollama and Qwen2.5 1.5B.

## Running the Application

### Backend

Install the backend dependencies in a Python virtual environment.

From the backend directory:

    python -m uvicorn app.main:app --reload --port 8000

API documentation: http://127.0.0.1:8000/docs

### Frontend

From the frontend directory:

    npm install
    npm run dev

Application: http://localhost:5173

### Local AI

    ollama pull qwen2.5:1.5b

Ensure Ollama is running before using AI-assisted investigation.

## Application Screenshots

### Dashboard

![Dashboard](frontend/docs/screenshots/level2-final/01-dashboard.png)

### Incident Management

![Incidents](frontend/docs/screenshots/level2-final/03-incident-details.png)

### AI Investigation

![Investigation](frontend/docs/screenshots/level2-final/04-ai-investigation.png)

### Approval Center

![Approval Center](frontend/docs/screenshots/level2-final/07-approval-center.png)

## Testing and Documentation

See the [Level 2 QA Report](frontend/docs/LEVEL2_QA.md) for regression testing results, integration testing, safety checks and screenshot evidence.

## Safety and Limitations

- Uses synthetic logistics data only.
- Not connected to FedEx internal systems.
- Hypothesis scores are heuristic, not calibrated probabilities.
- Physical root causation is not confirmed.
- Supplementary LLM explanations require factual review.
- Reviewer identity is not authenticated in this prototype.
- Human approval is mandatory.
- Remediation execution is disabled.

## Conclusion

NetworkPulse AI enables evidence-based operational investigation and structured human decision-making.

**AI recommends. Evidence supports. Humans decide.**
'@ | Set-Content -Path README.md -Encoding UTF8