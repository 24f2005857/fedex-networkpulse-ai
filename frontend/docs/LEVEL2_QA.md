# NetworkPulse AI - Level 2 Final Integration and QA Report

Date: 29 December 2026
Prepared by: Nithya (Member 2)
Team Leader: Harish
Branch: feature/approval-api-integration
Integration commit: 0fb43c0
Backend commit: fcf2677

## 1. Project Overview

FedEx NetworkPulse AI is a synthetic logistics monitoring,
incident investigation and remediation recommendation prototype
developed for the IITM FedEx SMART Center Hackathon.

The system is not connected to actual FedEx infrastructure.

## 2. Completed Frontend Features

- Operational dashboard and telemetry visualization.
- Synthetic telemetry input.
- Anomaly event history.
- Incident management and lifecycle controls.
- Standard and AI-assisted investigation reports.
- Deterministic diagnosis and supplementary LLM explanation.
- Investigation audit timeline.
- Evidence relationship graph.
- Responsive Approval Center.
- Remediation recommendation display.
- Risk and impact assessment.
- Validation and rollback plans.
- Human approval decision recording.
- Persistent approval history.
- JSON and human-readable text exports.
- Explicit backend and mock modes.
- Loading, empty and error state handling.

## 3. Integration Testing

| Feature | Result |
|---|---|
| Backend startup | Passed |
| Backend health endpoint | Passed |
| OpenAPI endpoints | Verified |
| Synthetic scenario generation | Passed |
| Existing incident update | Passed |
| Anomaly event history | Passed |
| Standard investigation | Passed |
| Standard investigation audit | 6 records |
| AI investigation | Passed |
| AI investigation audit | 8 records |
| Ollama execution | Successful |
| Deterministic diagnosis | Verified |
| Approval package generation | Passed |
| Approve decision | Passed |
| Reject decision | Passed |
| Request Changes decision | Passed |
| Approval history | Passed |
| JSON export | Passed |
| Text export | Passed |
| Approval package safety flags | Passed |

The latest API integration tests used actual backend responses
and synthetic operational data.

## 4. Automated Testing

| Validation | Result |
|---|---|
| Backend pytest | 37 passed, 1 failed |
| Backend test duration | 24.75 seconds |
| Backend pass rate | 97.37% |
| Frontend lint | 0 warnings, 0 errors |
| Frontend files checked | 30 |
| Production build | Passed |
| Build duration | 9.14 seconds |
| Approval Center JavaScript chunk | 31.51 kB |
| Largest JavaScript chunk | 435.95 kB |

An earlier integrated baseline passed all 32 backend tests.
The latest expanded regression suite contains 38 tests.

## 5. Known Regression Test Issue

Test:
test_investigation_without_telemetry_raises_error

Location:
backend/tests/test_pipeline.py, line 331.

The test expects the error text "No telemetry events".

The updated backend raises:
"No anomalous telemetry events are available for this incident."

The expected ValueError is raised correctly, but the
message assertion fails.

This issue requires backend-owner review.

## 6. Demonstration Scenario

Affected hub: Bengaluru (BLR01)
Incident ID: 1
AI investigation ID: 21

| Metric | Observed | Warning threshold |
|---|---|---|
| Scan success rate | 72.4% | Below 90% |
| Processing rate | 640 parcels/hour | Below 800 |
| Parcel backlog | 420 parcels | Above 300 |

Primary supported hypothesis:
Scanning system degradation.

Heuristic evidence score: 0.4607.

Supplementary LLM: qwen2.5:1.5b.

The backend recommendation is to conduct a combined
operational failure review.

Risk classification: High.

Physical root causation is not confirmed.

## 7. Human Approval Safety

- Human approval is mandatory.
- AI does not execute operational remediation.
- Approval records contain reviewer, decision, comment
  and timestamp.
- Approved and rejected packages have final decisions.
- All inspected approval packages had execution disabled.
- Unsafe package flags detected: 0.
- Backend and mock modes are explicitly distinguished.

An earlier integration safety comparison confirmed that
retrieved telemetry and incident records remained unchanged
during the tested approval operation.

These checks do not constitute a complete security audit.

## 8. Limitations

- Synthetic operational data only.
- No connection to actual FedEx systems.
- Reviewer identity is self-reported, not authenticated.
- Evidence scores are not calibrated probabilities.
- Physical causation is not confirmed.
- LLM supplementary explanations may contain factual errors.
- Operational recommendations are not independently validated.
- No automated remediation is supported.

## 9. Screenshot Evidence

### Dashboard

![Dashboard](screenshots/level2-final/01-dashboard.png)

### Anomaly History

![Anomaly History](screenshots/level2-final/02-anomaly-history.png)

### Incident Details

![Incidents](screenshots/level2-final/03-incident-details.png)

### AI Investigation

![AI Investigation](screenshots/level2-final/04-ai-investigation.png)

### Investigation Audit

![Audit Trail](screenshots/level2-final/05-investigation-audit.png)

### Evidence Relationship Graph

![Evidence Graph](screenshots/level2-final/06-evidence-graph.png)

### Approval Center

![Approval Center](screenshots/level2-final/07-approval-center.png)

### Risk, Validation and Rollback

![Remediation Plan](screenshots/level2-final/08-risk-validation-rollback.png)

### Approval History

![Approval History](screenshots/level2-final/09-approval-history.png)

### Package Export

![Export](screenshots/level2-final/10-package-export.png)

### Mobile View

![Mobile View](screenshots/level2-final/11-mobile-view.png)

## 10. Final Assessment

The main Level 2 backend API workflow has been demonstrated
successfully using synthetic logistics data.

Frontend lint and production build passed.

Final submission remains subject to resolution of the
remaining backend regression assertion, team review and
completion of the final live demonstration.

AI recommends. Evidence supports. Humans decide.