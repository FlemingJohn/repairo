import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { readTechnicianReport } from "../ai/read-technician-report.js";
import { findServiceTicket } from "../database/service-tickets-repository.js";
import { listSparePartChoices } from "../database/spare-parts-repository.js";
import { findTechnicianById } from "../database/technicians-repository.js";
import { normalizeIndianPhone } from "../domain/normalize-indian-phone.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { TicketStatus } from "../types.js";
import { closeTechnicianJob } from "../workflows/close-technician-job.js";
import { phoneText, ticketIdText } from "./request-fields.js";

const statusesThatCanBeClosed: TicketStatus[] = ["visit_booked", "payment_received"];

const technicianReportShape = z.object({
  ticketId: ticketIdText,
  technicianPhone: phoneText,
  voiceNoteText: z.string().min(1),
});

export async function technicianReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/technician-reports", async (request, reply) => {
    const reportRequest = technicianReportShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: reportRequest.ticketId,
      agentName: "repairo_service_agent",
      toolName: "submit_technician_report",
    };
    const ticket = await findServiceTicket(reportRequest.ticketId);

    if (!statusesThatCanBeClosed.includes(ticket.ticketStatus)) {
      return reply.status(409).send({
        accepted: false,
        reason: `Ticket ${ticket.ticketId} is ${ticket.ticketStatus}. A job update is accepted only after the visit is booked.`,
      });
    }

    if (ticket.technicianId === null) {
      return reply.status(409).send({ accepted: false, reason: `No technician is assigned to ticket ${ticket.ticketId}.` });
    }
    const assignedTechnician = await findTechnicianById(ticket.technicianId);
    const senderPhone = reportRequest.technicianPhone;
    if (normalizeIndianPhone(assignedTechnician.phone) !== senderPhone) {
      return reply.status(403).send({
        accepted: false,
        reason: `This number is not the technician assigned to ticket ${ticket.ticketId}.`,
      });
    }

    const sparePartChoices = await listSparePartChoices(ticket.applianceType);
    const report = await runTracedStep(trace, "read_technician_report", { voiceNoteText: reportRequest.voiceNoteText }, () =>
      readTechnicianReport(reportRequest.voiceNoteText, sparePartChoices),
    );
    const result = await closeTechnicianJob(trace, ticket, report, reportRequest.voiceNoteText);

    return { accepted: true, ticketId: ticket.ticketId, report, ...result };
  });
}
