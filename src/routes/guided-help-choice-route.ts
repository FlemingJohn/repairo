import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findServiceTicket, setTicketStatus } from "../database/service-tickets-repository.js";
import type { GuidedHelpMode } from "../domain/parse-guided-help-mode.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { TicketStatus } from "../types.js";
import { guidedHelpModeText } from "./request-fields.js";

const ticketStatusForMode: Record<GuidedHelpMode, TicketStatus> = {
  text: "guided_text",
  marked_photo: "guided_marked_photo",
  video: "guided_video",
  call: "guided_call_started",
};

const guidedHelpChoiceShape = z.object({
  ticketId: z.string().min(1),
  mode: guidedHelpModeText,
});

export async function guidedHelpChoiceRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-help-choices", async (request) => {
    const choice = guidedHelpChoiceShape.parse(request.body);
    const trace: TraceContext = { ticketId: choice.ticketId, agentName: "repairo_service_agent", toolName: "choose_guided_help" };
    const ticket = await findServiceTicket(choice.ticketId);
    const ticketStatus = ticketStatusForMode[choice.mode];

    await runTracedStep(trace, "update_ticket_status", { ticketStatus }, () => setTicketStatus(ticket.ticketId, ticketStatus));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus, mode: choice.mode }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_id: ticket.ticketId,
        ticket_status: ticketStatus,
        guided_help_mode: choice.mode,
      }),
    );

    return { ticketId: ticket.ticketId, mode: choice.mode, ticketStatus };
  });
}
