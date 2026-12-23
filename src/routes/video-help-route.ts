import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { createLiveSessionToken, liveSessionModel, repairSessionTools } from "../ai/create-live-session-token.js";
import { environmentVariables } from "../config/environment-variables.js";
import { findManualSections } from "../database/manual-sections-repository.js";
import { findServiceTicket } from "../database/service-tickets-repository.js";
import { findModelSeries } from "../domain/find-model-series.js";
import { isSafetyRiskSummary } from "../domain/is-safety-risk-summary.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { languageFromCustomerText } from "../video-help/help-languages.js";
import { buildLiveSessionInstructions } from "../video-help/live-session-instructions.js";
import { checkVideoHelpLinkToken } from "../video-help/video-help-link.js";
import { escalateTicket } from "../workflows/escalate-ticket.js";
import { finishGuidedHelp } from "../workflows/finish-guided-help.js";

const publicFolder = join(process.cwd(), "public");
const videoHelpPageHtml = readFileSync(join(publicFolder, "video-help.html"), "utf8");
const videoHelpScript = readFileSync(join(publicFolder, "video-help.js"), "utf8");

const linkParametersShape = z.object({ linkToken: z.string() });

const videoHelpOutcomeShape = z.object({
  isFixed: z.boolean(),
  whatWasSeen: z.string(),
});

const expiredLinkPageHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Repairo video help</title></head>
<body style="font-family:system-ui,sans-serif;padding:32px;max-width:520px;margin:auto">
<h1>This video help link has expired</h1>
<p>Please ask for a new link in your Repairo WhatsApp chat.</p></body></html>`;

function readTicketIdFromLink(linkToken: string): string | null {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const check = checkVideoHelpLinkToken(linkToken, nowSeconds, environmentVariables.videoHelpLinkSecret);
  return check.isValid ? check.ticketId : null;
}

function rejectInvalidLink(reply: FastifyReply) {
  return reply.status(410).send({ error: "This video help link is invalid or has expired" });
}

export async function videoHelpRoute(server: FastifyInstance): Promise<void> {
  server.get("/video-help-assets/video-help.js", async (request, reply) => {
    return reply.type("text/javascript; charset=utf-8").send(videoHelpScript);
  });

  server.get("/video-help/:linkToken", async (request, reply) => {
    const { linkToken } = linkParametersShape.parse(request.params);
    if (readTicketIdFromLink(linkToken) === null) {
      return reply.status(410).type("text/html; charset=utf-8").send(expiredLinkPageHtml);
    }
    return reply.type("text/html; charset=utf-8").send(videoHelpPageHtml);
  });

  server.post("/video-help/:linkToken/session", async (request, reply) => {
    const { linkToken } = linkParametersShape.parse(request.params);
    const ticketId = readTicketIdFromLink(linkToken);
    if (ticketId === null) {
      return rejectInvalidLink(reply);
    }

    const trace: TraceContext = { ticketId, agentName: "repairo_video_help", toolName: "start_video_help" };
    const ticket = await findServiceTicket(ticketId);
    const language = languageFromCustomerText(ticket.problemDescription);
    const manualSections = await runTracedStep(trace, "load_manual_sections", { model: ticket.model }, () =>
      findManualSections(ticket.applianceType, findModelSeries(ticket.model)),
    );
    const liveSessionToken = await runTracedStep(trace, "create_live_session_token", { model: liveSessionModel, language }, () =>
      createLiveSessionToken(buildLiveSessionInstructions(ticket, manualSections, language), repairSessionTools, language),
    );

    return {
      liveSessionToken,
      model: liveSessionModel,
      appliance: ticket.applianceType,
      applianceModel: ticket.model,
    };
  });

  server.post("/video-help/:linkToken/outcome", async (request, reply) => {
    const { linkToken } = linkParametersShape.parse(request.params);
    const ticketId = readTicketIdFromLink(linkToken);
    if (ticketId === null) {
      return rejectInvalidLink(reply);
    }

    const outcome = videoHelpOutcomeShape.parse(request.body);
    const trace: TraceContext = { ticketId, agentName: "repairo_video_help", toolName: "report_repair_outcome" };
    const ticket = await findServiceTicket(ticketId);
    const helpSummary = `Video help: ${outcome.whatWasSeen}`;
    const result = isSafetyRiskSummary(outcome.whatWasSeen)
      ? await escalateTicket(trace, ticket, "safety_risk", helpSummary)
      : await finishGuidedHelp(trace, ticket, outcome.isFixed, helpSummary);

    return { ticketId, ...result, whatsappNumber: environmentVariables.repairoWhatsappNumber };
  });
}
