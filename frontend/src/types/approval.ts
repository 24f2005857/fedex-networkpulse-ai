export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "changes_requested";

export type ApprovalDecision = Exclude<
  ApprovalStatus,
  "pending"
>;

export type RiskLevel = "low" | "medium" | "high";

export interface ApprovalEvidence {
  metric: string;
  observedValue: string;
  threshold: string;
  breached: boolean;
  evidenceRecordId?: number | null;
}

export interface ApprovalHistory {
  id: string;
  decision: ApprovalDecision;
  reviewer: string;
  comment: string;
  timestamp: string;
}

export interface ApprovalPackage {
  id: string;
  incidentId: number;
  investigationId: number;
  title: string;
  hubCode: string;
  method: "standard" | "ai";
  status: ApprovalStatus;
  createdAt: string;

  diagnosis: string;
  primaryHypothesis: string;
  evidenceScore: number;
  evidence: ApprovalEvidence[];

  recommendation: {
    title: string;
    description: string;
    steps: string[];
  };

  risk: {
    level: RiskLevel;
    description: string;
    factors: string[];
  };

  impact: {
    description: string;
    affectedAreas: string[];
    expectedBenefits: string[];
  };

  validationPlan: string[];
  rollbackPlan: string[];

  approvalHistory: ApprovalHistory[];

  requiresHumanApproval: true;
  executionEnabled: false;
}
export interface ApprovalPackageCreateRequest {
  investigationId?: number | null;
}

export interface ApprovalDecisionRequest {
  decision: ApprovalDecision;
  reviewer: string;
  comment: string;
}

export interface ApprovalDecisionResponse
  extends ApprovalHistory {
  packageId: string;
  packageStatus: ApprovalDecision;
}