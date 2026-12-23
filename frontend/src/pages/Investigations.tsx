
import {
  BrainCircuit,
  Activity,
  CheckCircle2,
  Clock3,
  Database,
  GitCompare,
  FileText,
  AlertTriangle,
  MapPin,
} from "lucide-react";

import { mockInvestigation } from "../data/mockInvestigations";

function Investigations() {
  const investigation = mockInvestigation;

  return (
    <section className="investigations-page" id="investigations-page">

      {/* Page Header */}

      <div className="investigation-page-header">
        <div>
          <h1>AI Investigation</h1>
          <p>
            Evidence-based investigation of logistics network anomalies.
          </p>
        </div>

        <span className="demo-label">
          SYNTHETIC DEMO DATA
        </span>
      </div>

      {/* Selected Incident */}

      <div className="investigation-overview">
        <div className="investigation-overview-icon">
          <BrainCircuit size={30} />
        </div>

        <div className="investigation-overview-details">
          <span>{investigation.id}</span>
          <h2>{investigation.incident}</h2>

          <p>
            <MapPin size={15} />
            {investigation.hub} · {investigation.hubCode}
          </p>
        </div>

        <div className="investigation-status">
          <span className="severity-badge high">
            {investigation.severity}
          </span>

          <span className="investigation-completed">
            <CheckCircle2 size={16} />
            {investigation.status}
          </span>
        </div>
      </div>

      {/* Investigation Summary */}

      <div className="investigation-summary-grid">
        <div className="investigation-summary-card">
          <Activity size={22} />
          <p>Investigation Steps</p>
          <h2>{investigation.activities.length}</h2>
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
          <p>Completed At</p>
          <h2>{investigation.completedAt}</h2>
        </div>
      </div>

      <div className="investigation-content-grid">

        {/* Investigation Activity */}

        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Activity size={20} />
            <h2>Investigation Activity</h2>
          </div>

          <div className="investigation-activity-list">
            {investigation.activities.map((activity) => (
              <div
                className="investigation-activity-item"
                key={activity.id}
              >
                <div className="activity-check">
                  <CheckCircle2 size={20} />
                </div>

                <div className="activity-information">
                  <span>{activity.time}</span>
                  <h3>{activity.title}</h3>
                  <p>{activity.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Evidence Timeline */}

        <section className="investigation-panel">
          <div className="investigation-panel-title">
            <Database size={20} />
            <h2>Evidence Timeline</h2>
          </div>

          <div className="investigation-evidence-list">
            {investigation.evidence.map((evidence) => (
              <div
                className="investigation-evidence-item"
                key={evidence.id}
              >
                <div className="evidence-meta">
                  <span>E-{evidence.id}</span>
                  <span>{evidence.source}</span>
                  <span>{evidence.time}</span>
                </div>

                <h3>{evidence.title}</h3>
                <p>{evidence.description}</p>
              </div>
            ))}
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
          {investigation.hypotheses.map((hypothesis) => (
            <div className="hypothesis-card" key={hypothesis.id}>
              <div className="hypothesis-header">
                <h3>{hypothesis.title}</h3>

                <span
                  className={`hypothesis-assessment ${
                    hypothesis.assessment
                      .toLowerCase()
                      .replace(/\s+/g, "-")
                  }`}
                >
                  {hypothesis.assessment}
                </span>
              </div>

              <p>{hypothesis.description}</p>

              <div className="hypothesis-evidence">
                Supporting evidence:{" "}
                {hypothesis.supportingEvidence.length > 0
                  ? hypothesis.supportingEvidence
                      .map((id) => `E-${id}`)
                      .join(", ")
                  : "None available"}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Final Diagnosis Report */}

      <section className="investigation-panel diagnosis-panel">
        <div className="investigation-panel-title">
          <FileText size={20} />
          <h2>Final Diagnosis Report</h2>
        </div>

        <div className="diagnosis-cause">
          <span>PROBABLE ROOT CAUSE</span>
          <h3>{investigation.diagnosis.probableCause}</h3>
          <p>{investigation.diagnosis.summary}</p>
        </div>

        <div className="diagnosis-limitation">
          <AlertTriangle size={20} />
          <div>
            <strong>Investigation Limitation</strong>
            <p>{investigation.diagnosis.limitation}</p>
          </div>
        </div>

        <div className="diagnosis-recommendations">
          <h3>Recommended Actions</h3>

          {investigation.diagnosis.recommendations.map(
            (recommendation, index) => (
              <div
                className="recommendation-item"
                key={recommendation}
              >
                <span>{index + 1}</span>
                <p>{recommendation}</p>
              </div>
            )
          )}
        </div>

        <p className="diagnosis-disclaimer">
          This report contains illustrative synthetic data.
          It is not an actual AI-generated diagnosis.
        </p>
      </section>
    </section>
  );
}

export default Investigations;
