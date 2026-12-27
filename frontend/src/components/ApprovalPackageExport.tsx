import { useState } from "react";

import {
  FileJson,
  FileText,
  Download,
  ShieldCheck,
} from "lucide-react";

import type {
  ApprovalPackage,
} from "../types/approval";

interface ApprovalPackageExportProps {
  approvalPackage: ApprovalPackage;
}

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase()
    );
}

function formatList(items: string[]) {
  return items
    .map((item, index) => `${index + 1}. ${item}`)
    .join("\n");
}

function createHumanReadablePackage(
  data: ApprovalPackage
) {
  const evidence = data.evidence
    .map(
      (item) =>
        `- ${item.metric}: ${item.observedValue}
  Threshold: ${item.threshold}
  Status: ${item.breached ? "Breached" : "Normal"}`
    )
    .join("\n");

  const history =
    data.approvalHistory.length > 0
      ? data.approvalHistory
          .map(
            (item) =>
              `Decision: ${formatStatus(item.decision)}
Reviewer: ${item.reviewer}
Comment: ${item.comment}
Timestamp: ${item.timestamp}`
          )
          .join("\n\n")
      : "No human decisions recorded.";

  return `NETWORKPULSE AI
REMEDIATION APPROVAL PACKAGE
=====================================

DATA SOURCE: FRONTEND MOCK DATA

Package ID: ${data.id}
Incident ID: ${data.incidentId}
Investigation ID: ${data.investigationId}
Incident: ${data.title}
Hub: ${data.hubCode}
Method: ${formatStatus(data.method)}
Status: ${formatStatus(data.status)}
Created: ${data.createdAt}

1. INVESTIGATION DIAGNOSIS
-------------------------------------
${data.diagnosis}

Primary supported hypothesis:
${data.primaryHypothesis}

Heuristic evidence score:
${(data.evidenceScore * 100).toFixed(2)}%

The evidence score is not a calibrated probability.
Physical root causation has not been confirmed.

2. SUPPORTING EVIDENCE
-------------------------------------
${evidence}

3. REMEDIATION RECOMMENDATION
-------------------------------------
${data.recommendation.title}

${data.recommendation.description}

Recommended steps:
${formatList(data.recommendation.steps)}

4. RISK ASSESSMENT
-------------------------------------
Risk level: ${data.risk.level.toUpperCase()}

${data.risk.description}

Risk factors:
${formatList(data.risk.factors)}

5. IMPACT ASSESSMENT
-------------------------------------
${data.impact.description}

Affected areas:
${formatList(data.impact.affectedAreas)}

Potential benefits:
${formatList(data.impact.expectedBenefits)}

6. VALIDATION PLAN
-------------------------------------
${formatList(data.validationPlan)}

7. ROLLBACK PLAN
-------------------------------------
${formatList(data.rollbackPlan)}

8. HUMAN APPROVAL HISTORY
-------------------------------------
${history}

9. SAFETY AND APPROVAL REQUIREMENTS
-------------------------------------
Human approval required: Yes
Remediation execution enabled: No

AI is read-only.
This application records recommendations and decisions.
It does not execute remediation.

This is a synthetic mock approval package.
Reviewer identities are not authenticated.
No physical operational changes have been executed.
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
}: ApprovalPackageExportProps) {
  const [preview, setPreview] =
    useState<"json" | "text" | null>(null);

  const jsonContent = JSON.stringify(
    {
      dataSource: "frontend_mock",
      ...approvalPackage,
    },
    null,
    2
  );

  const textContent =
    createHumanReadablePackage(approvalPackage);

  const filename = approvalPackage.id.replace(
    /[^a-zA-Z0-9_-]/g,
    "_"
  );

  function downloadJSON() {
    downloadFile(
      jsonContent,
      `${filename}-approval-package.json`,
      "application/json"
    );
  }

  function downloadText() {
    downloadFile(
      textContent,
      `${filename}-approval-package.txt`,
      "text/plain;charset=utf-8"
    );
  }

  return (
    <section className="approval-panel">
      <div className="approval-section-title">
        <FileJson size={20} />
        <h2>Approval Package Export</h2>
      </div>

      <p>
        Review or download the complete mock approval
        package, including evidence, recommendations,
        risk assessment, validation, rollback plans
        and recorded human decisions.
      </p>

      <div className="approval-export-safety">
        <ShieldCheck size={18} />

        <span>
          Read-only export. No remediation is executed.
        </span>
      </div>

      <div className="approval-two-column">
        <div className="approval-export-card">
          <FileJson size={26} />

          <h3>JSON Approval Package</h3>

          <p>
            Structured data for technical review.
          </p>

          <div className="approval-actions">
            <button
              type="button"
              className="approval-button secondary"
              aria-expanded={preview === "json"}
              onClick={() =>
                setPreview(
                  preview === "json" ? null : "json"
                )
              }
            >
              {preview === "json"
                ? "Hide JSON"
                : "View JSON"}
            </button>

            <button
              type="button"
              className="approval-button secondary"
              onClick={downloadJSON}
            >
              <Download size={16} />
              Download JSON
            </button>
          </div>
        </div>

        <div className="approval-export-card">
          <FileText size={26} />

          <h3>Human-Readable Package</h3>

          <p>
            Formatted report for engineers and reviewers.
          </p>

          <div className="approval-actions">
            <button
              type="button"
              className="approval-button secondary"
              aria-expanded={preview === "text"}
              onClick={() =>
                setPreview(
                  preview === "text" ? null : "text"
                )
              }
            >
              {preview === "text"
                ? "Hide Report"
                : "View Report"}
            </button>

            <button
              type="button"
              className="approval-button secondary"
              onClick={downloadText}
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
            {preview === "json"
              ? "JSON Package Preview"
              : "Human-Readable Package Preview"}
          </h3>

          <pre tabIndex={0}>
            {preview === "json"
              ? jsonContent
              : textContent}
          </pre>
        </div>
      )}
    </section>
  );
}

export default ApprovalPackageExport;