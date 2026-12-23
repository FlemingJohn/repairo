import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { createLiveSessionToken } from "../../src/ai/create-live-session-token.js";
import { findManualSections } from "../../src/database/manual-sections-repository.js";
import { findServiceTicket } from "../../src/database/service-tickets-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { createVideoHelpLinkToken } from "../../src/video-help/video-help-link.js";
import { finishGuidedHelp } from "../../src/workflows/finish-guided-help.js";
import { startTestServer } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({ findServiceTicket: vi.fn(), setTicketStatus: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/database/manual-sections-repository.js", () => ({ findManualSections: vi.fn() }));
vi.mock("../../src/ai/create-live-session-token.js", () => ({ createLiveSessionToken: vi.fn(), liveSessionModel: "gemini-4-live", repairSessionTools: [] }));
vi.mock("../../src/workflows/finish-guided-help.js", () => ({ finishGuidedHelp: vi.fn() }));

const ticket = {
  ticketId: "RP-5",
  customerPhone: "+910000000001",
  applianceType: "air_conditioner",
  model: "CX-15",
  errorCode: "E4",
  errorCodeMeaning: "Indoor coil temperature sensor fault",
  problemDescription: "AC cooling weak",
  warrantyStatus: "in_warranty",
  likelyPart: "no_part",
  repairAction: "guided_repair_call",
  ticketStatus: "guided_repair_call",
  createdAt: new Date(),
} as Awaited<ReturnType<typeof findServiceTicket>>;

const freshLink = () => createVideoHelpLinkToken("RP-5", Math.floor(Date.now() / 1000), "test-video-help-secret");
const expiredLink = () => createVideoHelpLinkToken("RP-5", Math.floor(Date.now() / 1000) - 3600, "test-video-help-secret");

let server: FastifyInstance;

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findServiceTicket).mockResolvedValue(ticket);
  vi.mocked(findManualSections).mockResolvedValue([{ topic: "Remote control", content: "MODE is top left." }]);
  vi.mocked(createLiveSessionToken).mockResolvedValue("auth_tokens/test-token");
});

describe("video help", () => {
  it("serves the page for a valid link without an API key", async () => {
    const response = await server.inject({ method: "GET", url: `/video-help/${freshLink()}` });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Repairo video help");
  });

  it("shows the expired page for an old link", async () => {
    const response = await server.inject({ method: "GET", url: `/video-help/${expiredLink()}` });
    expect(response.statusCode).toBe(410);
    expect(response.body).toContain("expired");
  });

  it("creates a live session with the ticket's manual", async () => {
    const response = await server.inject({ method: "POST", url: `/video-help/${freshLink()}/session` });

    expect(response.json()).toEqual({
      liveSessionToken: "auth_tokens/test-token",
      model: "gemini-4-live",
      appliance: "air_conditioner",
      applianceModel: "CX-15",
    });
    expect(findManualSections).toHaveBeenCalledWith("air_conditioner", "CX");
    expect(vi.mocked(createLiveSessionToken).mock.calls[0]?.[0]).toContain("MODE is top left.");
  });

  it("starts video help with the general manual when the customer gave no model or code", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...ticket, model: "", errorCode: "none", errorCodeMeaning: "none" });

    const response = await server.inject({ method: "POST", url: `/video-help/${freshLink()}/session` });

    expect(response.statusCode).toBe(200);
    expect(findManualSections).toHaveBeenCalledWith("air_conditioner", null);
    const instructions = vi.mocked(createLiveSessionToken).mock.calls[0]?.[0];
    expect(instructions).toContain("Model: not known");
    expect(instructions).toContain("Error code: none given");
    expect(instructions).toContain("Read the buttons, labels and\n  symbols you can actually see on the camera");
    expect(instructions).toContain("Never end the help on your own");
    expect(instructions).toContain("Speak only in English");
    expect(vi.mocked(createLiveSessionToken).mock.calls[0]?.[2]).toBe("english");
    expect(instructions).toContain("Point only at a button whose printed label or symbol you can actually read");
  });

  it("speaks Tamil when the customer wrote the problem in Tamil", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({ ...ticket, problemDescription: "ரிமோட் வேலை செய்யவில்லை" });

    await server.inject({ method: "POST", url: `/video-help/${freshLink()}/session` });

    expect(vi.mocked(createLiveSessionToken).mock.calls[0]?.[2]).toBe("tamil");
    expect(vi.mocked(createLiveSessionToken).mock.calls[0]?.[0]).toContain("Speak only in Tamil");
  });

  it("refuses a session for an expired link", async () => {
    const response = await server.inject({ method: "POST", url: `/video-help/${expiredLink()}/session` });
    expect(response.statusCode).toBe(410);
    expect(createLiveSessionToken).not.toHaveBeenCalled();
  });

  it("finishes the ticket with the video help outcome and the WhatsApp number to return to", async () => {
    vi.mocked(finishGuidedHelp).mockResolvedValue({ ticketStatus: "resolved" });

    const response = await server.inject({
      method: "POST",
      url: `/video-help/${freshLink()}/outcome`,
      payload: { isFixed: true, whatWasSeen: "Filter cleaned, E4 gone" },
    });

    expect(response.json()).toEqual({ ticketId: "RP-5", ticketStatus: "resolved", whatsappNumber: "910000000088" });
    expect(finishGuidedHelp).toHaveBeenCalledWith(expect.anything(), ticket, true, "Video help: Filter cleaned, E4 gone");
  });

  it("escalates instead of finishing when a safety risk was seen on video", async () => {
    const response = await server.inject({
      method: "POST",
      url: `/video-help/${freshLink()}/outcome`,
      payload: { isFixed: false, whatWasSeen: "Safety risk: sparks near the plug" },
    });

    expect(response.json().ticketStatus).toBe("escalated");
    expect(finishGuidedHelp).not.toHaveBeenCalled();
    expect(saveContactFields).toHaveBeenCalledWith(
      "+910000000001",
      expect.objectContaining({ ticket_status: "escalated", escalation_reasons: "Safety risk reported" }),
    );
  });

  it("serves the page script", async () => {
    const response = await server.inject({ method: "GET", url: "/video-help-assets/video-help.js" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("highlight_area");
  });
});
