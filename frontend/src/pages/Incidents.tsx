
import { useState } from "react";
import {
  AlertTriangle,
  Search,
  ShieldAlert,
  Activity,
  ArrowRight,
  X,
} from "lucide-react";

import IncidentCard from "../components/IncidentCard";
import { mockIncidents } from "../data/mockdata";
import { mockInvestigation } from "../data/mockInvestigations";

type Incident = (typeof mockIncidents)[number];

interface IncidentsProps {
  onViewInvestigation: () => void;
}

function Incidents({
  onViewInvestigation,
}: IncidentsProps) {
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("All");
  const [selectedIncident, setSelectedIncident] =
    useState<Incident | null>(null);
  const hasInvestigation =
    selectedIncident !== null &&
    selectedIncident.title === mockInvestigation.incident &&
    selectedIncident.hub === mockInvestigation.hub &&
    selectedIncident.time === mockInvestigation.startedAt;

  const filteredIncidents = mockIncidents.filter((incident) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      incident.title.toLowerCase().includes(query) ||
      incident.hub.toLowerCase().includes(query);

    const matchesSeverity =
      severity === "All" || incident.severity === severity;

    return matchesSearch && matchesSeverity;
  });

  const highCount = mockIncidents.filter(
    (incident) => incident.severity === "High"
  ).length;

  const mediumCount = mockIncidents.filter(
    (incident) => incident.severity === "Medium"
  ).length;

  const lowCount = mockIncidents.filter(
    (incident) => incident.severity === "Low"
  ).length;

  return (
    <section className="incidents-page" id="incidents-page">
      <div className="incident-page-header">
        <div>
          <h1>Incident Management</h1>
          <p>
            Monitor and investigate logistics network anomalies.
          </p>
        </div>

        <span className="demo-label">SYNTHETIC DEMO DATA</span>
      </div>

      {/* Summary cards */}
      <div className="incident-summary-grid">
        <div className="incident-summary-card">
          <Activity size={22} />
          <p>Total Incidents</p>
          <h2>{mockIncidents.length}</h2>
        </div>

        <div className="incident-summary-card high">
          <ShieldAlert size={22} />
          <p>High Severity</p>
          <h2>{highCount}</h2>
        </div>

        <div className="incident-summary-card medium">
          <AlertTriangle size={22} />
          <p>Medium Severity</p>
          <h2>{mediumCount}</h2>
        </div>

        <div className="incident-summary-card low">
          <Activity size={22} />
          <p>Low Severity</p>
          <h2>{lowCount}</h2>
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
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="severity-filter"
          aria-label="Filter incidents by severity"
          value={severity}
          onChange={(event) => setSeverity(event.target.value)}
        >
          <option value="All">All Severities</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
      </div>

      {/* Incident list */}
      <div className="incident-results">
        <p>{filteredIncidents.length} incidents found</p>

        {filteredIncidents.length === 0 ? (
          <div className="incident-empty">
            No matching incidents found.
          </div>
        ) : (
          filteredIncidents.map((incident) => (
            <div
              className="incident-list-item"
              key={incident.title}
            >
              <IncidentCard {...incident} />

              <button
                type="button"
                className="incident-view-button"
                onClick={() => setSelectedIncident(incident)}
              >
                View Details
                <ArrowRight size={16} />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Incident details panel */}
      {selectedIncident && (
        <section
          className="incident-detail-panel"
          aria-labelledby="incident-detail-title"
        >
          <div className="incident-detail-header">
            <h2 id="incident-detail-title">Incident Details</h2>

            <button
              type="button"
              aria-label="Close incident details"
              onClick={() => setSelectedIncident(null)}
            >
              <X size={20} />
            </button>
          </div>

          <h3>{selectedIncident.title}</h3>

          <p>Hub: {selectedIncident.hub}</p>
          <p>Severity: {selectedIncident.severity}</p>
          <p>Detected at: {selectedIncident.time}</p>
          <p>Data source: Synthetic demo data</p>

          <p>
            Investigation status:{" "}
            {hasInvestigation
                ? "Report available"
                : "No investigation report available"}
            </p>

            <button
            type="button"
            className="investigation-button"
            disabled={!hasInvestigation}
            onClick={onViewInvestigation}
            >
            {hasInvestigation
                ? "View Investigation"
                : "Investigation Unavailable"}
            </button>
        </section>
      )}
    </section>
  );
}

export default Incidents;
