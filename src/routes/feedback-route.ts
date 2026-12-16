import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  findServiceTicket,
  hasSameFaultWithin30Days,
  recordTicketRating,
  setTicketStatus,
} from "../database/service-tickets-repository.js";
import { findEscalationReasons } from "../domain/find-escalation-reasons.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const noErrorCode = "none";

const feedbackShape = z.object({
  ticketId: z.string(),
  rating: z.number().int().min(1).max(5),
});

export async function feedbackRoute(server: FastifyInstance): Promise<void> {
  server.post("/feedback", async (request) => {
    const feedback = feedbackShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: feedback.ticketId,
      agentName: "repairo_service_agent",
      toolName: "check_feedback_escalation",
    };
    const ticket = await findServiceTicket(feedback.ticketId);
    await recordTicketRating(ticket.ticketId, feedback.rating);

    const hasErrorCode = ticket.errorCode !== noErrorCode;
    const sameFaultWithin30Days =
      hasErrorCode &&
      (await hasSameFaultWithin30Days(ticket.customerPhone, ticket.applianceType, ticket.errorCode, ticket.ticketId));

    const reasons = await runTracedStep(trace, "find_escalation_reasons", { rating: feedback.rating, sameFaultWithin30Days }, () =>
      findEscalationReasons({ rating: feedback.rating, sameFaultWithin30Days }),
    );
    const shouldEscalate = reasons.length > 0;

    if (shouldEscalate) {
      await setTicketStatus(ticket.ticketId, "escalated");
    }

    await runTracedStep(trace, "save_kipps_contact", { shouldEscalate }, () =>
      saveContactFields(ticket.customerPhone, {
        rating: feedback.rating,
        ticket_status: shouldEscalate ? "escalated" : "resolved",
        escalation_reasons: reasons.join(", "),
      }),
    );

    return { ticketId: ticket.ticketId, shouldEscalate, reasons };
  });
}
