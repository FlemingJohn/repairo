import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isRazorpaySignatureValid } from "../src/payments/verify-razorpay-signature.js";

const webhookSecret = "test-webhook-secret";
const rawBody = '{"event":"payment_link.paid"}';
const correctSignature = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

describe("isRazorpaySignatureValid", () => {
  it("accepts a signature made with the webhook secret", () => {
    expect(isRazorpaySignatureValid(rawBody, correctSignature, webhookSecret)).toBe(true);
  });

  it("rejects a body that was changed after signing", () => {
    expect(isRazorpaySignatureValid('{"event":"payment_link.paid","amount":1}', correctSignature, webhookSecret)).toBe(false);
  });

  it("rejects a signature made with another secret", () => {
    const wrongSignature = createHmac("sha256", "another-secret").update(rawBody).digest("hex");
    expect(isRazorpaySignatureValid(rawBody, wrongSignature, webhookSecret)).toBe(false);
  });
});
