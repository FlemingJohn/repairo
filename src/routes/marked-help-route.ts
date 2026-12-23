import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { FastifyInstance, FastifyReply } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { findMarkedHelp, type MarkedHelp } from "../database/marked-help-repository.js";
import { drawStepsOnPhoto, hasMarkedSpot } from "../guided-image/draw-marked-image.js";
import { markPhotoHelpWhenOpened } from "../workflows/mark-photo-help.js";

const publicFolder = join(process.cwd(), "public");
const pageTemplate = readFileSync(join(publicFolder, "marked-help.html"), "utf8");
const pageScript = readFileSync(join(publicFolder, "marked-help.js"), "utf8");

const markedHelpLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const imageCacheSeconds = 3600;

const tokenShape = z.object({ token: z.string().uuid() });
const stepImageShape = z.object({ token: z.string().uuid(), stepNumber: z.coerce.number().int().min(1) });

const missingPageHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Repairo photo help</title></head>
<body style="font-family:system-ui,sans-serif;padding:32px;max-width:520px;margin:auto;background:#101a17;color:#f2f5f3">
<h1 style="font-size:1.3rem">This photo help link has expired</h1>
<p>Please send your photo again in your Repairo WhatsApp chat.</p></body></html>`;

async function findLiveMarkedHelp(token: string): Promise<MarkedHelp | null> {
  const markedHelp = await findMarkedHelp(token);
  if (markedHelp === null || markedHelp.createdAt.getTime() + markedHelpLifetimeMs < Date.now()) {
    return null;
  }
  return markedHelp;
}

function sendJpeg(reply: FastifyReply, jpeg: Buffer) {
  return reply.type("image/jpeg").header("cache-control", `public, max-age=${imageCacheSeconds}`).send(jpeg);
}

export async function markedHelpRoute(server: FastifyInstance): Promise<void> {
  server.get("/marked-help-assets/marked-help.js", async (request, reply) => {
    return reply.type("text/javascript; charset=utf-8").send(pageScript);
  });

  server.get("/marked-help/:token", async (request, reply) => {
    const { token } = tokenShape.parse(request.params);
    const markedHelp = await findLiveMarkedHelp(token);
    if (markedHelp === null) {
      return reply.status(410).type("text/html; charset=utf-8").send(missingPageHtml);
    }
    const pageUrl = `${environmentVariables.repairoPublicUrl}/marked-help/${token}`;
    const pageHtml = pageTemplate.replaceAll("{{PAGE_URL}}", pageUrl).replaceAll("{{PREVIEW_IMAGE_URL}}", `${pageUrl}/preview`);
    return reply.type("text/html; charset=utf-8").send(pageHtml);
  });

  server.get("/marked-help/:token/data", async (request, reply) => {
    const { token } = tokenShape.parse(request.params);
    const markedHelp = await findLiveMarkedHelp(token);
    if (markedHelp === null) {
      return reply.status(410).send({ error: "This photo help link has expired" });
    }
    const markedSteps = await markPhotoHelpWhenOpened(markedHelp);
    return {
      ticketId: markedHelp.ticketId,
      whatsappNumber: environmentVariables.repairoWhatsappNumber,
      steps: markedSteps.map((step, index) => ({
        number: index + 1,
        label: step.label,
        instruction: step.instruction,
        isMarked: hasMarkedSpot(step),
      })),
    };
  });

  server.get("/marked-help/:token/steps/:stepNumber", async (request, reply) => {
    const { token, stepNumber } = stepImageShape.parse(request.params);
    const markedHelp = await findLiveMarkedHelp(token);
    if (markedHelp === null) {
      return reply.status(410).send({ error: "This photo help link has expired" });
    }
    const step = markedHelp.steps[stepNumber - 1];
    if (step === undefined) {
      return reply.status(404).send({ error: `There is no step ${stepNumber}` });
    }
    return sendJpeg(reply, await drawStepsOnPhoto(markedHelp.photoJpeg, [{ step, number: stepNumber }]));
  });

  server.get("/marked-help/:token/preview", async (request, reply) => {
    const { token } = tokenShape.parse(request.params);
    const markedHelp = await findLiveMarkedHelp(token);
    if (markedHelp === null) {
      return reply.status(410).send({ error: "This photo help link has expired" });
    }
    const allSteps = markedHelp.steps.map((step, index) => ({ step, number: index + 1 }));
    return sendJpeg(reply, await drawStepsOnPhoto(markedHelp.photoJpeg, allSteps));
  });
}
