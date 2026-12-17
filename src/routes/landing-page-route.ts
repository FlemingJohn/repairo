import { readFileSync } from "node:fs";
import { extname, join } from "node:path";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

export type LandingPageOptions = {
  landingFolder: string;
};

const robotsText = "User-agent: *\nAllow: /\n";
const oneYearInSeconds = 365 * 24 * 60 * 60;

const contentTypeByExtension: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
};

const assetParametersShape = z.object({
  fileName: z.string().regex(/^[\w.-]+$/),
});

export async function landingPageRoute(server: FastifyInstance, options: LandingPageOptions): Promise<void> {
  const landingPageHtml = readFileSync(join(options.landingFolder, "index.html"), "utf8");
  const assetsFolder = join(options.landingFolder, "assets");

  server.get("/", async (request, reply) => {
    return reply.type("text/html; charset=utf-8").send(landingPageHtml);
  });

  server.get("/landing/assets/:fileName", async (request, reply) => {
    const { fileName } = assetParametersShape.parse(request.params);
    const contentType = contentTypeByExtension[extname(fileName)];
    if (contentType === undefined) {
      return reply.status(404).send({ error: "Unknown file type" });
    }

    const fileContent = readFileSync(join(assetsFolder, fileName));
    return reply
      .type(contentType)
      .header("Cache-Control", `public, max-age=${oneYearInSeconds}, immutable`)
      .send(fileContent);
  });

  server.get("/robots.txt", async (request, reply) => {
    return reply.type("text/plain; charset=utf-8").send(robotsText);
  });

  server.get("/favicon.ico", async (request, reply) => {
    return reply.status(204).send();
  });

  const faviconSvg = readFileSync(join(options.landingFolder, "favicon.svg"));

  server.get("/favicon.svg", async (request, reply) => {
    return reply.type("image/svg+xml").header("Cache-Control", `public, max-age=${oneYearInSeconds}`).send(faviconSvg);
  });

  server.get("/landing/favicon.svg", async (request, reply) => {
    return reply.type("image/svg+xml").header("Cache-Control", `public, max-age=${oneYearInSeconds}`).send(faviconSvg);
  });
}
