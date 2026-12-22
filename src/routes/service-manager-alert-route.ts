import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { setTicketStatus } from "../database/service-tickets-repository.js";
import { expertCallbackText } from "../domain/calling-hours.js";
import { escalationReasons, escalationReasonText } from "../domain/escalation-reasons.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { optionalTicketIdText, phoneText } from "./request-fields.js";

const noTicketYet = "none";

const serviceManagerAlertShape = z.object({
  customerPhone: phoneText,
  ticketId: optionalTicketIdText,
  reason: z.enum(escalationReasons),
});

export async function serviceManagerAlertRoute(server: FastifyInstance): Promise<void> {
  server.post("/service-manager-alerts", async (request) => {
    const alert = serviceManagerAlertShape.parse(request.body);
    const customerPhone = alert.customerPhone;
    const ticketId = alert.ticketId === undefined ? noTicketYet : alert.ticketId;
    const reasonText = escalationReasonText[alert.reason];
    const callbackText = expertCallbackText(new Date());
    const trace: TraceContext = { ticketId, agentName: "repairo_service_agent", toolName: "alert_service_manager" };

    if (alert.ticketId !== undefined) {
      await runTracedStep(trace, "update_ticket_status", { ticketStatus: "escalated" }, () =>
        setTicketStatus(ticketId, "escalated"),
      );
    }

    await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "escalated", reason: alert.reason }, () =>
      saveContactFields(customerPhone, {
        ticket_id: ticketId,
        ticket_status: "escalated",
        escalation_reasons: reasonText,
      }),
    );

    return {
      ticketId,
      alerted: true,
      reason: alert.reason,
      expertCallbackText: callbackText,
      messageForCustomer: `Our service expert has been alerted and will call you ${callbackText}. I am still here if you need anything.`,
    };
  });
}
