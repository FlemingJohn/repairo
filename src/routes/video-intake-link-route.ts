import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { createVideoIntakeUrl } from "../video-help/video-intake-link.js";
import { phoneText } from "./request-fields.js";

const requestShape = z.object({ customerPhone: phoneText });

export async function videoIntakeLinkRoute(server: FastifyInstance): Promise<void> {
  server.post("/video-intakes", async (request) => {
    const { customerPhone } = requestShape.parse(request.body);
    const intakeUrl = createVideoIntakeUrl(
      customerPhone,
      environmentVariables.repairoPublicUrl,
      environmentVariables.videoHelpLinkSecret,
    );
    return { intakeUrl };
  });
}
