import { recordTicketResolution, recordWarrantyStatus } from "../database/service-tickets-repository.js";
import { findSparePart } from "../database/spare-parts-repository.js";
import { addDays, toDateText } from "../domain/dates.js";
import { decideJobPayment, warrantyAfterInvoiceCheck, type JobPayment } from "../domain/decide-job-payment.js";
import { visitOnlyPartKey } from "../domain/spare-part-keys.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { sendWhatsappTemplate } from "../kipps/send-whatsapp-template.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket, TechnicianReport } from "../types.js";
import { createVisitPaymentLink } from "./create-visit-payment-link.js";
import { escalateTicket } from "./escalate-ticket.js";
import { priceRepair } from "./price-repair.js";

export type TechnicianJobResult = {
  ticketStatus: "resolved" | "escalated";
  payment: JobPayment | null;
  amountToCollectRupees: number | null;
  paymentLinkUrl: string | null;
  messageForTechnician: string;
};

function partNameForCustomer(partKey: string, partName: string): string {
  return partKey === visitOnlyPartKey ? "nothing" : partName;
}

async function settlePayment(
  trace: TraceContext,
  ticket: ServiceTicket,
  report: TechnicianReport,
): Promise<{ payment: JobPayment; amountToCollectRupees: number | null; paymentLinkUrl: string | null }> {
  if (ticket.warrantyStatus === null) {
    throw new Error(`Ticket ${ticket.ticketId} has no warranty status, so the visit cannot be settled`);
  }

  const warrantyStatus = warrantyAfterInvoiceCheck(ticket.warrantyStatus, report.invoiceCheck);
  if (warrantyStatus !== ticket.warrantyStatus) {
    await runTracedStep(trace, "record_warranty_status", { warrantyStatus, invoiceCheck: report.invoiceCheck }, () =>
      recordWarrantyStatus(ticket.ticketId, warrantyStatus),
    );
  }

  const payment = decideJobPayment(warrantyStatus, ticket.paymentStatus, ticket.paymentLinkUrl);
  if (payment === "collect_existing_link") {
    return { payment, amountToCollectRupees: null, paymentLinkUrl: ticket.paymentLinkUrl };
  }
  if (payment !== "create_link") {
    return { payment, amountToCollectRupees: null, paymentLinkUrl: null };
  }

  const quote = await priceRepair(trace, ticket.applianceType, report.partUsed);
  const paymentLink = await createVisitPaymentLink(trace, ticket, quote);
  return { payment, amountToCollectRupees: quote.totalRupees, paymentLinkUrl: paymentLink.paymentLinkUrl };
}

function messageForTechnician(payment: JobPayment, amountToCollectRupees: number | null, paymentLinkUrl: string | null): string {
  if (payment === "create_link") {
    return `Job closed. Please collect Rs ${amountToCollectRupees} from the customer here: ${paymentLinkUrl}. The customer also got this link by SMS.`;
  }
  if (payment === "collect_existing_link") {
    return `Job closed. The customer has not paid yet. Please collect the payment here: ${paymentLinkUrl}.`;
  }
  if (payment === "already_paid") {
    return "Job closed. The customer has already paid. Nothing to collect.";
  }
  return "Job closed. This repair is free under warranty. Nothing to collect.";
}

export async function closeTechnicianJob(
  trace: TraceContext,
  ticket: ServiceTicket,
  report: TechnicianReport,
  updateText: string,
): Promise<TechnicianJobResult> {
  if (!report.isProblemSolved) {
    await escalateTicket(trace, ticket, "technician_could_not_fix", `Technician: ${updateText}`);
    return {
      ticketStatus: "escalated",
      payment: null,
      amountToCollectRupees: null,
      paymentLinkUrl: null,
      messageForTechnician: "Noted. The service manager is alerted, will call the customer and arrange a revisit.",
    };
  }

  const partUsed = await findSparePart(ticket.applianceType, report.partUsed);
  const settlement = await settlePayment(trace, ticket, report);

  await runTracedStep(trace, "resolve_ticket", { partUsed: report.partUsed }, () =>
    recordTicketResolution(ticket.ticketId, report.partUsed),
  );
  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "resolved" }, () =>
    saveContactFields(ticket.customerPhone, {
      ticket_id: ticket.ticketId,
      ticket_status: "resolved",
      work_done: updateText,
      part_used: report.partUsed,
      needs_check_at_next_service: report.needsCheckAtNextService,
      follow_up_date: toDateText(addDays(new Date(), 1)),
    }),
  );
  await runTracedStep(trace, "send_repair_completed_template", { partUsed: report.partUsed }, () =>
    sendWhatsappTemplate(ticket.customerPhone, "repair_completed", [
      ticket.ticketId,
      partNameForCustomer(report.partUsed, partUsed.partName),
    ]),
  );

  return {
    ticketStatus: "resolved",
    ...settlement,
    messageForTechnician: messageForTechnician(settlement.payment, settlement.amountToCollectRupees, settlement.paymentLinkUrl),
  };
}
