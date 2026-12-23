import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { createLiveSessionToken, intakeSessionTools, liveSessionModel } from "../ai/create-live-session-token.js";
import { environmentVariables } from "../config/environment-variables.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { IssueReport } from "../types.js";
import { buildIntakeSessionInstructions } from "../video-help/intake-session-instructions.js";
import { checkVideoIntakeToken } from "../video-help/video-intake-link.js";
import { handleIssueReport } from "../workflows/handle-issue-report.js";
import { applianceTypeText, optionalPurchaseDate, optionalText } from "./request-fields.js";

const videoHelpPageHtml = readFileSync(join(process.cwd(), "public", "video-help.html"), "utf8");

const linkParametersShape = z.object({ token: z.string() });

const submitShape = z.object({
  applianceType: applianceTypeText,
  problemDescription: z.string().min(1),
  errorCode: optionalText,
  applianceModel: optionalText,
  purchaseDate: optionalPurchaseDate,
});

function customerPhoneFromToken(token: string): string | null {
  const nowSeconds = Math.floor(Date.now() / 1000);
  const check = checkVideoIntakeToken(token, nowSeconds, environmentVariables.videoHelpLinkSecret);
  return check.isValid ? check.customerPhone : null;
}

function rejectInvalidLink(reply: FastifyReply) {
  return reply.status(410).send({ error: "This video link is invalid or has expired" });
}

export async function videoIntakeRoute(server: FastifyInstance): Promise<void> {
  server.get("/video-intake/:token", async (request, reply) => {
    const { token } = linkParametersShape.parse(request.params);
    if (customerPhoneFromToken(token) === null) {
      return reply.status(410).type("text/html; charset=utf-8").send("<h1>This video link has expired</h1>");
    }
    return reply.type("text/html; charset=utf-8").send(videoHelpPageHtml);
  });

  server.post("/video-intake/:token/session", async (request, reply) => {
    const { token } = linkParametersShape.parse(request.params);
    const customerPhone = customerPhoneFromToken(token);
    if (customerPhone === null) {
      return rejectInvalidLink(reply);
    }
    const language = "english";
    const trace: TraceContext = { ticketId: "intake", agentName: "repairo_video_intake", toolName: "start_video_intake" };
    const liveSessionToken = await runTracedStep(trace, "create_live_session_token", { model: liveSessionModel, language }, () =>
      createLiveSessionToken(buildIntakeSessionInstructions(language), intakeSessionTools, language),
    );
    return { liveSessionToken, model: liveSessionModel, mode: "intake" };
  });

  server.post("/video-intake/:token/submit", async (request, reply) => {
    const { token } = linkParametersShape.parse(request.params);
    const customerPhone = customerPhoneFromToken(token);
    if (customerPhone === null) {
      return rejectInvalidLink(reply);
    }
    const details = submitShape.parse(request.body);
    const issueReport: IssueReport = {
      customerPhone,
      applianceType: details.applianceType,
      applianceModel: details.applianceModel ?? "",
      errorCode: details.errorCode ?? "none",
      errorCodeMeaning: "none",
      problemDescription: details.problemDescription,
      purchaseDate: details.purchaseDate ?? null,
    };
    return handleIssueReport(issueReport, "submit_issue_details");
  });
}
