import type { RepairAction } from "../types.js";

export const escalationReasons = [
  "safety_risk",
  "repeat_fault",
  "human_review",
  "low_rating",
  "customer_request",
  "not_fixed",
  "ai_review",
  "technician_could_not_fix",
] as const;

export type EscalationReason = (typeof escalationReasons)[number];

export const escalationReasonText: Record<EscalationReason, string> = {
  safety_risk: "Safety risk reported",
  repeat_fault: "Same fault again within 30 days",
  human_review: "Diagnosis unclear, needs a person",
  low_rating: "Customer unhappy after the repair",
  customer_request: "Customer asked to talk to a person",
  not_fixed: "Still not fixed after guided help",
  ai_review: "AI reply needs review",
  technician_could_not_fix: "Technician could not fix it, a revisit is needed",
};

export function escalationReasonForAction(action: RepairAction): EscalationReason | null {
  if (action === "urgent_safety_escalation") {
    return "safety_risk";
  }
  if (action === "repeat_fault_escalation") {
    return "repeat_fault";
  }
  if (action === "human_review") {
    return "human_review";
  }
  return null;
}
