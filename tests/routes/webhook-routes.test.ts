import { createHmac } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { recordAgentTrace } from "../../src/database/agent-traces-repository.js";
import { findServiceTicket, recordPaymentReceived } from "../../src/database/service-tickets-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  findServiceTicket: vi.fn(),
  recordPaymentReceived: vi.fn(),
}));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));

const webhookSecret = "test-webhook-secret";

function signed(body: string): string {
  return createHmac("sha256", webhookSecret).update(body).digest("hex");
}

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

describe("POST /payment-webhooks", () => {
  const paidEvent = JSON.stringify({
    event: "payment_link.paid",
    payload: { payment_link: { entity: { id: "plink_1", reference_id: "RP-1", amount_paid: 124900 } } },
  });

  it("rejects a forged signature", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/payment-webhooks",
      headers: { "content-type": "application/json", "x-razorpay-signature": "forged" },
      payload: paidEvent,
    });
    expect(response.statusCode).toBe(401);
    expect(recordPaymentReceived).not.toHaveBeenCalled();
  });

  it("records a paid payment link with a valid signature", async () => {
    vi.mocked(findServiceTicket).mockResolvedValue({
      ticketId: "RP-1",
      customerPhone: "+910000000001",
    } as Awaited<ReturnType<typeof findServiceTicket>>);

    const response = await server.inject({
      method: "POST",
      url: "/payment-webhooks",
      headers: { "content-type": "application/json", "x-razorpay-signature": signed(paidEvent) },
      payload: paidEvent,
    });

    expect(response.json()).toEqual({ handled: true, ticketId: "RP-1", amountPaidRupees: 1249 });
    expect(recordPaymentReceived).toHaveBeenCalledWith("RP-1", 1249);
    expect(saveContactFields).toHaveBeenCalledWith("+910000000001", expect.objectContaining({ payment_status: "paid" }));
  });

  it("ignores other Razorpay events", async () => {
    const otherEvent = JSON.stringify({ event: "payment.failed", payload: {} });
    const response = await server.inject({
      method: "POST",
      url: "/payment-webhooks",
      headers: { "content-type": "application/json", "x-razorpay-signature": signed(otherEvent) },
      payload: otherEvent,
    });
    expect(response.json()).toEqual({ handled: false, event: "payment.failed" });
  });
});

describe("POST /kipps-events", () => {
  it("stores a call event for the ticket in its room name", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/kipps-events",
      headers: testApiKeyHeader,
      payload: { room_name: "repair-call-RP-7", transcript: "Filter cleaned, cooling normal" },
    });
    expect(response.json()).toEqual({ stored: true, ticketId: "RP-7" });
    expect(recordAgentTrace).toHaveBeenCalledWith(expect.objectContaining({ ticketId: "RP-7", step: "kipps_event_received" }));
  });

  it("rejects an event without a Repairo ticket", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/kipps-events",
      headers: testApiKeyHeader,
      payload: { room_name: "unrelated-call" },
    });
    expect(response.statusCode).toBe(422);
    expect(recordAgentTrace).not.toHaveBeenCalled();
  });
});
