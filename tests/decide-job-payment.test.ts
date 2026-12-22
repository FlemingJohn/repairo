import { describe, expect, it } from "vitest";
import { decideJobPayment, warrantyAfterInvoiceCheck } from "../src/domain/decide-job-payment.js";

describe("warrantyAfterInvoiceCheck", () => {
  it("turns a free visit into a paid one when the invoice does not match", () => {
    expect(warrantyAfterInvoiceCheck("in_warranty", "does_not_match")).toBe("out_of_warranty");
  });

  it("keeps the warranty when the invoice is confirmed or not checked", () => {
    expect(warrantyAfterInvoiceCheck("in_warranty", "confirmed")).toBe("in_warranty");
    expect(warrantyAfterInvoiceCheck("in_warranty", "not_checked")).toBe("in_warranty");
    expect(warrantyAfterInvoiceCheck("out_of_warranty", "confirmed")).toBe("out_of_warranty");
  });
});

describe("decideJobPayment", () => {
  it("charges nothing under warranty", () => {
    expect(decideJobPayment("in_warranty", null, null)).toBe("nothing_to_pay");
  });

  it("charges nothing when the customer already paid", () => {
    expect(decideJobPayment("out_of_warranty", "paid", "https://rzp.io/a")).toBe("already_paid");
  });

  it("collects the existing link when the customer chose to pay now but has not paid", () => {
    expect(decideJobPayment("out_of_warranty", "pending", "https://rzp.io/a")).toBe("collect_existing_link");
  });

  it("creates a new link when the customer chose to pay after the repair", () => {
    expect(decideJobPayment("out_of_warranty", null, null)).toBe("create_link");
  });
});
