import { assignTechnician } from "../database/service-tickets-repository.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { RepairQuote, Technician } from "../types.js";
import type { TechnicianVisitPlan } from "./plan-technician-visit.js";

export type TechnicianVisit = {
  technician: Technician;
  quote: RepairQuote | null;
};

export async function confirmTechnicianVisit(trace: TraceContext, plan: TechnicianVisitPlan): Promise<TechnicianVisit> {
  await runTracedStep(trace, "assign_technician", { technicianId: plan.technician.id }, () =>
    assignTechnician(trace.ticketId, plan.technician.id),
  );
  return { technician: plan.technician, quote: plan.quote };
}
