const safetyRiskPrefix = "safety risk:";

export function isSafetyRiskSummary(summary: string): boolean {
  return summary.trim().toLowerCase().startsWith(safetyRiskPrefix);
}
