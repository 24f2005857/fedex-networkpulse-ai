// Level 2 approval API service.
// Endpoint paths are based on the proposed API contract.
// Response schemas will be finalized with the backend team.

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
).replace(/\/+$/, "");

const APPROVAL_API = `${API_BASE_URL}/api`;

export type ApiApprovalStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "CHANGES_REQUESTED";
export type ApiApprovalDecision =
  | "approved"
  | "rejected"
  | "changes_requested";

type PackageId = string | number;

function encodeId(id: PackageId): string {
  const value = String(id).trim();

  if (!value) {
    throw new Error("A valid package ID is required.");
  }

  return encodeURIComponent(value);
}

function validateIncidentId(incidentId: number) {
  if (
    !Number.isInteger(incidentId) ||
    incidentId <= 0
  ) {
    throw new Error("A valid incident ID is required.");
  }
}

async function approvalRequest(
  path: string,
  options?: RequestInit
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
        message = error.detail;
      }
    } catch {
      // Preserve the default HTTP error message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

// Generate an approval package.
// Request body is subject to final backend confirmation.

export async function generateApprovalPackage(
  incidentId: number,
  payload?: Record<string, unknown>
): Promise<unknown> {
  validateIncidentId(incidentId);

  return approvalRequest(
    `/incidents/${incidentId}/approval-packages`,
    {
      method: "POST",
      ...(payload
        ? {
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
          }
        : {}),
    }
  );
}

// Retrieve an approval package.

export async function getApprovalPackage(
  packageId: PackageId,
  signal?: AbortSignal
): Promise<unknown> {
  return approvalRequest(
    `/approval-packages/${encodeId(packageId)}`,
    {
      method: "GET",
      signal,
    }
  );
}

// List approval packages for an incident.

export async function getIncidentApprovalPackages(
  incidentId: number,
  signal?: AbortSignal
): Promise<unknown> {
  validateIncidentId(incidentId);

  return approvalRequest(
    `/incidents/${incidentId}/approval-packages`,
    {
      method: "GET",
      signal,
    }
  );
}

// Record a human approval decision.
// This endpoint must never execute remediation.
// Payload fields will follow the final API schema.

export async function recordApprovalDecision(
  packageId: PackageId,
  payload: {
    decision: ApiApprovalDecision;
  } & Record<string, unknown>
): Promise<unknown> {
  return approvalRequest(
    `/approval-packages/${encodeId(packageId)}/decisions`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );
}

// Retrieve approval decision history.

export async function getApprovalHistory(
  packageId: PackageId,
  signal?: AbortSignal
): Promise<unknown> {
  return approvalRequest(
    `/approval-packages/${encodeId(packageId)}/history`,
    {
      method: "GET",
      signal,
    }
  );
}

// Retrieve the structured JSON approval package.

export async function getApprovalPackageExport(
  packageId: PackageId,
  signal?: AbortSignal
): Promise<unknown> {
  return approvalRequest(
    `/approval-packages/${encodeId(packageId)}/export`,
    {
      method: "GET",
      signal,
    }
  );
}
