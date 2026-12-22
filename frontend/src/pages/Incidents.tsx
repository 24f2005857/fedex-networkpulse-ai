
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Search,
  ShieldAlert,
  Activity,
  ArrowRight,
  X,
  RefreshCw,
  BrainCircuit,
  LoaderCircle,
} from "lucide-react";

import IncidentCard from "../components/IncidentCard";
import AgentActivity from "../components/AgentActivity";

import {
  getIncidents,
  runInvestigation,
  runAIInvestigation,
  type Incident,
  type InvestigationResponse,
} from "../services/api";

interface IncidentsProps {
  onViewInvestigation: (
    report: InvestigationResponse
  ) => void;

  onBusyChange: (busy: boolean) => void;
}

type InvestigationMode = "standard" | "ai";

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function Incidents({
  onViewInvestigation,
  onBusyChange,
}: IncidentsProps) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Investigation state
  const [investigationMode, setInvestigationMode] =
    useState<InvestigationMode | null>(null);

  const [investigationError, setInvestigationError] =
    useState("");
  const [lastInvestigationMode, setLastInvestigationMode] =
  useState<InvestigationMode | null>(null);

  const requestPending = useRef(false);
  const mounted = useRef(false);

  const investigating = investigationMode !== null;

  useEffect(() => {
    mounted.current = true;

    return () => {
      mounted.current = false;
    };
  }, []);

  // Fetch incidents from backend
  useEffect(() => {
    let active = true;

    getIncidents()
      .then((data) => {
        if (active) {
          setIncidents(data);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setIncidents([]);
          setError(
            err instanceof Error
              ? err.message
              : "Unable to fetch incidents."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  
  function refreshIncidents() {
    if (requestPending.current) return;

    setLoading(true);
    setError("");
    setInvestigationError("");
    setLastInvestigationMode(null);
    setRefreshKey((previous) => previous + 1);
  }


  const selectedIncident =
    incidents.find(
      (incident) => incident.id === selectedId
    ) ?? null;

  // Open incident details
  
  function openIncident(incidentId: number) {
    if (requestPending.current) return;

    setSelectedId(incidentId);
    setInvestigationError("");
    setLastInvestigationMode(null);
  }


  // Close incident details
  
  
  function closeIncident() {
    if (requestPending.current) return;

    setSelectedId(null);
    setInvestigationError("");
    setLastInvestigationMode(null);
  }


  // Execute investigation
  
  async function handleInvestigation(
    mode: InvestigationMode
  ) {
    if (
      !selectedIncident ||
      requestPending.current
    ) {
      return;
    }

    const incidentId = selectedIncident.id;

    requestPending.current = true;
    onBusyChange(true);

    setInvestigationMode(mode);
    setLastInvestigationMode(mode);
    setInvestigationError("");

    try {
      const report =
        mode === "ai"
          ? await runAIInvestigation(incidentId)
          : await runInvestigation(incidentId);

      if (report.incident_id !== incidentId) {
        throw new Error(
          "The returned report belongs to a different incident."
        );
      }

      if (report.method !== mode) {
        throw new Error(
          "The returned investigation method does not match the requested method."
        );
      }

      if (mounted.current) {
        onViewInvestigation(report);
      }
    } catch (err: unknown) {
      if (mounted.current) {
        setInvestigationError(
          err instanceof Error
            ? err.message
            : "Unable to complete investigation."
        );
      }
    } finally {
      requestPending.current = false;
      onBusyChange(false);

      if (mounted.current) {
        setInvestigationMode(null);
      }
    }
  }

  // Search and severity filtering
  const filteredIncidents = incidents.filter((incident) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      incident.title.toLowerCase().includes(query) ||
      incident.hub_code.toLowerCase().includes(query) ||
      incident.summary.toLowerCase().includes(query);

    const matchesSeverity =
      severity === "all" ||
      incident.severity.toLowerCase() === severity;

    return matchesSearch && matchesSeverity;
  });

  const criticalCount = incidents.filter(
    (incident) =>
      incident.severity.toLowerCase() === "critical"
  ).length;

  const openCount = incidents.filter(
    (incident) =>
      incident.status.toLowerCase() === "open"
  ).length;

  const resolvedCount = incidents.filter(
    (incident) =>
      incident.status.toLowerCase() === "resolved"
  ).length;

  const severityOptions = Array.from(
    new Set(
      incidents.map(
        (incident) => incident.severity.toLowerCase()
      )
    )
  );

  return (
    <section className="incidents-page" id="incidents-page">
      <div className="incident-page-header">
        <div>
          <h1>Incident Management</h1>
          <p>
            Monitor and investigate logistics network anomalies.
          </p>
        </div>

        <span className="demo-label">
          LOCAL SYNTHETIC BACKEND
        </span>
      </div>

      {/* Summary cards */}
      <div className="incident-summary-grid">
        <div className="incident-summary-card">
          <Activity size={22} />
          <p>Total Incidents</p>
          <h2>{loading || error ? "—" : incidents.length}</h2>
        </div>

        <div className="incident-summary-card high">
          <ShieldAlert size={22} />
          <p>Critical Incidents</p>
          <h2>{loading || error ? "—" : criticalCount}</h2>
        </div>

        <div className="incident-summary-card medium">
          <AlertTriangle size={22} />
          <p>Open Incidents</p>
          <h2>{loading || error ? "—" : openCount}</h2>
        </div>

        <div className="incident-summary-card low">
          <Activity size={22} />
          <p>Resolved Incidents</p>
          <h2>{loading || error ? "—" : resolvedCount}</h2>
        </div>
      </div>

      {/* Search and filter */}
      <div className="incident-toolbar">
        <div className="incident-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search incidents or hubs..."
            aria-label="Search incidents or hubs"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          className="severity-filter"
          aria-label="Filter incidents by severity"
          value={severity}
          onChange={(event) =>
            setSeverity(event.target.value)
          }
        >
          <option value="all">All Severities</option>

          {severityOptions.map((option) => (
            <option key={option} value={option}>
              {capitalize(option)}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="incident-view-button"
          onClick={refreshIncidents}
          disabled={loading || investigating}
        >
          <RefreshCw size={16} />
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {/* Incident list */}
      <div className="incident-results" aria-busy={loading}>
        {loading ? (
          <div className="incident-empty" role="status">
            Loading incidents from backend...
          </div>
        ) : error ? (
          <div className="incident-empty" role="alert">
            <p>Unable to load incidents.</p>
            <p>{error}</p>

            <button
              type="button"
              className="incident-view-button"
              onClick={refreshIncidents}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <p>{filteredIncidents.length} incidents found</p>

            {incidents.length === 0 ? (
              <div className="incident-empty">
                No incidents detected by the backend.
              </div>
            ) : filteredIncidents.length === 0 ? (
              <div className="incident-empty">
                No matching incidents found.
              </div>
            ) : (
              filteredIncidents.map((incident) => (
                <div
                  className="incident-list-item"
                  key={incident.id}
                >
                  <IncidentCard
                    title={incident.title}
                    hub={incident.hub_code}
                    severity={capitalize(incident.severity)}
                    time={formatDate(incident.detected_at)}
                  />

                  <button
                    type="button"
                    className="incident-view-button"
                    onClick={() => openIncident(incident.id)}
                    disabled={investigating}
                  >
                    View Details
                    <ArrowRight size={16} />
                  </button>
                </div>
              ))
            )}
          </>
        )}
      </div>

      {/* Incident details panel */}
      {!loading && !error && selectedIncident && (
        <section
          className="incident-detail-panel"
          aria-labelledby="incident-detail-title"
          aria-busy={investigating}
        >
          <div className="incident-detail-header">
            <h2 id="incident-detail-title">
              Incident Details
            </h2>

            <button
              type="button"
              aria-label="Close incident details"
              onClick={closeIncident}
              disabled={investigating}
            >
              <X size={20} />
            </button>
          </div>

          <h3>{selectedIncident.title}</h3>

          <p>Incident ID: #{selectedIncident.id}</p>
          <p>Hub: {selectedIncident.hub_code}</p>
          <p>
            Severity: {capitalize(selectedIncident.severity)}
          </p>
          <p>
            Status: {capitalize(selectedIncident.status)}
          </p>
          <p>
            Detected at: {formatDate(selectedIncident.detected_at)}
          </p>
          <p>
            Updated at: {formatDate(selectedIncident.updated_at)}
          </p>

          <h3>Incident Summary</h3>
          <p>{selectedIncident.summary}</p>

          <p>Data source: Local synthetic backend</p>

          {/* Investigation actions */}
          <div className="investigation-actions">
            <h3>Investigation Actions</h3>

            <p>
              Analyze available evidence and possible
              contributing causes.
            </p>

            <button
              type="button"
              className="investigation-button standard"
              disabled={investigating}
              onClick={() => handleInvestigation("standard")}
            >
              {investigationMode === "standard" ? (
                <LoaderCircle
                  size={18}
                  className="spinning"
                />
              ) : (
                <Search size={18} />
              )}

              {investigationMode === "standard"
                ? "Running Investigation..."
                : "Run Standard Investigation"}
            </button>

            <button
              type="button"
              className="investigation-button ai"
              disabled={investigating}
              onClick={() => handleInvestigation("ai")}
            >
              {investigationMode === "ai" ? (
                <LoaderCircle size={18} className="spinning" />
              ) : (
                <BrainCircuit size={18} />
              )}

              {investigationMode === "ai"
                ? "Running AI Investigation..."
                : "Run AI Investigation"}
            </button>

            <p className="investigation-note">
              AI investigation requires the Ollama service.
            </p>

            
            {lastInvestigationMode &&
              (investigating || investigationError) && (
                <AgentActivity
                  method={lastInvestigationMode}
                  status={investigating ? "running" : "failed"}
                />
              )}


            {investigationError && (
              <div
                className="investigation-error"
                role="alert"
              >
                <AlertTriangle size={18} />

                <div>
                  <strong>Investigation failed</strong>
                  <p>{investigationError}</p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </section>
  );
}

export default Incidents;
