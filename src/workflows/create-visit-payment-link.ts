import { recordPaymentLink } from "../database/service-tickets-repository.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { createPaymentLink, type PaymentLink } from "../payments/create-payment-link.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { RepairQuote, ServiceTicket } from "../types.js";

export async function createVisitPaymentLink(
  trace: TraceContext,
  ticket: ServiceTicket,
  quote: RepairQuote,
): Promise<PaymentLink> {
  const paymentLink = await runTracedStep(trace, "create_payment_link", { totalRupees: quote.totalRupees }, () =>
    createPaymentLink(
      ticket.ticketId,
      ticket.customerPhone,
      quote.totalRupees,
      `Repairo repair ${ticket.ticketId}: ${quote.partName} and visit`,
    ),
  );

  await runTracedStep(trace, "record_payment_link", { paymentLinkId: paymentLink.paymentLinkId }, () =>
    recordPaymentLink(ticket.ticketId, paymentLink.paymentLinkId, paymentLink.paymentLinkUrl),
  );
  await runTracedStep(trace, "save_kipps_contact", { paymentStatus: "pending" }, () =>
    saveContactFields(ticket.customerPhone, {
      payment_status: "pending",
      payment_link_url: paymentLink.paymentLinkUrl,
      quote_total_rupees: quote.totalRupees,
    }),
  );

  return paymentLink;
}
