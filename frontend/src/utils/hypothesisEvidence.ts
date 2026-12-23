import type { EvidenceResponse } from "../services/api";

// Alternate metric terminology used in backend rationales.
const metricAliases: Record<string, readonly string[]> = {
  scan_success_rate: [
    "scan success rate",
    "scan success",
    "scanning success rate",
    "scanning success",
  ],

  processing_rate: [
    "processing rate",
    "processing throughput",
  ],

  backlog: [
    "parcel backlog",
    "backlog",
  ],
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function containsPhrase(
  text: string,
  phrase: string
): boolean {
  const normalizedText = normalizeText(text);
  const normalizedPhrase = normalizeText(phrase);

  if (!normalizedPhrase) {
    return false;
  }

  return ` ${normalizedText} `.includes(
    ` ${normalizedPhrase} `
  );
}

export function getRelevantEvidence(
  rationale: string,
  evidence: EvidenceResponse[],
  sourceEventId: number | null
): EvidenceResponse[] {
  if (!rationale.trim() || sourceEventId === null) {
    return [];
  }

  return evidence.filter((item) => {
    // Match only evidence linked to the source event.
    if (
      item.event_id !== sourceEventId ||
      item.evidence_type.startsWith("historical_")
    ) {
      return false;
    }

    // Use the evidence type itself and known metric aliases.
    const metricTerms = [
      item.evidence_type.replace(/_/g, " "),
      ...(metricAliases[item.evidence_type] ?? []),
    ];

    return metricTerms.some((term) =>
      containsPhrase(rationale, term)
    );
  });
}