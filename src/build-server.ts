import Fastify, { type FastifyInstance } from "fastify";
import { ZodError } from "zod";
import { conversationAuditRoute } from "./routes/conversation-audit-route.js";
import { feedbackRoute } from "./routes/feedback-route.js";
import { guidedCallOutcomeRoute } from "./routes/guided-call-outcome-route.js";
import { guidedHelpChoiceRoute } from "./routes/guided-help-choice-route.js";
import { healthRoute } from "./routes/health-route.js";
import { issueReportRoute } from "./routes/issue-report-route.js";
import { kippsEventRoute } from "./routes/kipps-event-route.js";
import { landingPageRoute } from "./routes/landing-page-route.js";
import { markedHelpRoute } from "./routes/marked-help-route.js";
import { shortLinkRoute } from "./routes/short-link-route.js";
import { openTicketCheckRoute } from "./routes/open-ticket-check-route.js";
import { paymentChoiceRoute } from "./routes/payment-choice-route.js";
import { paymentWebhookRoute } from "./routes/payment-webhook-route.js";
import { serviceManagerAlertRoute } from "./routes/service-manager-alert-route.js";
import { technicianReportRoute } from "./routes/technician-report-route.js";
import { technicianVisitRequestRoute } from "./routes/technician-visit-request-route.js";
import { videoHelpRoute } from "./routes/video-help-route.js";
import { videoIntakeLinkRoute } from "./routes/video-intake-link-route.js";
import { videoIntakeRoute } from "./routes/video-intake-route.js";
import { visitBookingRoute } from "./routes/visit-booking-route.js";
import { requireRepairoApiKey } from "./security/require-repairo-api-key.js";
import { NoOpenTicketError } from "./workflows/find-customer-ticket.js";

export type ServerOptions = {
  repairoApiKey: string;
  logRequests: boolean;
  landingFolder: string;
};

export async function buildServer(options: ServerOptions): Promise<FastifyInstance> {
  const server = Fastify({ logger: options.logRequests });

  requireRepairoApiKey(server, options.repairoApiKey);

  server.setErrorHandler<Error>((error, request, reply) => {
    if (error instanceof ZodError) {
      request.log.warn({ url: request.url, details: error.issues }, "rejected invalid request");
      return reply.status(400).send({ error: "Invalid request", details: error.issues });
    }
    if (error instanceof NoOpenTicketError) {
      request.log.warn({ url: request.url, reason: error.message }, "no open ticket");
      return reply.status(404).send({ error: error.message });
    }
    request.log.error(error);
    return reply.status(500).send({ error: error.message });
  });

  await server.register(landingPageRoute, { landingFolder: options.landingFolder });
  await server.register(healthRoute);
  await server.register(issueReportRoute);
  await server.register(guidedHelpChoiceRoute);
  await server.register(guidedCallOutcomeRoute);
  await server.register(technicianVisitRequestRoute);
  await server.register(paymentChoiceRoute);
  await server.register(visitBookingRoute);
  await server.register(technicianReportRoute);
  await server.register(feedbackRoute);
  await server.register(serviceManagerAlertRoute);
  await server.register(conversationAuditRoute);
  await server.register(openTicketCheckRoute);
  await server.register(paymentWebhookRoute);
  await server.register(kippsEventRoute);
  await server.register(videoHelpRoute);
  await server.register(videoIntakeRoute);
  await server.register(videoIntakeLinkRoute);
  await server.register(markedHelpRoute);
  await server.register(shortLinkRoute);

  return server;
}
