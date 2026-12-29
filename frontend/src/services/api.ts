
export interface Hub {
  id: number;
  hub_code: string;
  name: string;
  city: string;
  state: string;
  country: string;
  timezone: string;
  status: string;
  created_at: string;
}

export interface Incident {
  id: number;
  hub_code: string;
  title: string;
  summary: string;
  severity: string;
  status: string;
  detected_at: string;
  updated_at: string;
}

export interface TelemetryEvent {
  id: number;
  hub_id: number;
  scan_success_rate: number;
  processing_rate: number;
  backlog: number;
  timestamp: string;
  is_anomaly: boolean;
}

export type ScenarioName = "normal" | "scanning_failure";

export interface SimulationResponse {
  run_id: string;
  scenario_name: string;
  generated_events: number;
  incidents_created: number;
  message: string;
}

export interface EvidenceResponse {
  id: number;
  event_id: number | null;
  evidence_type: string;
  description: string;
  observed_value: string;
  created_at: string;
}

export interface HypothesisResponse {
  id: number;
  name: string;
  description: string;
  confidence: number;
  is_supported: boolean;
  rationale: string;
}

export interface InvestigationResponse {
  id: number;
  incident_id: number;
  telemetry_event_id: number | null;
  method: "standard" | "ai";
  status: string;
  diagnosis: string;
  confidence: number;
  created_at: string;
  evidence: EvidenceResponse[];
  hypotheses: HypothesisResponse[];
  llm_explanation?: string | null;
  diagnosis_source?: string;
  llm_status?: string;
  llm_model?: string | null;
  audit_trail?: InvestigationAuditRecord[];
}

export type InvestigationGraphNodeType =
  | "telemetry_event"
  | "incident"
  | "telemetry_metric"
  | "hypothesis";

export interface InvestigationGraphNode {
  id: string;
  type: InvestigationGraphNodeType;
  label: string;
  details?: string;
  value?: number;
  unit?: string;
  threshold?: number;
  breached?: boolean;
  supported?: boolean;
  evidence_score?: number;
  status?: "supported" | "not_supported";
}

export interface InvestigationGraphEdge {
  source: string;
  target: string;
  relationship:
    | "associated_with"
    | "contains_measurement"
    | "primary_indicator"
    | "supporting_indicator";
  confirmed: boolean;
  evidence_status?: "abnormal" | "within_threshold";
}

export interface InvestigationGraphSummary {
  node_count: number;
  edge_count: number;
  hypothesis_count: number;
  supported_hypotheses: number;
}

