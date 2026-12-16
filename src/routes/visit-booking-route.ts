import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findServiceTicket, recordVisitBooking } from "../database/service-tickets-repository.js";
import { addDays, toDateText } from "../domain/dates.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const visitBookingShape = z.object({
  ticketId: z.string(),
  visitDate: z.string().date(),
});

export async function visitBookingRoute(server: FastifyInstance): Promise<void> {
  server.post("/visit-bookings", async (request) => {
    const booking = visitBookingShape.parse(request.body);
    const trace: TraceContext = { ticketId: booking.ticketId, agentName: "repairo_booking_flow", toolName: "confirm_visit_booking" };
    const ticket = await findServiceTicket(booking.ticketId);
    const reminderDate = toDateText(addDays(new Date(booking.visitDate), -1));

    await runTracedStep(trace, "record_visit_booking", booking, () => recordVisitBooking(ticket.ticketId, booking.visitDate));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "visit_booked" }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_status: "visit_booked",
        visit_date: booking.visitDate,
        reminder_at: reminderDate,
      }),
    );

    return { ticketId: ticket.ticketId, ticketStatus: "visit_booked", visitDate: booking.visitDate, reminderDate };
  });
}
