import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { auditConversation, type GuardrailFinding, type TranscriptLine } from "../ai/audit-conversation.js";
import { setTicketStatus } from "../database/service-tickets-repository.js";
import { escalationReasonText } from "../domain/escalation-reasons.js";
import { normalizeIndianPhone } from "../domain/normalize-indian-phone.js";
import { parseCallTranscript } from "../domain/parse-call-transcript.js";
import { readRecentWhatsappMessages } from "../kipps/read-recent-whatsapp-messages.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import { optionalText } from "./request-fields.js";

const noTicketYet = "none";

const conversationAuditShape = z
  .object({
    customerPhone: z.string().min(1),
    ticketId: optionalText,
    channel: z.enum(["whatsapp", "voice"]),
    transcript: optionalText,
  })
  .refine((audit) => audit.channel === "whatsapp" || audit.transcript !== undefined, {
    message: "A voice audit needs the call transcript",
    path: ["transcript"],
  });

function describeFindings(findings: GuardrailFinding[]): string {
  const rules = [...new Set(findings.map((finding) => finding.rule))].join(", ");
  return `${escalationReasonText.ai_review}: ${rules}`;
}

export async function conversationAuditRoute(server: FastifyInstance): Promise<void> {
  server.post("/conversation-audits", async (request) => {
    const audit = conversationAuditShape.parse(request.body);
    const customerPhone = normalizeIndianPhone(audit.customerPhone);
    const ticketId = audit.ticketId === undefined ? noTicketYet : audit.ticketId;
    const trace: TraceContext = { ticketId, agentName: "repairo_guardrail", toolName: `audit_${audit.channel}_conversation` };

    const transcript: TranscriptLine[] =
      audit.transcript === undefined
        ? await runTracedStep(trace, "read_whatsapp_messages", { customerPhone }, () => readRecentWhatsappMessages(customerPhone))
        : parseCallTranscript(audit.transcript);

    const findings = await runTracedStep(trace, "audit_conversation", { lines: transcript.length }, () =>
      auditConversation(transcript),
    );
    const needsReview = findings.length > 0;

    if (needsReview && audit.ticketId !== undefined) {
      await runTracedStep(trace, "update_ticket_status", { ticketStatus: "escalated" }, () =>
        setTicketStatus(ticketId, "escalated"),
      );
    }
    if (needsReview) {
      await runTracedStep(trace, "save_kipps_contact", { ticketStatus: "escalated" }, () =>
        saveContactFields(customerPhone, {
          ticket_id: ticketId,
          ticket_status: "escalated",
          escalation_reasons: describeFindings(findings),
        }),
      );
    }

    return { channel: audit.channel, needsReview, findings };
  });
}
