import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { findServiceTicket, recordPaymentReceived } from "../database/service-tickets-repository.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { isRazorpaySignatureValid } from "../payments/verify-razorpay-signature.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const paiseInOneRupee = 100;

const paymentLinkPaidShape = z.object({
  event: z.literal("payment_link.paid"),
  payload: z.object({
    payment_link: z.object({
      entity: z.object({
        id: z.string(),
        reference_id: z.string(),
        amount_paid: z.number(),
      }),
    }),
  }),
});

export async function paymentWebhookRoute(server: FastifyInstance): Promise<void> {
  server.addContentTypeParser("application/json", { parseAs: "string" }, (request, rawBody, done) => {
    done(null, rawBody);
  });

  server.post("/payment-webhooks", async (request, reply) => {
    const rawBody = request.body as string;
    const signature = request.headers["x-razorpay-signature"];

    if (typeof signature !== "string" || !isRazorpaySignatureValid(rawBody, signature, environmentVariables.razorpayWebhookSecret)) {
      return reply.status(401).send({ error: "Invalid Razorpay signature" });
    }

    const event = JSON.parse(rawBody) as { event: string };
    if (event.event !== "payment_link.paid") {
      return { handled: false, event: event.event };
    }

    const paidEvent = paymentLinkPaidShape.parse(event);
    const paymentLink = paidEvent.payload.payment_link.entity;
    const amountPaidRupees = paymentLink.amount_paid / paiseInOneRupee;
    const trace: TraceContext = { ticketId: paymentLink.reference_id, agentName: "razorpay", toolName: "payment_link_paid" };
    const ticket = await findServiceTicket(paymentLink.reference_id);

    await runTracedStep(trace, "record_payment", { paymentLinkId: paymentLink.id, amountPaidRupees }, () =>
      recordPaymentReceived(ticket.ticketId, amountPaidRupees),
    );
    await runTracedStep(trace, "save_kipps_contact", { paymentStatus: "paid" }, () =>
      saveContactFields(ticket.customerPhone, {
        payment_status: "paid",
        ticket_status: "payment_received",
        amount_paid_rupees: amountPaidRupees,
      }),
    );

    return { handled: true, ticketId: ticket.ticketId, amountPaidRupees };
  });
}
