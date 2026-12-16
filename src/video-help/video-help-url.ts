import { environmentVariables } from "../config/environment-variables.js";
import { createVideoHelpLinkToken } from "./video-help-link.js";

export function createVideoHelpUrl(ticketId: string): string {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const linkToken = createVideoHelpLinkToken(ticketId, nowSeconds, environmentVariables.videoHelpLinkSecret);
  return `${environmentVariables.repairoPublicUrl}/video-help/${linkToken}`;
}
