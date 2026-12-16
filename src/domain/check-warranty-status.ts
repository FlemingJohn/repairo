import type { WarrantyStatus } from "../types.js";

const warrantyPeriodInMonths = 24;

export function checkWarrantyStatus(purchaseDate: Date, today: Date): WarrantyStatus {
  const warrantyEndDate = new Date(purchaseDate);
  warrantyEndDate.setMonth(warrantyEndDate.getMonth() + warrantyPeriodInMonths);

  if (today <= warrantyEndDate) {
    return "in_warranty";
  }
  return "out_of_warranty";
}
