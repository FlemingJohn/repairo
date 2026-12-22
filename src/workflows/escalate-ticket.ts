import { setTicketStatus } from "../database/service-tickets-repository.js";
import { escalationReasonText, type EscalationReason } from "../domain/escalation-reasons.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket } from "../types.js";

export async function escalateTicket(
  trace: TraceContext,
  ticket: ServiceTicket,
  reason: EscalationReason,
  summary: string,
): Promise<{ ticketStatus: "escalated" }> {
  await runTracedStep(trace, "update_ticket_status", { ticketStatus: "escalated", reason }, () =>
    setTicketStatus(ticket.ticketId, "escalated"),
  );
  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "escalated", reason }, () =>
    saveContactFields(ticket.customerPhone, {
      ticket_id: ticket.ticketId,
      ticket_status: "escalated",
      escalation_reasons: escalationReasonText[reason],
      call_summary: summary,
    }),
  );
  return { ticketStatus: "escalated" };
}
