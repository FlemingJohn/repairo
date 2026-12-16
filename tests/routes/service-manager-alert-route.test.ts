import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { findServiceTicket } from "../../src/database/service-tickets-repository.js";
import { sendWhatsappTemplate } from "../../src/kipps/send-whatsapp-template.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({ findServiceTicket: vi.fn() }));
vi.mock("../../src/kipps/send-whatsapp-template.js", () => ({ sendWhatsappTemplate: vi.fn() }));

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

describe("POST /service-manager-alerts", () => {
  it("sends the alert template to the service manager with the ticket, reason and customer", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({
      ticketId: "RP-7",
      customerPhone: "+910000000001",
    } as Awaited<ReturnType<typeof findServiceTicket>>);

    const response = await server.inject({
      method: "POST",
      url: "/service-manager-alerts",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-7", reason: "safety_risk" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ticketId: "RP-7", alerted: true, reason: "safety_risk" });
    expect(sendWhatsappTemplate).toHaveBeenCalledWith("+910000000099", "service_manager_alert", [
      "RP-7",
      "Safety risk reported",
      "+910000000001",
    ]);
  });

  it("rejects an unknown reason", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/service-manager-alerts",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-7", reason: "bored" },
    });

    expect(response.statusCode).toBe(400);
    expect(sendWhatsappTemplate).not.toHaveBeenCalled();
  });

  it("requires the Repairo API key", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/service-manager-alerts",
      payload: { ticketId: "RP-7", reason: "safety_risk" },
    });

    expect(response.statusCode).toBe(401);
  });
});
