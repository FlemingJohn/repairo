import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  findLatestOpenTicket,
  findOptionalServiceTicket,
  findServiceTicket,
  recordWarrantyStatus,
  setTicketStatus,
} from "../../src/database/service-tickets-repository.js";
import { findSparePart } from "../../src/database/spare-parts-repository.js";
import { findTechnicianForAppliance } from "../../src/database/technicians-repository.js";
import { findLatestMarkedHelpToken } from "../../src/database/marked-help-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { createShortLink } from "../../src/links/create-short-link.js";
import { createPaymentLink } from "../../src/payments/create-payment-link.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  findServiceTicket: vi.fn(),
  findOptionalServiceTicket: vi.fn(),
  findLatestOpenTicket: vi.fn(),
  setTicketStatus: vi.fn(),
  recordWarrantyStatus: vi.fn(),
  assignTechnician: vi.fn(),
  recordPaymentLink: vi.fn(),
}));
vi.mock("../../src/database/spare-parts-repository.js", () => ({ findSparePart: vi.fn() }));
vi.mock("../../src/database/technicians-repository.js", () => ({ findTechnicianForAppliance: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/payments/create-payment-link.js", () => ({ createPaymentLink: vi.fn() }));
vi.mock("../../src/links/create-short-link.js", () => ({ createShortLink: vi.fn() }));
vi.mock("../../src/database/marked-help-repository.js", () => ({ findLatestMarkedHelpToken: vi.fn() }));

const guidedTicket = {
  ticketId: "RP-9",
  customerPhone: "+919600000001",
  applianceType: "air_conditioner",
  model: "",
  errorCode: "none",
  errorCodeMeaning: "none",
  problemDescription: "Remote display blank",
  warrantyStatus: null,
  likelyPart: null,
  repairAction: "guided_repair_call",
  ticketStatus: "guided_not_fixed",
  repairSteps: [
    { instruction: "Press the ON/OFF button on the remote", label: "Power button", box: null, point: null },
    { instruction: "Press MODE until the snowflake shows", label: "Cool mode", box: null, point: null },
  ],
  createdAt: new Date(),
} as Awaited<ReturnType<typeof findServiceTicket>>;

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
  vi.mocked(findServiceTicket).mockResolvedValue(guidedTicket);
  vi.mocked(findTechnicianForAppliance).mockResolvedValue({ id: 1, name: "Karthik", phone: "+910000000099" });
  vi.mocked(createShortLink).mockResolvedValue("https://repairo.test/h/abc123");
  vi.mocked(findLatestMarkedHelpToken).mockResolvedValue(null);
});

function post(url: string, body: object) {
  return server.inject({ method: "POST", url, headers: testApiKeyHeader, payload: body });
}

describe("POST /guided-help-choices", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("records the chosen mode so the Kipps workflow can act on it", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T06:00:00Z"));

    const response = await post("/guided-help-choices", { ticketId: "RP-9", mode: "voice call" });

    expect(response.json()).toEqual({
      ticketId: "RP-9",
      mode: "call",
      available: true,
      ticketStatus: "guided_call_started",
      steps: [],
      linkForCustomer: null,
      messageForCustomer: "You will get a call from us in a minute. Please keep your phone near the appliance.",
    });
    expect(setTicketStatus).toHaveBeenCalledWith("RP-9", "guided_call_started");
    expect(saveContactFields).toHaveBeenCalledWith("+919600000001", {
      ticket_id: "RP-9",
      ticket_status: "guided_call_started",
      guided_help_mode: "call",
    });
  });

  it("finds the customer's open ticket by phone when the agent sends a wrong ticket ID", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T06:00:00Z"));
    vi.mocked(findOptionalServiceTicket).mockResolvedValue(null);
    vi.mocked(findLatestOpenTicket).mockResolvedValue(guidedTicket);

    const response = await post("/guided-help-choices", { ticketId: "Fleming", customerPhone: "919600000001", mode: "video" });

    expect(response.statusCode).toBe(200);
    expect(findLatestOpenTicket).toHaveBeenCalledWith("+919600000001");
    expect(setTicketStatus).toHaveBeenCalledWith("RP-9", "guided_video");
  });

  it("says report_issue comes first when the customer has no open ticket", async () => {
    vi.mocked(findLatestOpenTicket).mockResolvedValue(null);

    const response = await post("/guided-help-choices", { customerPhone: "919600000001", mode: "text" });

    expect(response.statusCode).toBe(404);
    expect(response.json().error).toContain("Call report_issue first");
    expect(setTicketStatus).not.toHaveBeenCalled();
  });

  it("gives the exact video link and message, so the agent never writes a link itself", async () => {
    const response = await post("/guided-help-choices", { ticketId: "RP-9", customerPhone: "919600000001", mode: "video" });

    expect(response.json()).toMatchObject({
      mode: "video",
      linkForCustomer: "https://repairo.test/h/abc123",
      messageForCustomer: "Open this link and point your camera at the appliance: https://repairo.test/h/abc123\nWhen you finish, tap Back to WhatsApp.",
    });
    expect(vi.mocked(createShortLink).mock.calls[0]?.[0]).toContain("/video-help/RP-9.");
  });

  it("asks for a photo when photo help is picked before any photo was sent", async () => {
    const response = await post("/guided-help-choices", { ticketId: "RP-9", customerPhone: "919600000001", mode: "marked photo" });

    expect(response.json()).toMatchObject({ mode: "marked_photo", needsPhoto: true, linkForCustomer: null });
    expect(response.json().messageForCustomer).toContain("send me a photo");
    expect(setTicketStatus).not.toHaveBeenCalled();
  });

  it("gives the marked photo link when the customer's photo is saved", async () => {
    vi.mocked(findLatestMarkedHelpToken).mockResolvedValue("2e3c9e05-dee1-4650-b485-9587af55dcad");

    const response = await post("/guided-help-choices", { ticketId: "RP-9", customerPhone: "919600000001", mode: "marked_photo" });

    expect(response.json()).toMatchObject({ mode: "marked_photo", linkForCustomer: "https://repairo.test/h/abc123" });
    expect(vi.mocked(createShortLink).mock.calls[0]?.[0]).toContain("/marked-help/2e3c9e05-dee1-4650-b485-9587af55dcad");
    expect(setTicketStatus).toHaveBeenCalledWith("RP-9", "guided_marked_photo");
  });

  it("gives the saved text steps for step-by-step help", async () => {
    const response = await post("/guided-help-choices", { ticketId: "RP-9", customerPhone: "919600000001", mode: "text" });

    expect(response.json()).toMatchObject({
      mode: "text",
      steps: ["Press the ON/OFF button on the remote", "Press MODE until the snowflake shows"],
      linkForCustomer: null,
    });
  });

  it("does not start a voice call outside calling hours and says when calls are available", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T16:00:00Z"));

    const body = (await post("/guided-help-choices", { ticketId: "RP-9", mode: "call" })).json();

    expect(body).toMatchObject({ mode: "call", available: false, availableHours: "9 AM to 8 PM" });
    expect(body.messageForCustomer).toContain("tomorrow at 9 AM");
    expect(setTicketStatus).not.toHaveBeenCalled();
    expect(saveContactFields).not.toHaveBeenCalled();
  });

  it("still starts text help outside calling hours", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-22T16:00:00Z"));

    const body = (await post("/guided-help-choices", { ticketId: "RP-9", mode: "text" })).json();

    expect(body).toMatchObject({ mode: "text", available: true, ticketStatus: "guided_text" });
  });

  it("rejects a mode it does not offer", async () => {
    const response = await post("/guided-help-choices", { ticketId: "RP-9", mode: "fax" });
    expect(response.statusCode).toBe(400);
  });
});

