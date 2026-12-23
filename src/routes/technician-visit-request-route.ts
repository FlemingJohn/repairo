import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { TraceContext } from "../traces/run-traced-step.js";
import { requestTechnicianVisit } from "../workflows/request-technician-visit.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { lookupTicketIdText, optionalPhoneText, optionalPurchaseDate } from "./request-fields.js";

const technicianVisitRequestShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  purchaseDate: optionalPurchaseDate,
});

export async function technicianVisitRequestRoute(server: FastifyInstance): Promise<void> {
  server.post("/technician-visit-requests", async (request) => {
    const visitRequest = technicianVisitRequestShape.parse(request.body);
    const ticket = await findCustomerTicket(visitRequest.ticketId, visitRequest.customerPhone);
    const trace: TraceContext = {
      ticketId: ticket.ticketId,
      agentName: "repairo_service_agent",
      toolName: "request_technician_visit",
    };
    const purchaseDate = visitRequest.purchaseDate === undefined ? null : visitRequest.purchaseDate;
    return requestTechnicianVisit(trace, ticket, purchaseDate);
  });
}
