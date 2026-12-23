import { randomUUID } from "node:crypto";
import { environmentVariables } from "../config/environment-variables.js";
import { saveMarkedHelp } from "../database/marked-help-repository.js";
import { shrinkPhoto } from "../guided-image/draw-marked-image.js";
import { createShortLink } from "../links/create-short-link.js";
import type { FetchedMedia } from "../media/fetch-media.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ApplianceType, RepairStep } from "../types.js";

export async function savePhotoForMarking(
  trace: TraceContext,
  applianceType: ApplianceType,
  photo: FetchedMedia,
  steps: RepairStep[],
): Promise<string> {
  return runTracedStep(trace, "save_photo_for_marking", { steps: steps.length }, async () => {
    const photoJpeg = await shrinkPhoto(Buffer.from(photo.base64, "base64"));
    const token = randomUUID();
    await saveMarkedHelp({ token, ticketId: trace.ticketId, applianceType, photoJpeg, steps });
    return createShortLink(`${environmentVariables.repairoPublicUrl}/marked-help/${token}`);
  });
}
