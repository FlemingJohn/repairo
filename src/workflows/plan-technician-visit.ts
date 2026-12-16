import { findSparePart } from "../database/spare-parts-repository.js";
import { findTechnicianForAppliance } from "../database/technicians-repository.js";
import { calculateRepairQuote } from "../domain/calculate-repair-quote.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ApplianceType, RepairQuote, Technician } from "../types.js";

export type VisitAction = "book_free_visit" | "book_paid_visit";

export type TechnicianVisitPlan = {
  technician: Technician;
  quote: RepairQuote | null;
};

export async function planTechnicianVisit(
  trace: TraceContext,
  applianceType: ApplianceType,
  likelyPart: string,
  visitAction: VisitAction,
): Promise<TechnicianVisitPlan> {
  const technician = await runTracedStep(trace, "find_technician", { applianceType }, () =>
    findTechnicianForAppliance(applianceType),
  );

  if (visitAction === "book_free_visit") {
    return { technician, quote: null };
  }

  const quote = await runTracedStep(trace, "calculate_repair_quote", { applianceType, likelyPart }, async () => {
    const sparePart = await findSparePart(applianceType, likelyPart);
    return calculateRepairQuote(sparePart);
  });

  return { technician, quote };
}
