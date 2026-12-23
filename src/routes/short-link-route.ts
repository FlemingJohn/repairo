import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { findHelpLink } from "../database/help-links-repository.js";

const shortLinkLifetimeMs = 7 * 24 * 60 * 60 * 1000;

const codeShape = z.object({ code: z.string().regex(/^[A-Za-z0-9_-]{6,16}$/) });

const expiredPageHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Repairo help link</title></head>
<body style="font-family:system-ui,sans-serif;padding:32px;max-width:520px;margin:auto">
<h1 style="font-size:1.3rem">This help link has expired</h1>
<p>Please ask for a new link in your Repairo WhatsApp chat.</p></body></html>`;

export async function shortLinkRoute(server: FastifyInstance): Promise<void> {
  server.get("/h/:code", async (request, reply) => {
    const { code } = codeShape.parse(request.params);
    const helpLink = await findHelpLink(code);
    const isExpired = helpLink === null || helpLink.createdAt.getTime() + shortLinkLifetimeMs < Date.now();
    if (isExpired) {
      return reply.status(410).type("text/html; charset=utf-8").send(expiredPageHtml);
    }
    return reply.redirect(helpLink.targetUrl, 302);
  });
}
