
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

// Investigation evidence
export interface EvidenceResponse {
  id: number;
  event_id: number | null;
  evidence_type: string;
  description: string;
  observed_value: string;
  created_at: string;
}

// Investigation hypothesis
export interface HypothesisResponse {
  id: number;
  name: string;
  description: string;
  confidence: number;
  is_supported: boolean;
  rationale: string;
}

// Complete investigation report
export interface InvestigationResponse {
  id: number;
  incident_id: number;
  status: string;
  diagnosis: string;
  confidence: number;
  created_at: string;
  evidence: EvidenceResponse[];
  hypotheses: HypothesisResponse[];
}

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "";

// Common API request function
async function apiRequest(
  path: string,
  options?: RequestInit
): Promise<unknown> {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    options
  );

  if (!response.ok) {
    let message =
      `API request failed (${response.status}): ${path}`;

    try {
      const errorData = await response.json();

      if (typeof errorData?.detail === "string") {
        message =
          `Request failed (${response.status}): ${errorData.detail}`;
      }
    } catch {
      // Keep the default error message
    }

    throw new Error(message);
  }

  return response.json();
}

// Fetch all hubs
export async function getHubs(): Promise<Hub[]> {
  const data = await apiRequest("/api/hubs");

  if (!Array.isArray(data)) {
    throw new Error("Invalid hubs response from server.");
  }

  return data as Hub[];
}

// Fetch telemetry events
export async function getEvents(): Promise<TelemetryEvent[]> {
  const data = await apiRequest("/api/events");

  if (!Array.isArray(data)) {
    throw new Error("Invalid telemetry response from server.");
  }

  return data as TelemetryEvent[];
}

// Fetch all incidents
export async function getIncidents(): Promise<Incident[]> {
  const data = await apiRequest("/api/incidents");

  if (!Array.isArray(data)) {
    throw new Error("Invalid incidents response from server.");
  }

  return data as Incident[];
}

// Fetch a specific incident
export async function getIncident(
  incidentId: number
): Promise<Incident> {
  const data = await apiRequest(
    `/api/incidents/${incidentId}`
  );

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid incident response from server.");
  }

  return data as Incident;
}

// Execute a synthetic simulation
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

// Validate investigation response structure
function parseInvestigation(
  data: unknown
): InvestigationResponse {
  if (
    !data ||
    typeof data !== "object" ||
    Array.isArray(data)
  ) {
    throw new Error(
      "Invalid investigation response from server."
    );
  }

  const report = data as InvestigationResponse;

  if (
    typeof report.id !== "number" ||
    typeof report.incident_id !== "number" ||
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
    throw new Error(
      "Incomplete or invalid investigation report."
    );
  }

  return report;
}

// Run standard investigation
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

// Run AI investigation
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

// Fetch an existing investigation report
export async function getInvestigation(
  investigationId: number
): Promise<InvestigationResponse> {
  const data = await apiRequest(
    `/api/investigations/${investigationId}`
  );

  return parseInvestigation(data);
}
