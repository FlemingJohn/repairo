import type { IssueOutcome, RepairAction, WarrantyStatus } from "../types.js";

export function decideNextRepairAction(
  outcome: IssueOutcome,
  warrantyStatus: WarrantyStatus | null,
  isRepeatFault: boolean,
  likelyPart: string | null,
): RepairAction {
  if (outcome === "dangerous") {
    return "urgent_safety_escalation";
  }
  if (isRepeatFault) {
    return "repeat_fault_escalation";
  }
  if (outcome === "fixable_now") {
    return "guided_repair_call";
  }
  if (outcome === "need_more_info" || likelyPart === null) {
    return "human_review";
  }
  if (warrantyStatus === null) {
    return "need_purchase_date";
  }
  return decideVisitAction(warrantyStatus);
}

export function decideVisitAction(warrantyStatus: WarrantyStatus): "book_free_visit" | "book_paid_visit" {
  if (warrantyStatus === "in_warranty") {
    return "book_free_visit";
  }
  return "book_paid_visit";
}
