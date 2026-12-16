import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { FastifyInstance } from "fastify";
import { startTestServer, testApiKeyHeader } from "../helpers/start-test-server.js";

vi.mock("../../src/database/agent-traces-repository.js", () => ({ recordAgentTrace: vi.fn() }));

let server: FastifyInstance;

beforeAll(async () => {
  server = await startTestServer();
});

afterAll(async () => {
  await server.close();
});

describe("public pages", () => {
  it("serves the landing page without an API key", async () => {
    const response = await server.inject({ method: "GET", url: "/" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
    expect(response.body).toContain("Repairo test landing page");
  });

  it("serves the landing page assets with long caching", async () => {
    const response = await server.inject({ method: "GET", url: "/landing/assets/app.js" });
    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/javascript");
    expect(response.headers["cache-control"]).toContain("immutable");
  });

  it("refuses asset paths that try to leave the assets folder", async () => {
    const response = await server.inject({ method: "GET", url: "/landing/assets/..%2F..%2Fpackage.json" });
    expect(response.statusCode).toBe(400);
  });

  it("serves robots.txt allowing every crawler", async () => {
    const response = await server.inject({ method: "GET", url: "/robots.txt" });
    expect(response.statusCode).toBe(200);
    expect(response.body).toContain("Allow: /");
  });

  it("answers the health check without an API key", async () => {
    const response = await server.inject({ method: "GET", url: "/health" });
    expect(response.json()).toEqual({ status: "ok" });
  });
});

describe("API key protection", () => {
  it("rejects a request without the API key", async () => {
    const response = await server.inject({ method: "POST", url: "/open-ticket-checks", payload: {} });
    expect(response.statusCode).toBe(401);
  });

  it("rejects a request with a wrong API key", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/open-ticket-checks",
      headers: { "x-repairo-api-key": "wrong-key" },
      payload: {},
    });
    expect(response.statusCode).toBe(401);
  });

  it("returns 400 with the missing fields when the body is invalid", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/issue-reports",
      headers: testApiKeyHeader,
      payload: { customerPhone: "+910000000001" },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe("Invalid request");
  });
});
