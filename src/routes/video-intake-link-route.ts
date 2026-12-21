import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { normalizeIndianPhone } from "../domain/normalize-indian-phone.js";
import { createVideoIntakeUrl } from "../video-help/video-intake-link.js";

const requestShape = z.object({ customerPhone: z.string() });

export async function videoIntakeLinkRoute(server: FastifyInstance): Promise<void> {
  server.post("/video-intakes", async (request) => {
    const { customerPhone } = requestShape.parse(request.body);
    const intakeUrl = createVideoIntakeUrl(
      normalizeIndianPhone(customerPhone),
      environmentVariables.repairoPublicUrl,
      environmentVariables.videoHelpLinkSecret,
    );
    return { intakeUrl };
  });
}
