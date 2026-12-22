import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { reasonAboutIssue } from "../../src/ai/reason-about-issue.js";
import { createServiceTicket, hasSameFaultWithin30Days } from "../../src/database/service-tickets-repository.js";
import { findSparePart, listSparePartChoices } from "../../src/database/spare-parts-repository.js";
import { findTechnicianForAppliance } from "../../src/database/technicians-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { createPaymentLink } from "../../src/payments/create-payment-link.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/ai/reason-about-issue.js", () => ({ reasonAboutIssue: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  createServiceTicket: vi.fn(),
  hasSameFaultWithin30Days: vi.fn(),
  assignTechnician: vi.fn(),
  recordPaymentLink: vi.fn(),
}));
vi.mock("../../src/database/spare-parts-repository.js", () => ({
  listSparePartChoices: vi.fn(),
  findSparePart: vi.fn(),
}));
vi.mock("../../src/database/technicians-repository.js", () => ({ findTechnicianForAppliance: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/payments/create-payment-link.js", () => ({ createPaymentLink: vi.fn() }));

const acNotCooling = {
  customerPhone: "+910000000001",
  applianceType: "air_conditioner",
  applianceModel: "CX-15",
  errorCode: "E4",
  errorCodeMeaning: "Indoor coil temperature sensor fault",
  problemDescription: "AC cooling aagala, display la E4",
  purchaseDate: "2023-01-10",
};

const sensorFault = {
  outcome: "needs_technician" as const,
  likelyPart: "temperature_sensor",
  steps: [],
  reason: "E4 points to the temperature sensor",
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
  vi.mocked(hasSameFaultWithin30Days).mockResolvedValue(false);
  vi.mocked(listSparePartChoices).mockResolvedValue({ no_part: "No spare part is needed", temperature_sensor: "Temperature sensor" });
});

function reportIssue(body: object) {
  return server.inject({ method: "POST", url: "/issue-reports", headers: testApiKeyHeader, payload: body });
}

describe("POST /issue-reports", () => {
  it("escalates urgently when the reasoning model sees danger", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "dangerous", likelyPart: null, steps: [], reason: "smoke seen" });

    const response = await reportIssue({ ...acNotCooling, problemDescription: "Indoor unit la irundhu pugai varudhu" });

    expect(response.json().action).toBe("urgent_safety_escalation");
    expect(createServiceTicket).toHaveBeenCalledWith(expect.objectContaining({ repairAction: "urgent_safety_escalation" }));
    expect(saveContactFields).toHaveBeenCalledWith(
      "+910000000001",
      expect.objectContaining({ ticket_status: "escalated", escalation_reasons: "Safety risk reported" }),
    );
  });

  it("accepts what the WhatsApp agent really sends: loose appliance names and blank fields", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "fixable_now", likelyPart: null, steps: [], reason: "remote batteries" });

    const response = await reportIssue({
      customerPhone: "9677100001",
      applianceType: "AC",
      applianceModel: "",
      errorCode: "none",
      errorCodeMeaning: "",
      problemDescription: "Remote display is blank",
      purchaseDate: "",
      mediaUrls: "",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().action).toBe("guided_repair_call");
    expect(reasonAboutIssue).toHaveBeenCalledWith(
      expect.objectContaining({ applianceType: "air_conditioner", purchaseDate: null, errorCode: "none", mediaUrls: [] }),
      expect.anything(),
      expect.anything(),
    );
  });

  it("reads a purchase month and year as the first of that month", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "fixable_now", likelyPart: null, steps: [], reason: "dirty filter" });

    await reportIssue({ ...acNotCooling, purchaseDate: "March 2024" });

    expect(reasonAboutIssue).toHaveBeenCalledWith(expect.objectContaining({ purchaseDate: "2024-03-01" }), expect.anything(), expect.anything());
  });

  it("explains a purchase date it cannot read instead of failing silently", async () => {
    const response = await reportIssue({ ...acNotCooling, purchaseDate: "long time back" });

    expect(response.statusCode).toBe(400);
    expect(JSON.stringify(response.json().details)).toContain("March 2024");
    expect(reasonAboutIssue).not.toHaveBeenCalled();
  });

  it("offers a guided repair call when the customer can fix it", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "fixable_now", likelyPart: null, steps: [], reason: "dirty filter" });

    const response = await reportIssue({ ...acNotCooling, purchaseDate: "2026-01-10" });

    expect(response.json().action).toBe("guided_repair_call");
    expect(findTechnicianForAppliance).not.toHaveBeenCalled();
    expect(saveContactFields).toHaveBeenCalledWith("+910000000001", expect.objectContaining({ ticket_status: "guided_repair_call" }));
  });

  it("saves nothing when no technician can take a paid visit", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue(sensorFault);
    vi.mocked(findTechnicianForAppliance).mockRejectedValue(new Error("No active technician can repair air_conditioner"));

    const response = await reportIssue(acNotCooling);

    expect(response.statusCode).toBe(500);
    expect(response.json().error).toBe("No active technician can repair air_conditioner");
    expect(createServiceTicket).not.toHaveBeenCalled();
    expect(saveContactFields).not.toHaveBeenCalled();
  });

  it("creates a payment link for an out-of-warranty visit", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue(sensorFault);
    vi.mocked(findTechnicianForAppliance).mockResolvedValue({ id: 1, name: "Karthik", phone: "+910000000099" });
    vi.mocked(findSparePart).mockResolvedValue({
      partKey: "temperature_sensor",
      partName: "Temperature sensor",
      partPriceRupees: 850,
      visitChargeRupees: 399,
    });
    vi.mocked(createPaymentLink).mockResolvedValue({ paymentLinkId: "plink_1", paymentLinkUrl: "https://rzp.io/test" });

    const response = await reportIssue(acNotCooling);
    const body = response.json();

    expect(body.action).toBe("book_paid_visit");
    expect(body.technicianVisit.quote.totalRupees).toBe(1249);
    expect(body.technicianVisit.paymentLinkUrl).toBe("https://rzp.io/test");
    expect(createPaymentLink).toHaveBeenCalledWith(expect.stringMatching(/^RP-/), "+910000000001", 1249, expect.any(String));
  });
});
