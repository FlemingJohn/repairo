import { recordTicketResolution, setTicketStatus } from "../database/service-tickets-repository.js";
import { addDays, toDateText } from "../domain/dates.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket } from "../types.js";

export type GuidedHelpResult = {
  ticketStatus: "resolved" | "guided_not_fixed";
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
        ticket_id: ticket.ticketId,
        ticket_status: "resolved",
        call_summary: helpSummary,
        follow_up_date: toDateText(addDays(new Date(), 1)),
      }),
    );
    return { ticketStatus: "resolved" };
  }

  await runTracedStep(trace, "update_ticket_status", { ticketStatus: "guided_not_fixed" }, () =>
    setTicketStatus(ticket.ticketId, "guided_not_fixed"),
  );
  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "guided_not_fixed" }, () =>
    saveContactFields(ticket.customerPhone, {
      ticket_id: ticket.ticketId,
      ticket_status: "guided_not_fixed",
      call_summary: helpSummary,
    }),
  );
  return { ticketStatus: "guided_not_fixed" };
}
