import { timingSafeEqual } from "node:crypto";
import type { FastifyInstance } from "fastify";

const apiKeyHeader = "x-repairo-api-key";
const routesWithoutApiKey = ["/", "/robots.txt", "/favicon.ico", "/favicon.svg", "/landing/favicon.svg", "/payment-webhooks", "/health"];
const routePrefixesWithTheirOwnCheck = ["/video-help/", "/video-intake/", "/video-help-assets/", "/landing/assets/", "/marked-help/", "/marked-help-assets/", "/h/"];

function needsApiKey(url: string): boolean {
  if (routesWithoutApiKey.includes(url)) {
    return false;
  }
  return !routePrefixesWithTheirOwnCheck.some((prefix) => url.startsWith(prefix));
}

function isSameKey(receivedKey: string, expectedKey: string): boolean {
  const receivedBytes = Buffer.from(receivedKey);
  const expectedBytes = Buffer.from(expectedKey);
  if (receivedBytes.length !== expectedBytes.length) {
    return false;
  }
  return timingSafeEqual(receivedBytes, expectedBytes);
}

export function requireRepairoApiKey(server: FastifyInstance, expectedKey: string): void {
  server.addHook("onRequest", async (request, reply) => {
    if (!needsApiKey(request.url)) {
      return;
    }

    const receivedKey = request.headers[apiKeyHeader];
    if (typeof receivedKey !== "string" || !isSameKey(receivedKey, expectedKey)) {
      return reply.status(401).send({ error: "Missing or wrong Repairo API key" });
    }
  });
}
