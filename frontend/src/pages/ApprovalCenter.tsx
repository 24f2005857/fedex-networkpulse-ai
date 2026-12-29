import { useEffect, useRef, useState } from "react";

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
  RefreshCw,
  Plus,
} from "lucide-react";

import { mockApprovals } from "../data/mockApprovals";
import ApprovalPackageExport from "../components/ApprovalPackageExport";

import {
  getIncidents,
  type Incident,
} from "../services/api";

import {
  generateApprovalPackage,
  getIncidentApprovalPackages,
  getApprovalPackage,
  getApprovalHistory,
  recordApprovalDecision,
} from "../services/approvalApi";

import type {
  ApprovalPackage,
  ApprovalDecision,
  ApprovalStatus,
} from "../types/approval";

import "./ApprovalCenter.css";

type ApprovalMode = "backend" | "mock";

interface ApprovalCenterProps {
  onBusyChange: (busy: boolean) => void;
}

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

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to complete the operation.";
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

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="approval-bullet-list">
      {items.map((item, index) => (
        <li key={`${index}-${item}`}>
          {item}
        </li>
      ))}
    </ul>
  );
}

function ApprovalCenter({
  onBusyChange,
}: ApprovalCenterProps) {
  const [mode, setMode] =
    useState<ApprovalMode>("backend");

  const [incidents, setIncidents] =
    useState<Incident[]>([]);

  const [incidentId, setIncidentId] =
    useState<number | null>(null);

  const [investigationId, setInvestigationId] =
    useState("");

  const [packages, setPackages] =
    useState<ApprovalPackage[]>([]);

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [backendDetail, setBackendDetail] =
    useState<ApprovalPackage | null>(null);

  const [incidentsLoadedKey, setIncidentsLoadedKey] =
  useState<number | null>(null);

  const [packagesLoadedKey, setPackagesLoadedKey] =
    useState<string | null>(null);

  const [detailLoadedKey, setDetailLoadedKey] =
    useState<string | null>(null);

  const [incidentError, setIncidentError] =
    useState("");

  const [listError, setListError] = useState("");
  const [detailError, setDetailError] = useState("");
  const [mutationError, setMutationError] = useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  const loadingIncidents =
  mode === "backend" &&
  incidentsLoadedKey !== refreshKey;

  const loadingPackages =
    mode === "backend" &&
    incidentId !== null &&
    packagesLoadedKey !== `${incidentId}:${refreshKey}`;

  const loadingDetail =
    mode === "backend" &&
    incidentId !== null &&
    selectedId !== null &&
    detailLoadedKey !==
      `${incidentId}:${selectedId}:${refreshKey}`;

  const [busy, setBusy] = useState(false);
  const requestLock = useRef(false);

  const [reviewer, setReviewer] = useState("");
  const [comment, setComment] = useState("");

  const [pendingDecision, setPendingDecision] =
    useState<ApprovalDecision | null>(null);

  const [notice, setNotice] = useState("");

  const selectedPackage =
    mode === "mock"
      ? packages.find(
          (item) => item.id === selectedId
        ) ?? null
      : backendDetail?.id === selectedId &&
          backendDetail?.incidentId === incidentId
        ? backendDetail
        : null;

  const canReview =
    selectedPackage?.status === "pending" ||
    selectedPackage?.status === "changes_requested";

  const validReviewer =
    reviewer.trim().length > 0 &&
    reviewer.trim().length <= 150;

  const validComment =
    comment.trim().length > 0 &&
    comment.trim().length <= 2000;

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

  // Load real incidents.

  useEffect(() => {
  if (mode !== "backend") return;

  let active = true;

  getIncidents()
    .then((result) => {
      if (!active) return;

      setIncidents(result);
      setIncidentError("");

      setIncidentId((current) =>
        result.some((item) => item.id === current)
          ? current
          : result[0]?.id ?? null
      );

      if (result.length === 0) {
        setPackages([]);
        setSelectedId(null);
        setBackendDetail(null);
      }
    })
    .catch((error: unknown) => {
      if (!active) return;

      setIncidents([]);
      setIncidentId(null);
      setPackages([]);
      setSelectedId(null);
      setBackendDetail(null);

      setIncidentError(errorMessage(error));
    })
    .finally(() => {
      if (active) {
        setIncidentsLoadedKey(refreshKey);
      }
    });

    return () => {
      active = false;
    };
  }, [mode, refreshKey]);

  // Load approval packages for the selected incident.

  useEffect(() => {
  if (
    mode !== "backend" ||
    incidentId === null
  ) {
    return;
  }

  const controller = new AbortController();

  const requestKey =
    `${incidentId}:${refreshKey}`;

  getIncidentApprovalPackages(
    incidentId,
    controller.signal
  )
    .then((result) => {
      if (controller.signal.aborted) return;

      setPackages(result);
      setListError("");

      setSelectedId((current) =>
        result.some((item) => item.id === current)
          ? current
          : result[0]?.id ?? null
      );
    })
    .catch((error: unknown) => {
      if (controller.signal.aborted) return;

      setPackages([]);
      setSelectedId(null);
      setBackendDetail(null);
      setListError(errorMessage(error));
    })
    .finally(() => {
      if (!controller.signal.aborted) {
        setPackagesLoadedKey(requestKey);
      }
    });

    return () => controller.abort();
  }, [mode, incidentId, refreshKey]);

  // Load authoritative package details and history.

  useEffect(() => {
  if (
    mode !== "backend" ||
    selectedId === null ||
    incidentId === null
  ) {
    return;
  }

  const controller = new AbortController();

  const requestKey =
    `${incidentId}:${selectedId}:${refreshKey}`;

  Promise.all([
    getApprovalPackage(
      selectedId,
      controller.signal
    ),
    getApprovalHistory(
      selectedId,
      controller.signal
    ),
  ])
    .then(([data, history]) => {
      if (controller.signal.aborted) return;

      if (data.incidentId !== incidentId) {
        throw new Error(
          "Package does not belong to the selected incident."
        );
      }

      const latestDecision =
        history[history.length - 1];

      if (
        (data.status === "pending" &&
          history.length > 0) ||
        (data.status !== "pending" &&
          latestDecision?.decision !== data.status)
      ) {
        throw new Error(
          "Package status and approval history differ. Refresh and try again."
        );
      }

      setBackendDetail({
        ...data,
        approvalHistory: history,
      });

      setDetailError("");
    })
    .catch((error: unknown) => {
      if (controller.signal.aborted) return;

      setBackendDetail(null);
      setDetailError(errorMessage(error));
    })
    .finally(() => {
      if (!controller.signal.aborted) {
        setDetailLoadedKey(requestKey);
      }
    });

  return () => controller.abort();
  }, [
    mode,
    selectedId,
    incidentId,
    refreshKey,
  ]);

  function clearDecisionForm() {
    setPendingDecision(null);
    setComment("");
    setNotice("");
    setMutationError("");
  }

  function changeMode(nextMode: ApprovalMode) {
    if (
      requestLock.current ||
      nextMode === mode
    ) {
      return;
    }

    setMode(nextMode);
    clearDecisionForm();
    setReviewer("");
    setBackendDetail(null);
    setIncidentError("");
    setListError("");
    setDetailError("");
    setIncidents([]);
    setIncidentId(null);
    setInvestigationId("");

    setIncidentsLoadedKey(null);
    setPackagesLoadedKey(null);
    setDetailLoadedKey(null);
    if (nextMode === "mock") {
      const demo = createMockPackages();

      setPackages(demo);
      setSelectedId(demo[0]?.id ?? null);
    } else {
      setPackages([]);
      setSelectedId(null);
    }
  }

  function selectIncident(value: string) {
    if (requestLock.current) return;

    const nextId = Number(value);

    setIncidentId(
      Number.isInteger(nextId) && nextId > 0
        ? nextId
        : null
    );

    setPackages([]);
    setSelectedId(null);
    setBackendDetail(null);
    setInvestigationId("");
    setListError("");
    setDetailError("");
    setPackagesLoadedKey(null);
    setDetailLoadedKey(null);
    clearDecisionForm();
  }

  function selectPackage(id: string) {
    if (
      requestLock.current ||
      id === selectedId
    ) {
      return;
    }

    setSelectedId(id);
    setBackendDetail(null);
    setDetailLoadedKey(null);
    setDetailError("");

    clearDecisionForm();
  }
  function refreshBackend() {
    setBackendDetail(null);

    setIncidentError("");
    setListError("");
    setDetailError("");

    setRefreshKey((current) => current + 1);
  }

  function resetDemo() {
    if (mode !== "mock") return;

    const demo = createMockPackages();

    setPackages(demo);
    setSelectedId(demo[0]?.id ?? null);
    setReviewer("");
    clearDecisionForm();
    setNotice("Mock approval data has been reset.");
  }

  function setOperationBusy(value: boolean) {
    requestLock.current = value;
    setBusy(value);
    onBusyChange(value);
  }

  async function handleGeneratePackage() {
    if (
      mode !== "backend" ||
      incidentId === null ||
      requestLock.current ||
      loadingPackages
    ) {
      return;
    }

    const requestedInvestigation =
      investigationId.trim() === ""
        ? undefined
        : Number(investigationId);

    if (
      requestedInvestigation !== undefined &&
      (
        !Number.isInteger(requestedInvestigation) ||
        requestedInvestigation <= 0
      )
    ) {
      setMutationError(
        "Enter a valid positive investigation ID."
      );
      return;
    }

    setOperationBusy(true);
    clearDecisionForm();

    try {
      const result = await generateApprovalPackage(
        incidentId,
        requestedInvestigation === undefined
          ? {}
          : {
              investigationId:
                requestedInvestigation,
            }
      );

      setSelectedId(result.id);
      setNotice(
        "Approval package generated successfully. Human review is required."
      );
    } catch (error: unknown) {
      setMutationError(errorMessage(error));
    } finally {
      refreshBackend();
      setOperationBusy(false);
    }
  }

  async function handleRecordDecision() {
    if (
      !selectedPackage ||
      !canReview ||
      !pendingDecision ||
      !validReviewer ||
      !validComment ||
      requestLock.current ||
      (
        mode === "backend" &&
        (loadingPackages || loadingDetail)
      )
    ) {
      return;
    }

    if (
      selectedPackage.requiresHumanApproval !== true ||
      selectedPackage.executionEnabled !== false
    ) {
      setMutationError(
        "Required safety guarantees are missing."
      );
      return;
    }

    const packageId = selectedPackage.id;
    const decision = pendingDecision;

    setMutationError("");

    // Mock decisions never call the backend.

    if (mode === "mock") {
      const entry = {
        id: crypto.randomUUID(),
        decision,
        reviewer: reviewer.trim(),
        comment: comment.trim(),
        timestamp: new Date().toISOString(),
      };

      setPackages((current) =>
        current.map((item) =>
          item.id === packageId
            ? {
                ...item,
                status: decision,
                approvalHistory: [
                  ...item.approvalHistory,
                  entry,
                ],
              }
            : item
        )
      );

      setPendingDecision(null);
      setComment("");

      setNotice(
        `Mock decision recorded: ${statusLabels[decision]}. No remediation was executed.`
      );

      return;
    }

    // Backend decisions only record the human decision.

    setOperationBusy(true);
    setNotice("");

    try {
      await recordApprovalDecision(packageId, {
        decision,
        reviewer: reviewer.trim(),
        comment: comment.trim(),
      });

      setPendingDecision(null);
      setComment("");

      setNotice(
        `Human decision recorded: ${statusLabels[decision]}. No remediation was executed by this application.`
      );
    } catch (error: unknown) {
      setMutationError(
        `${errorMessage(error)} Check the refreshed package status before trying again.`
      );
    } finally {
      refreshBackend();
      setOperationBusy(false);
    }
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
          {mode === "backend"
            ? "BACKEND SYNTHETIC DATA"
            : "MOCK APPROVAL DATA"}
        </span>
      </header>

      {/* Backend and mock modes */}

      <div className="approval-mode-toolbar">
        <button
          type="button"
          className={`approval-button secondary ${
            mode === "backend"
              ? "mode-active"
              : ""
          }`}
          aria-pressed={mode === "backend"}
          disabled={busy}
          onClick={() => changeMode("backend")}
        >
          Backend Mode
        </button>

        <button
          type="button"
          className={`approval-button secondary ${
            mode === "mock"
              ? "mode-active"
              : ""
          }`}
          aria-pressed={mode === "mock"}
          disabled={busy}
          onClick={() => changeMode("mock")}
        >
          Mock Mode
        </button>
      </div>

      <div className="approval-safety-banner">
        <ShieldCheck size={25} />

        <div>
          <h3>Mandatory Human Approval Gate</h3>

          <p>
            AI is read-only. Approval records human
            decisions only. Remediation execution
            remains disabled.
          </p>

          <small>
            {mode === "mock"
              ? "Mock decisions are local, unauthenticated and reset when the page is left or refreshed."
              : "Decisions are persisted by the backend. Reviewer names are self-reported, not authenticated."}
          </small>
        </div>
      </div>

      {/* Backend incident selection */}

      {mode === "backend" && (
        <section className="approval-panel approval-controls">
          <h2>Generate Approval Package</h2>

          <label htmlFor="approval-incident">
            Select Incident
          </label>

          <select
            id="approval-incident"
            value={incidentId ?? ""}
            disabled={busy || loadingIncidents}
            onChange={(event) =>
              selectIncident(event.target.value)
            }
          >
            <option value="">
              Select an incident
            </option>

            {incidents.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                #{item.id} - {item.title}
                {" "}({item.hub_code})
              </option>
            ))}
          </select>

          {loadingIncidents && (
            <p role="status">Loading incidents...</p>
          )}

          {!loadingIncidents &&
            !incidentError &&
            incidents.length === 0 && (
              <p>
                No incidents available. Run a simulation
                and complete an investigation first.
              </p>
            )}

          <label htmlFor="approval-investigation">
            Investigation ID (optional)
          </label>

          <input
            id="approval-investigation"
            type="number"
            min="1"
            step="1"
            value={investigationId}
            disabled={busy}
            onChange={(event) =>
              setInvestigationId(event.target.value)
            }
            placeholder="Enter an existing investigation ID"
          />

          <p>
            Complete an investigation before generating
            a package. Leave the ID blank to let the
            backend select an investigation.
          </p>

          <div className="approval-actions">
            <button
              type="button"
              className="approval-button approve"
              disabled={
                incidentId === null ||
                busy ||
                loadingIncidents ||
                loadingPackages
              }
              onClick={handleGeneratePackage}
            >
              <Plus size={17} />
              {busy
                ? "Operation in progress..."
                : "Generate Package"}
            </button>

            <button
              type="button"
              className="approval-button secondary"
              disabled={busy}
              onClick={refreshBackend}
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </section>
      )}

      {/* Errors and operation feedback */}

      {[
        incidentError,
        listError,
        detailError,
        mutationError,
      ].filter(Boolean).map((message, index) => (
        <div
          key={`${index}-${message}`}
          className="error-message"
          role="alert"
        >
          {message}
        </div>
      ))}

      {notice && (
        <div
          className="approval-notice"
          role="status"
        >
          {notice}
        </div>
      )}

      {/* Package summary */}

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

      <div className="approval-toolbar">
        <h2>Approval Packages</h2>

        {mode === "mock" && (
          <button
            type="button"
            className="approval-button secondary"
            onClick={resetDemo}
          >
            <RotateCcw size={16} />
            Reset Mock Demo
          </button>
        )}
      </div>

      <div className="approval-workspace">
        <aside className="approval-package-list">
          {mode === "backend" && loadingPackages ? (
            <p role="status">
              Loading approval packages...
            </p>
          ) : packages.length === 0 ? (
            <div className="approval-panel">
              <p>No approval packages available.</p>
            </div>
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
                disabled={busy}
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

        {mode === "backend" && loadingDetail ? (
          <div className="approval-panel" role="status">
            <h2>Loading Approval Package</h2>
            <p>
              Retrieving package details and decision
              history...
            </p>
          </div>
        ) : !selectedPackage ? (
          <div className="approval-panel">
            <h2>No Approval Package Selected</h2>

            <p>
              Select an existing package or generate
              a new recommendation package.
            </p>
          </div>
        ) : (
          <div className="approval-detail-content">

            {/* Package overview */}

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
                  <strong>{selectedPackage.hubCode}</strong>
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
                <span>Primary Supported Hypothesis</span>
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
                Evidence scores are not calibrated
                probabilities. Physical causation has
                not been confirmed.
              </p>
            </section>

            {/* Supporting evidence */}

            <section className="approval-panel">
              <div className="approval-section-title">
                <FileText size={20} />
                <h2>Supporting Evidence</h2>
              </div>

              {selectedPackage.evidence.length === 0 ? (
                <p>No linked evidence available.</p>
              ) : (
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
                        (item, index) => (
                          <tr key={`${index}-${item.metric}`}>
                            <td>
                              {item.metric}

                              {item.evidenceRecordId != null && (
                                <small className="approval-evidence-reference">
                                  Evidence #{item.evidenceRecordId}
                                </small>
                              )}
                            </td>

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
              )}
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

                <BulletList
                  items={selectedPackage.risk.factors}
                />
              </section>

              <section className="approval-panel">
                <div className="approval-section-title">
                  <Activity size={20} />
                  <h2>Impact Assessment</h2>
                </div>

                <p>{selectedPackage.impact.description}</p>

                <h3>Affected Areas</h3>

                <BulletList
                  items={selectedPackage.impact.affectedAreas}
                />

                <h3>Potential Benefits</h3>

                <BulletList
                  items={selectedPackage.impact.expectedBenefits}
                />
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

            {/* Package exports */}

            <ApprovalPackageExport
              key={`${mode}-${selectedPackage.id}-${selectedPackage.status}-${selectedPackage.approvalHistory.length}-${refreshKey}`}
              approvalPackage={selectedPackage}
              mode={mode}
            />

            {/* Human decision */}

            <section className="approval-panel approval-decision-panel">
              <div className="approval-section-title">
                <ShieldCheck size={20} />
                <h2>Human Approval Decision</h2>
              </div>

              <div className="approval-execution-notice">
                <strong>
                  Remediation execution disabled
                </strong>

                <p>
                  Recording approval does not execute
                  operational changes.
                </p>
              </div>

              {canReview ? (
                <>
                  <label htmlFor="approval-reviewer">
                    Reviewer name
                  </label>

                  <input
                    id="approval-reviewer"
                    value={reviewer}
                    maxLength={150}
                    disabled={busy}
                    onChange={(event) =>
                      setReviewer(event.target.value)
                    }
                    placeholder="Enter reviewer name"
                  />

                  <label htmlFor="approval-comment">
                    Engineer comment
                  </label>

                  <textarea
                    id="approval-comment"
                    rows={4}
                    maxLength={2000}
                    value={comment}
                    disabled={busy}
                    onChange={(event) =>
                      setComment(event.target.value)
                    }
                    placeholder="Explain your decision..."
                  />

                  <p className="approval-muted">
                    Reviewer name and comment are required.
                    Reviewer identity is not authenticated
                    by this prototype.
                  </p>

                  <div className="approval-actions">
                    <button
                      type="button"
                      className="approval-button approve"
                      disabled={busy}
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
                      disabled={busy}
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
                      disabled={busy}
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
                        This action records the human
                        decision only.
                      </p>

                      <div className="approval-actions">
                        <button
                          type="button"
                          className="approval-button approve"
                          disabled={
                            busy ||
                            !validReviewer ||
                            !validComment ||
                            (
                              mode === "backend" &&
                              (
                                loadingPackages ||
                                loadingDetail
                              )
                            )
                          }
                          onClick={handleRecordDecision}
                        >
                          {busy
                            ? "Recording..."
                            : "Record Decision"}
                        </button>

                        <button
                          type="button"
                          className="approval-button secondary"
                          disabled={busy}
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
                    This package has a final decision.
                    Generate a new package if another
                    review is required.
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

              <p className="approval-muted">
                {mode === "backend"
                  ? "Decision history retrieved from the backend."
                  : "Local mock decision history."}
              </p>

              {selectedPackage.approvalHistory.length === 0 ? (
                <p>No human decisions recorded yet.</p>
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