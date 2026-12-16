import type { Diagnosis, RepairAction, WarrantyStatus } from "../types.js";

const safetyRiskThreshold = 0.5;
const customerCanFixThreshold = 0.6;
const minimumPartConfidence = 0.5;

export function decideNextRepairAction(
  warrantyStatus: WarrantyStatus,
  isRepeatFault: boolean,
  diagnosis: Diagnosis,
): RepairAction {
  if (diagnosis.safetyRiskProbability >= safetyRiskThreshold) {
    return "urgent_safety_escalation";
  }
  if (isRepeatFault) {
    return "repeat_fault_escalation";
  }
  if (diagnosis.customerCanFixProbability >= customerCanFixThreshold) {
    return "guided_repair_call";
  }
  if (diagnosis.likelyPartConfidence < minimumPartConfidence) {
    return "human_review";
  }
  return decideVisitAction(warrantyStatus);
}

export function decideVisitAction(warrantyStatus: WarrantyStatus): "book_free_visit" | "book_paid_visit" {
  if (warrantyStatus === "in_warranty") {
    return "book_free_visit";
  }
  return "book_paid_visit";
}
