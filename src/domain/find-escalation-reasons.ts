import type { EscalationCheck } from "../types.js";

const lowestAcceptableRating = 3;

export function findEscalationReasons(check: EscalationCheck): string[] {
  const reasons: string[] = [];

  if (check.rating < lowestAcceptableRating) {
    reasons.push("low_rating");
  }
  if (!check.isWorking) {
    reasons.push("problem_back");
  }
  if (check.sameFaultWithin30Days) {
    reasons.push("repeat_fault");
  }

  return reasons;
}
