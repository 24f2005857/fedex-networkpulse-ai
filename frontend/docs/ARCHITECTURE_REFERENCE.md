# NetworkPulse AI – System Architecture and Workflow Reference

**Prepared by:** Nithya
**Date:** 24 December 2026
**Validated commit:** a596e16
**Branch:** feature/final-integration-qa

## 1. Project Overview

NetworkPulse AI is a synthetic logistics network monitoring,
anomaly detection and evidence-based incident investigation
prototype.

The application monitors simulated hub telemetry, identifies
operational anomalies, performs standard and AI-assisted
investigations, and visualizes relationships between telemetry
measurements and possible contributing causes.

The application is not connected to FedEx internal systems
or real production logistics data.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS |
| Charts | Recharts |
| Icons | Lucide React |
| Graph visualization | Custom SVG |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | SQLite |
| AI workflow | LangGraph |
| Local LLM runtime | Ollama |
| LLM model | qwen2.5:1.5b |
| Communication | REST APIs and JSON |
| Backend testing | pytest |
| Frontend linting | Oxlint |
| Version control | Git and GitHub |

## 3. System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]

    B --> C[Overview Page]
    B --> D[Incidents Page]
    B --> E[Investigations Page]
    E --> F[Evidence Relationship Graph]

    C --> G[Frontend API Service]
    D --> G
    E --> G
    F --> G

    G --> H[FastAPI Backend]

    H --> I[Telemetry Simulation]
    I --> J[Anomaly Detection]

    H --> K[Standard Investigation Service]
    H --> L[LangGraph AI Investigation]

    K --> M[Hypothesis Scoring Service]
    L --> M
    L --> N[Ollama LLM Service]

    H --> O[Causal Evidence Graph Service]

    H --> P[SQLAlchemy ORM]
    P --> Q[(SQLite Database)]
