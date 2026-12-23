import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { setTicketStatus } from "../../src/database/service-tickets-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({ setTicketStatus: vi.fn() }));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));

let server: FastifyInstance;

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server.close();
});

beforeEach(() => {
  vi.clearAllMocks();
});

function alertManager(body: object) {
  return server.inject({ method: "POST", url: "/service-manager-alerts", headers: testApiKeyHeader, payload: body });
}

describe("POST /service-manager-alerts", () => {
  it("marks the ticket escalated on the contact so the Kipps workflow alerts the manager", async () => {
    const response = await alertManager({ customerPhone: "9600000001", ticketId: "RP-7", reason: "safety_risk" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ ticketId: "RP-7", alerted: true, reason: "safety_risk" });
    expect(setTicketStatus).toHaveBeenCalledWith("RP-7", "escalated");
    expect(saveContactFields).toHaveBeenCalledWith("+919600000001", {
      ticket_id: "RP-7",
      ticket_status: "escalated",
      escalation_reasons: "Safety risk reported",
    });
  });

  it("alerts the manager when the customer asks for a person before any ticket exists", async () => {
    const response = await alertManager({ customerPhone: "+919600000001", ticketId: "", reason: "customer_request" });

    expect(response.statusCode).toBe(200);
    expect(setTicketStatus).not.toHaveBeenCalled();
    expect(saveContactFields).toHaveBeenCalledWith(
      "+919600000001",
      expect.objectContaining({ ticket_status: "escalated", escalation_reasons: "Customer asked to talk to a person" }),
    );
  });

  it("rejects a name in place of the phone or the ticket ID, with a reason the agent can fix", async () => {
    const response = await alertManager({ customerPhone: "Fleming", ticketId: "Fleming", reason: "customer_request" });
    const details = JSON.stringify(response.json().details);

    expect(response.statusCode).toBe(400);
    expect(details).toContain("WhatsApp number with country code");
    expect(details).toContain("not \\\"Fleming\\\"");
    expect(details).toContain("ticket ID like RP-");
    expect(saveContactFields).not.toHaveBeenCalled();
  });

  it("rejects an unknown reason", async () => {
    const response = await alertManager({ customerPhone: "+919600000001", ticketId: "RP-7", reason: "bored" });

    expect(response.statusCode).toBe(400);
    expect(saveContactFields).not.toHaveBeenCalled();
  });

  it("requires the Repairo API key", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/service-manager-alerts",
      payload: { customerPhone: "+919600000001", ticketId: "RP-7", reason: "safety_risk" },
    });

    expect(response.statusCode).toBe(401);
  });
});
