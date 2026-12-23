import { reasonAboutIssue } from "../ai/reason-about-issue.js";
import {
  createServiceTicket,
  findTicketStillBeingDiagnosed,
  hasSameFaultWithin30Days,
  updateServiceTicketDiagnosis,
} from "../database/service-tickets-repository.js";
import { listSparePartChoices } from "../database/spare-parts-repository.js";
import { checkWarrantyStatus } from "../domain/check-warranty-status.js";
import { createTicketId } from "../domain/create-ticket-id.js";
import { customerMessageForAction } from "../domain/customer-messages.js";
import { expertCallbackText } from "../domain/calling-hours.js";
import { decideNextRepairAction } from "../domain/decide-next-repair-action.js";
import { escalationReasonForAction, escalationReasonText } from "../domain/escalation-reasons.js";
import { readRecentCustomerMedia } from "../kipps/read-recent-customer-media.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { fetchMedia, type FetchedMedia } from "../media/fetch-media.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { IssueReport, ServiceTicket } from "../types.js";
import { createShortLink } from "../links/create-short-link.js";
import { createVideoHelpUrl } from "../video-help/video-help-url.js";
import { confirmTechnicianVisit } from "./confirm-technician-visit.js";
import { planTechnicianVisit } from "./plan-technician-visit.js";
import { savePhotoForMarking } from "./save-photo-for-marking.js";

const noErrorCode = "none";

function findNewestPhoto(media: FetchedMedia[]): FetchedMedia | undefined {
  return media.filter((item) => item.mimeType.startsWith("image/")).at(-1);
}

function sameProblemText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function isSameProblem(ticket: ServiceTicket, issueReport: IssueReport): boolean {
  return sameProblemText(ticket.problemDescription) === sameProblemText(issueReport.problemDescription);
}

async function offerSavedDiagnosis(trace: TraceContext, ticket: ServiceTicket, photo: FetchedMedia | undefined) {
  const markedHelpUrl =
    photo === undefined ? null : await savePhotoForMarking(trace, ticket.applianceType, photo, ticket.repairSteps);
  return {
    ticketId: ticket.ticketId,
    action: "guided_repair_call" as const,
    warrantyStatus: ticket.warrantyStatus,
    isRepeatFault: false,
    outcome: "fixable_now" as const,
    steps: ticket.repairSteps,
    technicianVisit: null,
    videoHelpUrl: await createShortLink(createVideoHelpUrl(ticket.ticketId)),
    markedHelpUrl,
    expertCallbackText: expertCallbackText(new Date()),
    messageForCustomer: customerMessageForAction.guided_repair_call,
  };
}

export async function handleIssueReport(issueReport: IssueReport, toolName: string) {
  const ticketBeingDiagnosed = await findTicketStillBeingDiagnosed(issueReport.customerPhone, issueReport.applianceType);
  const isNewTicket = ticketBeingDiagnosed === null;
  const trace: TraceContext = {
    ticketId: isNewTicket ? createTicketId() : ticketBeingDiagnosed.ticketId,
    agentName: "repairo_service_agent",
    toolName,
  };

  const [media, sparePartChoices] = await Promise.all([
    runTracedStep(trace, "read_customer_media", { customerPhone: issueReport.customerPhone }, () =>
      readRecentCustomerMedia(issueReport.customerPhone, new Date()),
    ).then((mediaUrls) => runTracedStep(trace, "fetch_media", { count: mediaUrls.length }, () => fetchMedia(mediaUrls))),
    runTracedStep(trace, "list_spare_parts", { applianceType: issueReport.applianceType }, () =>
      listSparePartChoices(issueReport.applianceType),
    ),
  ]);
  const photo = findNewestPhoto(media);

  const isAlreadyDiagnosed =
    ticketBeingDiagnosed !== null &&
    ticketBeingDiagnosed.repairSteps.length > 0 &&
    isSameProblem(ticketBeingDiagnosed, issueReport);
  if (isAlreadyDiagnosed) {
    return offerSavedDiagnosis(trace, ticketBeingDiagnosed, photo);
  }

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

  const ticketToSave = {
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
    repairSteps: reasoning.steps,
  };
  await runTracedStep(trace, "save_service_ticket", { action, isNewTicket }, () =>
    isNewTicket ? createServiceTicket(ticketToSave) : updateServiceTicketDiagnosis(ticketToSave),
  );

  const escalationReason = escalationReasonForAction(action);

  const savingContact = runTracedStep(trace, "save_kipps_contact", { action }, () =>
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

  const videoHelpUrl = action === "guided_repair_call" ? await createShortLink(createVideoHelpUrl(trace.ticketId)) : null;
  const canMarkPhoto = action === "guided_repair_call" && reasoning.steps.length > 0 && photo !== undefined;

  const [technicianVisit, markedHelpUrl] = await Promise.all([
    visitPlan === null ? null : confirmTechnicianVisit(trace, visitPlan),
    canMarkPhoto ? savePhotoForMarking(trace, issueReport.applianceType, photo, reasoning.steps) : null,
    savingContact,
  ]);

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
