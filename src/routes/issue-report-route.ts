import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { reasonAboutIssue } from "../ai/reason-about-issue.js";
import { createServiceTicket, hasSameFaultWithin30Days } from "../database/service-tickets-repository.js";
import { listSparePartChoices } from "../database/spare-parts-repository.js";
import { environmentVariables } from "../config/environment-variables.js";
import { checkWarrantyStatus } from "../domain/check-warranty-status.js";
import { createTicketId } from "../domain/create-ticket-id.js";
import { customerMessageForAction } from "../domain/customer-messages.js";
import { decideNextRepairAction } from "../domain/decide-next-repair-action.js";
import { drawMarkedImage } from "../guided-image/draw-marked-image.js";
import { storeMarkedImage } from "../guided-image/marked-image-store.js";
import { fetchMedia } from "../media/fetch-media.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { applianceTypes, type IssueReport } from "../types.js";
import { createVideoHelpUrl } from "../video-help/video-help-url.js";
import { confirmTechnicianVisit } from "../workflows/confirm-technician-visit.js";
import { planTechnicianVisit } from "../workflows/plan-technician-visit.js";

const noErrorCode = "none";

const issueReportShape = z.object({
  customerPhone: z.string(),
  applianceType: z.enum(applianceTypes),
  applianceModel: z.string().optional(),
  errorCode: z.string().optional(),
  errorCodeMeaning: z.string().optional(),
  problemDescription: z.string(),
  purchaseDate: z.string().date().optional(),
  mediaUrls: z.union([z.string(), z.array(z.string())]).optional(),
});

function normalizeMediaUrls(value: string | string[] | undefined): string[] {
  const list = value === undefined ? [] : Array.isArray(value) ? value : [value];
  return list.filter((url) => url.trim().length > 0);
}

export async function issueReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/issue-reports", async (request) => {
    const parsed = issueReportShape.parse(request.body);
    const issueReport: IssueReport = {
      customerPhone: parsed.customerPhone,
      applianceType: parsed.applianceType,
      applianceModel: parsed.applianceModel ?? "",
      errorCode: parsed.errorCode ?? noErrorCode,
      errorCodeMeaning: parsed.errorCodeMeaning ?? noErrorCode,
      problemDescription: parsed.problemDescription,
      purchaseDate: parsed.purchaseDate ?? null,
      mediaUrls: normalizeMediaUrls(parsed.mediaUrls),
    };
    const trace: TraceContext = {
      ticketId: createTicketId(),
      agentName: "repairo_service_agent",
      toolName: "report_issue",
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
        markedImageUrl: null,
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

    await runTracedStep(trace, "save_kipps_contact", { action }, () =>
      saveContactFields(issueReport.customerPhone, {
        ticket_id: trace.ticketId,
        ticket_status: action,
        appliance_type: issueReport.applianceType,
        model: issueReport.applianceModel,
        error_code: issueReport.errorCode,
        issue_summary: issueReport.problemDescription,
        purchase_date: issueReport.purchaseDate ?? "",
        warranty_status: warrantyStatus ?? "unknown",
        likely_part: reasoning.likelyPart ?? "none",
      }),
    );

    const technicianVisit = visitPlan === null ? null : await confirmTechnicianVisit(trace, issueReport.customerPhone, visitPlan);
    const videoHelpUrl = action === "guided_repair_call" ? createVideoHelpUrl(trace.ticketId) : null;

    const firstImage = media.find((item) => item.mimeType.startsWith("image/"));
    const markedImageUrl =
      action === "guided_repair_call" && reasoning.steps.length > 0 && firstImage !== undefined
        ? await runTracedStep(trace, "draw_marked_image", { steps: reasoning.steps.length }, async () => {
            const png = await drawMarkedImage(Buffer.from(firstImage.base64, "base64"), reasoning.steps);
            const token = storeMarkedImage(png);
            return `${environmentVariables.repairoPublicUrl}/marked-images/${token}`;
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
      markedImageUrl,
      messageForCustomer: customerMessageForAction[action],
    };
  });
}
