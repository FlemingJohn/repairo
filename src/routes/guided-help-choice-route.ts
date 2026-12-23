import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { setTicketStatus } from "../database/service-tickets-repository.js";
import { callingHoursText, indiaTimeText, isWithinCallingHours, nextCallingTimeText } from "../domain/calling-hours.js";
import type { GuidedHelpMode } from "../domain/parse-guided-help-mode.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { TicketStatus } from "../types.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { guidedHelpModeText, lookupTicketIdText, optionalPhoneText } from "./request-fields.js";

const ticketStatusForMode: Record<GuidedHelpMode, TicketStatus> = {
  text: "guided_text",
  marked_photo: "guided_marked_photo",
  video: "guided_video",
  call: "guided_call_started",
};

const guidedHelpChoiceShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  mode: guidedHelpModeText,
});

function callNotAvailableMessage(now: Date): string {
  return (
    `Voice calls are available from ${callingHoursText}. It is ${indiaTimeText(now)} now, ` +
    `so the next call can be ${nextCallingTimeText(now)}. ` +
    "Meanwhile you can try the step-by-step text, your marked photo or live video help right away."
  );
}

export async function guidedHelpChoiceRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-help-choices", async (request) => {
    const choice = guidedHelpChoiceShape.parse(request.body);
    const ticket = await findCustomerTicket(choice.ticketId, choice.customerPhone);
    const trace: TraceContext = { ticketId: ticket.ticketId, agentName: "repairo_service_agent", toolName: "choose_guided_help" };
    const now = new Date();

    if (choice.mode === "call" && !isWithinCallingHours(now)) {
      return {
        ticketId: ticket.ticketId,
        mode: choice.mode,
        available: false,
        availableHours: callingHoursText,
        messageForCustomer: callNotAvailableMessage(now),
      };
    }

    const ticketStatus = ticketStatusForMode[choice.mode];
    await runTracedStep(trace, "update_ticket_status", { ticketStatus }, () => setTicketStatus(ticket.ticketId, ticketStatus));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus, mode: choice.mode }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_id: ticket.ticketId,
        ticket_status: ticketStatus,
        guided_help_mode: choice.mode,
      }),
    );

    return { ticketId: ticket.ticketId, mode: choice.mode, available: true, ticketStatus };
  });
}
