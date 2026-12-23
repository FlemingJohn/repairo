import type { FastifyInstance } from "fastify";
import { z } from "zod";
import {
  hasSameFaultWithin30Days,
  recordTicketFeedback,
  setTicketStatus,
} from "../database/service-tickets-repository.js";
import { findEscalationReasons } from "../domain/find-escalation-reasons.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { lookupTicketIdText, optionalPhoneText } from "./request-fields.js";

const noErrorCode = "none";

const feedbackShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  rating: z.coerce.number().int().min(1).max(5),
  isWorking: z.union([z.boolean(), z.enum(["true", "false"]).transform((value) => value === "true")]),
  comment: z.string().max(300).optional(),
});

export async function feedbackRoute(server: FastifyInstance): Promise<void> {
  server.post("/feedback", async (request) => {
    const feedback = feedbackShape.parse(request.body);
    const ticket = await findCustomerTicket(feedback.ticketId, feedback.customerPhone);
    const trace: TraceContext = {
      ticketId: ticket.ticketId,
      agentName: "repairo_rating_flow",
      toolName: "submit_rating_form",
    };
    const feedbackComment = feedback.comment === undefined ? null : feedback.comment;
    await recordTicketFeedback(ticket.ticketId, feedback.rating, feedback.isWorking, feedbackComment);

    const hasErrorCode = ticket.errorCode !== noErrorCode;
    const sameFaultWithin30Days =
      hasErrorCode &&
      (await hasSameFaultWithin30Days(ticket.customerPhone, ticket.applianceType, ticket.errorCode, ticket.ticketId));

    const reasons = await runTracedStep(trace, "find_escalation_reasons", { rating: feedback.rating, isWorking: feedback.isWorking, sameFaultWithin30Days }, () =>
      findEscalationReasons({ rating: feedback.rating, isWorking: feedback.isWorking, sameFaultWithin30Days }),
    );
    const shouldEscalate = reasons.length > 0;

    if (shouldEscalate) {
      await setTicketStatus(ticket.ticketId, "escalated");
    }

    await runTracedStep(trace, "save_kipps_contact", { shouldEscalate }, () =>
      saveContactFields(ticket.customerPhone, {
        rating: feedback.rating,
        is_working: feedback.isWorking,
        ticket_status: shouldEscalate ? "escalated" : "closed",
        escalation_reasons: reasons.join(", "),
      }),
    );

    return { ticketId: ticket.ticketId, shouldEscalate, reasons };
  });
}
