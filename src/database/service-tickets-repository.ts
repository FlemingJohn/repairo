import type {
  ApplianceType,
  NewServiceTicket,
  PaymentTiming,
  RepairStep,
  ServiceTicket,
  TicketStatus,
  VisitSlot,
  WarrantyStatus,
} from "../types.js";
import { finishedTicketStatuses, ticketStatusesStillBeingDiagnosed } from "../domain/ticket-stages.js";
import { database } from "./database-connection.js";

type ServiceTicketRow = {
  ticket_id: string;
  customer_phone: string;
  appliance_type: ServiceTicket["applianceType"];
  model: string;
  error_code: string;
  error_code_meaning: string;
  problem_description: string;
  warranty_status: ServiceTicket["warrantyStatus"];
  likely_part: string | null;
  repair_action: ServiceTicket["repairAction"];
  ticket_status: ServiceTicket["ticketStatus"];
  technician_id: string | null;
  payment_timing: ServiceTicket["paymentTiming"];
  payment_status: ServiceTicket["paymentStatus"];
  payment_link_url: string | null;
  repair_steps: RepairStep[];
  created_at: Date;
};

function toServiceTicket(row: ServiceTicketRow): ServiceTicket {
  return {
    ticketId: row.ticket_id,
    customerPhone: row.customer_phone,
    applianceType: row.appliance_type,
    model: row.model,
    errorCode: row.error_code,
    errorCodeMeaning: row.error_code_meaning,
    problemDescription: row.problem_description,
    warrantyStatus: row.warranty_status,
    likelyPart: row.likely_part,
    repairAction: row.repair_action,
    ticketStatus: row.ticket_status,
    technicianId: row.technician_id === null ? null : Number(row.technician_id),
    paymentTiming: row.payment_timing,
    paymentStatus: row.payment_status,
    paymentLinkUrl: row.payment_link_url,
    repairSteps: row.repair_steps,
    createdAt: row.created_at,
  };
}

export async function createServiceTicket(ticket: NewServiceTicket): Promise<void> {
  await database`
    insert into service_tickets (
      ticket_id, customer_phone, appliance_type, model, error_code, error_code_meaning,
      problem_description, warranty_status, likely_part, repair_action, ticket_status, repair_steps
    ) values (
      ${ticket.ticketId}, ${ticket.customerPhone}, ${ticket.applianceType}, ${ticket.model},
      ${ticket.errorCode}, ${ticket.errorCodeMeaning}, ${ticket.problemDescription},
      ${ticket.warrantyStatus}, ${ticket.likelyPart}, ${ticket.repairAction}, ${ticket.ticketStatus},
      ${database.json(ticket.repairSteps)}
    )
  `;
}

export async function updateServiceTicketDiagnosis(ticket: NewServiceTicket): Promise<void> {
  await database`
    update service_tickets set
      model = ${ticket.model},
      error_code = ${ticket.errorCode},
      error_code_meaning = ${ticket.errorCodeMeaning},
      problem_description = ${ticket.problemDescription},
      warranty_status = ${ticket.warrantyStatus},
      likely_part = ${ticket.likelyPart},
      repair_action = ${ticket.repairAction},
      ticket_status = ${ticket.ticketStatus},
      repair_steps = ${database.json(ticket.repairSteps)}
    where ticket_id = ${ticket.ticketId}
  `;
}

export async function findOptionalServiceTicket(ticketId: string): Promise<ServiceTicket | null> {
  const rows = await database<ServiceTicketRow[]>`
    select * from service_tickets where ticket_id = ${ticketId}
  `;
  const row = rows[0];
  return row === undefined ? null : toServiceTicket(row);
}

export async function findLatestOpenTicket(customerPhone: string): Promise<ServiceTicket | null> {
  const rows = await database<ServiceTicketRow[]>`
    select * from service_tickets
    where customer_phone = ${customerPhone}
      and ticket_status not in ${database(finishedTicketStatuses)}
    order by created_at desc
    limit 1
  `;
  const row = rows[0];
  return row === undefined ? null : toServiceTicket(row);
}

