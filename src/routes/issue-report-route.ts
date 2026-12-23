import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { IssueReport } from "../types.js";
import { kippsWaitLimitMs, reportIssueWithinTimeLimit } from "../workflows/report-issue-within-time-limit.js";
import { applianceTypeText, optionalPurchaseDate, optionalText, phoneText } from "./request-fields.js";

const noErrorCode = "none";

const issueReportShape = z.object({
  customerPhone: phoneText,
  applianceType: applianceTypeText,
  applianceModel: optionalText,
  errorCode: optionalText,
  errorCodeMeaning: optionalText,
  problemDescription: z.string().min(1),
  purchaseDate: optionalPurchaseDate,
});

export function parseIssueReport(body: unknown): IssueReport {
  const parsed = issueReportShape.parse(body);
  return {
    customerPhone: parsed.customerPhone,
    applianceType: parsed.applianceType,
    applianceModel: parsed.applianceModel ?? "",
    errorCode: parsed.errorCode ?? noErrorCode,
    errorCodeMeaning: parsed.errorCodeMeaning ?? noErrorCode,
    problemDescription: parsed.problemDescription,
    purchaseDate: parsed.purchaseDate ?? null,
  };
}

export async function issueReportRoute(server: FastifyInstance): Promise<void> {
  server.post("/issue-reports", async (request) => {
    const issueReport = parseIssueReport(request.body);
    return reportIssueWithinTimeLimit(issueReport, "report_issue", kippsWaitLimitMs);
  });
}
