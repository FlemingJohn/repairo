import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findServiceTicket } from "../database/service-tickets-repository.js";
import { isSafetyRiskSummary } from "../domain/is-safety-risk-summary.js";
import type { TraceContext } from "../traces/run-traced-step.js";
import { escalateTicket } from "../workflows/escalate-ticket.js";
import { finishGuidedHelp } from "../workflows/finish-guided-help.js";
import { ticketIdText } from "./request-fields.js";

const guidedCallOutcomeShape = z.object({
  ticketId: ticketIdText,
  isFixed: z.boolean(),
  callSummary: z.string(),
});

export async function guidedCallOutcomeRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-call-outcomes", async (request) => {
    const outcome = guidedCallOutcomeShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: outcome.ticketId,
      agentName: "repairo_guided_repair",
      toolName: "report_call_outcome",
    };
    const ticket = await findServiceTicket(outcome.ticketId);
    const result = isSafetyRiskSummary(outcome.callSummary)
      ? await escalateTicket(trace, ticket, "safety_risk", outcome.callSummary)
      : await finishGuidedHelp(trace, ticket, outcome.isFixed, outcome.callSummary);

    return { ticketId: ticket.ticketId, ...result };
  });
}
