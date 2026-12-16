import { createHmac, timingSafeEqual } from "node:crypto";

const linkLifetimeInSeconds = 30 * 60;

export type VideoHelpLinkCheck =
  | { isValid: true; ticketId: string }
  | { isValid: false; reason: "malformed" | "expired" | "wrong_signature" };

function signLink(ticketId: string, expiresAtSeconds: number, secret: string): string {
  return createHmac("sha256", secret).update(`${ticketId}.${expiresAtSeconds}`).digest("base64url");
}

export function createVideoHelpLinkToken(ticketId: string, nowSeconds: number, secret: string): string {
  const expiresAtSeconds = nowSeconds + linkLifetimeInSeconds;
  return `${ticketId}.${expiresAtSeconds}.${signLink(ticketId, expiresAtSeconds, secret)}`;
}

export function checkVideoHelpLinkToken(linkToken: string, nowSeconds: number, secret: string): VideoHelpLinkCheck {
  const parts = linkToken.split(".");
  const [ticketId, expiresAtText, signature] = parts;
  if (parts.length !== 3 || ticketId === undefined || expiresAtText === undefined || signature === undefined) {
    return { isValid: false, reason: "malformed" };
  }

  const expiresAtSeconds = Number(expiresAtText);
  if (!Number.isInteger(expiresAtSeconds)) {
    return { isValid: false, reason: "malformed" };
  }

  const expectedSignature = Buffer.from(signLink(ticketId, expiresAtSeconds, secret));
  const receivedSignature = Buffer.from(signature);
  if (expectedSignature.length !== receivedSignature.length || !timingSafeEqual(expectedSignature, receivedSignature)) {
    return { isValid: false, reason: "wrong_signature" };
  }

  if (nowSeconds > expiresAtSeconds) {
    return { isValid: false, reason: "expired" };
  }

  return { isValid: true, ticketId };
}
