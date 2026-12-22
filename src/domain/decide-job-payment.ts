import type { InvoiceCheck, PaymentStatus, WarrantyStatus } from "../types.js";

export type JobPayment = "nothing_to_pay" | "already_paid" | "collect_existing_link" | "create_link";

export function warrantyAfterInvoiceCheck(warrantyStatus: WarrantyStatus, invoiceCheck: InvoiceCheck): WarrantyStatus {
  if (invoiceCheck === "does_not_match") {
    return "out_of_warranty";
  }
  return warrantyStatus;
}

export function decideJobPayment(
  warrantyStatus: WarrantyStatus,
  paymentStatus: PaymentStatus | null,
  paymentLinkUrl: string | null,
): JobPayment {
  if (warrantyStatus === "in_warranty") {
    return "nothing_to_pay";
  }
  if (paymentStatus === "paid") {
    return "already_paid";
  }
  if (paymentStatus === "pending" && paymentLinkUrl !== null) {
    return "collect_existing_link";
  }
  return "create_link";
}