```

The frontend communicates with FastAPI through HTTP requests.
The backend manages telemetry generation, anomaly detection,
investigation execution, evidence scoring and graph generation.

SQLAlchemy provides database access and SQLite stores
application records locally.

Ollama generates AI-assisted diagnosis explanations.
Deterministic hypothesis scoring remains authoritative.

## 4. Frontend Architecture

All frontend source files are located in frontend/src/.

### App.tsx

The application root manages:

- Sidebar navigation.
- Current page state.
- Investigation report state.
- Browser localStorage persistence.
- Investigation report restoration.
- Request and navigation locking.
- Manual report refresh.
- Loading and restoration error states.
- Lazy loading through React.lazy and Suspense.
- Investigation graph integration.

### Overview.tsx

Displays the operational dashboard using backend data.

Responsibilities:

- Retrieve hubs, telemetry events and incidents.
- Select the latest telemetry event for each known hub.
- Calculate dashboard metrics.
- Display hub cards.
- Display network visualization.
- Display telemetry charts.
- Display recent telemetry events.
- Display recently detected incidents.
- Refresh dashboard after simulation.

Dashboard calculations:

- Scan success: arithmetic average of latest hub readings.
- Throughput: sum of latest hub processing rates.
- Backlog: sum of latest hub backlog values.
- Incidents: total returned incident records.

Dashboard data updates through initial requests, manual refresh
and simulation completion. Continuous WebSocket streaming
is not implemented.

### Incidents.tsx

Responsibilities:

- Retrieve incident records.
- Display incident summary cards.
- Search incidents.
- Filter incidents by severity.
- Display incident details.
- Trigger standard investigations.
- Trigger AI investigations.
- Handle investigation loading and errors.
- Navigate to the investigation report after success.

### Investigations.tsx

Responsibilities:

- Display investigation metadata.
- Display investigation method and status.
- Display evidence timeline.
- Distinguish source telemetry from historical baselines.
- Compare hypotheses and evidence scores.
- Identify the primary supported hypothesis.
- Display the backend diagnosis.
- Communicate investigation limitations.

### InvestigationGraph.tsx

Responsibilities:

- Retrieve the graph for the selected investigation ID.
- Display telemetry event nodes.
- Display incident nodes.
- Display telemetry metric nodes.
- Display hypothesis nodes.
- Draw evidence relationship edges.
- Highlight threshold breaches.
- Display supported hypothesis status.
- Display graph summary counts.
- Handle graph loading, errors and retry.
- Provide a scrollable SVG visualization.

Confirmed associations and unconfirmed evidence relationships
are represented differently.

The graph does not establish confirmed physical causation.

### Other Frontend Components

| Component | Responsibility |
|---|---|
| Sidebar.tsx | Page navigation |
| DashBoardHeader.tsx | Dashboard header and connection status |
| MetricCard.tsx | Operational metric display |
| HubCard.tsx | Hub information display |
| IncidentCard.tsx | Incident summary |
| EventTimeline.tsx | Telemetry event timeline |
| TelemetryChart.tsx | Telemetry chart visualization |
| NetworkGraph.tsx | Logistics hub visualization |
| SimulationControls.tsx | Synthetic scenario controls |
| AgentActivity.tsx | Investigation workflow status presentation |
| StatusBadge.tsx | Hub and operational status indicators |

AgentActivity presents workflow status information.
It is not a stream of live LangGraph execution logs.

## 5. Frontend API Communication

File: frontend/src/services/api.ts

The API service provides:

- TypeScript interfaces.
- Native fetch-based HTTP requests.
- Response parsing and validation.
- HTTP error handling.
- Investigation and graph response validation.

The API base URL can be configured through VITE_API_BASE_URL.

During development, vite.config.ts proxies /api requests
to http://127.0.0.1:8000.

The Vite development proxy does not automatically provide
a production deployment proxy.

## 6. Backend Architecture

Backend source files are located in backend/app/.

### main.py

Responsibilities:

- Initialize the FastAPI application.
- Register API routers.
- Create database tables.
- Apply supported SQLite schema updates.
- Seed initial logistics hubs.
- Provide the health endpoint.

The health endpoint reports application status and version.
It does not independently validate database or Ollama availability.

### database.py

Responsibilities:

- Configure the SQLAlchemy engine.
- Configure database sessions.
- Define the declarative model base.
- Provide request-scoped database sessions.
- Perform supported SQLite schema migration.

Database file: networkpulse.db

### Backend Routes

| Route file | Responsibility |
|---|---|
| hubs.py | Hub retrieval |
| events.py | Telemetry event retrieval |
| incidents.py | Incident retrieval |
| simulation.py | Synthetic scenario execution |
| investigations.py | Investigation execution and retrieval |

### Backend Services

| Service | Responsibility |
|---|---|
| seed.py | Seed initial logistics hubs |
| telemetry.py | Generate synthetic telemetry |
| anomaly_detection.py | Detect anomalies and maintain incidents |
| investigation.py | Collect evidence and create investigations |
| hypothesis_scoring.py | Deterministic evidence scoring |
| llm_service.py | Generate diagnosis explanations using Ollama |
| causal_graph.py | Generate evidence relationship graph |

### AI Agent Workflow

File: backend/app/agents/investigation_graph.py

The AI investigation uses a compiled LangGraph StateGraph
with three sequential processing nodes:

1. evidence_agent
2. hypothesis_agent
3. diagnosis_agent

```mermaid
flowchart LR
    A[START] --> B[Evidence Agent]
    B --> C[Hypothesis Agent]
    C --> D[Diagnosis Agent]
    D --> E[END]
