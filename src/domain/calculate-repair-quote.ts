import type { RepairQuote, SparePart } from "../types.js";

export function calculateRepairQuote(sparePart: SparePart): RepairQuote {
  if (sparePart.partPriceRupees === null || sparePart.visitChargeRupees === null) {
    throw new Error(`Price is not set for ${sparePart.partKey} in the spare_parts table`);
  }

  return {
    partName: sparePart.partName,
    partPriceRupees: sparePart.partPriceRupees,
    visitChargeRupees: sparePart.visitChargeRupees,
    totalRupees: sparePart.partPriceRupees + sparePart.visitChargeRupees,
  };
}
