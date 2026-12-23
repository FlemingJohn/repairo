import { z } from "zod";
import { normalizeIndianPhone } from "../domain/normalize-indian-phone.js";
import { parseApplianceType } from "../domain/parse-appliance-type.js";
import { parseGuidedHelpMode } from "../domain/parse-guided-help-mode.js";
import { parsePaymentTiming } from "../domain/parse-payment-timing.js";
import { parsePurchaseDate, purchaseDateFormatHint } from "../domain/parse-purchase-date.js";
import { applianceTypes } from "../types.js";

const notGivenAnswers = [
  "",
  "none",
  "no",
  "nil",
  "na",
  "n/a",
  "null",
  "unknown",
  "not known",
  "not sure",
  "dont know",
  "don't know",
];

function treatNotGivenAsMissing(value: unknown): unknown {
  if (value === null) {
    return undefined;
  }
  const isNotGiven = typeof value === "string" && notGivenAnswers.includes(value.trim().toLowerCase());
  return isNotGiven ? undefined : value;
}

export const optionalText = z.preprocess(treatNotGivenAsMissing, z.string().optional());

const ticketIdPattern = /^RP-\d+$/;

export const phoneText = z.string().transform((text, context) => {
  const digitCount = text.replace(/\D/g, "").length;
  if (digitCount < 10 || digitCount > 15) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Use the customer's WhatsApp number with country code, for example 919876543210, not "${text}"`,
    });
    return z.NEVER;
  }
  return normalizeIndianPhone(text);
});

export const ticketIdText = z
  .string()
  .transform((text) => text.trim().toUpperCase())
  .refine((ticketId) => ticketIdPattern.test(ticketId), {
    message: "Use a ticket ID like RP-1797955989270 from report_issue, not a name. Leave it out if there is no ticket",
  });

export const optionalTicketIdText = z.preprocess(treatNotGivenAsMissing, ticketIdText.optional());

function keepOnlyRealTicketId(value: unknown): unknown {
  if (typeof value !== "string") {
    return undefined;
  }
  const ticketId = value.trim().toUpperCase();
  return ticketIdPattern.test(ticketId) ? ticketId : undefined;
}

export const lookupTicketIdText = z.preprocess(keepOnlyRealTicketId, z.string().optional());

export const optionalPhoneText = z.preprocess(treatNotGivenAsMissing, phoneText.optional());

export const applianceTypeText = z.string().transform((text, context) => {
  const applianceType = parseApplianceType(text);
  if (applianceType === null) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Unknown appliance "${text}". Use one of: ${applianceTypes.join(", ")}`,
    });
    return z.NEVER;
  }
  return applianceType;
});

const purchaseDateText = z.string().transform((text, context) => {
  const purchaseDate = parsePurchaseDate(text);
  if (purchaseDate === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: purchaseDateFormatHint });
    return z.NEVER;
  }
  return purchaseDate;
});

export const optionalPurchaseDate = z.preprocess(treatNotGivenAsMissing, purchaseDateText.optional());

export const paymentTimingText = z.string().transform((text, context) => {
  const paymentTiming = parsePaymentTiming(text);
  if (paymentTiming === null) {
    context.addIssue({ code: z.ZodIssueCode.custom, message: `Unknown payment timing "${text}". Use now or after_repair` });
    return z.NEVER;
  }
  return paymentTiming;
});

export const guidedHelpModeText = z.string().transform((text, context) => {
  const mode = parseGuidedHelpMode(text);
  if (mode === null) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: `Unknown help mode "${text}". Use one of: text, marked_photo, video, call`,
    });
    return z.NEVER;
  }
  return mode;
});
