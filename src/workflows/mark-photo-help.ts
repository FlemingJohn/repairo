import { markStepsOnPhoto } from "../ai/mark-steps-on-photo.js";
import { saveMarkedSteps, type MarkedHelp } from "../database/marked-help-repository.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { RepairStep } from "../types.js";

const markingInProgress = new Map<string, Promise<RepairStep[]>>();

async function markAndSave(markedHelp: MarkedHelp): Promise<RepairStep[]> {
  const trace: TraceContext = { ticketId: markedHelp.ticketId, agentName: "repairo_photo_help", toolName: "open_photo_help" };
  const markedSteps = await runTracedStep(trace, "mark_steps_on_photo", { steps: markedHelp.steps.length }, () =>
    markStepsOnPhoto(markedHelp.applianceType, markedHelp.steps, markedHelp.photoJpeg),
  );
  await saveMarkedSteps(markedHelp.token, markedSteps);
  return markedSteps;
}

export async function markPhotoHelpWhenOpened(markedHelp: MarkedHelp): Promise<RepairStep[]> {
  if (markedHelp.markedAt !== null) {
    return markedHelp.steps;
  }

  const runningMarking = markingInProgress.get(markedHelp.token);
  if (runningMarking !== undefined) {
    return runningMarking;
  }

  const marking = markAndSave(markedHelp).finally(() => markingInProgress.delete(markedHelp.token));
  markingInProgress.set(markedHelp.token, marking);
  return marking;
}