export interface InvestigationGraphResponse {
  graph_type: "telemetry_evidence_relationship_graph";
  causation_confirmed: boolean;
  nodes: InvestigationGraphNode[];
  edges: InvestigationGraphEdge[];
  summary: InvestigationGraphSummary;
  investigation_id: number;
  investigation_method: "standard" | "ai";
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "";

async function apiRequest(
  path: string,
  options?: RequestInit
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}${path}`, options);

  if (!response.ok) {
    let message = `API request failed (${response.status}): ${path}`;

    try {
      const errorData = await response.json();

      if (typeof errorData?.detail === "string") {
        message = `Request failed (${response.status}): ${errorData.detail}`;
      }
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  return response.json();
}

export async function getHubs(): Promise<Hub[]> {
  const data = await apiRequest("/api/hubs");

  if (!Array.isArray(data)) {
    throw new Error("Invalid hubs response from server.");
  }

  return data as Hub[];
}

export async function getEvents(): Promise<TelemetryEvent[]> {
  const data = await apiRequest("/api/events");

  if (!Array.isArray(data)) {
    throw new Error("Invalid telemetry response from server.");
  }

  return data as TelemetryEvent[];
}

export async function getIncidents(): Promise<Incident[]> {
  const data = await apiRequest("/api/incidents");

  if (!Array.isArray(data)) {
    throw new Error("Invalid incidents response from server.");
  }

  return data as Incident[];
}

export async function getIncident(
  incidentId: number
): Promise<Incident> {
  const data = await apiRequest(`/api/incidents/${incidentId}`);

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid incident response from server.");
  }

  return data as Incident;
}

export async function runSimulation(
  scenarioName: ScenarioName
): Promise<SimulationResponse> {
  const data = await apiRequest("/api/simulation/scenario", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      scenario_name: scenarioName,
    }),
  });

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid simulation response from server.");
  }

  return data as SimulationResponse;
}

function parseInvestigation(
  data: unknown
): InvestigationResponse {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid investigation response from server.");
  }

  const report = data as InvestigationResponse;

  if (
    typeof report.id !== "number" ||
    typeof report.incident_id !== "number" ||
    (typeof report.telemetry_event_id !== "number" &&
      report.telemetry_event_id !== null) ||
    (report.method !== "standard" && report.method !== "ai") ||
    typeof report.status !== "string" ||
    typeof report.diagnosis !== "string" ||
    typeof report.created_at !== "string" ||
    typeof report.confidence !== "number" ||
    !Number.isFinite(report.confidence) ||
    report.confidence < 0 ||
    report.confidence > 1 ||
    !Array.isArray(report.evidence) ||
    !Array.isArray(report.hypotheses)
  ) {
    throw new Error("Incomplete or invalid investigation report.");
    }if (
  (report.llm_explanation != null &&
    typeof report.llm_explanation !== "string") ||
  (report.diagnosis_source !== undefined &&
    typeof report.diagnosis_source !== "string") ||
  (report.llm_status !== undefined &&
    typeof report.llm_status !== "string") ||
  (report.llm_model != null &&
    typeof report.llm_model !== "string")
) {
  throw new Error(
    "Invalid hybrid investigation response."
  );
}

  if (report.audit_trail !== undefined) {
    if (
      !Array.isArray(report.audit_trail) ||
      !report.audit_trail.every(
        (item) =>
          item &&
          typeof item.id === "number" &&
          item.investigation_id === report.id &&
          typeof item.event_type === "string" &&
          typeof item.created_at === "string" &&
          item.details !== null &&
          typeof item.details === "object" &&
          !Array.isArray(item.details)
      )
    ) {
      throw new Error(
        "Invalid investigation audit records."
      );
    }
  }
  return report;
}

export async function runInvestigation(
  incidentId: number
): Promise<InvestigationResponse> {
  const data = await apiRequest(
    `/api/incidents/${incidentId}/investigate`,
    {
      method: "POST",
    }
  );

  return parseInvestigation(data);
}

export async function runAIInvestigation(
  incidentId: number
): Promise<InvestigationResponse> {
  const data = await apiRequest(
    `/api/incidents/${incidentId}/ai-investigate`,
    {
      method: "POST",
    }
  );

  return parseInvestigation(data);
}

export async function getInvestigation(
  investigationId: number
): Promise<InvestigationResponse> {
  const data = await apiRequest(
    `/api/investigations/${investigationId}`
  );

  return parseInvestigation(data);
}

function parseInvestigationGraph(
  data: unknown
): InvestigationGraphResponse {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid investigation graph response from server.");
  }

  const graph = data as InvestigationGraphResponse;

  if (
    graph.graph_type !== "telemetry_evidence_relationship_graph" ||
    typeof graph.causation_confirmed !== "boolean" ||
    !Array.isArray(graph.nodes) ||
    !Array.isArray(graph.edges) ||
    typeof graph.investigation_id !== "number" ||
    (graph.investigation_method !== "standard" &&
      graph.investigation_method !== "ai") ||
    !graph.summary ||
    typeof graph.summary.node_count !== "number" ||
    typeof graph.summary.edge_count !== "number" ||
    typeof graph.summary.hypothesis_count !== "number" ||
    typeof graph.summary.supported_hypotheses !== "number"
  ) {
    throw new Error("Incomplete or invalid investigation graph.");
  }

  const validNodeTypes: InvestigationGraphNodeType[] = [
    "telemetry_event",
    "incident",
    "telemetry_metric",
    "hypothesis",
  ];

  for (const node of graph.nodes) {
    if (
      typeof node.id !== "string" ||
      typeof node.label !== "string" ||
      !validNodeTypes.includes(node.type)
    ) {
      throw new Error("Invalid node in investigation graph.");
    }
  }

  for (const edge of graph.edges) {
    if (
      typeof edge.source !== "string" ||
      typeof edge.target !== "string" ||
      typeof edge.relationship !== "string" ||
      typeof edge.confirmed !== "boolean"
    ) {
      throw new Error("Invalid edge in investigation graph.");
    }
  }

  return graph;
}

export async function getInvestigationGraph(
  investigationId: number
): Promise<InvestigationGraphResponse> {
  const data = await apiRequest(
    `/api/investigations/${investigationId}/graph`
  );

  return parseInvestigationGraph(data);
}
// Level 2 — Anomaly history

export interface AnomalyEvent {
  id: number;
  hub_id: number;
  hub_code: string;
  telemetry_event_id: number | null;
  incident_id: number | null;
  event_type: string;
  category: string | null;
  category_label: string | null;
  severity: string | null;
  breached_metrics: unknown[];
  metric_values: Record<string, unknown>;
  summary: string;
  created_at: string;
}

export interface AnomalyFilters {
  hub_id?: number;
  incident_id?: number;
  event_type?: string;
  limit?: number;
  offset?: number;
}

export async function getAnomalyEvents(
  filters: AnomalyFilters = {},
  signal?: AbortSignal
): Promise<AnomalyEvent[]> {
  const params = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") {
      params.set(key, String(value));
    }
  });

  const query = params.toString();

  const data = await apiRequest(
    `/api/anomaly-events${query ? `?${query}` : ""}`,
    { signal }
  );

  if (!Array.isArray(data)) {
    throw new Error("Invalid anomaly history response.");
  }

  for (const item of data) {
    if (
      !item ||
      typeof item.id !== "number" ||
      typeof item.hub_id !== "number" ||
      typeof item.hub_code !== "string" ||
      typeof item.event_type !== "string" ||
      typeof item.summary !== "string" ||
      typeof item.created_at !== "string" ||
      !Array.isArray(item.breached_metrics) ||
      !item.metric_values ||
      typeof item.metric_values !== "object" ||
      Array.isArray(item.metric_values)
    ) {
      throw new Error("Invalid anomaly history record.");
    }
  }

  return data as AnomalyEvent[];
}

// Level 2 — Manual incident resolution

export interface IncidentResolutionResponse {
  incident_id: number;
  status: "resolved";
  resolved_at: string;
  history_event_id: number;
  message: string;
}

export async function resolveIncident(
  incidentId: number
): Promise<IncidentResolutionResponse> {
  const data = await apiRequest(
    `/api/incidents/${incidentId}/resolve`,
    { method: "POST" }
  );

  const result = data as IncidentResolutionResponse;

  if (
    !result ||
    result.incident_id !== incidentId ||
    result.status !== "resolved" ||
    typeof result.resolved_at !== "string" ||
    typeof result.history_event_id !== "number" ||
    typeof result.message !== "string"
  ) {
    throw new Error("Invalid incident resolution response.");
  }

  return result;
}

// Level 2 — Synthetic telemetry ingestion

export interface TelemetryReading {
  scan_success_rate: number;
  processing_rate: number;
  backlog: number;
}

export interface TelemetryIngestionResponse {
  event: TelemetryEvent;
  anomaly_detected: boolean;
  incident_created: boolean;
  incident_id: number | null;
  message: string;
}

export async function ingestTelemetry(
  hubId: number,
  reading: TelemetryReading
): Promise<TelemetryIngestionResponse> {
  if (
    !Number.isInteger(hubId) ||
    hubId <= 0 ||
    !Number.isFinite(reading.scan_success_rate) ||
    reading.scan_success_rate < 0 ||
    reading.scan_success_rate > 100 ||
    !Number.isFinite(reading.processing_rate) ||
    reading.processing_rate < 0 ||
    !Number.isInteger(reading.backlog) ||
    reading.backlog < 0
  ) {
    throw new Error("Invalid telemetry values.");
  }

  const data = await apiRequest(
    `/api/hubs/${hubId}/telemetry`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(reading),
    }
  );

  const result = data as TelemetryIngestionResponse;

  if (
    !result ||
    !result.event ||
    result.event.hub_id !== hubId ||
    typeof result.event.id !== "number" ||
    typeof result.anomaly_detected !== "boolean" ||
    typeof result.incident_created !== "boolean" ||
    (result.incident_id !== null &&
      typeof result.incident_id !== "number") ||
    typeof result.message !== "string"
  ) {
    throw new Error("Invalid telemetry ingestion response.");
  }

  return result;
}

// Level 2 — Investigation audit record

export interface InvestigationAuditRecord {
  id: number;
  investigation_id: number;
  event_type: string;
  details: Record<string, unknown>;
  created_at: string;
}