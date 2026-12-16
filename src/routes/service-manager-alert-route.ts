import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { findServiceTicket } from "../database/service-tickets-repository.js";
import { sendWhatsappTemplate } from "../kipps/send-whatsapp-template.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";

const alertReasonText = {
  safety_risk: "Safety risk reported",
  repeat_fault: "Same fault again within 30 days",
  human_review: "Diagnosis unclear, needs a person",
  low_rating: "Customer unhappy after the repair",
};

const serviceManagerAlertShape = z.object({
  ticketId: z.string(),
  reason: z.enum(["safety_risk", "repeat_fault", "human_review", "low_rating"]),
});

export async function serviceManagerAlertRoute(server: FastifyInstance): Promise<void> {
  server.post("/service-manager-alerts", async (request) => {
    const alert = serviceManagerAlertShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: alert.ticketId,
      agentName: "repairo_n8n",
      toolName: "alert_service_manager",
    };
    const ticket = await findServiceTicket(alert.ticketId);
    const reasonText = alertReasonText[alert.reason];

    await runTracedStep(trace, "send_service_manager_alert", { reason: alert.reason }, () =>
      sendWhatsappTemplate(environmentVariables.serviceManagerPhone, "service_manager_alert", [
        ticket.ticketId,
        reasonText,
        ticket.customerPhone,
      ]),
    );

    return { ticketId: ticket.ticketId, alerted: true, reason: alert.reason };
  });
}
