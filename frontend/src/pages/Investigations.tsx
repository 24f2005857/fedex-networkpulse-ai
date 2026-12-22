
import {
  BrainCircuit,
  Activity,
  CheckCircle2,
  Clock3,
  Database,
  GitCompare,
  FileText,
  AlertTriangle,
} from "lucide-react";

import type { InvestigationResponse } from "../services/api";

interface InvestigationsProps {
  report: InvestigationResponse | null;
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatEvidenceType(value: string) {
  return value
    .split("_")
    .map(capitalize)
    .join(" ");
}

function formatConfidence(value: number) {
  return `${Math.round(value * 100)}%`;
}

function Investigations({ report }: InvestigationsProps) {
  if (!report) {
    return (
      <section
        className="investigations-page"
        id="investigations-page"
      >
        <div className="investigation-page-header">
          <div>
            <h1>Investigation Reports</h1>
            <p>
              Evidence-based investigation of logistics
              network anomalies.
            </p>
          </div>

          <span className="demo-label">
            LOCAL SYNTHETIC BACKEND
          </span>
        </div>

        <div className="investigation-panel investigation-empty">
          <BrainCircuit size={42} />

          <h2>No Investigation Selected</h2>

          <p>
            Open the Incidents page, select an incident,
            and run an investigation to view its report.
          </p>
        </div>
      </section>
    );
  }

  const investigation = report;

  const completed =
    investigation.status.toLowerCase() === "completed";

  const sortedHypotheses = [
    ...investigation.hypotheses,
  ].sort((a, b) => b.confidence - a.confidence);

  const sortedEvidence = [
    ...investigation.evidence,
  ].sort(
    (a, b) =>
      new Date(a.created_at).getTime() -
        new Date(b.created_at).getTime() ||
      a.id - b.id
  );

  return (
    <section
      className="investigations-page"
      id="investigations-page"
    >
      <div className="investigation-page-header">
        <div>
          <h1>Investigation Reports</h1>

          <p>
            Evidence-based investigation of logistics
            network anomalies.
          </p>
        </div>

        <span className="demo-label">
          LOCAL SYNTHETIC BACKEND
        </span>
      </div>

      {/* Investigation Overview */}

      <div className="investigation-overview">
        <div className="investigation-overview-icon">
          <BrainCircuit size={30} />
        </div>

        <div className="investigation-overview-details">
          <span>INV-{investigation.id}</span>

          <h2>
            Investigation #{investigation.id}
          </h2>

          <p>
            Incident ID: #{investigation.incident_id}
          </p>

          <p>
            Method:{" "}
            {investigation.method === "ai"
              ? "AI Investigation"
              : "Standard Investigation"}
          </p>

          <p>
            Source Telemetry Event:{" "}
            {investigation.telemetry_event_id !== null
              ? `Event #${investigation.telemetry_event_id}`
              : "Not linked"}
          </p>

          <p>
            Created: {formatDate(investigation.created_at)}
          </p>
        </div>

        <div className="investigation-status">
          <span
            className={
              completed
                ? "investigation-completed"
                : "investigation-status-label"
            }
          >
            {completed ? (
              <CheckCircle2 size={16} />
            ) : (
              <Clock3 size={16} />
            )}

            {capitalize(investigation.status)}
          </span>
        </div>
      </div>

      {/* Investigation Summary */}

      <div className="investigation-summary-grid">
        <div className="investigation-summary-card">
          <Activity size={22} />
          <p>Confidence Score</p>

          <h2>
            {formatConfidence(investigation.confidence)}
          </h2>
        </div>

        <div className="investigation-summary-card">
          <Database size={22} />
          <p>Evidence Collected</p>

          <h2>{investigation.evidence.length}</h2>
        </div>

        <div className="investigation-summary-card">
          <GitCompare size={22} />
          <p>Hypotheses Evaluated</p>

          <h2>{investigation.hypotheses.length}</h2>
        </div>

        <div className="investigation-summary-card">
          <Clock3 size={22} />
          <p>Investigation Status</p>

          <h2>{capitalize(investigation.status)}</h2>
        </div>
      </div>

      <div className="investigation-content-grid">

        {/* Investigation Information */}

        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Activity size={20} />
            <h2>Investigation Information</h2>
          </div>

          <div className="investigation-activity-list">

            <div className="investigation-activity-item">
              <div className="activity-check">
                <FileText size={20} />
              </div>

              <div className="activity-information">
                <span>
                  {formatDate(investigation.created_at)}
                </span>

                <h3>Investigation Record</h3>

                <p>
                  Backend investigation #{investigation.id}
                  for incident #{investigation.incident_id}.
                </p>
              </div>
            </div>

            <div className="investigation-activity-item">
              <div className="activity-check">
                <Database size={20} />
              </div>

              <div className="activity-information">
                <h3>Evidence Records</h3>

                <p>
                  {investigation.evidence.length} evidence
                  records returned by the backend.
                </p>
              </div>
            </div>

            <div className="investigation-activity-item">
              <div className="activity-check">
                <GitCompare size={20} />
              </div>

              <div className="activity-information">
                <h3>Hypothesis Records</h3>

                <p>
                  {investigation.hypotheses.length} hypotheses
                  returned by the backend.
                </p>
              </div>
            </div>

          </div>

          <p className="investigation-note">
            Detailed execution activity logs are not
            currently provided by the investigation API.
          </p>
        </section>

        {/* Evidence Timeline */}

        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Database size={20} />
            <h2>Evidence Timeline</h2>
          </div>

          <div className="investigation-evidence-list">

            {sortedEvidence.length === 0 ? (
              <p className="incident-empty">
                No evidence records available.
              </p>
            ) : (
              sortedEvidence.map((evidence) => (
                <div
                  className="investigation-evidence-item"
                  key={evidence.id}
                >
                  <div className="evidence-meta">
                    <span>E-{evidence.id}</span>

                    <span>
                      {evidence.event_id !== null
                        ? `Event #${evidence.event_id}`
                        : "No linked event"}
                    </span>

                    <span>
                      {formatDate(evidence.created_at)}
                    </span>
                  </div>

                  <h3>
                    {formatEvidenceType(
                      evidence.evidence_type
                    )}
                  </h3>

                  <strong className="evidence-observed-value">
                    {evidence.observed_value}
                  </strong>

                  <p>{evidence.description}</p>
                </div>
              ))
            )}

          </div>
        </section>
      </div>

      {/* Hypothesis Comparison */}

      <section className="investigation-panel">
        <div className="investigation-panel-title">
          <GitCompare size={20} />
          <h2>Hypothesis Comparison</h2>
        </div>

        <div className="hypothesis-list">

          {sortedHypotheses.length === 0 ? (
            <p className="incident-empty">
              No hypotheses available.
            </p>
          ) : (
            sortedHypotheses.map((hypothesis) => (
              <div
                className="hypothesis-card"
                key={hypothesis.id}
              >
                <div className="hypothesis-header">
                  <h3>{hypothesis.name}</h3>

                  <span
                    className={`hypothesis-assessment ${
                      hypothesis.is_supported
                        ? "supported"
                        : "not-supported"
                    }`}
                  >
                    {hypothesis.is_supported
                      ? "Supported"
                      : "Not Supported"}
                  </span>
                </div>

                <p>{hypothesis.description}</p>

                <div className="hypothesis-confidence">
                  <div className="confidence-heading">
                    <span>Confidence Score</span>

                    <strong>
                      {formatConfidence(hypothesis.confidence)}
                    </strong>
                  </div>

                  <progress
                    className="confidence-progress"
                    value={hypothesis.confidence}
                    max={1}
                    aria-label={`${hypothesis.name} confidence score`}
                  />
                </div>

                <div className="hypothesis-evidence">
                  <strong>Rationale:</strong>{" "}
                  {hypothesis.rationale}
                </div>
              </div>
            ))
          )}

        </div>

        <p className="investigation-note">
          Confidence scores are backend estimates,
          not calibrated probabilities.
        </p>
      </section>

      {/* Final Diagnosis Report */}

      <section className="investigation-panel diagnosis-panel">
        <div className="investigation-panel-title">
          <FileText size={20} />
          <h2>Diagnosis Report</h2>
        </div>

        <div className="diagnosis-cause">
          <span>BACKEND DIAGNOSIS</span>

          <h3>
            {completed
              ? "Investigation Findings"
              : "Current Investigation Findings"}
          </h3>

          <p>
            {investigation.diagnosis ||
              "No diagnosis available."}
          </p>
        </div>

        <div className="hypothesis-confidence">
          <div className="confidence-heading">
            <span>Overall Confidence Score</span>

            <strong>
              {formatConfidence(investigation.confidence)}
            </strong>
          </div>

          <progress
            className="confidence-progress"
            value={investigation.confidence}
            max={1}
            aria-label="Overall investigation confidence score"
          />
        </div>

        <div className="diagnosis-limitation">
          <AlertTriangle size={20} />

          <div>
            <strong>Investigation Limitation</strong>

            <p>
              The findings are based on available synthetic
              logistics data. They represent possible
              contributing causes, not a confirmed
              physical root cause.
            </p>
          </div>
        </div>

        <p className="diagnosis-disclaimer">
          This report is retrieved from the local synthetic
          backend. It is not connected to FedEx internal
          systems. The investigation method and source
          telemetry event are recorded by the backend.
        </p>
      </section>
    </section>
  );
}

export default Investigations;
