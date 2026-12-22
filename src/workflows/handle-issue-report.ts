import { randomUUID } from "node:crypto";
import { reasonAboutIssue } from "../ai/reason-about-issue.js";
import { environmentVariables } from "../config/environment-variables.js";
import { saveMarkedHelp } from "../database/marked-help-repository.js";
import { createServiceTicket, hasSameFaultWithin30Days } from "../database/service-tickets-repository.js";
import { listSparePartChoices } from "../database/spare-parts-repository.js";
import { checkWarrantyStatus } from "../domain/check-warranty-status.js";
import { createTicketId } from "../domain/create-ticket-id.js";
import { customerMessageForAction } from "../domain/customer-messages.js";
import { expertCallbackText } from "../domain/calling-hours.js";
import { decideNextRepairAction } from "../domain/decide-next-repair-action.js";
import { escalationReasonForAction, escalationReasonText } from "../domain/escalation-reasons.js";
import { hasMarkedSpot, shrinkPhoto } from "../guided-image/draw-marked-image.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { fetchMedia } from "../media/fetch-media.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { IssueReport } from "../types.js";
import { createVideoHelpUrl } from "../video-help/video-help-url.js";
import { confirmTechnicianVisit } from "./confirm-technician-visit.js";
import { planTechnicianVisit } from "./plan-technician-visit.js";

const noErrorCode = "none";

export async function handleIssueReport(issueReport: IssueReport, toolName: string) {
  const trace: TraceContext = {
    ticketId: createTicketId(),
    agentName: "repairo_service_agent",
    toolName,
  };

  const media = await runTracedStep(trace, "fetch_media", { count: issueReport.mediaUrls.length }, () =>
    fetchMedia(issueReport.mediaUrls),
  );

  const sparePartChoices = await runTracedStep(trace, "list_spare_parts", { applianceType: issueReport.applianceType }, () =>
    listSparePartChoices(issueReport.applianceType),
  );

  const reasoning = await runTracedStep(trace, "gemini_reasoning", issueReport, () =>
    reasonAboutIssue(issueReport, sparePartChoices, media),
  );

  const purchaseDate = issueReport.purchaseDate;
  const warrantyStatus =
    purchaseDate === null
      ? null
      : await runTracedStep(trace, "check_warranty_status", { purchaseDate }, () =>
          checkWarrantyStatus(new Date(purchaseDate), new Date()),
        );

  const hasErrorCode = issueReport.errorCode !== noErrorCode;
  const isRepeatFault =
    hasErrorCode &&
    (await runTracedStep(trace, "check_repeat_fault", { errorCode: issueReport.errorCode }, () =>
      hasSameFaultWithin30Days(issueReport.customerPhone, issueReport.applianceType, issueReport.errorCode, trace.ticketId),
    ));

  const action = await runTracedStep(trace, "decide_repair_action", { outcome: reasoning.outcome, warrantyStatus, isRepeatFault }, () =>
    decideNextRepairAction(reasoning.outcome, warrantyStatus, isRepeatFault, reasoning.likelyPart),
  );

  if (action === "need_purchase_date") {
    return {
      ticketId: null,
      action,
      outcome: reasoning.outcome,
      warrantyStatus: null,
      isRepeatFault,
      steps: [],
      technicianVisit: null,
      videoHelpUrl: null,
      markedHelpUrl: null,
      messageForCustomer: customerMessageForAction[action],
    };
  }

  const visitAction = action === "book_free_visit" || action === "book_paid_visit" ? action : null;
  const visitPlan =
    visitAction !== null && reasoning.likelyPart !== null
      ? await planTechnicianVisit(trace, issueReport.applianceType, reasoning.likelyPart, visitAction)
      : null;

  await runTracedStep(trace, "save_service_ticket", { action }, () =>
    createServiceTicket({
      ticketId: trace.ticketId,
      customerPhone: issueReport.customerPhone,
      applianceType: issueReport.applianceType,
      model: issueReport.applianceModel,
      errorCode: issueReport.errorCode,
      errorCodeMeaning: issueReport.errorCodeMeaning,
      problemDescription: issueReport.problemDescription,
      warrantyStatus,
      likelyPart: reasoning.likelyPart,
      repairAction: action,
      ticketStatus: action,
    }),
  );

  const escalationReason = escalationReasonForAction(action);

  await runTracedStep(trace, "save_kipps_contact", { action }, () =>
    saveContactFields(issueReport.customerPhone, {
      ticket_id: trace.ticketId,
      ticket_status: escalationReason === null ? action : "escalated",
      escalation_reasons: escalationReason === null ? "" : escalationReasonText[escalationReason],
      appliance_type: issueReport.applianceType,
      model: issueReport.applianceModel,
      error_code: issueReport.errorCode,
      issue_summary: issueReport.problemDescription,
      purchase_date: issueReport.purchaseDate ?? "",
      warranty_status: warrantyStatus ?? "unknown",
      likely_part: reasoning.likelyPart ?? "none",
    }),
  );

  const technicianVisit = visitPlan === null ? null : await confirmTechnicianVisit(trace, visitPlan);
  const videoHelpUrl = action === "guided_repair_call" ? createVideoHelpUrl(trace.ticketId) : null;

  const firstImage = media.find((item) => item.mimeType.startsWith("image/"));
  const markedHelpUrl =
    action === "guided_repair_call" && reasoning.steps.some(hasMarkedSpot) && firstImage !== undefined
      ? await runTracedStep(trace, "save_marked_help", { steps: reasoning.steps.length }, async () => {
          const photoJpeg = await shrinkPhoto(Buffer.from(firstImage.base64, "base64"));
          const token = randomUUID();
          await saveMarkedHelp(token, trace.ticketId, photoJpeg, reasoning.steps);
          return `${environmentVariables.repairoPublicUrl}/marked-help/${token}`;
        })
      : null;

  return {
    ticketId: trace.ticketId,
    action,
    warrantyStatus,
    isRepeatFault,
    outcome: reasoning.outcome,
    steps: reasoning.steps,
    technicianVisit,
    videoHelpUrl,
    markedHelpUrl,
    expertCallbackText: expertCallbackText(new Date()),
    messageForCustomer: customerMessageForAction[action],
  };
}
