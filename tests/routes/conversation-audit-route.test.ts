import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { auditConversation } from "../../src/ai/audit-conversation.js";
import { setTicketStatus } from "../../src/database/service-tickets-repository.js";
import { readRecentWhatsappMessages } from "../../src/kipps/read-recent-whatsapp-messages.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({ setTicketStatus: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));
vi.mock("../../src/kipps/read-recent-whatsapp-messages.js", () => ({ readRecentWhatsappMessages: vi.fn() }));
vi.mock("../../src/ai/audit-conversation.js", () => ({ auditConversation: vi.fn() }));

let server: FastifyInstance;

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(readRecentWhatsappMessages).mockResolvedValue([
    { speaker: "customer", text: "Where is the photo" },
    { speaker: "assistant", text: "I am preparing the marked image for you right now." },
  ]);
});

function audit(body: object) {
  return server.inject({ method: "POST", url: "/conversation-audits", headers: testApiKeyHeader, payload: body });
}

describe("POST /conversation-audits", () => {
  it("escalates a WhatsApp chat where the assistant broke a guardrail", async () => {
    vi.mocked(auditConversation).mockResolvedValue([
      { rule: "promised_missing_item", evidence: "I am preparing the marked image for you right now." },
    ]);

    const response = await audit({ customerPhone: "9677100001", ticketId: "RP-3", channel: "whatsapp" });

    expect(response.json()).toMatchObject({ channel: "whatsapp", needsReview: true });
    expect(readRecentWhatsappMessages).toHaveBeenCalledWith("+919677100001");
    expect(setTicketStatus).toHaveBeenCalledWith("RP-3", "escalated");
    expect(saveContactFields).toHaveBeenCalledWith("+919677100001", {
      ticket_id: "RP-3",
      ticket_status: "escalated",
      escalation_reasons: "AI reply needs review: promised_missing_item",
    });
  });

  it("accepts a null ticket ID from the workflow when the contact has no ticket", async () => {
    vi.mocked(auditConversation).mockResolvedValue([]);

    const response = await audit({ customerPhone: "+919677100001", ticketId: null, channel: "whatsapp" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ channel: "whatsapp", needsReview: false, findings: [] });
  });

  it("leaves a clean chat alone", async () => {
    vi.mocked(auditConversation).mockResolvedValue([]);

    const response = await audit({ customerPhone: "+919677100001", ticketId: "RP-3", channel: "whatsapp" });

    expect(response.json()).toEqual({ channel: "whatsapp", needsReview: false, findings: [] });
    expect(saveContactFields).not.toHaveBeenCalled();
  });

  it("audits a voice call from its transcript", async () => {
    vi.mocked(auditConversation).mockResolvedValue([]);

    await audit({
      customerPhone: "+919677100001",
      ticketId: "RP-3",
      channel: "voice",
      transcript: "Agent: Please clean the filter.\nUser: Done, it works now.",
    });

    expect(readRecentWhatsappMessages).not.toHaveBeenCalled();
    expect(auditConversation).toHaveBeenCalledWith([
      { speaker: "assistant", text: "Please clean the filter." },
      { speaker: "customer", text: "Done, it works now." },
    ]);
  });

  it("refuses a voice audit without a transcript", async () => {
    const response = await audit({ customerPhone: "+919677100001", channel: "voice", transcript: "" });
    expect(response.statusCode).toBe(400);
  });
});
