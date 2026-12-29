import { useEffect, useRef, useState } from "react";

import {
  FileJson,
  FileText,
  Download,
  ShieldCheck,
} from "lucide-react";

import {
  getApprovalPackageExport,
} from "../services/approvalApi";

import type {
  ApprovalPackage,
} from "../types/approval";

type ExportFormat = "json" | "text";
type ExportAction = "preview" | "download";

interface ApprovalPackageExportProps {
  approvalPackage: ApprovalPackage;
  mode: "backend" | "mock";
}

function formatList(items: string[]) {
  return items
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");
}

function createMockTextPackage(
  data: ApprovalPackage
) {
  const evidence = data.evidence
    .map(
      (item) =>
        `- ${item.metric}: ${item.observedValue}
  Threshold: ${item.threshold}
  Breached: ${item.breached}`
    )
    .join("\n");

  const history =
    data.approvalHistory.length === 0
      ? "No decisions recorded."
      : data.approvalHistory
          .map(
            (item) =>
              `Decision: ${item.decision}
Reviewer: ${item.reviewer}
Comment: ${item.comment}
Timestamp: ${item.timestamp}`
          )
          .join("\n\n");

  return `NETWORKPULSE AI
MOCK APPROVAL PACKAGE
=====================================

Data source: Frontend mock data

Package ID: ${data.id}
Incident ID: ${data.incidentId}
Investigation ID: ${data.investigationId}
Hub: ${data.hubCode}
Method: ${data.method}
Status: ${data.status}
Created: ${data.createdAt}

DIAGNOSIS
-------------------------------------
${data.diagnosis}

Primary hypothesis: ${data.primaryHypothesis}
Heuristic evidence score: ${(data.evidenceScore * 100).toFixed(2)}%

SUPPORTING EVIDENCE
-------------------------------------
${evidence}

RECOMMENDATION
-------------------------------------
${data.recommendation.title}
${data.recommendation.description}

${formatList(data.recommendation.steps)}

RISK ASSESSMENT
-------------------------------------
Level: ${data.risk.level}
${data.risk.description}

${formatList(data.risk.factors)}

IMPACT ASSESSMENT
-------------------------------------
${data.impact.description}

Affected areas:
${formatList(data.impact.affectedAreas)}

Potential benefits:
${formatList(data.impact.expectedBenefits)}

VALIDATION PLAN
-------------------------------------
${formatList(data.validationPlan)}

ROLLBACK PLAN
-------------------------------------
${formatList(data.rollbackPlan)}

APPROVAL HISTORY
-------------------------------------
${history}

SAFETY AND LIMITATIONS
-------------------------------------
Human approval required: Yes
Remediation execution enabled: No

Physical root causation is not confirmed.
Evidence scores are not calibrated probabilities.
Reviewer identities are not authenticated.

This is mock data. No remediation is executed.
`;
}

function downloadFile(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], {
    type: mimeType,
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;

  document.body.appendChild(link);

  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}

function ApprovalPackageExport({
  approvalPackage,
  mode,
}: ApprovalPackageExportProps) {
  const [preview, setPreview] = useState<{
    format: ExportFormat;
    content: string;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const requestRef =
    useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
    };
  }, []);

  async function handleExport(
    format: ExportFormat,
    action: ExportAction
  ) {
    if (requestRef.current) return;

    if (
      action === "preview" &&
      preview?.format === format
    ) {
      setPreview(null);
      return;
    }

    const controller = new AbortController();

    requestRef.current = controller;

    setBusy(true);
    setError("");

    try {
      let content: string;

      if (mode === "backend") {
        // Download the actual backend export.

        if (format === "json") {
          const result =
            await getApprovalPackageExport(
              approvalPackage.id,
              "json",
              controller.signal
            );

          content = JSON.stringify(result, null, 2);
        } else {
          content =
            await getApprovalPackageExport(
              approvalPackage.id,
              "text",
              controller.signal
            );
        }
      } else {
        // Clearly labelled mock export.

        content =
          format === "json"
            ? JSON.stringify(
                {
                  dataSource: "frontend_mock",
                  ...approvalPackage,
                },
                null,
                2
              )
            : createMockTextPackage(approvalPackage);
      }

      if (controller.signal.aborted) return;

      if (action === "preview") {
        setPreview({
          format,
          content,
        });
      } else {
        const safeId = approvalPackage.id.replace(
          /[^a-zA-Z0-9_-]/g,
          "_"
        );

        downloadFile(
          content,
          `approval-${safeId}.${format === "json" ? "json" : "txt"}`,
          format === "json"
            ? "application/json"
            : "text/plain;charset=utf-8"
        );
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;

      setPreview(null);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to export the approval package."
      );
    } finally {
      requestRef.current = null;

      if (!controller.signal.aborted) {
        setBusy(false);
      }
    }
  }

  return (
    <section className="approval-panel">
      <div className="approval-section-title">
        <FileJson size={20} />
        <h2>Approval Package Export</h2>
      </div>

      <p>
        {mode === "backend"
          ? "Review and download the authoritative backend-generated package."
          : "Review and download the synthetic mock package."}
      </p>

      <div className="approval-export-safety">
        <ShieldCheck size={18} />

        <span>
          Read-only export. No remediation is executed.
        </span>
      </div>

      {error && (
        <div
          className="error-message"
          role="alert"
        >
          {error}
        </div>
      )}

      {busy && (
        <p role="status">
          Preparing approval package...
        </p>
      )}

      <div className="approval-two-column">
        <div className="approval-export-card">
          <FileJson size={26} />
          <h3>JSON Approval Package</h3>
          <p>Structured technical data.</p>

          <div className="approval-actions">
            <button
              type="button"
              className="approval-button secondary"
              disabled={busy}
              aria-expanded={preview?.format === "json"}
              onClick={() =>
                handleExport("json", "preview")
              }
            >
              {preview?.format === "json"
                ? "Hide JSON"
                : "View JSON"}
            </button>

            <button
              type="button"
              className="approval-button secondary"
              disabled={busy}
              onClick={() =>
                handleExport("json", "download")
              }
            >
              <Download size={16} />
              Download JSON
            </button>
          </div>
        </div>

        <div className="approval-export-card">
          <FileText size={26} />
          <h3>Human-Readable Package</h3>
          <p>Formatted engineer review report.</p>

          <div className="approval-actions">
            <button
              type="button"
              className="approval-button secondary"
              disabled={busy}
              aria-expanded={preview?.format === "text"}
              onClick={() =>
                handleExport("text", "preview")
              }
            >
              {preview?.format === "text"
                ? "Hide Report"
                : "View Report"}
            </button>

            <button
              type="button"
              className="approval-button secondary"
              disabled={busy}
              onClick={() =>
                handleExport("text", "download")
              }
            >
              <Download size={16} />
              Download Report
            </button>
          </div>
        </div>
      </div>

      {preview && (
        <div className="approval-export-preview">
          <h3>
            {preview.format === "json"
              ? "JSON Package Preview"
              : "Human-Readable Package Preview"}
          </h3>

          <pre tabIndex={0}>
            {preview.content}
          </pre>
        </div>
      )}
    </section>
  );
}

export default ApprovalPackageExport;