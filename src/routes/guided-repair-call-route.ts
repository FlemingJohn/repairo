import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findServiceTicket, setTicketStatus } from "../database/service-tickets-repository.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const guidedRepairCallRequestShape = z.object({
  ticketId: z.string(),
});

export async function guidedRepairCallRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-repair-calls", async (request) => {
    const { ticketId } = guidedRepairCallRequestShape.parse(request.body);
    const trace: TraceContext = { ticketId, agentName: "repairo_service_agent", toolName: "start_guided_repair_call" };
    const ticket = await findServiceTicket(ticketId);

    await runTracedStep(trace, "mark_guided_call_started", { ticketStatus: "guided_call_started" }, () =>
      setTicketStatus(ticketId, "guided_call_started"),
    );
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "guided_call_started" }, () =>
      saveContactFields(ticket.customerPhone, { ticket_status: "guided_call_started" }),
    );

    return {
      ticketId,
      customerPhone: ticket.customerPhone,
      callRoomName: `repair-call-${ticketId}`,
    };
  });
}
