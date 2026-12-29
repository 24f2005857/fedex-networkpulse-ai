# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
# FedEx NetworkPulse AI

## SortFlow Sentinel

IITM FedEx SMART Center Hackathon - Level 2

An intelligent logistics monitoring, evidence-based
investigation and human-controlled remediation
recommendation prototype.

## Team

| Member | Role |
|---|---|
| Harish | Team Leader - Backend and AI Engineering |
| Nithya | Member 2 - Frontend, Approval Center and QA |

## Problem Statement

Operational disruptions in logistics hubs can affect
parcel scanning, processing throughput and parcel backlog.

NetworkPulse AI helps identify abnormal conditions,
investigate potential causes and prepare structured
recommendations for human review.

## Key Features

- Operational dashboard and logistics hub visualization.
- Synthetic telemetry ingestion.
- Threshold-based anomaly detection.
- Incident management and anomaly history.
- Standard and hybrid AI investigation.
- Deterministic hypothesis scoring.
- Supplementary Ollama explanation.
- Investigation audit trail.
- Evidence relationship graph.
- Remediation recommendations.
- Risk and impact assessment.
- Validation and rollback plans.
- Mandatory human approval.
- JSON and human-readable text exports.
- Responsive frontend.

## Level 2 Workflow

Synthetic Telemetry
-> Anomaly Detection
-> Incident Creation or Update
-> Evidence Collection
-> Hypothesis Scoring
-> Investigation
-> Remediation Recommendation
-> Human Approval Decision

The workflow stops at the recorded human decision.
Remediation execution is disabled.

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Recharts
- Lucide React
- CSS

### Backend

- Python
- FastAPI
- SQLAlchemy
- SQLite
- LangGraph
- Ollama
- Qwen2.5 1.5B

## Running the Application

### Backend

Install the backend dependencies in a Python virtual
environment according to the backend requirements.

From the backend directory:

```bash
python -m uvicorn app.main:app --reload --port 8000
```

Backend API:
http://127.0.0.1:8000

API documentation:
http://127.0.0.1:8000/docs

### Frontend

From the frontend directory:

```bash
npm install
npm run dev
```

Application:
http://localhost:5173

### Local AI Model

Ollama is used for supplementary AI explanations.

```bash
ollama pull qwen2.5:1.5b
```

Ensure the Ollama service is running before performing
an AI-assisted investigation.

## Application Screenshots

### Operational Dashboard

![Dashboard](frontend/docs/screenshots/level2-final/01-dashboard.png)

### Incident Management

![Incidents](frontend/docs/screenshots/level2-final/03-incident-details.png)

### AI Investigation

![Investigation](frontend/docs/screenshots/level2-final/04-ai-investigation.png)

### Approval Center

![Approval Center](frontend/docs/screenshots/level2-final/07-approval-center.png)

## Testing

Latest validation as of 29 December 2026:

- Backend: 37 of 38 automated tests passed.
- One backend error-message assertion requires review.
- Frontend lint: 0 warnings and 0 errors.
- Production build: successful.
- Approval decisions, history and exports verified.
- Unsafe package flags detected: 0.

See the complete
[Level 2 QA Report](frontend/docs/LEVEL2_QA.md).

## Safety and Limitations

- Uses synthetic logistics data.
- Not connected to FedEx internal infrastructure.
- Hypothesis scores are heuristic evidence scores.
- Physical root causation is not confirmed.
- Supplementary LLM output requires factual review.
- Reviewer identity is not authenticated in this prototype.
- Human approval is mandatory.
- Approval does not execute remediation.

## Conclusion

NetworkPulse AI supports informed operational decisions
through explainable investigation, structured
recommendations and human oversight.

**AI recommends. Evidence supports. Humans decide.**