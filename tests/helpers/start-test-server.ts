import { join } from "node:path";
import type { FastifyInstance } from "fastify";
import { buildServer } from "../../src/build-server.js";

export const testApiKeyHeader = { "x-repairo-api-key": "test-repairo-api-key" };

export async function startTestServer(): Promise<FastifyInstance> {
  const server = await buildServer({
    repairoApiKey: "test-repairo-api-key",
    logRequests: false,
    landingFolder: join(process.cwd(), "tests", "fixtures", "landing"),
  });
  await server.ready();
  return server;
}
