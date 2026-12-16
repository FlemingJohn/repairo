import { recordTicketResolution, setTicketStatus } from "../database/service-tickets-repository.js";
import { addDays, toDateText } from "../domain/dates.js";
import { decideVisitAction } from "../domain/decide-next-repair-action.js";
import { detectSafetyRisk } from "../domain/detect-safety-risk.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket } from "../types.js";
import { confirmTechnicianVisit, type TechnicianVisit } from "./confirm-technician-visit.js";
import { planTechnicianVisit } from "./plan-technician-visit.js";

export type GuidedHelpResult = {
  ticketStatus: "resolved" | "urgent_safety_escalation" | "book_free_visit" | "book_paid_visit";
  technicianVisit: TechnicianVisit | null;
};

export async function finishGuidedHelp(
  trace: TraceContext,
  ticket: ServiceTicket,
  isFixed: boolean,
  helpSummary: string,
): Promise<GuidedHelpResult> {
  if (isFixed) {
    await runTracedStep(trace, "resolve_ticket", { helpSummary }, () => recordTicketResolution(ticket.ticketId, "no_part"));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "resolved" }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_status: "resolved",
        call_summary: helpSummary,
        follow_up_date: toDateText(addDays(new Date(), 1)),
      }),
    );
    return { ticketStatus: "resolved", technicianVisit: null };
  }

  if (detectSafetyRisk(helpSummary)) {
    await runTracedStep(trace, "update_ticket_status", { ticketStatus: "urgent_safety_escalation" }, () =>
      setTicketStatus(ticket.ticketId, "urgent_safety_escalation"),
    );
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "urgent_safety_escalation" }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_status: "urgent_safety_escalation",
        call_summary: helpSummary,
      }),
    );
    return { ticketStatus: "urgent_safety_escalation", technicianVisit: null };
  }

  if (ticket.warrantyStatus === null || ticket.likelyPart === null) {
    throw new Error(`Ticket ${ticket.ticketId} has no warranty status or likely part to plan a visit`);
  }

  const visitAction = decideVisitAction(ticket.warrantyStatus);
  const visitPlan = await planTechnicianVisit(trace, ticket.applianceType, ticket.likelyPart, visitAction);

  await runTracedStep(trace, "update_ticket_status", { ticketStatus: visitAction }, () =>
    setTicketStatus(ticket.ticketId, visitAction),
  );
  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: visitAction }, () =>
    saveContactFields(ticket.customerPhone, {
      ticket_status: visitAction,
      call_summary: helpSummary,
    }),
  );

  const technicianVisit = await confirmTechnicianVisit(trace, ticket.customerPhone, visitPlan);
  return { ticketStatus: visitAction, technicianVisit };
}
