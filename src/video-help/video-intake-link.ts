import { createHmac, timingSafeEqual } from "node:crypto";

const linkLifetimeInSeconds = 30 * 60;

export type VideoIntakeLinkCheck =
  | { isValid: true; customerPhone: string }
  | { isValid: false; reason: "malformed" | "expired" | "wrong_signature" };

function signLink(customerPhone: string, expiresAtSeconds: number, secret: string): string {
  return createHmac("sha256", secret).update(`intake.${customerPhone}.${expiresAtSeconds}`).digest("base64url");
}

export function createVideoIntakeToken(customerPhone: string, nowSeconds: number, secret: string): string {
  const expiresAtSeconds = nowSeconds + linkLifetimeInSeconds;
  const encodedPhone = Buffer.from(customerPhone).toString("base64url");
  return `${encodedPhone}.${expiresAtSeconds}.${signLink(customerPhone, expiresAtSeconds, secret)}`;
}

export function checkVideoIntakeToken(linkToken: string, nowSeconds: number, secret: string): VideoIntakeLinkCheck {
  const parts = linkToken.split(".");
  const [encodedPhone, expiresAtText, signature] = parts;
  if (parts.length !== 3 || encodedPhone === undefined || expiresAtText === undefined || signature === undefined) {
    return { isValid: false, reason: "malformed" };
  }

  const expiresAtSeconds = Number(expiresAtText);
  if (!Number.isInteger(expiresAtSeconds)) {
    return { isValid: false, reason: "malformed" };
  }

  const customerPhone = Buffer.from(encodedPhone, "base64url").toString();
  const expectedSignature = Buffer.from(signLink(customerPhone, expiresAtSeconds, secret));
  const receivedSignature = Buffer.from(signature);
  if (expectedSignature.length !== receivedSignature.length || !timingSafeEqual(expectedSignature, receivedSignature)) {
    return { isValid: false, reason: "wrong_signature" };
  }

  if (nowSeconds > expiresAtSeconds) {
    return { isValid: false, reason: "expired" };
  }

  return { isValid: true, customerPhone };
}

export function createVideoIntakeUrl(customerPhone: string, publicUrl: string, secret: string): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const token = createVideoIntakeToken(customerPhone, nowSeconds, secret);
  return `${publicUrl}/video-intake/${token}`;
}
