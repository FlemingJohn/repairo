import { findLatestOpenTicket, findOptionalServiceTicket } from "../database/service-tickets-repository.js";
import type { ServiceTicket } from "../types.js";

export class NoOpenTicketError extends Error {}

export async function findCustomerTicket(
  ticketId: string | undefined,
  customerPhone: string | undefined,
): Promise<ServiceTicket> {
  if (ticketId !== undefined) {
    const ticket = await findOptionalServiceTicket(ticketId);
    const belongsToCustomer = ticket !== null && (customerPhone === undefined || ticket.customerPhone === customerPhone);
    if (belongsToCustomer) {
      return ticket;
    }
  }

  if (customerPhone === undefined) {
    throw new NoOpenTicketError("Send customerPhone so the customer's open ticket can be found");
  }

  const latestOpenTicket = await findLatestOpenTicket(customerPhone);
  if (latestOpenTicket === null) {
    throw new NoOpenTicketError(`There is no open ticket for ${customerPhone}. Call report_issue first`);
  }
  return latestOpenTicket;
}
