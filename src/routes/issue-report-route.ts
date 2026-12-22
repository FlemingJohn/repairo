import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { normalizeIndianPhone } from "../domain/normalize-indian-phone.js";
import type { IssueReport } from "../types.js";
import { handleIssueReport } from "../workflows/handle-issue-report.js";
import { applianceTypeText, optionalPurchaseDate, optionalText } from "./request-fields.js";

const noErrorCode = "none";

const issueReportShape = z.object({
  customerPhone: z.string().min(1),
  applianceType: applianceTypeText,
  applianceModel: optionalText,
  errorCode: optionalText,
  errorCodeMeaning: optionalText,
  problemDescription: z.string().min(1),
  purchaseDate: optionalPurchaseDate,
  mediaUrls: z.union([z.string(), z.array(z.string())]).optional(),
});

function normalizeMediaUrls(value: string | string[] | undefined): string[] {
  const list = value === undefined ? [] : Array.isArray(value) ? value : [value];
  return list.filter((url) => url.trim().length > 0);
}

export function parseIssueReport(body: unknown): IssueReport {
  const parsed = issueReportShape.parse(body);
  return {
    customerPhone: normalizeIndianPhone(parsed.customerPhone),
    applianceType: parsed.applianceType,
    applianceModel: parsed.applianceModel ?? "",
    errorCode: parsed.errorCode ?? noErrorCode,
    errorCodeMeaning: parsed.errorCodeMeaning ?? noErrorCode,
    problemDescription: parsed.problemDescription,
    purchaseDate: parsed.purchaseDate ?? null,
    mediaUrls: normalizeMediaUrls(parsed.mediaUrls),
  };
}

export async function issueReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/issue-reports", async (request) => {
    const issueReport = parseIssueReport(request.body);
    return handleIssueReport(issueReport, "report_issue");
  });
}
