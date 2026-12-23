import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { recordPaymentTiming } from "../database/service-tickets-repository.js";
import { partToQuote } from "../domain/spare-part-keys.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { createVisitPaymentLink } from "../workflows/create-visit-payment-link.js";
import { priceRepair } from "../workflows/price-repair.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { lookupTicketIdText, optionalPhoneText, paymentTimingText } from "./request-fields.js";

const paymentChoiceShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  timing: paymentTimingText,
});

export async function paymentChoiceRoute(server: FastifyInstance): Promise<void> {
  server.post("/payment-choices", async (request, reply) => {
    const choice = paymentChoiceShape.parse(request.body);
    const ticket = await findCustomerTicket(choice.ticketId, choice.customerPhone);
    const trace: TraceContext = { ticketId: ticket.ticketId, agentName: "repairo_service_agent", toolName: "choose_payment_timing" };

    if (ticket.warrantyStatus !== "out_of_warranty") {
      return reply.status(409).send({ error: `Ticket ${ticket.ticketId} is not a paid visit, so there is nothing to pay` });
    }

    const quote = await priceRepair(trace, ticket.applianceType, partToQuote(ticket.likelyPart));
    await runTracedStep(trace, "record_payment_timing", { timing: choice.timing }, () =>
      recordPaymentTiming(ticket.ticketId, choice.timing),
    );
    await runTracedStep(trace, "save_kipps_contact", { paymentTiming: choice.timing }, () =>
      saveContactFields(ticket.customerPhone, { payment_timing: choice.timing, quote_total_rupees: quote.totalRupees }),
    );

    if (choice.timing === "after_repair") {
      return {
        ticketId: ticket.ticketId,
        timing: choice.timing,
        estimateRupees: quote.totalRupees,
        paymentLinkUrl: null,
        messageForCustomer: `No problem. You pay after the repair, for the part actually used. Estimate: Rs ${quote.totalRupees}.`,
      };
    }

    const paymentLink = await createVisitPaymentLink(trace, ticket, quote);
    return {
      ticketId: ticket.ticketId,
      timing: choice.timing,
      estimateRupees: quote.totalRupees,
      paymentLinkUrl: paymentLink.paymentLinkUrl,
      messageForCustomer: `Please pay Rs ${quote.totalRupees} here: ${paymentLink.paymentLinkUrl}. We also sent the link by SMS.`,
    };
  });
}
