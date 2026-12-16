import type { FastifyInstance } from "fastify";
import { findTicketsOpenLongerThan, setTicketStatus } from "../database/service-tickets-repository.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const maximumDaysTicketCanStayOpen = 3;

export async function openTicketCheckRoute(server: FastifyInstance): Promise<void> {
  server.post("/open-ticket-checks", async () => {
    const overdueTickets = await findTicketsOpenLongerThan(maximumDaysTicketCanStayOpen);

    for (const ticket of overdueTickets) {
      const trace: TraceContext = { ticketId: ticket.ticketId, agentName: "repairo_scheduler", toolName: "check_open_tickets" };

      await setTicketStatus(ticket.ticketId, "escalated");
      await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "escalated" }, () =>
        saveContactFields(ticket.customerPhone, {
          ticket_status: "escalated",
          escalation_reasons: "ticket_open_too_long",
        }),
      );
    }

    return {
      escalatedTickets: overdueTickets.map((ticket) => ({
        ticketId: ticket.ticketId,
        customerPhone: ticket.customerPhone,
      })),
    };
  });
}
