import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { readTechnicianReport } from "../ai/read-technician-report.js";
import { findServiceTicket, recordTicketResolution, setTicketStatus } from "../database/service-tickets-repository.js";
import { findSparePart, listSparePartChoices } from "../database/spare-parts-repository.js";
import { addDays, toDateText } from "../domain/dates.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { sendWhatsappTemplate } from "../kipps/send-whatsapp-template.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const technicianReportShape = z.object({
  ticketId: z.string(),
  voiceNoteText: z.string(),
});

export async function technicianReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/technician-reports", async (request) => {
    const reportRequest = technicianReportShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: reportRequest.ticketId,
      agentName: "repairo_service_agent",
      toolName: "submit_technician_report",
    };
    const ticket = await findServiceTicket(reportRequest.ticketId);

    const sparePartChoices = await listSparePartChoices(ticket.applianceType);
    const report = await runTracedStep(trace, "gemini_decision", reportRequest, () =>
      readTechnicianReport(reportRequest.voiceNoteText, sparePartChoices),
    );

    if (!report.isProblemSolved) {
      await setTicketStatus(ticket.ticketId, "escalated");
      await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "escalated" }, () =>
        saveContactFields(ticket.customerPhone, {
          ticket_status: "escalated",
          escalation_reasons: "technician_could_not_fix",
          work_done: reportRequest.voiceNoteText,
        }),
      );
      return { ticketId: ticket.ticketId, ticketStatus: "escalated", report };
    }

    await runTracedStep(trace, "resolve_ticket", report, () => recordTicketResolution(ticket.ticketId, report.partUsed));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "resolved" }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_status: "resolved",
        work_done: reportRequest.voiceNoteText,
        part_used: report.partUsed,
        needs_check_at_next_service: report.needsCheckAtNextService,
        follow_up_date: toDateText(addDays(new Date(), 1)),
      }),
    );

    const partUsed = await findSparePart(ticket.applianceType, report.partUsed);
    await runTracedStep(trace, "send_repair_completed_template", { partUsed: partUsed.partName }, () =>
      sendWhatsappTemplate(ticket.customerPhone, "repair_completed", [ticket.ticketId, partUsed.partName]),
    );

    return { ticketId: ticket.ticketId, ticketStatus: "resolved", report };
  });
}
