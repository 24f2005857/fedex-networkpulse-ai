# NetworkPulse AI - Level 2 QA Report

Prepared by: Nithya

## Completed Frontend Features

- Responsive Approval Center
- Investigation diagnosis and supporting evidence
- Remediation recommendations
- Risk and impact assessment
- Validation and rollback plans
- Human approval decision controls
- Mock approval history
- JSON package viewing and download
- Human-readable package viewing and download

## Frontend Validation

- Lint: 0 warnings and 0 errors
- Production build: Passed in 2.10 seconds
- Approval Center JavaScript bundle: 19.81 kB

## Mock Workflow Testing

Manual testing performed:

- Approve
- Reject
- Request Changes
- Required reviewer details and comments
- Decision confirmation and cancellation
- Responsive layouts
- Browser network verification

The frontend mock workflow records decisions in React
state only. It does not execute remediation.

## Current Limitations

- Approval data is synthetic mock data.
- Decisions are not persisted to the backend.
- Reviewer identities are not authenticated.
- Backend security enforcement is not yet validated.

## Pending Integration Tests

- Backend approval package retrieval
- Persistent human approval decisions
- Approval history retrieval
- Backend-generated JSON package
- API loading, empty and error states
- Backend enforcement of read-only AI behavior
- Complete end-to-end demonstration

## Git References

Approval Center UI:
- Branch: feature/approval-center-ui
- Commit: e8e1c98

Approval package exports:
- Branch: feature/approval-package-export
- Commit: 1a3a9f6

## Status

Frontend mock implementation is complete.
Final integration is pending the backend approval API.
## Final Level 2 Integration Results

### Implementation

The Approval Center has been integrated with the
Level 2 backend using the confirmed /api endpoints.

Implemented functionality:

- Backend approval package generation and retrieval.
- Incident-specific approval package listing.
- Persistent human approval decisions.
- Backend approval history retrieval.
- Backend-generated JSON and text exports.
- Response validation and safety flag enforcement.
- Loading, empty and error state handling.
- Explicit Backend Mode and Mock Mode.

### Automated Validation

| Test | Result |
|---|---|
| Backend pytest | 32 passed, 0 failed |
| Backend test duration | 1.89 seconds |
| Frontend lint | 0 warnings, 0 errors |
| Production build | Passed |
| Build duration | 1.93 seconds |
| Approval Center chunk | 31.51 kB |
| Largest JavaScript chunk | 429.85 kB |

### Backend Test Breakdown

- Approval API: 4 passed.
- Causal graph: 6 passed.
- Causal graph API: 2 passed.
- Hypothesis scoring: 8 passed.
- Investigation diagnosis: 2 passed.
- Investigation pipeline: 10 passed.

### Manual Integration Validation

The frontend reviewer reported successful package
generation, approval, rejection, request-changes
workflow, persistent history and backend exports.

Before/after comparison results:

- Telemetry records unchanged: True.
- Incident records unchanged: True.

The safety comparison is limited to the tested
operation and retrieved records.

### Safety Design

- AI remains read-only with respect to operational systems.
- Human approval is mandatory.
- Remediation execution is disabled.
- Decisions are recorded without operational changes.
- Malformed approval packages are rejected.
- Approved and rejected packages cannot be changed.
- Backend failures do not silently become mock approvals.

### Limitations

- Synthetic logistics data only.
- No connection to FedEx internal systems.
- Reviewer identity is self-reported, not authenticated.
- Hypothesis scores are heuristic evidence scores.
- Physical root causation is not confirmed.
- Automated test success does not establish complete
  security or factual correctness in every scenario.

### Final Assessment

Backend regression testing, frontend lint and the
production build passed.

The integrated prototype is ready for final team
review and demonstration, subject to completion of
the remaining manual regression checks.