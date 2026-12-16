import { createHmac, timingSafeEqual } from "node:crypto";

export function isRazorpaySignatureValid(rawBody: string, signature: string, webhookSecret: string): boolean {
  const expectedSignature = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");

  const expectedBytes = Buffer.from(expectedSignature);
  const receivedBytes = Buffer.from(signature);

  if (expectedBytes.length !== receivedBytes.length) {
    return false;
  }
  return timingSafeEqual(expectedBytes, receivedBytes);
}
