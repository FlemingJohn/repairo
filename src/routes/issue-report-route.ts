import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { diagnoseApplianceIssue } from "../ai/diagnose-appliance-issue.js";
import { createServiceTicket, hasSameFaultWithin30Days } from "../database/service-tickets-repository.js";
import { listSparePartChoices } from "../database/spare-parts-repository.js";
import { checkWarrantyStatus } from "../domain/check-warranty-status.js";
import { createTicketId } from "../domain/create-ticket-id.js";
import { customerMessageForAction } from "../domain/customer-messages.js";
import { decideNextRepairAction } from "../domain/decide-next-repair-action.js";
import { detectSafetyRisk } from "../domain/detect-safety-risk.js";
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
  applianceModel: z.string(),
  errorCode: z.string(),
  errorCodeMeaning: z.string(),
  problemDescription: z.string(),
  purchaseDate: z.string().date(),
});

async function escalateForSafety(issueReport: IssueReport, trace: TraceContext) {
  await runTracedStep(trace, "save_service_ticket", { action: "urgent_safety_escalation" }, () =>
    createServiceTicket({
      ticketId: trace.ticketId,
      customerPhone: issueReport.customerPhone,
      applianceType: issueReport.applianceType,
      model: issueReport.applianceModel,
      errorCode: issueReport.errorCode,
      errorCodeMeaning: issueReport.errorCodeMeaning,
      problemDescription: issueReport.problemDescription,
      warrantyStatus: null,
      likelyPart: null,
      repairAction: "urgent_safety_escalation",
      ticketStatus: "urgent_safety_escalation",
    }),
  );

  await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "urgent_safety_escalation" }, () =>
    saveContactFields(issueReport.customerPhone, {
      ticket_id: trace.ticketId,
      ticket_status: "urgent_safety_escalation",
      issue_summary: issueReport.problemDescription,
    }),
  );

  return {
    ticketId: trace.ticketId,
    action: "urgent_safety_escalation",
    messageForCustomer: customerMessageForAction.urgent_safety_escalation,
  };
}

export async function issueReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/issue-reports", async (request) => {
    const issueReport = issueReportShape.parse(request.body);
    const trace: TraceContext = {
      ticketId: createTicketId(),
      agentName: "repairo_service_agent",
      toolName: "report_issue",
    };

    const hasDangerWords = await runTracedStep(trace, "detect_safety_risk", issueReport, () =>
      detectSafetyRisk(issueReport.problemDescription),
    );
    if (hasDangerWords) {
      return escalateForSafety(issueReport, trace);
    }

    const warrantyStatus = await runTracedStep(trace, "check_warranty_status", { purchaseDate: issueReport.purchaseDate }, () =>
      checkWarrantyStatus(new Date(issueReport.purchaseDate), new Date()),
    );

    const hasErrorCode = issueReport.errorCode !== noErrorCode;
    const isRepeatFault =
      hasErrorCode &&
      (await runTracedStep(trace, "check_repeat_fault", { errorCode: issueReport.errorCode }, () =>
        hasSameFaultWithin30Days(issueReport.customerPhone, issueReport.applianceType, issueReport.errorCode, trace.ticketId),
      ));

    const sparePartChoices = await runTracedStep(trace, "list_spare_parts", { applianceType: issueReport.applianceType }, () =>
      listSparePartChoices(issueReport.applianceType),
    );

    const diagnosis = await runTracedStep(trace, "gemini_decision", issueReport, () =>
      diagnoseApplianceIssue(issueReport, sparePartChoices),
    );

    const action = await runTracedStep(trace, "decide_repair_action", { warrantyStatus, isRepeatFault, diagnosis }, () =>
      decideNextRepairAction(warrantyStatus, isRepeatFault, diagnosis),
    );

    const isVisitAction = action === "book_free_visit" || action === "book_paid_visit";
    const visitPlan = isVisitAction
      ? await planTechnicianVisit(trace, issueReport.applianceType, diagnosis.likelyPart, action)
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
        likelyPart: diagnosis.likelyPart,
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
        purchase_date: issueReport.purchaseDate,
        warranty_status: warrantyStatus,
        likely_part: diagnosis.likelyPart,
      }),
    );

    const technicianVisit = visitPlan === null ? null : await confirmTechnicianVisit(trace, issueReport.customerPhone, visitPlan);
    const videoHelpUrl = action === "guided_repair_call" ? createVideoHelpUrl(trace.ticketId) : null;

    return {
      ticketId: trace.ticketId,
      action,
      warrantyStatus,
      isRepeatFault,
      diagnosis,
      technicianVisit,
      videoHelpUrl,
      messageForCustomer: customerMessageForAction[action],
    };
  });
}
