import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { reasonAboutIssue } from "../../src/ai/reason-about-issue.js";
import {
  createServiceTicket,
  findTicketStillBeingDiagnosed,
  hasSameFaultWithin30Days,
  updateServiceTicketDiagnosis,
} from "../../src/database/service-tickets-repository.js";
import { findSparePart, listSparePartChoices } from "../../src/database/spare-parts-repository.js";
import { findTechnicianForAppliance } from "../../src/database/technicians-repository.js";
import { readRecentCustomerMedia } from "../../src/kipps/read-recent-customer-media.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { fetchMedia } from "../../src/media/fetch-media.js";
import { savePhotoForMarking } from "../../src/workflows/save-photo-for-marking.js";
import { createPaymentLink } from "../../src/payments/create-payment-link.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/ai/reason-about-issue.js", () => ({ reasonAboutIssue: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  createServiceTicket: vi.fn(),
  findTicketStillBeingDiagnosed: vi.fn(),
  hasSameFaultWithin30Days: vi.fn(),
  updateServiceTicketDiagnosis: vi.fn(),
  assignTechnician: vi.fn(),
  recordPaymentLink: vi.fn(),
}));
vi.mock("../../src/database/spare-parts-repository.js", () => ({
  listSparePartChoices: vi.fn(),
  findSparePart: vi.fn(),
}));
vi.mock("../../src/database/technicians-repository.js", () => ({ findTechnicianForAppliance: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/kipps/read-recent-customer-media.js", () => ({ readRecentCustomerMedia: vi.fn() }));
vi.mock("../../src/media/fetch-media.js", () => ({ fetchMedia: vi.fn() }));
vi.mock("../../src/database/issue-diagnoses-repository.js", () => ({
  findIssueDiagnosis: vi.fn(),
  findUndeliveredDiagnosis: vi.fn(async () => null),
  markDiagnosisDelivered: vi.fn(),
  saveDiagnosisFailure: vi.fn(),
  saveDiagnosisResult: vi.fn(),
  startIssueDiagnosis: vi.fn(async () => 1),
}));
vi.mock("../../src/workflows/save-photo-for-marking.js", () => ({ savePhotoForMarking: vi.fn() }));
vi.mock("../../src/payments/create-payment-link.js", () => ({ createPaymentLink: vi.fn() }));
vi.mock("../../src/links/create-short-link.js", () => ({ createShortLink: vi.fn(async () => "https://repairo.test/h/video01") }));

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
  vi.mocked(findTicketStillBeingDiagnosed).mockResolvedValue(null);
  vi.mocked(readRecentCustomerMedia).mockResolvedValue([]);
  vi.mocked(fetchMedia).mockResolvedValue([]);
  vi.mocked(savePhotoForMarking).mockResolvedValue("https://repairo.test/marked-help/token-1");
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
      expect.objectContaining({ applianceType: "air_conditioner", purchaseDate: null, errorCode: "none" }),
      expect.anything(),
      expect.anything(),
    );
  });

  it("reads the customer's photos from the Kipps chat and ignores a link the agent made up", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "fixable_now", likelyPart: null, steps: [], reason: "remote batteries" });

    const response = await reportIssue({
      ...acNotCooling,
      mediaUrls: "https://repairo.example/uploads/panasonic-remote.jpg",
    });

    expect(response.statusCode).toBe(200);
    expect(readRecentCustomerMedia).toHaveBeenCalledWith("+910000000001", expect.any(Date));
    expect(reasonAboutIssue).toHaveBeenCalledWith(expect.anything(), expect.anything(), []);
  });

  it("keeps one ticket while the same appliance is still being diagnosed", async () => {
    vi.mocked(findTicketStillBeingDiagnosed).mockResolvedValue({ ticketId: "RP-7", repairSteps: [] } as unknown as Awaited<ReturnType<typeof findTicketStillBeingDiagnosed>>);
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "fixable_now", likelyPart: null, steps: [], reason: "remote batteries" });

    const response = await reportIssue(acNotCooling);

    expect(response.json().ticketId).toBe("RP-7");
    expect(updateServiceTicketDiagnosis).toHaveBeenCalledWith(expect.objectContaining({ ticketId: "RP-7", ticketStatus: "guided_repair_call" }));
    expect(createServiceTicket).not.toHaveBeenCalled();
  });

  it("answers a photo sent after the diagnosis at once, without diagnosing again", async () => {
    const remoteSteps = [{ instruction: "Press the ON/OFF button", label: "Power button", box: null, point: null }];
    vi.mocked(findTicketStillBeingDiagnosed).mockResolvedValue({
      ticketId: "RP-7",
      applianceType: "air_conditioner",
      problemDescription: acNotCooling.problemDescription,
      warrantyStatus: null,
      repairSteps: remoteSteps,
    } as unknown as Awaited<ReturnType<typeof findTicketStillBeingDiagnosed>>);
    vi.mocked(fetchMedia).mockResolvedValue([{ mimeType: "image/jpeg", base64: "cGhvdG8=" }]);

    const response = await reportIssue(acNotCooling);

    expect(response.json()).toMatchObject({
      ticketId: "RP-7",
      action: "guided_repair_call",
      steps: remoteSteps,
      markedHelpUrl: "https://repairo.test/marked-help/token-1",
    });
    expect(reasonAboutIssue).not.toHaveBeenCalled();
    expect(savePhotoForMarking).toHaveBeenCalledWith(expect.anything(), "air_conditioner", { mimeType: "image/jpeg", base64: "cGhvdG8=" }, remoteSteps);
  });

  it("gives the saved diagnosis without thinking again when the agent repeats the same problem", async () => {
    const remoteSteps = [{ instruction: "Press the ON/OFF button", label: "Power button", box: null, point: null }];
    vi.mocked(findTicketStillBeingDiagnosed).mockResolvedValue({
      ticketId: "RP-7",
      applianceType: "air_conditioner",
      problemDescription: acNotCooling.problemDescription,
      warrantyStatus: null,
      repairSteps: remoteSteps,
    } as unknown as Awaited<ReturnType<typeof findTicketStillBeingDiagnosed>>);

    const response = await reportIssue(acNotCooling);

    expect(response.json()).toMatchObject({ ticketId: "RP-7", action: "guided_repair_call", steps: remoteSteps, markedHelpUrl: null });
    expect(reasonAboutIssue).not.toHaveBeenCalled();
    expect(savePhotoForMarking).not.toHaveBeenCalled();
  });

  it("diagnoses again with the new photo when the customer describes a different problem", async () => {
    vi.mocked(findTicketStillBeingDiagnosed).mockResolvedValue({
      ticketId: "RP-7",
      applianceType: "air_conditioner",
      problemDescription: "I dont know how to use my AC remote",
      warrantyStatus: null,
      repairSteps: [{ instruction: "Press the ON/OFF button", label: "Power button", box: null, point: null }],
    } as unknown as Awaited<ReturnType<typeof findTicketStillBeingDiagnosed>>);
    vi.mocked(fetchMedia).mockResolvedValue([{ mimeType: "image/jpeg", base64: "bGVhaw==" }]);
    vi.mocked(reasonAboutIssue).mockResolvedValue({ outcome: "dangerous", likelyPart: null, steps: [], reason: "water near wiring" });

    const response = await reportIssue({ ...acNotCooling, problemDescription: "Now water is leaking near the plug" });

    expect(reasonAboutIssue).toHaveBeenCalled();
    expect(response.json()).toMatchObject({ ticketId: "RP-7", action: "urgent_safety_escalation" });
    expect(savePhotoForMarking).not.toHaveBeenCalled();
  });

  it("marks the newest photo when the customer sent more than one", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue({
      outcome: "fixable_now",
      likelyPart: null,
      steps: [{ instruction: "Clean the filter", label: "Air filter", box: null, point: null }],
      reason: "dusty filter",
    });
    vi.mocked(fetchMedia).mockResolvedValue([
      { mimeType: "image/jpeg", base64: "b2xkZXI=" },
      { mimeType: "image/jpeg", base64: "bmV3ZXN0" },
    ]);

    await reportIssue(acNotCooling);

    expect(savePhotoForMarking).toHaveBeenCalledWith(expect.anything(), "air_conditioner", { mimeType: "image/jpeg", base64: "bmV3ZXN0" }, expect.anything());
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

  it("quotes an out-of-warranty visit without creating a payment link yet", async () => {
    vi.mocked(reasonAboutIssue).mockResolvedValue(sensorFault);
    vi.mocked(findTechnicianForAppliance).mockResolvedValue({ id: 1, name: "Karthik", phone: "+910000000099" });
    vi.mocked(findSparePart).mockResolvedValue({
      partKey: "temperature_sensor",
      partName: "Temperature sensor",
      partPriceRupees: 850,
      visitChargeRupees: 399,
    });

    const response = await reportIssue(acNotCooling);
    const body = response.json();

    expect(body.action).toBe("book_paid_visit");
    expect(body.technicianVisit.quote.totalRupees).toBe(1249);
    expect(createPaymentLink).not.toHaveBeenCalled();
  });
});
