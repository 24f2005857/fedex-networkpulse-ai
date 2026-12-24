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
| Preliminary backend regression tests | Passed - 10/10 in 0.72s |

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

# NetworkPulse AI – Day 7 Final QA Report

**Date:** 24 December 2026
**Prepared by:** Nithya
**Branch:** `feature/final-integration-qa`
**Validated commit:** `a596e16`

## 1. Regression Testing

| Test | Result |
|---|---|
| Backend pytest | 26 passed, 0 failed |
| Frontend lint | 0 warnings, 0 errors |
| TypeScript compilation | Passed |
| Vite production build | Passed |
| Bundle size optimization | Passed |

Backend execution time: 1.99 seconds. Production build time: 2.73 seconds. The largest JavaScript chunk is 429.81 kB, below the 500 kB warning threshold.

## 2. Functional Validation

| Test | Result |
|---|---|
| Normal telemetry simulation | Passed |
| Scanning failure incident creation | Passed |
| Duplicate incident prevention | Passed |
| Investigation history preservation | Passed |
| Standard investigation | Passed |
| AI investigation report generation | Passed |
| Evidence and hypothesis persistence | Passed |
| Invalid investigation graph ID | Passed – HTTP 404 |
| AI service failure transaction rollback | Passed – automated test |
| Standard evidence graph API | Passed |
| AI evidence graph API | Passed |
| Graph threshold breach indicators | Passed |
| Graph causation disclaimer | Passed |
| Responsive testing and screenshots | Completed manually; screenshot review pending |

## 3. Hypothesis Scoring Validation

All six manually evaluated scoring scenarios returned consistent results.

| Scenario | Primary supported hypothesis | Score |
|---|---|---:|
| Normal telemetry | None | 0.0000 |
| Isolated scanning failure | Scanning system degradation | 0.4200 |
| Isolated processing failure | Processing capacity constraint | 0.1750 |
| Combined scanning and processing failure | Scanning system degradation | 0.4407 |
| Isolated backlog congestion | Parcel backlog congestion | 0.0933 |
| Three-metric degradation | Scanning system degradation | 0.4607 |

Scores are heuristic evidence scores, not calibrated probabilities. Isolated scenarios were validated through the scoring service, rather than through separate simulation API scenarios.

## 4. Evidence Relationship Graph

Standard investigation #13 and AI investigation #14 returned consistent graph information:

- 8 nodes
- 13 relationships
- 3 supported hypotheses
- 3 breached telemetry thresholds
- Confirmed physical causation: false

The graph scores matched the corresponding stored investigation reports.

## 5. Confirmed Issue

### QA-001: AI-generated diagnosis inconsistency

**Priority:** High

**Affected file:** `backend/app/services/llm_service.py`

**Reproduction:**

1. Run the scanning failure simulation.
2. Select the Bengaluru incident.
3. Run an AI investigation.
4. Compare the generated diagnosis with the observed telemetry.

**Actual result:** Investigation #14 described the processing rate of 640 parcels/hour as high and above its warning threshold.

**Expected result:** The diagnosis should correctly identify 640 parcels/hour as below the threshold of 800 parcels/hour.

The deterministic hypothesis scores and graph data remained correct.

**Recommendation:** Introduce semantic validation or a deterministic fallback for inconsistent LLM-generated explanations.

**Status:** Open. No unauthorized backend changes made.

## 6. Additional Observations and Recommendations

- Graph relationship labels are primarily available through hover tooltips, which may limit mobile accessibility.
- Graph and scoring services contain duplicated metric and hypothesis definitions.
- Anomaly detection currently requires all three thresholds to be breached, while the scoring engine can evaluate isolated failures.
- Historical baseline selection does not explicitly require timestamps earlier than the source event.
- Normal telemetry does not automatically resolve existing incidents.
- Dashboard data is refreshed through REST requests rather than continuous WebSocket streaming.
- AI-generated explanations require stronger factual consistency validation.
- `docs/architecture.md` and `docs/api-contract.md` are currently empty.

These observations represent implementation limitations and maintainability recommendations, not all confirmed functional failures.

## 7. Final Assessment

All 26 automated backend tests, frontend lint checks and production build checks passed.

The standard and AI investigation APIs and causal evidence graph integration are functioning with synthetic telemetry.

The prototype is suitable for final demonstration subject to team review of the identified AI diagnosis inconsistency and completion of any remaining manual QA evidence checks.

NetworkPulse AI is a local synthetic logistics prototype and is not connected to FedEx internal systems.
