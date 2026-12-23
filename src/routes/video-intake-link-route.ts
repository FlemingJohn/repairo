import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { createShortLink } from "../links/create-short-link.js";
import { createVideoIntakeUrl } from "../video-help/video-intake-link.js";
import { phoneText } from "./request-fields.js";

const requestShape = z.object({ customerPhone: phoneText });

export async function videoIntakeLinkRoute(server: FastifyInstance): Promise<void> {
  server.post("/video-intakes", async (request) => {
    const { customerPhone } = requestShape.parse(request.body);
    const intakeUrl = await createShortLink(
      createVideoIntakeUrl(customerPhone, environmentVariables.repairoPublicUrl, environmentVariables.videoHelpLinkSecret),
    );
    return {
      intakeUrl,
      messageForCustomer: `Open this link and show me your appliance on the camera. I will note the details as you talk: ${intakeUrl}`,
    };
  });
}
