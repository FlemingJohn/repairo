import { assignTechnician, recordPaymentLink } from "../database/service-tickets-repository.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { createPaymentLink } from "../payments/create-payment-link.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { RepairQuote, Technician } from "../types.js";
import type { TechnicianVisitPlan } from "./plan-technician-visit.js";

export type TechnicianVisit = {
  technician: Technician;
  quote: RepairQuote | null;
  paymentLinkUrl: string | null;
};

export async function confirmTechnicianVisit(
  trace: TraceContext,
  customerPhone: string,
  plan: TechnicianVisitPlan,
): Promise<TechnicianVisit> {
  await runTracedStep(trace, "assign_technician", { technicianId: plan.technician.id }, () =>
    assignTechnician(trace.ticketId, plan.technician.id),
  );

  if (plan.quote === null) {
    return { technician: plan.technician, quote: null, paymentLinkUrl: null };
  }

  const quote = plan.quote;
  const paymentLink = await runTracedStep(trace, "create_payment_link", { totalRupees: quote.totalRupees }, async () => {
    const createdLink = await createPaymentLink(
      trace.ticketId,
      customerPhone,
      quote.totalRupees,
      `Repairo repair ${trace.ticketId}: ${quote.partName} and visit`,
    );
    await recordPaymentLink(trace.ticketId, createdLink.paymentLinkId, createdLink.paymentLinkUrl);
    return createdLink;
  });

  await runTracedStep(trace, "save_kipps_contact", { paymentStatus: "pending" }, () =>
    saveContactFields(customerPhone, {
      payment_status: "pending",
      payment_link_url: paymentLink.paymentLinkUrl,
      quote_total_rupees: quote.totalRupees,
    }),
  );

  return { technician: plan.technician, quote, paymentLinkUrl: paymentLink.paymentLinkUrl };
}