describe("POST /technician-visit-requests", () => {
  it("asks for the purchase date when the warranty is not known yet", async () => {
    const response = await post("/technician-visit-requests", { ticketId: "RP-9", purchaseDate: "" });

    expect(response.json()).toMatchObject({ ticketId: "RP-9", action: "need_purchase_date", technicianVisit: null });
    expect(setTicketStatus).not.toHaveBeenCalled();
  });

  it("books a free visit when the purchase date shows it is in warranty", async () => {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const purchaseMonth = lastMonth.toISOString().slice(0, 7);

    const response = await post("/technician-visit-requests", { ticketId: "RP-9", purchaseDate: purchaseMonth });

    expect(response.json()).toMatchObject({ action: "book_free_visit" });
    expect(recordWarrantyStatus).toHaveBeenCalledWith("RP-9", "in_warranty");
    expect(createPaymentLink).not.toHaveBeenCalled();
  });

  it("quotes the visit charge only when no part was identified out of warranty", async () => {
    vi.mocked(findSparePart).mockResolvedValue({ partKey: "no_part", partName: "No spare part is needed", partPriceRupees: 0, visitChargeRupees: 399 });

    const response = await post("/technician-visit-requests", { ticketId: "RP-9", purchaseDate: "2019-01" });
    const body = response.json();

    expect(body.action).toBe("book_paid_visit");
    expect(findSparePart).toHaveBeenCalledWith("air_conditioner", "no_part");
    expect(body.technicianVisit.quote.totalRupees).toBe(399);
    expect(createPaymentLink).not.toHaveBeenCalled();
  });
});
