import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { readMarkedImage } from "../guided-image/marked-image-store.js";

const parametersShape = z.object({ token: z.string() });

export async function markedImageRoute(server: FastifyInstance): Promise<void> {
  server.get("/marked-images/:token", async (request, reply) => {
    const { token } = parametersShape.parse(request.params);
    const png = readMarkedImage(token);
    if (png === null) {
      return reply.status(410).send({ error: "This marked image has expired" });
    }
    return reply.type("image/png").send(png);
  });
}
