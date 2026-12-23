# NetworkPulse AI - Frontend Quality Assurance

## Project Information

- Project: FedEx NetworkPulse AI
- Developer: Nithya - Member 2
- Responsibility: Frontend development and integration
- Branch: feature/final-integration-qa

## Technology Stack

- React
- TypeScript
- Vite
- Recharts
- Lucide React
- FastAPI REST API integration

## Frontend Features

- Network operations dashboard
- Hub operational status
- Telemetry visualization
- Network visualization
- Synthetic scenario controls
- Incident management
- Standard investigation
- AI investigation
- Agent activity view
- Evidence timeline
- Hypothesis comparison
- Final diagnosis report
- Investigation refresh and restoration
- Lazy loading and code splitting
- Responsive layouts

## Manual Testing Results

| Test | Status |
|---|---|
| Backend connectivity | Passed |
| Hub data retrieval | Passed |
| Normal simulation | Passed |
| Scanning failure simulation | Passed |
| Incident navigation | Passed |
| Standard investigation | Passed |
| AI investigation | Passed |
| Evidence timeline | Passed |
| Hypothesis comparison | Passed |
| Report restoration | Passed |
| Report refresh | Passed |
| Backend disconnection handling | Passed |
| Backend recovery | Passed |
| Report refresh failure handling | Passed |
| Ollama unavailable handling | Passed |
| Empty search results | Passed |
| Responsive layouts | Passed |
| Causal evidence graph | Pending integration |
| Updated hypothesis scoring | Pending integration |
| Inconclusive diagnosis verification | Pending |
| Final frontend lint | Pending |
| Final production build | Pending |
| Final backend regression tests | Pending |
| Preliminary frontend lint | Passed - 0 warnings and 0 errors |
| Preliminary production build | Passed - 1.88 seconds |

Manual results are based on local developer testing.

## Demo Workflow

1. Open the NetworkPulse dashboard.
2. Review hub status and operational metrics.
3. Execute the normal synthetic scenario.
4. Execute the scanning failure scenario.
5. Open Incident Management.
6. Select the detected incident.
7. Run Standard or AI Investigation.
8. Review investigation activity.
9. Review evidence and hypothesis scores.
10. Review the final diagnosis.
11. Demonstrate report refresh and restoration.

The causal evidence graph demonstration will be added
after integration and validation.

## Running the Frontend

From the frontend directory:

    npm ci
    npm run dev

## Frontend Validation

    npm run lint
    npm run build

## Important Limitations

- NetworkPulse AI is a synthetic logistics prototype.
- The application is not connected to FedEx internal systems.
- Hypotheses represent possible contributing causes.
- Evidence associations do not establish confirmed causation.
- Confidence scores are not calibrated probabilities.
- AI investigations require the local Ollama runtime.
- The current frontend does not expose live individual
  agent execution logs.
- No operational shipment rerouting controls are provided.

## Final Integration

Pending final graph integration, regression testing,
documentation review and pull request approval.