```

The evidence agent extracts structured telemetry evidence.

The hypothesis agent evaluates hypotheses using the shared
deterministic scoring engine.

The diagnosis agent sends evidence, evaluated hypotheses
and the selected primary hypothesis to Ollama.

The LLM generates explanatory text. It does not determine
the authoritative numerical hypothesis scores.

## 7. Database Models

The database contains six application model tables.

| Table | Purpose |
|---|---|
| hubs | Logistics hub information |
| telemetry_events | Recorded telemetry measurements |
| incidents | Detected operational anomalies |
| investigations | Saved investigation reports |
| evidence_records | Evidence associated with investigations |
| hypotheses | Evaluated hypotheses and scores |

### Database Relationships

```mermaid
erDiagram
    HUBS ||--o{ TELEMETRY_EVENTS : records
    HUBS ||--o{ INCIDENTS : experiences
    INCIDENTS ||--o{ INVESTIGATIONS : has
    INVESTIGATIONS ||--o{ EVIDENCE_RECORDS : contains
    INVESTIGATIONS ||--o{ HYPOTHESES : evaluates
    TELEMETRY_EVENTS o|--o{ INCIDENTS : latest_event
    TELEMETRY_EVENTS o|--o{ INVESTIGATIONS : source_event
    TELEMETRY_EVENTS o|--o{ EVIDENCE_RECORDS : supports
```

Key database details:

- Each telemetry event belongs to a hub.
- Each incident belongs to a hub.
- An incident may reference its latest telemetry event.
- Multiple investigations may reference one incident.
- Each investigation may reference its source telemetry event.
- Each investigation has evidence records and hypotheses.
- Historical baseline evidence may have a null event ID.
- Investigation history is preserved.
- The causal graph is generated from stored records on request.

There is no separate graph database or graph persistence table.

## 8. Hypothesis Scoring Logic

File: backend/app/services/hypothesis_scoring.py

The shared scoring service evaluates three hypotheses:

1. Scanning system degradation.
2. Processing capacity constraint.
3. Parcel backlog congestion.

### Thresholds

| Metric | Abnormal condition |
|---|---|
| Scan success rate | Below 90% |
| Processing rate | Below 800 parcels/hour |
| Backlog | Above 300 parcels |

### Evidence Score Calculation

Evidence score =
0.70 × primary indicator severity
+ 0.15 × first supporting indicator severity
+ 0.15 × second supporting indicator severity

Severity is normalized using metric-specific deviation ranges
and bounded to the interval 0–1.

Normalized deviation ranges:

- Scan success rate: 30 percentage points.
- Processing rate: 800 parcels/hour.
- Backlog: 900 parcels.

A hypothesis is supported when its primary indicator
breaches the configured threshold.

Results are ranked by supported status followed by
descending evidence score within each status group.

The primary hypothesis is the highest-ranked supported
hypothesis.

If no hypothesis is supported, the overall investigation
score is zero and the standard diagnosis is inconclusive.

Evidence scores are engineering heuristics, not calibrated
statistical probabilities.

## 9. End-to-End Workflow A: Incident Detection

```mermaid
flowchart TD
    A[User selects simulation scenario]
    A --> B[POST simulation scenario API]
    B --> C[Generate synthetic telemetry]
    C --> D[Anomaly detection]
    D --> E{All three thresholds breached?}
    E -->|Yes| F[Create or update incident]
    E -->|No| G[Store normal telemetry]
    F --> H[Commit database changes]
    G --> H
    H --> I[Refresh frontend dashboard]
    I --> J[Display incidents and telemetry]
```

Implementation steps:

1. User selects a scenario in SimulationControls.tsx.
2. The frontend calls runSimulation().
3. FastAPI receives POST /api/simulation/scenario.
4. telemetry.py generates telemetry for available hubs.
5. anomaly_detection.py evaluates each event.
6. An incident is created or an existing unresolved incident
   is updated when the anomaly conditions are met.
7. Telemetry and incident records are committed.
8. The frontend refreshes dashboard data.
9. Incidents become available on the Incidents page.

The implemented scenarios are:

- normal
- scanning_failure

The scanning failure scenario changes all three telemetry
metrics for hub BLR01.

Isolated scanning, processing and backlog failures can be
evaluated by the hypothesis scoring service but are not
separate simulation API scenarios.

## 10. End-to-End Workflow B: Standard Investigation

```mermaid
flowchart TD
    A[Select incident] --> B[Run Standard Investigation]
    B --> C[Standard investigation API]
    C --> D[Retrieve source telemetry]
    D --> E[Collect evidence and available baselines]
    E --> F[Evaluate hypotheses]
    F --> G[Generate deterministic diagnosis]
    G --> H[Persist investigation records]
    H --> I[Return investigation report]
    I --> J[Display report and graph]
```

Implementation steps:

1. User selects an incident in Incidents.tsx.
2. The frontend calls runInvestigation().
3. Backend receives POST /api/incidents/{id}/investigate.
4. The incident is retrieved from the database.
5. investigation.py retrieves the incident's linked telemetry
   event, or latest hub telemetry as a fallback.
6. Historical non-anomaly telemetry is retrieved where available.
7. Evidence records are constructed.
8. hypothesis_scoring.py evaluates the telemetry.
9. The highest-supported hypothesis is selected.
10. A deterministic diagnosis is generated.
11. Investigation, evidence and hypotheses are persisted.
12. The report is returned to the frontend.
13. App.tsx stores the investigation ID in localStorage.
14. Investigations.tsx displays the report.
15. InvestigationGraph.tsx retrieves the graph.

Historical baselines are additional report context.
The current scoring formula uses source telemetry measurements.

## 11. End-to-End Workflow C: AI Investigation

```mermaid
flowchart TD
    A[Select incident] --> B[Run AI Investigation]
    B --> C[AI investigation API]
    C --> D[Prepare investigation and evidence]
    D --> E[Retrieve source telemetry]
    E --> F[LangGraph Evidence Agent]
    F --> G[Hypothesis Agent]
    G --> H[Diagnosis Agent]
    H --> I[Ollama qwen2.5:1.5b]
    I --> J[Generated diagnosis]
    J --> K[Update and commit investigation]
    K --> L[Display AI report and graph]
```

Implementation steps:

1. User selects Run AI Investigation.
2. The frontend calls runAIInvestigation().
3. Backend receives POST /api/incidents/{id}/ai-investigate.
4. The standard investigation service prepares records
   using method ai and commit=False.
5. The backend retrieves the linked source telemetry.
6. LangGraph extracts structured evidence.
7. The shared scoring engine evaluates hypotheses.
8. The diagnosis agent identifies the primary supported
   hypothesis and calls the LLM service.
9. Ollama generates a textual diagnosis.
10. The backend updates the investigation diagnosis and
    hypothesis records.
11. The transaction is committed after success.
12. The report is returned to the frontend.
13. The frontend displays the report and graph.

Ollama endpoint: http://localhost:11434/api/generate

Model: qwen2.5:1.5b

The Ollama request uses a 90-second timeout and low
temperature of 0.1.

The LLM receives source telemetry evidence and evaluated
hypotheses. Historical baseline records are retained in
the report but are not supplied to the current LLM workflow.

If the AI service fails, the backend rolls back the
transaction and returns an appropriate error.

## 12. End-to-End Workflow D: Causal Evidence Graph

```mermaid
flowchart TD
    A[Investigation ID] --> B[GET investigation graph API]
    B --> C[Retrieve investigation]
    C --> D[Retrieve linked telemetry and hypotheses]
    D --> E[Build graph nodes]
    D --> F[Build relationship edges]
    E --> G[Graph response]
    F --> G
    G --> H[Frontend SVG visualization]
```

Implementation steps:

1. InvestigationGraph.tsx receives the investigation ID.
2. getInvestigationGraph() sends the graph API request.
3. FastAPI retrieves the investigation.
4. Its source telemetry event and stored hypotheses are read.
5. causal_graph.py builds graph nodes and edges.
6. The graph response includes summary counts,
   investigation ID and investigation method.
7. The frontend validates the response.
8. The graph is displayed through SVG.

Graph node types:

- telemetry_event
- incident
- telemetry_metric
- hypothesis

Relationship types:

- associated_with
- contains_measurement
- primary_indicator
- supporting_indicator

Observed associations and measurements use confirmed edges.

Hypothesis indicator relationships use unconfirmed edges.

The graph provides an evidence relationship visualization.
It does not establish a confirmed physical root cause.

Validated standard investigation #13 and AI investigation #14
each returned eight nodes and thirteen relationships.

## 13. End-to-End Workflow E: Investigation Restoration

```mermaid
flowchart TD
    A[Browser refresh]
    A --> B[Read localStorage]
    B --> C[Restore saved page]
    B --> D[Validate saved investigation ID]
    D --> E[GET investigation report]
    E --> F{Request successful?}
    F -->|Yes| G[Restore report state]
    F -->|No| H[Show restoration error]
    G --> I[Open or display Investigations page]
    I --> J[Load investigation graph]
    J --> K[Display evidence graph]
```

Local storage keys:

- networkpulse_last_page
- networkpulse_last_investigation_id

The application stores the report ID and current page.
It retrieves the full report from the backend after refresh.

The report itself and graph are not permanently stored
in browser localStorage.

App.tsx uses request version checks to prevent older
restoration requests from replacing newer reports.

InvestigationGraph.tsx loads the graph when mounted
or when its investigation ID changes.

## 14. API Endpoint Reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | / | Backend root message |
| GET | /api/health | Application health information |
| GET | /api/hubs | Retrieve hubs |
| GET | /api/events | Retrieve telemetry events |
| GET | /api/incidents | Retrieve incidents |
| GET | /api/incidents/{id} | Retrieve incident details |
| POST | /api/simulation/scenario | Execute synthetic scenario |
| POST | /api/incidents/{id}/investigate | Standard investigation |
| POST | /api/incidents/{id}/ai-investigate | AI investigation |
| GET | /api/investigations/{id} | Retrieve saved investigation |
| GET | /api/investigations/{id}/graph | Retrieve evidence graph |

FastAPI interactive API documentation is available
at http://127.0.0.1:8000/docs during local development.

## 15. Error Handling and Data Validation

### Backend

- FastAPI validates request parameters.
- Pydantic schemas validate supported simulation scenarios
  and defined response structures.
- Unknown incident or investigation IDs return HTTP 404.
- Invalid investigation input can return HTTP 422.
- Missing investigation source telemetry returns HTTP 422
  for the graph endpoint.
- AI service RuntimeError is handled as HTTP 503.
- AI investigation failures trigger transaction rollback.
- Hypothesis scoring validates required fields,
  numeric values, finite values and allowed ranges.

### Frontend

- Non-success HTTP responses are handled as errors.
- Investigation response fields are validated.
- Evidence and hypothesis collections are checked as arrays.
- Graph node and edge fields receive basic validation.
- Returned report and graph IDs are checked.
- Loading and error messages are displayed.
- Graph retry and report refresh are available.
- Navigation is restricted during designated operations.
- Failed report refresh can preserve the previous report.
- Local storage access failures are handled.

Nested response validation and complete graph integrity
validation remain areas for possible improvement.

## 16. Implementation Discrepancies and Limitations

| Area | Actual implementation |
|---|---|
| Real logistics data | Synthetic data only |
| Real-time monitoring | REST-based refresh, not WebSocket streaming |
| Investigation intelligence | Three predefined telemetry hypotheses |
| AI agents | Three sequential LangGraph processing nodes |
| AI scoring | Shared deterministic scoring engine |
| Physical root cause | Not confirmed |
| Evidence graph | Generated on demand |
| Historical baselines | Report context, not direct scoring inputs |
| Incident detection | All three thresholds must be breached |
| Automatic incident resolution | Not implemented |
| Simulation scenarios | Normal and scanning_failure only |
| Shipment and transport analysis | No separate shipment or transport models |
| Agent activity | Workflow status presentation, not live agent logs |
| Backend deployment | Local prototype |

## 17. Known Risks and Recommendations

1. AI diagnosis factual consistency

   Investigation #14 contained incorrect language describing
   640 parcels/hour as above the processing warning threshold
   of 800 parcels/hour.

   Structured scores and evidence remained correct.

   Recommend semantic validation or a deterministic fallback
   for inconsistent AI-generated explanations.

2. Duplicated metric definitions

   Metric thresholds and hypothesis relationships appear
   across multiple backend services.

   Recommend centralizing common definitions.

3. Graph accessibility

   Relationship labels primarily appear through hover titles.

   Recommend explicit accessible relationship descriptions
   for mobile and keyboard users.

4. Historical baseline selection

   Baselines are selected using non-anomaly telemetry without
   explicitly requiring a timestamp earlier than the source
   investigation event.

   Recommend chronological and metric-level baseline checks.

5. Graph response validation

   Recommend validating unique node IDs, edge references,
   summary consistency and supported relationship types.

6. Report and graph refresh

   Refreshing a report with the same investigation ID does not
   necessarily cause the graph component to fetch again.

   Recommend coordinated refresh behavior where required.

7. Documentation

   The existing docs/architecture.md and docs/api-contract.md
   were confirmed empty during the architecture review.

   This reference is intended to support the final
   team-maintained technical documentation.

## 18. Validation Results

| Validation | Result |
|---|---|
| Backend regression suite | 26 passed, 0 failed |
| Backend test duration | 1.99 seconds |
| Frontend lint | 0 warnings, 0 errors |
| Production build | Passed |
| Build duration | 2.73 seconds |
| Largest JavaScript chunk | 429.81 kB |
| Standard graph API validation | Passed |
| AI graph API validation | Passed |
| Invalid graph ID handling | Passed |
| Six scoring scenarios | Evaluated successfully |
| AI diagnosis factual consistency | Open issue |

Nine screenshot files have been captured and saved under
frontend/docs/screenshots/.

## 19. Conclusion

The NetworkPulse AI prototype integrates a React monitoring
dashboard with a FastAPI backend, SQLite persistence,
deterministic hypothesis scoring, a LangGraph investigation
workflow and local Ollama diagnosis generation.

Backend regression testing, frontend linting and the
production build passed.

The architecture supports synthetic incident detection,
standard investigation, AI-assisted investigation,
evidence relationship visualization and report restoration.

This reference describes the reviewed implementation rather
than proposed future functionality.

The identified AI diagnosis issue and remaining implementation
limitations should be reviewed before final project sign-off.