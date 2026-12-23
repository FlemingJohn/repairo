import { randomBytes } from "node:crypto";
import { environmentVariables } from "../config/environment-variables.js";
import { saveHelpLink } from "../database/help-links-repository.js";

const codeBytes = 6;

export async function createShortLink(targetUrl: string): Promise<string> {
  const code = randomBytes(codeBytes).toString("base64url");
  await saveHelpLink(code, targetUrl);
  return `${environmentVariables.repairoPublicUrl}/h/${code}`;
}
