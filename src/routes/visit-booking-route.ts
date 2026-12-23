import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { recordVisitBooking } from "../database/service-tickets-repository.js";
import { addDays, isAfterToday, toDateText, todayInIndia } from "../domain/dates.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { visitSlots } from "../types.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { lookupTicketIdText, optionalPhoneText } from "./request-fields.js";

const visitBookingShape = z
  .object({
    ticketId: lookupTicketIdText,
    customerPhone: optionalPhoneText,
    visitDate: z.string().date(),
    visitSlot: z.enum(visitSlots),
    visitNote: z.string().max(300).optional(),
  })
  .refine((booking) => isAfterToday(booking.visitDate, todayInIndia(new Date())), {
    message: "Pick a visit day from tomorrow onwards",
    path: ["visitDate"],
  });

export async function visitBookingRoute(server: FastifyInstance): Promise<void> {
  server.post("/visit-bookings", async (request) => {
    const booking = visitBookingShape.parse(request.body);
    const ticket = await findCustomerTicket(booking.ticketId, booking.customerPhone);
    const trace: TraceContext = { ticketId: ticket.ticketId, agentName: "repairo_booking_flow", toolName: "confirm_visit_booking" };
    const reminderDate = toDateText(addDays(new Date(booking.visitDate), -1));
    const visitNote = booking.visitNote === undefined ? null : booking.visitNote;

    await runTracedStep(trace, "record_visit_booking", booking, () =>
      recordVisitBooking(ticket.ticketId, booking.visitDate, booking.visitSlot, visitNote),
    );
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "visit_booked" }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_status: "visit_booked",
        visit_date: booking.visitDate,
        visit_slot: booking.visitSlot,
        reminder_at: reminderDate,
      }),
    );

    return {
      ticketId: ticket.ticketId,
      ticketStatus: "visit_booked",
      visitDate: booking.visitDate,
      visitSlot: booking.visitSlot,
      reminderDate,
    };
  });
}
