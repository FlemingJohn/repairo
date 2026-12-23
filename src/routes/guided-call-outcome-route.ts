import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { isSafetyRiskSummary } from "../domain/is-safety-risk-summary.js";
import type { TraceContext } from "../traces/run-traced-step.js";
import { escalateTicket } from "../workflows/escalate-ticket.js";
import { finishGuidedHelp } from "../workflows/finish-guided-help.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { lookupTicketIdText, optionalPhoneText } from "./request-fields.js";

const guidedCallOutcomeShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  isFixed: z.boolean(),
  callSummary: z.string(),
});

export async function guidedCallOutcomeRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-call-outcomes", async (request) => {
    const outcome = guidedCallOutcomeShape.parse(request.body);
    const ticket = await findCustomerTicket(outcome.ticketId, outcome.customerPhone);
    const trace: TraceContext = {
      ticketId: ticket.ticketId,
      agentName: "repairo_guided_repair",
      toolName: "report_call_outcome",
    };
    const result = isSafetyRiskSummary(outcome.callSummary)
      ? await escalateTicket(trace, ticket, "safety_risk", outcome.callSummary)
      : await finishGuidedHelp(trace, ticket, outcome.isFixed, outcome.callSummary);

    return { ticketId: ticket.ticketId, ...result };
  });
}
