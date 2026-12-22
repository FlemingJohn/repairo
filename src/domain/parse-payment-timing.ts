import type { PaymentTiming } from "../types.js";

const paymentTimingByAnswer: Record<string, PaymentTiming> = {
  now: "now",
  "pay now": "now",
  yes: "now",
  after_repair: "after_repair",
  "after repair": "after_repair",
  "after the repair": "after_repair",
  later: "after_repair",
  "pay later": "after_repair",
  after: "after_repair",
};

export function parsePaymentTiming(text: string): PaymentTiming | null {
  const answer = text.trim().toLowerCase().replace(/\s+/g, " ");
  const paymentTiming = paymentTimingByAnswer[answer];
  return paymentTiming === undefined ? null : paymentTiming;
}
