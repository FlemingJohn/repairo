import { findSparePart } from "../database/spare-parts-repository.js";
import { calculateRepairQuote } from "../domain/calculate-repair-quote.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ApplianceType, RepairQuote } from "../types.js";

export async function priceRepair(trace: TraceContext, applianceType: ApplianceType, partKey: string): Promise<RepairQuote> {
  return runTracedStep(trace, "calculate_repair_quote", { applianceType, partKey }, async () => {
    const sparePart = await findSparePart(applianceType, partKey);
    return calculateRepairQuote(sparePart);
  });
}
