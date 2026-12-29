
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

import type {
  InvestigationResponse,
  EvidenceResponse,
  HypothesisResponse,
} from "../services/api";
import AgentActivity from "../components/AgentActivity";
import { getRelevantEvidence } from "../utils/hypothesisEvidence";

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

  const sortedHypotheses: HypothesisResponse[] = [
    ...investigation.hypotheses,
  ].sort((a, b) => b.confidence - a.confidence);
  const primaryHypothesis = sortedHypotheses.find(
  (item) => item.is_supported
  );
  const isInconclusive =
  completed &&
  (
    investigation.diagnosis
      .trim()
      .toLowerCase()
      .startsWith("inconclusive") ||
    (
      sortedHypotheses.length > 0 &&
      !primaryHypothesis
    )
  );

  const sortedEvidence: EvidenceResponse[] = [
    ...investigation.evidence,
  ].sort((a, b) => {
    const dateDifference =
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime();

    return dateDifference || a.id - b.id;
  });

  const sourceEvidence = sortedEvidence.filter(
    (item) =>
      !item.evidence_type.startsWith("historical_")
  );

  const historicalEvidence = sortedEvidence.filter(
    (item) =>
      item.evidence_type.startsWith("historical_")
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

        <AgentActivity
          method={investigation.method}
          status={investigation.status}
        />

        {/* Evidence Timeline */}
        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Database size={20} />
            <h2>Evidence Timeline</h2>
          </div>

          <div className="evidence-source-summary">
            <span>Source Telemetry</span>

            <strong>
              {investigation.telemetry_event_id !== null
                ? `Event #${investigation.telemetry_event_id}`
                : "Not linked"}
            </strong>

            <p>
              {investigation.evidence.length} evidence records
              returned by the backend.
            </p>
          </div>

          {sortedEvidence.length === 0 ? (
            <div className="incident-empty">
              No evidence records available.
            </div>
          ) : (
            <>
              <div className="evidence-group-heading">
                <Activity size={16} />
                <h3>Source Telemetry Evidence</h3>
                <span>{sourceEvidence.length}</span>
              </div>

              <div className="investigation-evidence-list">
                {sourceEvidence.length === 0 ? (
                  <p className="investigation-note">
                    No source telemetry evidence available.
                  </p>
                ) : (
                  sourceEvidence.map((item) => (
                    <div
                      className="investigation-evidence-item"
                      key={item.id}
                    >
                      <div className="evidence-meta">
                        <span>E-{item.id}</span>

                        <span>
                          {item.event_id !== null
                            ? `Event #${item.event_id}`
                            : "No linked event"}
                        </span>

                        <span>
                          {formatDate(item.created_at)}
                        </span>
                      </div>

                      <h3>
                        {formatEvidenceType(item.evidence_type)}
                      </h3>

                      <strong className="evidence-observed-value">
                        {item.observed_value}
                      </strong>

                      <p>{item.description}</p>

                      <span className="evidence-category source">
                        Source Telemetry
                      </span>
                    </div>
                  ))
                )}
              </div>

              <div className="evidence-group-heading">
                <Clock3 size={16} />
                <h3>Historical Baselines</h3>
                <span>{historicalEvidence.length}</span>
              </div>

              <div className="investigation-evidence-list">
                {historicalEvidence.length === 0 ? (
                  <p className="investigation-note">
                    No historical baseline records available.
                  </p>
                ) : (
                  historicalEvidence.map((item) => (
                    <div
                      className="investigation-evidence-item historical"
                      key={item.id}
                    >
                      <div className="evidence-meta">
                        <span>E-{item.id}</span>
                        <span>Aggregated baseline</span>
                        <span>
                          {formatDate(item.created_at)}
                        </span>
                      </div>

                      <h3>
                        {formatEvidenceType(item.evidence_type)}
                      </h3>

                      <strong className="evidence-observed-value">
                        {item.observed_value}
                      </strong>

                      <p>{item.description}</p>

                      <span className="evidence-category baseline">
                        Historical Baseline
                      </span>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          <p className="investigation-note">
            Timestamps represent evidence record creation times.
            Historical baselines summarize available normal
            telemetry records.
          </p>

          {investigation.method === "ai" && (
            <p className="investigation-note">
              Historical baselines are retained as report context.
              The current AI agent workflow evaluates the source
              telemetry metrics.
            </p>
          )}
        </section>

      </div>

      {/* Hypothesis Comparison */}
      <section className="investigation-panel">
        <div className="investigation-panel-title">
          <GitCompare size={20} />
          <h2>Hypothesis Comparison</h2>
        </div>

        {!primaryHypothesis && sortedHypotheses.length > 0 && (
          <div className="hypothesis-inconclusive">
            <AlertTriangle size={18} />
            <p>
              None of the evaluated hypotheses are supported
              by the available telemetry.
            </p>
          </div>
        )}

        <div className="hypothesis-list">
          {sortedHypotheses.length === 0 ? (
            <div className="incident-empty">
              No hypotheses available.
            </div>
          ) : (
            sortedHypotheses.map((hypothesis, index) => {
              const isPrimary =
                primaryHypothesis?.id === hypothesis.id;

              const relevantEvidence = getRelevantEvidence(
                hypothesis.rationale,
                sourceEvidence,
                investigation.telemetry_event_id
              );

              const assessment = isPrimary
                ? "Primary Supported"
                : hypothesis.is_supported
                  ? "Alternative Supported"
                  : "Not Supported";

              const assessmentClass = isPrimary
                ? "most-supported"
                : hypothesis.is_supported
                  ? "possible"
                  : "not-supported";

              return (
                <div
                  className={`hypothesis-card ${
                    isPrimary ? "primary-hypothesis" : ""
                  }`}
                  key={hypothesis.id}
                >
                  <span className="hypothesis-rank">
                    Hypothesis {index + 1}
                  </span>

                  <div className="hypothesis-header">
                    <h3>{hypothesis.name}</h3>

                    <span
                      className={`hypothesis-assessment ${assessmentClass}`}
                    >
                      {assessment}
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
                    <strong>Backend Rationale:</strong>
                    <p>{hypothesis.rationale}</p>
                  </div>

                  <div className="hypothesis-linked-evidence">
                    <h4>Source Metrics Mentioned in Rationale</h4>

                    {relevantEvidence.length === 0 ? (
                      <p className="investigation-note">
                        No source metric reference could be matched.
                        Refer to the backend rationale and evidence timeline.
                      </p>
                    ) : (
                      relevantEvidence.map((item) => (
                        <div
                          className="hypothesis-evidence-row"
                          key={item.id}
                        >
                          <div>
                            <span>E-{item.id}</span>

                            <p>
                              {formatEvidenceType(
                                item.evidence_type
                              )}
                            </p>
                          </div>

                          <strong>{item.observed_value}</strong>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="investigation-note">
          The primary hypothesis is identified from the
          highest-scoring supported hypothesis. Confidence
          scores are backend estimates, not calibrated
          probabilities.
        </p>

        <p className="investigation-note">
          Source evidence references are inferred by matching
          metric terminology in the backend rationale.
          These matches do not establish confirmed evidence
          relationships or prove causation. The API does not
          provide explicit hypothesis-to-evidence links.
        </p>
      </section>

      {/* Final Diagnosis Report */}
      <section className="investigation-panel diagnosis-panel">
        <div className="investigation-panel-title">
          <FileText size={20} />
          <h2>Final Diagnosis Report</h2>
        </div>

        <div className="diagnosis-metadata-grid">
          <div className="diagnosis-metadata-item">
            <span>Investigation Method</span>
            <strong>
              {investigation.method === "ai"
                ? "AI Investigation"
                : "Standard Investigation"}
            </strong>
          </div>

          <div className="diagnosis-metadata-item">
            <span>Investigation Status</span>
            <strong
              className={completed ? "diagnosis-success" : ""}
            >
              {capitalize(investigation.status)}
            </strong>
          </div>

          <div className="diagnosis-metadata-item">
            <span>Incident Reference</span>
            <strong>
              Incident #{investigation.incident_id}
            </strong>
          </div>

          <div className="diagnosis-metadata-item">
            <span>Source Telemetry</span>
            <strong>
              {investigation.telemetry_event_id !== null
                ? `Event #${investigation.telemetry_event_id}`
                : "Not linked"}
            </strong>
          </div>
        </div>

        <div
          className={`diagnosis-result ${
            !completed
              ? "pending"
              : isInconclusive
                ? "inconclusive"
                : primaryHypothesis
                  ? "supported"
                  : "pending"
          }`}
        >
          {completed && primaryHypothesis && !isInconclusive ? (
            <CheckCircle2 size={22} />
          ) : (
            <AlertTriangle size={22} />
          )}

          <div>
            <strong>
              {!completed
                ? "Investigation Not Completed"
                : isInconclusive
                  ? "Inconclusive Findings"
                  : primaryHypothesis
                    ? "Supported Hypothesis Identified"
                    : "Insufficient Hypothesis Information"}
            </strong>

            <p>
              {!completed
                ? "Final findings are not yet confirmed."
                : isInconclusive
                  ? "Additional evidence is required to identify a supported contributing cause."
                  : primaryHypothesis
                    ? "The available telemetry supports a possible contributing cause."
                    : "No primary hypothesis can be identified from the returned records."}
            </p>
          </div>
        </div>

        {completed && primaryHypothesis && !isInconclusive && (
          <div className="diagnosis-primary-hypothesis">
            <span>PRIMARY SUPPORTED HYPOTHESIS</span>
            <h3>{primaryHypothesis.name}</h3>
            <p>{primaryHypothesis.rationale}</p>
          </div>
        )}

        <div className="diagnosis-cause">
          <span>
            {investigation.diagnosis_source === "deterministic"
              ? "DETERMINISTIC DIAGNOSIS"
              : "BACKEND DIAGNOSIS"}
          </span>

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
        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <FileText size={20} />
            <h2>Hybrid Investigation Details</h2>
          </div>

          <div className="diagnosis-metadata-grid">
            <div className="diagnosis-metadata-item">
              <span>Diagnosis Source</span>
              <strong>
                {investigation.diagnosis_source
                  ?.replaceAll("_", " ") ?? "Not reported"}
              </strong>
            </div>

            <div className="diagnosis-metadata-item">
              <span>Ollama Status</span>
              <strong>
                {investigation.llm_status
                  ?.replaceAll("_", " ") ?? "Not reported"}
              </strong>
            </div>

            <div className="diagnosis-metadata-item">
              <span>LLM Model</span>
              <strong>
                {investigation.llm_model ?? "Not reported"}
              </strong>
            </div>
          </div>

          {investigation.llm_explanation?.trim() ? (
            <div className="diagnosis-cause">
              <span>SUPPLEMENTARY AI EXPLANATION</span>

              <p>{investigation.llm_explanation}</p>
            </div>
          ) : (
            <p className="investigation-note">
              No supplementary AI explanation was returned.
            </p>
          )}

          <p className="investigation-note">
            AI-generated explanations require human review.
            They do not replace authoritative findings
            or establish confirmed physical causation.
          </p>
        </section>

        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Clock3 size={20} />
            <h2>Investigation Audit Trail</h2>
          </div>

          {!investigation.audit_trail?.length ? (
            <p className="investigation-note">
              No audit records were returned by the backend.
            </p>
          ) : (
            <div className="investigation-evidence-list">
              {investigation.audit_trail.map((record) => (
                <article
                  className="investigation-evidence-item"
                  key={record.id}
                >
                  <div className="evidence-meta">
                    <span>Audit #{record.id}</span>
                    <span>{formatDate(record.created_at)}</span>
                  </div>

                  <h3>
                    {record.event_type.replaceAll("_", " ")}
                  </h3>

                  <details>
                    <summary>View event details</summary>

                    <pre
                      style={{
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                      }}
                    >
                      {JSON.stringify(record.details, null, 2)}
                    </pre>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>
        <div className="diagnosis-evidence-summary">
          <div>
            <Database size={20} />
            <strong>{investigation.evidence.length}</strong>
            <span>Evidence Records</span>
          </div>

          <div>
            <GitCompare size={20} />
            <strong>{investigation.hypotheses.length}</strong>
            <span>Hypotheses Evaluated</span>
          </div>

          <div>
            <CheckCircle2 size={20} />
            <strong>
              {
                investigation.hypotheses.filter(
                  (item) => item.is_supported
                ).length
              }
            </strong>
            <span>Supported Hypotheses</span>
          </div>
        </div>

        <div className="diagnosis-limitation">
          <AlertTriangle size={20} />

          <div>
            <strong>Investigation Limitation</strong>

            <p>
              Findings represent telemetry-based hypotheses,
              not confirmed physical root causes. Confidence
              scores are backend estimates, not calibrated
              probabilities.
            </p>
          </div>
        </div>

        <p className="diagnosis-disclaimer">
          Report generated from the local synthetic logistics
          backend. NetworkPulse AI is not connected to FedEx
          internal systems.
        </p>

        <p className="diagnosis-disclaimer">
          Report created: {formatDate(investigation.created_at)}
        </p>
      </section>

    </section>
  );
}

export default Investigations;
