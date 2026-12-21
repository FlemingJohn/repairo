import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { createLiveSessionToken } from "../../src/ai/create-live-session-token.js";
import { findManualSections } from "../../src/database/manual-sections-repository.js";
import { findServiceTicket } from "../../src/database/service-tickets-repository.js";
import { createVideoHelpLinkToken } from "../../src/video-help/video-help-link.js";
import { finishGuidedHelp } from "../../src/workflows/finish-guided-help.js";
import { startTestServer } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({ findServiceTicket: vi.fn() }));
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

  it("refuses a session for an expired link", async () => {
    const response = await server.inject({ method: "POST", url: `/video-help/${expiredLink()}/session` });
    expect(response.statusCode).toBe(410);
    expect(createLiveSessionToken).not.toHaveBeenCalled();
  });

  it("finishes the ticket with the video help outcome", async () => {
    vi.mocked(finishGuidedHelp).mockResolvedValue({ ticketStatus: "resolved", technicianVisit: null });

    const response = await server.inject({
      method: "POST",
      url: `/video-help/${freshLink()}/outcome`,
      payload: { isFixed: true, whatWasSeen: "Filter cleaned, E4 gone" },
    });

    expect(response.json()).toEqual({ ticketId: "RP-5", ticketStatus: "resolved", technicianVisit: null });
    expect(finishGuidedHelp).toHaveBeenCalledWith(expect.anything(), ticket, true, "Video help: Filter cleaned, E4 gone");
  });

  it("serves the page script", async () => {
    const response = await server.inject({ method: "GET", url: "/video-help-assets/video-help.js" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("highlight_area");
  });
});
