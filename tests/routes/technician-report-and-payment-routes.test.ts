import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { readTechnicianReport } from "../../src/ai/read-technician-report.js";
import {
  findOptionalServiceTicket,
  findServiceTicket,
  recordPaymentTiming,
  recordTicketResolution,
  recordWarrantyStatus,
} from "../../src/database/service-tickets-repository.js";
import { findSparePart, listSparePartChoices } from "../../src/database/spare-parts-repository.js";
import { findTechnicianById } from "../../src/database/technicians-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { sendWhatsappTemplate } from "../../src/kipps/send-whatsapp-template.js";
import { createPaymentLink } from "../../src/payments/create-payment-link.js";
import type { ServiceTicket } from "../../src/types.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  findServiceTicket: vi.fn(),
  findOptionalServiceTicket: vi.fn(),
  findLatestOpenTicket: vi.fn(),
  setTicketStatus: vi.fn(),
  recordTicketResolution: vi.fn(),
  recordWarrantyStatus: vi.fn(),
  recordPaymentLink: vi.fn(),
  recordPaymentTiming: vi.fn(),
}));
vi.mock("../../src/database/spare-parts-repository.js", () => ({ listSparePartChoices: vi.fn(), findSparePart: vi.fn() }));
vi.mock("../../src/database/technicians-repository.js", () => ({ findTechnicianById: vi.fn() }));
vi.mock("../../src/ai/read-technician-report.js", () => ({ readTechnicianReport: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/kipps/send-whatsapp-template.js", () => ({ sendWhatsappTemplate: vi.fn() }));
vi.mock("../../src/payments/create-payment-link.js", () => ({ createPaymentLink: vi.fn() }));

const bookedVisit: ServiceTicket = {
  ticketId: "RP-11",
  customerPhone: "+919677100001",
  applianceType: "air_conditioner",
  model: "CX-15",
  errorCode: "E4",
  errorCodeMeaning: "Sensor fault",
  problemDescription: "Not cooling",
  warrantyStatus: "out_of_warranty",
  likelyPart: "temperature_sensor",
  repairAction: "book_paid_visit",
  ticketStatus: "visit_booked",
  technicianId: 1,
  paymentTiming: "after_repair",
  paymentStatus: null,
  paymentLinkUrl: null,
  repairSteps: [],
  createdAt: new Date(),
};

const fixedWithSensor = {
  isProblemSolved: true,
  partUsed: "temperature_sensor",
  needsCheckAtNextService: false,
  invoiceCheck: "not_checked" as const,
};

let server: FastifyInstance;

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findOptionalServiceTicket).mockImplementation((ticketId) => findServiceTicket(ticketId));
  vi.mocked(findServiceTicket).mockResolvedValue(bookedVisit);
  vi.mocked(findTechnicianById).mockResolvedValue({ id: 1, name: "Karthik", phone: "+919566200001" });
  vi.mocked(listSparePartChoices).mockResolvedValue({ no_part: "No spare part is needed", temperature_sensor: "Temperature sensor" });
  vi.mocked(findSparePart).mockResolvedValue({
    partKey: "temperature_sensor",
    partName: "Temperature sensor",
    partPriceRupees: 850,
    visitChargeRupees: 399,
  });
  vi.mocked(createPaymentLink).mockResolvedValue({ paymentLinkId: "plink_11", paymentLinkUrl: "https://rzp.io/after" });
  vi.mocked(readTechnicianReport).mockResolvedValue(fixedWithSensor);
});

function post(url: string, body: object) {
  return server.inject({ method: "POST", url, headers: testApiKeyHeader, payload: body });
}

function reportJob(overrides: object = {}) {
  return post("/technician-reports", {
    ticketId: "RP-11",
    technicianPhone: "9566200001",
    voiceNoteText: "RP-11 done, replaced temperature sensor, cooling fine",
    ...overrides,
  });
}

