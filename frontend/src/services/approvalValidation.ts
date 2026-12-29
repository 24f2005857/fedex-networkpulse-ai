import type {
  ApprovalStatus,
  ApprovalDecision,
  ApprovalEvidence,
  ApprovalHistory,
  ApprovalPackage,
  ApprovalDecisionResponse,
} from "../types/approval";

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isString(
  value: unknown
): value is string {
  return typeof value === "string";
}

function isNonEmptyString(
  value: unknown
): value is string {
  return isString(value) && value.trim().length > 0;
}

function isPositiveInteger(
  value: unknown
): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0
  );
}

function isDateString(
  value: unknown
): value is string {
  return (
    isString(value) &&
    !Number.isNaN(Date.parse(value))
  );
}

function isStringArray(
  value: unknown
): value is string[] {
  return (
    Array.isArray(value) &&
    value.every(isString)
  );
}

function isDecision(
  value: unknown
): value is ApprovalDecision {
  return (
    value === "approved" ||
    value === "rejected" ||
    value === "changes_requested"
  );
}

function isStatus(
  value: unknown
): value is ApprovalStatus {
  return value === "pending" || isDecision(value);
}

function isHistory(
  value: unknown
): value is ApprovalHistory {
  return (
    isRecord(value) &&
    isNonEmptyString(value.id) &&
    isDecision(value.decision) &&
    isNonEmptyString(value.reviewer) &&
    isNonEmptyString(value.comment) &&
    isDateString(value.timestamp)
  );
}

function isEvidence(
  value: unknown
): value is ApprovalEvidence {
  return (
    isRecord(value) &&
    isString(value.metric) &&
    isString(value.observedValue) &&
    isString(value.threshold) &&
    typeof value.breached === "boolean" &&
    (
      value.evidenceRecordId === undefined ||
      value.evidenceRecordId === null ||
      isPositiveInteger(value.evidenceRecordId)
    )
  );
}

function isApprovalPackage(
  value: unknown
): value is ApprovalPackage {
  if (!isRecord(value)) {
    return false;
  }

  const recommendation = value.recommendation;
  const risk = value.risk;
  const impact = value.impact;

  return (
    isNonEmptyString(value.id) &&
    isPositiveInteger(value.incidentId) &&
    isPositiveInteger(value.investigationId) &&
    isString(value.title) &&
    isString(value.hubCode) &&
    (
      value.method === "standard" ||
      value.method === "ai"
    ) &&
    isStatus(value.status) &&
    isDateString(value.createdAt) &&
    isString(value.diagnosis) &&
    isString(value.primaryHypothesis) &&
    typeof value.evidenceScore === "number" &&
    Number.isFinite(value.evidenceScore) &&
    value.evidenceScore >= 0 &&
    value.evidenceScore <= 1 &&
    Array.isArray(value.evidence) &&
    value.evidence.every(isEvidence) &&

    isRecord(recommendation) &&
    isString(recommendation.title) &&
    isString(recommendation.description) &&
    isStringArray(recommendation.steps) &&

    isRecord(risk) &&
    (
      risk.level === "low" ||
      risk.level === "medium" ||
      risk.level === "high"
    ) &&
    isString(risk.description) &&
    isStringArray(risk.factors) &&

    isRecord(impact) &&
    isString(impact.description) &&
    isStringArray(impact.affectedAreas) &&
    isStringArray(impact.expectedBenefits) &&

    isStringArray(value.validationPlan) &&
    isStringArray(value.rollbackPlan) &&
    Array.isArray(value.approvalHistory) &&
    value.approvalHistory.every(isHistory) &&

    value.requiresHumanApproval === true &&
    value.executionEnabled === false
  );
}

export function parseApprovalPackage(
  data: unknown
): ApprovalPackage {
  if (!isApprovalPackage(data)) {
    throw new Error(
      "Invalid approval package or missing required safety guarantees."
    );
  }

  return data;
}

export function parseApprovalPackages(
  data: unknown
): ApprovalPackage[] {
  if (!Array.isArray(data)) {
    throw new Error(
      "Invalid approval package list."
    );
  }

  return data.map(parseApprovalPackage);
}

export function parseApprovalHistory(
  data: unknown
): ApprovalHistory[] {
  if (
    !Array.isArray(data) ||
    !data.every(isHistory)
  ) {
    throw new Error(
      "Invalid approval history response."
    );
  }

  return data;
}

export function parseApprovalDecision(
  data: unknown
): ApprovalDecisionResponse {
  if (
    !isRecord(data) ||
    !isHistory(data) ||
    !isNonEmptyString(data.packageId) ||
    !isDecision(data.packageStatus) ||
    data.packageStatus !== data.decision
  ) {
    throw new Error(
      "Invalid approval decision response."
    );
  }

  return {
    id: data.id,
    packageId: data.packageId,
    decision: data.decision,
    reviewer: data.reviewer,
    comment: data.comment,
    timestamp: data.timestamp,
    packageStatus: data.packageStatus,
  };
}