export async function findTicketStillBeingDiagnosed(
  customerPhone: string,
  applianceType: ApplianceType,
): Promise<ServiceTicket | null> {
  const rows = await database<ServiceTicketRow[]>`
    select * from service_tickets
    where customer_phone = ${customerPhone}
      and appliance_type = ${applianceType}
      and ticket_status in ${database(ticketStatusesStillBeingDiagnosed)}
    order by created_at desc
    limit 1
  `;
  const row = rows[0];
  return row === undefined ? null : toServiceTicket(row);
}

export async function findServiceTicket(ticketId: string): Promise<ServiceTicket> {
  const rows = await database<ServiceTicketRow[]>`
    select * from service_tickets where ticket_id = ${ticketId}
  `;

  const row = rows[0];
  if (row === undefined) {
    throw new Error(`No service ticket ${ticketId}`);
  }
  return toServiceTicket(row);
}

export async function hasSameFaultWithin30Days(
  customerPhone: string,
  applianceType: ApplianceType,
  errorCode: string,
  currentTicketId: string,
): Promise<boolean> {
  const rows = await database`
    select 1
    from service_tickets
    where customer_phone = ${customerPhone}
      and appliance_type = ${applianceType}
      and error_code = ${errorCode}
      and ticket_id <> ${currentTicketId}
      and created_at > now() - interval '30 days'
    limit 1
  `;
  return rows.length > 0;
}

export async function setTicketStatus(ticketId: string, ticketStatus: TicketStatus): Promise<void> {
  await database`update service_tickets set ticket_status = ${ticketStatus} where ticket_id = ${ticketId}`;
}

export async function recordWarrantyStatus(ticketId: string, warrantyStatus: WarrantyStatus): Promise<void> {
  await database`update service_tickets set warranty_status = ${warrantyStatus} where ticket_id = ${ticketId}`;
}

export async function recordPaymentTiming(ticketId: string, paymentTiming: PaymentTiming): Promise<void> {
  await database`update service_tickets set payment_timing = ${paymentTiming} where ticket_id = ${ticketId}`;
}

export async function assignTechnician(ticketId: string, technicianId: number): Promise<void> {
  await database`update service_tickets set technician_id = ${technicianId} where ticket_id = ${ticketId}`;
}

export async function recordVisitBooking(ticketId: string, visitDate: string, visitSlot: VisitSlot, visitNote: string | null): Promise<void> {
  await database`
    update service_tickets
    set ticket_status = 'visit_booked', visit_date = ${visitDate}, visit_slot = ${visitSlot}, visit_note = ${visitNote}
    where ticket_id = ${ticketId}
  `;
}

export async function recordTicketResolution(ticketId: string, partUsed: string): Promise<void> {
  await database`
    update service_tickets
    set ticket_status = 'resolved', part_used = ${partUsed}, resolved_at = now()
    where ticket_id = ${ticketId}
  `;
}

export async function recordPaymentLink(ticketId: string, paymentLinkId: string, paymentLinkUrl: string): Promise<void> {
  await database`
    update service_tickets
    set payment_link_id = ${paymentLinkId}, payment_link_url = ${paymentLinkUrl}, payment_status = 'pending'
    where ticket_id = ${ticketId}
  `;
}

export async function recordPaymentReceived(ticketId: string, amountPaidRupees: number): Promise<void> {
  await database`
    update service_tickets
    set payment_status = 'paid',
      amount_paid_rupees = ${amountPaidRupees},
      ticket_status = case when ticket_status in ('resolved', 'closed') then ticket_status else 'payment_received' end
    where ticket_id = ${ticketId}
  `;
}

export async function recordTicketFeedback(ticketId: string, rating: number, isWorking: boolean, feedbackComment: string | null): Promise<void> {
  await database`
    update service_tickets
    set rating = ${rating}, is_working = ${isWorking}, feedback_comment = ${feedbackComment}
    where ticket_id = ${ticketId}
  `;
}

export async function findTicketsOpenLongerThan(days: number): Promise<ServiceTicket[]> {
  const rows = await database<ServiceTicketRow[]>`
    select *
    from service_tickets
    where ticket_status not in ('resolved', 'escalated')
      and created_at < now() - make_interval(days => ${days})
    order by created_at
  `;
  return rows.map(toServiceTicket);
}
