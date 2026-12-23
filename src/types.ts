export const applianceTypes = [
  "air_conditioner",
  "refrigerator",
  "washing_machine",
  "television",
  "inverter",
] as const;

export type ApplianceType = (typeof applianceTypes)[number];

export type WarrantyStatus = "in_warranty" | "out_of_warranty";

export type RepairAction =
  | "urgent_safety_escalation"
  | "repeat_fault_escalation"
  | "human_review"
  | "guided_repair_call"
  | "need_purchase_date"
  | "book_free_visit"
  | "book_paid_visit";

export type TicketStatus =
  | RepairAction
  | "guided_text"
  | "guided_marked_photo"
  | "guided_video"
  | "guided_call_started"
  | "guided_not_fixed"
  | "payment_received"
  | "visit_booked"
  | "resolved"
  | "closed"
  | "escalated";

export type IssueReport = {
  customerPhone: string;
  applianceType: ApplianceType;
  applianceModel: string;
  errorCode: string;
  errorCodeMeaning: string;
  problemDescription: string;
  purchaseDate: string | null;
};

export const issueOutcomes = ["fixable_now", "needs_technician", "dangerous", "need_more_info"] as const;

export type IssueOutcome = (typeof issueOutcomes)[number];

export type RepairStep = {
  instruction: string;
  label: string;
  box: [number, number, number, number] | null;
  point: [number, number] | null;
};

export type IssueReasoning = {
  outcome: IssueOutcome;
  likelyPart: string | null;
  steps: RepairStep[];
  reason: string;
};

export const invoiceChecks = ["confirmed", "does_not_match", "not_checked"] as const;

export type InvoiceCheck = (typeof invoiceChecks)[number];

export type TechnicianReport = {
  isProblemSolved: boolean;
  partUsed: string;
  needsCheckAtNextService: boolean;
  invoiceCheck: InvoiceCheck;
};

export const paymentTimings = ["now", "after_repair"] as const;

export type PaymentTiming = (typeof paymentTimings)[number];

export type PaymentStatus = "pending" | "paid";

export type EscalationCheck = {
  rating: number;
  isWorking: boolean;
  sameFaultWithin30Days: boolean;
};

export const visitSlots = ["morning", "afternoon", "evening"] as const;

export type VisitSlot = (typeof visitSlots)[number];

export type SparePart = {
  partKey: string;
  partName: string;
  partPriceRupees: number | null;
  visitChargeRupees: number | null;
};

export type RepairQuote = {
  partName: string;
  partPriceRupees: number;
  visitChargeRupees: number;
  totalRupees: number;
};

export type ServiceTicket = {
  ticketId: string;
  customerPhone: string;
  applianceType: ApplianceType;
  model: string;
  errorCode: string;
  errorCodeMeaning: string;
  problemDescription: string;
  warrantyStatus: WarrantyStatus | null;
  likelyPart: string | null;
  repairAction: RepairAction;
  ticketStatus: TicketStatus;
  technicianId: number | null;
  paymentTiming: PaymentTiming | null;
  paymentStatus: PaymentStatus | null;
  paymentLinkUrl: string | null;
  repairSteps: RepairStep[];
  createdAt: Date;
};

export type NewServiceTicket = Omit<
  ServiceTicket,
  "createdAt" | "technicianId" | "paymentTiming" | "paymentStatus" | "paymentLinkUrl"
>;

export type Technician = {
  id: number;
  name: string;
  phone: string;
};
