import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import {
  findOptionalServiceTicket,
  findServiceTicket,
  hasSameFaultWithin30Days,
  recordTicketFeedback,
  recordVisitBooking,
  setTicketStatus,
} from "../../src/database/service-tickets-repository.js";
import { saveContactFields } from "../../src/kipps/save-contact-fields.js";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));
vi.mock("../../src/database/service-tickets-repository.js", () => ({
  findServiceTicket: vi.fn(),
  findOptionalServiceTicket: vi.fn(),
  findLatestOpenTicket: vi.fn(),
  hasSameFaultWithin30Days: vi.fn(),
  recordTicketFeedback: vi.fn(),
  recordVisitBooking: vi.fn(),
  setTicketStatus: vi.fn(),
}));
vi.mock("../../src/kipps/save-contact-fields.js", () => ({ saveContactFields: vi.fn() }));

const ticket = {
  ticketId: "RP-9",
  customerPhone: "+910000000001",
  applianceType: "air_conditioner",
  errorCode: "E4",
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
  vi.useRealTimers();
  vi.mocked(findServiceTicket).mockResolvedValue(ticket);
  vi.mocked(hasSameFaultWithin30Days).mockResolvedValue(false);
});

describe("POST /visit-bookings", () => {
  it("saves the day, time slot and note, and sets the reminder for the day before", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-16T06:00:00Z") });

    const response = await server.inject({
      method: "POST",
      url: "/visit-bookings",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-9", visitDate: "2026-12-18", visitSlot: "afternoon", visitNote: "Second floor" },
    });

    expect(response.statusCode).toBe(200);
    expect(recordVisitBooking).toHaveBeenCalledWith("RP-9", "2026-12-18", "afternoon", "Second floor");
    expect(saveContactFields).toHaveBeenCalledWith("+910000000001", {
      ticket_status: "visit_booked",
      visit_date: "2026-12-18",
      visit_slot: "afternoon",
      reminder_at: "2026-12-17",
    });
  });

  it("rejects a visit day that is not after today", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-16T06:00:00Z") });

    const response = await server.inject({
      method: "POST",
      url: "/visit-bookings",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-9", visitDate: "2026-12-16", visitSlot: "morning" },
    });

    expect(response.statusCode).toBe(400);
    expect(recordVisitBooking).not.toHaveBeenCalled();
  });

  it("rejects an unknown time slot", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/visit-bookings",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-9", visitDate: "2099-01-01", visitSlot: "midnight" },
    });

    expect(response.statusCode).toBe(400);
  });
});

describe("POST /feedback", () => {
  it("escalates when the problem is back, even with five stars", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/feedback",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-9", rating: 5, isWorking: false, comment: "Not cooling again" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ticketId: "RP-9", shouldEscalate: true, reasons: ["problem_back"] });
    expect(recordTicketFeedback).toHaveBeenCalledWith("RP-9", 5, false, "Not cooling again");
    expect(setTicketStatus).toHaveBeenCalledWith("RP-9", "escalated");
  });

  it("closes the ticket for a happy customer without a comment", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/feedback",
      headers: testApiKeyHeader,
      payload: { ticketId: "RP-9", rating: 4, isWorking: true },
    });

    expect(response.json()).toEqual({ ticketId: "RP-9", shouldEscalate: false, reasons: [] });
    expect(recordTicketFeedback).toHaveBeenCalledWith("RP-9", 4, true, null);
    expect(setTicketStatus).not.toHaveBeenCalled();
  });
});
