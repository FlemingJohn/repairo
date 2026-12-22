import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findServiceTicket } from "../database/service-tickets-repository.js";
import type { TraceContext } from "../traces/run-traced-step.js";
import { requestTechnicianVisit } from "../workflows/request-technician-visit.js";
import { optionalPurchaseDate, ticketIdText } from "./request-fields.js";

const technicianVisitRequestShape = z.object({
  ticketId: ticketIdText,
  purchaseDate: optionalPurchaseDate,
});

export async function technicianVisitRequestRoute(server: FastifyInstance): Promise<void> {
  server.post("/technician-visit-requests", async (request) => {
    const visitRequest = technicianVisitRequestShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: visitRequest.ticketId,
      agentName: "repairo_service_agent",
      toolName: "request_technician_visit",
    };
    const ticket = await findServiceTicket(visitRequest.ticketId);
    const purchaseDate = visitRequest.purchaseDate === undefined ? null : visitRequest.purchaseDate;
    return requestTechnicianVisit(trace, ticket, purchaseDate);
  });
}