describe("POST /technician-reports", () => {
  it("refuses a job update from a number that is not the assigned technician", async () => {
    const response = await reportJob({ technicianPhone: "9677100001" });

    expect(response.statusCode).toBe(403);
    expect(response.json().accepted).toBe(false);
    expect(readTechnicianReport).not.toHaveBeenCalled();
    expect(recordTicketResolution).not.toHaveBeenCalled();
  });

  it("refuses a job update for a ticket whose visit is not booked", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...bookedVisit, ticketStatus: "closed" });

    const response = await reportJob();

    expect(response.statusCode).toBe(409);
    expect(recordTicketResolution).not.toHaveBeenCalled();
    expect(sendWhatsappTemplate).not.toHaveBeenCalled();
  });

  it("closes a pay-after-repair job and creates a link for the actual part for the technician to collect", async () => {
    const response = await reportJob();
    const body = response.json();

    expect(body).toMatchObject({ accepted: true, ticketStatus: "resolved", payment: "create_link", amountToCollectRupees: 1249 });
    expect(body.messageForTechnician).toContain("collect Rs 1249");
    expect(createPaymentLink).toHaveBeenCalledWith("RP-11", "+919677100001", 1249, expect.any(String));
    expect(recordTicketResolution).toHaveBeenCalledWith("RP-11", "temperature_sensor");
    expect(sendWhatsappTemplate).toHaveBeenCalledWith("+919677100001", "repair_completed", ["RP-11", "Temperature sensor"]);
  });

  it("hands the technician the existing link when the customer chose to pay now but has not paid", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({
      ...bookedVisit,
      paymentTiming: "now",
      paymentStatus: "pending",
      paymentLinkUrl: "https://rzp.io/before",
    });

    const body = (await reportJob()).json();

    expect(body.payment).toBe("collect_existing_link");
    expect(body.paymentLinkUrl).toBe("https://rzp.io/before");
    expect(createPaymentLink).not.toHaveBeenCalled();
  });

  it("charges nothing for a warranty repair with a confirmed invoice", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...bookedVisit, warrantyStatus: "in_warranty", paymentTiming: null });
    vi.mocked(readTechnicianReport).mockResolvedValue({ ...fixedWithSensor, invoiceCheck: "confirmed" });

    const body = (await reportJob()).json();

    expect(body.payment).toBe("nothing_to_pay");
    expect(createPaymentLink).not.toHaveBeenCalled();
  });

  it("turns a warranty visit into a paid one when the invoice does not match", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...bookedVisit, warrantyStatus: "in_warranty", paymentTiming: null });
    vi.mocked(readTechnicianReport).mockResolvedValue({ ...fixedWithSensor, invoiceCheck: "does_not_match" });

    const body = (await reportJob()).json();

    expect(recordWarrantyStatus).toHaveBeenCalledWith("RP-11", "out_of_warranty");
    expect(body.payment).toBe("create_link");
  });

  it("escalates when the technician could not fix it and sends no completion message", async () => {
    vi.mocked(readTechnicianReport).mockResolvedValue({ ...fixedWithSensor, isProblemSolved: false });

    const body = (await reportJob({ voiceNoteText: "RP-11 compressor gone, need to come back" })).json();

    expect(body.ticketStatus).toBe("escalated");
    expect(saveContactFields).toHaveBeenCalledWith(
      "+919677100001",
      expect.objectContaining({ ticket_status: "escalated", escalation_reasons: "Technician could not fix it, a revisit is needed" }),
    );
    expect(sendWhatsappTemplate).not.toHaveBeenCalled();
  });

  it("says nothing was replaced when no part was used", async () => {
    vi.mocked(readTechnicianReport).mockResolvedValue({ ...fixedWithSensor, partUsed: "no_part" });
    vi.mocked(findSparePart).mockResolvedValue({ partKey: "no_part", partName: "No spare part is needed", partPriceRupees: 0, visitChargeRupees: 399 });

    await reportJob();

    expect(sendWhatsappTemplate).toHaveBeenCalledWith("+919677100001", "repair_completed", ["RP-11", "nothing"]);
  });
});

describe("POST /payment-choices", () => {
  it("creates the payment link now when the customer wants to pay now", async () => {
    const body = (await post("/payment-choices", { ticketId: "RP-11", timing: "pay now" })).json();

    expect(body).toMatchObject({ timing: "now", estimateRupees: 1249, paymentLinkUrl: "https://rzp.io/after" });
    expect(recordPaymentTiming).toHaveBeenCalledWith("RP-11", "now");
  });

  it("creates no link when the customer wants to pay after the repair", async () => {
    const body = (await post("/payment-choices", { ticketId: "RP-11", timing: "later" })).json();

    expect(body).toMatchObject({ timing: "after_repair", paymentLinkUrl: null });
    expect(createPaymentLink).not.toHaveBeenCalled();
  });

  it("refuses a payment choice for a warranty visit", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...bookedVisit, warrantyStatus: "in_warranty" });

    const response = await post("/payment-choices", { ticketId: "RP-11", timing: "now" });

    expect(response.statusCode).toBe(409);
    expect(createPaymentLink).not.toHaveBeenCalled();
  });
});
