import type {
  ApprovalStatus,
  ApprovalPackage,
  ApprovalPackageCreateRequest,
  ApprovalDecisionRequest,
  ApprovalDecisionResponse,
  ApprovalHistory,
} from "../types/approval";

import {
  parseApprovalPackage,
  parseApprovalPackages,
  parseApprovalHistory,
  parseApprovalDecision,
} from "./approvalValidation";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
).replace(/\/+$/, "");

const APPROVAL_API = `${API_BASE_URL}/api`;

export type ApiApprovalStatus = ApprovalStatus;

type ExportFormat = "json" | "text";

function encodeId(id: string): string {
  const value = id.trim();

  if (!value) {
    throw new Error(
      "A valid approval package ID is required."
    );
  }

  return encodeURIComponent(value);
}

function validateIncidentId(incidentId: number) {
  if (
    !Number.isInteger(incidentId) ||
    incidentId <= 0
  ) {
    throw new Error(
      "A valid incident ID is required."
    );
  }
}

async function approvalRequest(
  path: string,
  options?: RequestInit,
  format: ExportFormat = "json"
): Promise<unknown> {
  const response = await fetch(
    `${APPROVAL_API}${path}`,
    options
  );

  if (!response.ok) {
    let message =
      `Approval API request failed (${response.status}).`;

    try {
      const error = await response.json();

      if (typeof error?.detail === "string") {
        message =
          `Request failed (${response.status}): ${error.detail}`;
      }
    } catch {
      // Preserve the default HTTP error message.
    }

    throw new Error(message);
  }

  const contentType =
    response.headers.get("Content-Type") ?? "";

  if (format === "text") {
    if (!contentType.includes("text/plain")) {
      throw new Error(
        "The backend returned an invalid text export."
      );
    }

    return response.text();
  }

  if (!contentType.includes("application/json")) {
    throw new Error(
      "The backend returned an invalid JSON response."
    );
  }

  return response.json();
}

// Generate a package from an investigation.
// This creates a recommendation, not an execution request.

export async function generateApprovalPackage(
  incidentId: number,
  payload: ApprovalPackageCreateRequest = {}
): Promise<ApprovalPackage> {
  validateIncidentId(incidentId);

  if (
    payload.investigationId !== undefined &&
    payload.investigationId !== null &&
    (
      !Number.isInteger(payload.investigationId) ||
      payload.investigationId <= 0
    )
  ) {
    throw new Error(
      "A valid investigation ID is required."
    );
  }

  const data = await approvalRequest(
    `/incidents/${incidentId}/approval-packages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  const result = parseApprovalPackage(data);

  if (result.incidentId !== incidentId) {
    throw new Error(
      "The generated package belongs to a different incident."
    );
  }

  if (
    payload.investigationId != null &&
    result.investigationId !== payload.investigationId
  ) {
    throw new Error(
      "The generated package references a different investigation."
    );
  }

  return result;
}

// Retrieve a specific approval package.

export async function getApprovalPackage(
  packageId: string,
  signal?: AbortSignal
): Promise<ApprovalPackage> {
  const data = await approvalRequest(
    `/approval-packages/${encodeId(packageId)}`,
    {
      method: "GET",
      signal,
    }
  );

  const result = parseApprovalPackage(data);

  if (result.id !== packageId) {
    throw new Error(
      "The returned approval package ID does not match."
    );
  }

  return result;
}

// List packages associated with an incident.

export async function getIncidentApprovalPackages(
  incidentId: number,
  signal?: AbortSignal
): Promise<ApprovalPackage[]> {
  validateIncidentId(incidentId);

  const data = await approvalRequest(
    `/incidents/${incidentId}/approval-packages`,
    {
      method: "GET",
      signal,
    }
  );

  const packages = parseApprovalPackages(data);

  if (
    packages.some(
      (item) => item.incidentId !== incidentId
    )
  ) {
    throw new Error(
      "The response contains packages from another incident."
    );
  }

  return packages;
}

// Record a human decision only.
// No remediation execution endpoint exists here.

export async function recordApprovalDecision(
  packageId: string,
  payload: ApprovalDecisionRequest
): Promise<ApprovalDecisionResponse> {
  const reviewer = payload.reviewer.trim();
  const comment = payload.comment.trim();

  if (!reviewer || reviewer.length > 150) {
    throw new Error(
      "Reviewer name must contain 1–150 characters."
    );
  }

  if (!comment || comment.length > 2000) {
    throw new Error(
      "Comment must contain 1–2000 characters."
    );
  }

  if (
    payload.decision !== "approved" &&
    payload.decision !== "rejected" &&
    payload.decision !== "changes_requested"
  ) {
    throw new Error(
      "Unsupported approval decision."
    );
  }

  const data = await approvalRequest(
    `/approval-packages/${encodeId(packageId)}/decisions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        decision: payload.decision,
        reviewer,
        comment,
      }),
    }
  );

  const result = parseApprovalDecision(data);

  if (
    result.packageId !== packageId ||
    result.decision !== payload.decision
  ) {
    throw new Error(
      "The returned decision does not match the submitted request."
    );
  }

  return result;
}

// Load authoritative decision history from the backend.

export async function getApprovalHistory(
  packageId: string,
  signal?: AbortSignal
): Promise<ApprovalHistory[]> {
  const data = await approvalRequest(
    `/approval-packages/${encodeId(packageId)}/history`,
    {
      method: "GET",
      signal,
    }
  );

  return parseApprovalHistory(data);
}

// Backend-generated JSON and text exports.

export function getApprovalPackageExport(
  packageId: string,
  format: "json",
  signal?: AbortSignal
): Promise<ApprovalPackage>;

export function getApprovalPackageExport(
  packageId: string,
  format: "text",
  signal?: AbortSignal
): Promise<string>;

export async function getApprovalPackageExport(
  packageId: string,
  format: ExportFormat,
  signal?: AbortSignal
): Promise<ApprovalPackage | string> {
  const data = await approvalRequest(
    `/approval-packages/${encodeId(packageId)}/export?format=${format}`,
    {
      method: "GET",
      signal,
    },
    format
  );

  if (format === "text") {
    if (
      typeof data !== "string" ||
      !data.trim()
    ) {
      throw new Error(
        "The backend returned an empty text report."
      );
    }

    return data;
  }

  const result = parseApprovalPackage(data);

  if (result.id !== packageId) {
    throw new Error(
      "The exported package ID does not match."
    );
  }

  return result;
}