import type { ApprovalPackage } from "../types/approval";

export const mockApprovals: ApprovalPackage[] = [
  {
    id: "MOCK-AP-001",
    incidentId: 1,
    investigationId: 13,

    title: "Scanning Failure at Bengaluru",
    hubCode: "BLR01",
    method: "standard",
    status: "pending",
    createdAt: "2026-12-26T09:00:00+05:30",

    primaryHypothesis: "Scanning system degradation",

    diagnosis:
      "The observed telemetry supports possible scanning system degradation, accompanied by reduced processing throughput and increased parcel backlog. A physical root cause has not been confirmed.",

    evidenceScore: 0.4607,

    evidence: [
      {
        metric: "Scan Success Rate",
        observedValue: "72.4%",
        threshold: "90%",
        breached: true,
      },
      {
        metric: "Processing Rate",
        observedValue: "640 parcels/hour",
        threshold: "800 parcels/hour",
        breached: true,
      },
      {
        metric: "Parcel Backlog",
        observedValue: "420 parcels",
        threshold: "300 parcels",
        breached: true,
      },
    ],

    recommendation: {
      title: "Review parcel scanning system",

      description:
        "Recommend an authorized engineer inspect scanning equipment, software configuration and operational records before proposing a corrective change.",

      steps: [
        "Review scanner health and diagnostic records.",
        "Inspect recent software or configuration changes.",
        "Identify possible contributors to reduced scan success.",
        "Prepare a corrective change for human review.",
        "Perform any authorized intervention manually.",
      ],
    },

    risk: {
      level: "medium",

      description:
        "A corrective intervention could temporarily affect parcel scanning and operational throughput.",

      factors: [
        "Potential service interruption.",
        "Unconfirmed physical root cause.",
        "Possible configuration incompatibility.",
      ],
    },

    impact: {
      description:
        "The recommendation concerns scanning operations at the Bengaluru distribution hub.",

      affectedAreas: [
        "Parcel scanning",
        "Hub processing throughput",
        "Parcel backlog management",
      ],

      expectedBenefits: [
        "Potential improvement in scan success.",
        "Potential recovery of processing throughput.",
        "Potential reduction in parcel accumulation.",
      ],
    },

    validationPlan: [
      "Record telemetry before any authorized intervention.",
      "Verify scan success reaches at least 90%.",
      "Verify processing rate reaches at least 800 parcels/hour.",
      "Verify parcel backlog does not exceed 300 parcels.",
      "Review results with the responsible engineer.",
    ],

    rollbackPlan: [
      "Document the existing configuration before changes.",
      "If an authorized change causes degradation, stop the intervention.",
      "Have an authorized engineer restore the previous configuration where applicable.",
      "Recheck telemetry and document the outcome.",
    ],

    approvalHistory: [],

    requiresHumanApproval: true,

    executionEnabled: false,
  },
];