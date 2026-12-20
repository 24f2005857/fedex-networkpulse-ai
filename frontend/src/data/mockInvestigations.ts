
export const mockInvestigation = {
  id: "INV-001",
  incident: "Backlog threshold exceeded",
  hub: "Mumbai Hub",
  hubCode: "BOM01",
  severity: "High",
  status: "Completed",
  startedAt: "10:35",
  completedAt: "10:42",

  activities: [
    {
      id: 1,
      time: "10:35",
      title: "Anomaly detected",
      description: "Unusual package backlog identified.",
      status: "Completed",
    },
    {
      id: 2,
      time: "10:37",
      title: "Telemetry analysis",
      description: "Hub processing metrics examined.",
      status: "Completed",
    },
    {
      id: 3,
      time: "10:39",
      title: "Shipment analysis",
      description: "Shipment and transport records reviewed.",
      status: "Completed",
    },
    {
      id: 4,
      time: "10:41",
      title: "Hypothesis evaluation",
      description: "Potential root causes compared.",
      status: "Completed",
    },
    {
      id: 5,
      time: "10:42",
      title: "Diagnosis generated",
      description: "Probable root cause identified.",
      status: "Completed",
    },
  ],

  evidence: [
    {
      id: 1,
      time: "10:30",
      source: "Hub Telemetry",
      title: "Increased package backlog",
      description: "Backlog increased above the normal threshold.",
    },
    {
      id: 2,
      time: "10:32",
      source: "Processing Records",
      title: "Reduced processing throughput",
      description: "Package processing rate decreased by 24%.",
    },
    {
      id: 3,
      time: "10:34",
      source: "Transport Records",
      title: "Transport arrival delay",
      description: "An inbound shipment arrived 18 minutes late.",
    },
  ],

  hypotheses: [
    {
      id: 1,
      title: "Processing capacity bottleneck",
      assessment: "Most supported",
      supportingEvidence: [1, 2],
      description: "Reduced throughput may explain the increased backlog.",
    },
    {
      id: 2,
      title: "Delayed transport arrival",
      assessment: "Possible",
      supportingEvidence: [3],
      description: "Late arrivals may have contributed to the backlog.",
    },
    {
      id: 3,
      title: "Scanner malfunction",
      assessment: "Insufficient evidence",
      supportingEvidence: [],
      description: "Available records do not establish a scanner failure.",
    },
  ],

  diagnosis: {
    probableCause: "Processing capacity bottleneck",
    summary:
      "Reduced package processing throughput appears to be the primary contributor to the increased backlog.",
    limitation:
      "Additional equipment and staffing records are required to confirm the root cause.",
    recommendations: [
      "Review package processing capacity.",
      "Inspect equipment and staffing availability.",
      "Monitor backlog and throughput trends.",
      "Review inbound transport delays.",
    ],
  },
};

export type Investigation = typeof mockInvestigation;
