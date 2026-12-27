import { useState } from "react";
import ApprovalPackageExport from "../components/ApprovalPackageExport";

import {
  ShieldCheck,
  AlertTriangle,
  ClipboardCheck,
  Activity,
  FileText,
  CheckCircle2,
  XCircle,
  MessageSquare,
  RotateCcw,
} from "lucide-react";

import { mockApprovals } from "../data/mockApprovals";

import type {
  ApprovalPackage,
  ApprovalDecision,
  ApprovalStatus,
} from "../types/approval";

import "./ApprovalCenter.css";

const statusLabels: Record<ApprovalStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes Requested",
};

function createMockPackages(): ApprovalPackage[] {
  return mockApprovals.map((item) => ({
    ...item,
    approvalHistory: [...item.approvalHistory],
  }));
}

function formatDate(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString();
}

function StatusBadge({
  status,
}: {
  status: ApprovalStatus;
}) {
  return (
    <span className={`approval-status ${status}`}>
      {statusLabels[status]}
    </span>
  );
}

function PlanList({ items }: { items: string[] }) {
  return (
    <ol className="approval-plan-list">
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>
          {item}
        </li>
      ))}
    </ol>
  );
}

function ApprovalCenter() {
  const [packages, setPackages] =
    useState<ApprovalPackage[]>(createMockPackages);

  const [selectedId, setSelectedId] =
    useState<string | null>(
      mockApprovals[0]?.id ?? null
    );

  const [reviewer, setReviewer] = useState("");
  const [comment, setComment] = useState("");

  const [pendingDecision, setPendingDecision] =
    useState<ApprovalDecision | null>(null);

  const [notice, setNotice] = useState("");

  const selectedPackage =
    packages.find((item) => item.id === selectedId) ??
    null;

  const pendingCount = packages.filter(
    (item) => item.status === "pending"
  ).length;

  const approvedCount = packages.filter(
    (item) => item.status === "approved"
  ).length;

  const rejectedCount = packages.filter(
    (item) => item.status === "rejected"
  ).length;

  const changesCount = packages.filter(
    (item) => item.status === "changes_requested"
  ).length;

  function selectPackage(id: string) {
    setSelectedId(id);
    setPendingDecision(null);
    setComment("");
    setNotice("");
  }

  function resetDemo() {
    setPackages(createMockPackages());
    setSelectedId(mockApprovals[0]?.id ?? null);
    setReviewer("");
    setComment("");
    setPendingDecision(null);
    setNotice("Mock approval data has been reset.");
  }

  function recordDecision() {
    if (
      !selectedPackage ||
      selectedPackage.status !== "pending" ||
      !pendingDecision ||
      !reviewer.trim() ||
      !comment.trim()
    ) {
      return;
    }

    const packageId = selectedPackage.id;
    const decision = pendingDecision;
    const timestamp = new Date().toISOString();

    const historyEntry = {
      id: crypto.randomUUID(),
      decision,
      reviewer: reviewer.trim(),
      comment: comment.trim(),
      timestamp,
    };

    setPackages((current) =>
      current.map((item) =>
        item.id === packageId &&
        item.status === "pending"
          ? {
              ...item,
              status: decision,
              approvalHistory: [
                ...item.approvalHistory,
                historyEntry,
              ],
            }
          : item
      )
    );

    setNotice(
      `Mock decision recorded: ${statusLabels[decision]}. No remediation was executed.`
    );

    setPendingDecision(null);
    setComment("");
  }

  return (
    <section
      className="approval-center-page"
      id="approval-center-page"
    >
      <header className="approval-page-header">
        <div>
          <h1>Approval Center</h1>
          <p>
            Review remediation recommendations and
            record human decisions.
          </p>
        </div>

        <span className="demo-label">
          MOCK APPROVAL DATA
        </span>
      </header>

      {/* Mandatory safety notice */}

      <div className="approval-safety-banner">
        <ShieldCheck size={25} />

        <div>
          <h3>Mandatory Human Approval Gate</h3>
          <p>
            AI is read-only. Approval decisions do not
            execute remediation or modify operational
            systems.
          </p>
          <small>
            Demo decisions are local and reset when
            this page is unmounted or refreshed.
          </small>
        </div>
      </div>

      {/* Approval summary */}

      <div className="approval-summary-grid">
        <div className="approval-summary-card pending">
          <FileText size={20} />
          <p>Pending</p>
          <h2>{pendingCount}</h2>
        </div>

        <div className="approval-summary-card approved">
          <CheckCircle2 size={20} />
          <p>Approved</p>
          <h2>{approvedCount}</h2>
        </div>

        <div className="approval-summary-card rejected">
          <XCircle size={20} />
          <p>Rejected</p>
          <h2>{rejectedCount}</h2>
        </div>

        <div className="approval-summary-card changes_requested">
          <MessageSquare size={20} />
          <p>Changes Requested</p>
          <h2>{changesCount}</h2>
        </div>
      </div>

      {/* Status feedback */}

      {notice && (
        <div className="approval-notice" role="status">
          {notice}
        </div>
      )}

      <div className="approval-toolbar">
        <h2>Approval Packages</h2>

        <button
          type="button"
          className="approval-button secondary"
          onClick={resetDemo}
        >
          <RotateCcw size={16} />
          Reset Mock Demo
        </button>
      </div>

      <div className="approval-workspace">

        {/* Approval package list */}

        <aside className="approval-package-list">
          {packages.length === 0 ? (
            <p>No approval packages available.</p>
          ) : (
            packages.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`approval-package-card ${
                  item.id === selectedId
                    ? "selected"
                    : ""
                }`}
                aria-pressed={item.id === selectedId}
                onClick={() => selectPackage(item.id)}
              >
                <span className="approval-package-id">
                  {item.id}
                </span>

                <h3>{item.title}</h3>

                <p>{item.hubCode}</p>

                <StatusBadge status={item.status} />
              </button>
            ))
          )}
        </aside>

        {/* Selected approval package */}

        {!selectedPackage ? (
          <div className="approval-panel">
            <h2>No Approval Package Selected</h2>
            <p>Select a package to review its details.</p>
          </div>
        ) : (
          <div className="approval-detail-content">

            {/* Incident information */}

            <section className="approval-panel">
              <div className="approval-panel-heading">
                <div>
                  <span className="approval-package-id">
                    {selectedPackage.id}
                  </span>

                  <h2>{selectedPackage.title}</h2>
                </div>

                <StatusBadge
                  status={selectedPackage.status}
                />
              </div>

              <div className="approval-metadata-grid">
                <div>
                  <span>Incident</span>
                  <strong>
                    #{selectedPackage.incidentId}
                  </strong>
                </div>

                <div>
                  <span>Investigation</span>
                  <strong>
                    #{selectedPackage.investigationId}
                  </strong>
                </div>

                <div>
                  <span>Hub</span>
                  <strong>
                    {selectedPackage.hubCode}
                  </strong>
                </div>

                <div>
                  <span>Method</span>
                  <strong>
                    {selectedPackage.method === "ai"
                      ? "AI-assisted"
                      : "Standard"}
                  </strong>
                </div>
              </div>

              <p className="approval-muted">
                Created:{" "}
                {formatDate(selectedPackage.createdAt)}
              </p>
            </section>

            {/* Diagnosis */}

            <section className="approval-panel">
              <div className="approval-section-title">
                <Activity size={20} />
                <h2>Investigation Diagnosis</h2>
              </div>

              <div className="approval-highlight">
                <span>
                  Primary Supported Hypothesis
                </span>

                <h3>
                  {selectedPackage.primaryHypothesis}
                </h3>
              </div>

              <p>{selectedPackage.diagnosis}</p>

              <div className="approval-score-header">
                <span>Heuristic Evidence Score</span>

                <strong>
                  {(
                    selectedPackage.evidenceScore * 100
                  ).toFixed(2)}
                  %
                </strong>
              </div>

              <progress
                className="confidence-progress"
                value={selectedPackage.evidenceScore}
                max={1}
                aria-label="Heuristic evidence score"
              />

              <p className="approval-muted">
                This score is not a calibrated probability
                or confirmation of a physical root cause.
              </p>
            </section>

            {/* Supporting evidence */}

            <section className="approval-panel">
              <div className="approval-section-title">
                <FileText size={20} />
                <h2>Supporting Evidence</h2>
              </div>

              <div className="approval-table-wrapper">
                <table className="approval-table">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Observed</th>
                      <th>Threshold</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {selectedPackage.evidence.map(
                      (item) => (
                        <tr key={item.metric}>
                          <td>{item.metric}</td>
                          <td>{item.observedValue}</td>
                          <td>{item.threshold}</td>

                          <td>
                            <span
                              className={
                                item.breached
                                  ? "approval-breached"
                                  : "approval-normal"
                              }
                            >
                              {item.breached
                                ? "Breached"
                                : "Normal"}
                            </span>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recommendation */}

            <section className="approval-panel">
              <div className="approval-section-title">
                <ClipboardCheck size={20} />
                <h2>Remediation Recommendation</h2>
              </div>

              <h3>
                {selectedPackage.recommendation.title}
              </h3>

              <p>
                {selectedPackage.recommendation.description}
              </p>

              <PlanList
                items={selectedPackage.recommendation.steps}
              />
            </section>

            {/* Risk and impact */}

            <div className="approval-two-column">

              <section className="approval-panel">
                <div className="approval-section-title">
                  <AlertTriangle size={20} />
                  <h2>Risk Assessment</h2>
                </div>

                <span
                  className={`approval-risk ${selectedPackage.risk.level}`}
                >
                  {selectedPackage.risk.level.toUpperCase()}
                  {" "}RISK
                </span>

                <p>{selectedPackage.risk.description}</p>

                <ul className="approval-bullet-list">
                  {selectedPackage.risk.factors.map(
                    (item) => (
                      <li key={item}>{item}</li>
                    )
                  )}
                </ul>
              </section>

              <section className="approval-panel">
                <div className="approval-section-title">
                  <Activity size={20} />
                  <h2>Impact Assessment</h2>
                </div>

                <p>
                  {selectedPackage.impact.description}
                </p>

                <h3>Affected Areas</h3>

                <ul className="approval-bullet-list">
                  {selectedPackage.impact.affectedAreas.map(
                    (item) => (
                      <li key={item}>{item}</li>
                    )
                  )}
                </ul>

                <h3>Potential Benefits</h3>

                <ul className="approval-bullet-list">
                  {selectedPackage.impact.expectedBenefits.map(
                    (item) => (
                      <li key={item}>{item}</li>
                    )
                  )}
                </ul>
              </section>

            </div>

            {/* Validation and rollback */}

            <div className="approval-two-column">
              <section className="approval-panel">
                <div className="approval-section-title">
                  <CheckCircle2 size={20} />
                  <h2>Validation Plan</h2>
                </div>

                <PlanList
                  items={selectedPackage.validationPlan}
                />
              </section>

              <section className="approval-panel">
                <div className="approval-section-title">
                  <RotateCcw size={20} />
                  <h2>Rollback Plan</h2>
                </div>

                <PlanList
                  items={selectedPackage.rollbackPlan}
                />
              </section>
            </div>
            <ApprovalPackageExport
            approvalPackage={selectedPackage}
            />

            {/* Human approval decision */}

            <section className="approval-panel approval-decision-panel">
              <div className="approval-section-title">
                <ShieldCheck size={20} />
                <h2>Human Approval Decision</h2>
              </div>

              <div className="approval-execution-notice">
                <strong>Remediation execution disabled</strong>
                <p>
                  Recording approval does not authorize this
                  application to execute operational changes.
                </p>
              </div>

              {selectedPackage.status === "pending" ? (
                <>
                  <label htmlFor="approval-reviewer">
                    Mock reviewer name
                  </label>

                  <input
                    id="approval-reviewer"
                    value={reviewer}
                    placeholder="Enter reviewer name"
                    onChange={(event) =>
                      setReviewer(event.target.value)
                    }
                  />

                  <label htmlFor="approval-comment">
                    Engineer comment
                  </label>

                  <textarea
                    id="approval-comment"
                    rows={4}
                    value={comment}
                    placeholder="Explain your decision..."
                    onChange={(event) =>
                      setComment(event.target.value)
                    }
                  />

                  <p className="approval-muted">
                    Reviewer name and comment are required.
                    This mock does not authenticate engineers.
                  </p>

                  <div className="approval-actions">
                    <button
                      type="button"
                      className="approval-button approve"
                      onClick={() =>
                        setPendingDecision("approved")
                      }
                    >
                      <CheckCircle2 size={18} />
                      Approve
                    </button>

                    <button
                      type="button"
                      className="approval-button reject"
                      onClick={() =>
                        setPendingDecision("rejected")
                      }
                    >
                      <XCircle size={18} />
                      Reject
                    </button>

                    <button
                      type="button"
                      className="approval-button changes"
                      onClick={() =>
                        setPendingDecision(
                          "changes_requested"
                        )
                      }
                    >
                      <MessageSquare size={18} />
                      Request Changes
                    </button>
                  </div>

                  {pendingDecision && (
                    <div className="approval-confirmation">
                      <strong>
                        Confirm decision:{" "}
                        {statusLabels[pendingDecision]}
                      </strong>

                      <p>
                        This records a mock human decision
                        only. No recommendation is executed.
                      </p>

                      <div className="approval-actions">
                        <button
                          type="button"
                          className="approval-button approve"
                          disabled={
                            !reviewer.trim() ||
                            !comment.trim()
                          }
                          onClick={recordDecision}
                        >
                          Record Decision
                        </button>

                        <button
                          type="button"
                          className="approval-button secondary"
                          onClick={() =>
                            setPendingDecision(null)
                          }
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="approval-recorded">
                  <StatusBadge
                    status={selectedPackage.status}
                  />

                  <p>
                    A mock decision has already been
                    recorded for this package.
                  </p>
                </div>
              )}
            </section>

            {/* Approval history */}

            <section className="approval-panel">
              <div className="approval-section-title">
                <FileText size={20} />
                <h2>Approval History</h2>
              </div>

              {selectedPackage.approvalHistory.length === 0 ? (
                <p className="approval-muted">
                  No human decisions recorded yet.
                </p>
              ) : (
                selectedPackage.approvalHistory.map(
                  (entry) => (
                    <div
                      className="approval-history-item"
                      key={entry.id}
                    >
                      <StatusBadge status={entry.decision} />
                      <h3>{entry.reviewer}</h3>
                      <p>{entry.comment}</p>

                      <small>
                        {formatDate(entry.timestamp)}
                      </small>
                    </div>
                  )
                )
              )}
            </section>

          </div>
        )}
      </div>
    </section>
  );
}

export default ApprovalCenter;