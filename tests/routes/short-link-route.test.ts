import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { findHelpLink } from "../../src/database/help-links-repository.js";
import { startTestServer } from "../helpers/start-test-server.js";

vi.mock("../../src/database/help-links-repository.js", () => ({ findHelpLink: vi.fn(), saveHelpLink: vi.fn() }));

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

describe("GET /h/:code", () => {
  it("sends the customer on to the full help link without an API key", async () => {
    vi.mocked(findHelpLink).mockResolvedValue({ targetUrl: "https://repairo.test/video-help/RP-9.123.signature", createdAt: new Date() });

    const response = await server.inject({ method: "GET", url: "/h/abc123" });

    expect(response.statusCode).toBe(302);
    expect(response.headers.location).toBe("https://repairo.test/video-help/RP-9.123.signature");
  });

  it("shows the expired page for an unknown or old link", async () => {
    vi.mocked(findHelpLink).mockResolvedValue({
      targetUrl: "https://repairo.test/video-help/RP-9.123.signature",
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    });

    const response = await server.inject({ method: "GET", url: "/h/abc123" });

    expect(response.statusCode).toBe(410);
    expect(response.body).toContain("expired");
  });

  it("rejects a code that is not a short-link code", async () => {
    const response = await server.inject({ method: "GET", url: "/h/not%20a%20code" });
    expect(response.statusCode).toBe(400);
  });
});
