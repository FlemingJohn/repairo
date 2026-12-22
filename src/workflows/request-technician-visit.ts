import { recordWarrantyStatus, setTicketStatus } from "../database/service-tickets-repository.js";
import { checkWarrantyStatus } from "../domain/check-warranty-status.js";
import { customerMessageForAction } from "../domain/customer-messages.js";
import { decideVisitAction } from "../domain/decide-next-repair-action.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket, WarrantyStatus } from "../types.js";
import { confirmTechnicianVisit, type TechnicianVisit } from "./confirm-technician-visit.js";
import { planTechnicianVisit } from "./plan-technician-visit.js";

const visitOnlyPartKey = "no_part";

export type TechnicianVisitRequestResult = {
  ticketId: string;
  action: "need_purchase_date" | "book_free_visit" | "book_paid_visit";
  technicianVisit: TechnicianVisit | null;
  messageForCustomer: string;
};

async function findWarrantyStatus(
  trace: TraceContext,
  ticket: ServiceTicket,
  purchaseDate: string | null,
): Promise<WarrantyStatus | null> {
  if (purchaseDate === null) {
    return ticket.warrantyStatus;
  }
  const warrantyStatus = await runTracedStep(trace, "check_warranty_status", { purchaseDate }, () =>
    checkWarrantyStatus(new Date(purchaseDate), new Date()),
  );
  await runTracedStep(trace, "record_warranty_status", { warrantyStatus }, () =>
    recordWarrantyStatus(ticket.ticketId, warrantyStatus),
  );
  return warrantyStatus;
}

export async function requestTechnicianVisit(
  trace: TraceContext,
  ticket: ServiceTicket,
  purchaseDate: string | null,
): Promise<TechnicianVisitRequestResult> {
  const warrantyStatus = await findWarrantyStatus(trace, ticket, purchaseDate);

  if (warrantyStatus === null) {
    return {
      ticketId: ticket.ticketId,
      action: "need_purchase_date",
      technicianVisit: null,
      messageForCustomer: customerMessageForAction.need_purchase_date,
    };
  }

  const visitAction = decideVisitAction(warrantyStatus);
  const partToQuote = ticket.likelyPart === null ? visitOnlyPartKey : ticket.likelyPart;
  const visitPlan = await planTechnicianVisit(trace, ticket.applianceType, partToQuote, visitAction);

  await runTracedStep(trace, "update_ticket_status", { ticketStatus: visitAction }, () =>
    setTicketStatus(ticket.ticketId, visitAction),
  );
  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: visitAction }, () =>
    saveContactFields(ticket.customerPhone, {
      ticket_id: ticket.ticketId,
      ticket_status: visitAction,
      warranty_status: warrantyStatus,
      purchase_date: purchaseDate === null ? "" : purchaseDate,
    }),
  );

  const technicianVisit = await confirmTechnicianVisit(trace, ticket.customerPhone, visitPlan);

  return {
    ticketId: ticket.ticketId,
    action: visitAction,
    technicianVisit,
    messageForCustomer: customerMessageForAction[visitAction],
  };
}
