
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
