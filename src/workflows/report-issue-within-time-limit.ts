import {
  findIssueDiagnosis,
  findUndeliveredDiagnosis,
  markDiagnosisDelivered,
  saveDiagnosisFailure,
  saveDiagnosisResult,
  startIssueDiagnosis,
} from "../database/issue-diagnoses-repository.js";
import type { ApplianceType, IssueReport } from "../types.js";
import { handleIssueReport } from "./handle-issue-report.js";

export const kippsWaitLimitMs = 10_000;

const checkEveryMs = 500;

const applianceNames: Record<ApplianceType, string> = {
  air_conditioner: "AC",
  refrigerator: "fridge",
  washing_machine: "washing machine",
  television: "TV",
  inverter: "inverter",
};

type Waited<Result> = { isDone: true; result: Result } | { isDone: false };

function stillCheckingResponse(applianceType: ApplianceType) {
  return {
    ticketId: null,
    action: "still_checking" as const,
    messageForCustomer:
      `🔄 I am still checking your ${applianceNames[applianceType]}, this needs a few more seconds. ` +
      "Reply *OK* and I will send you the ways to fix it.",
  };
}

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function waitForSavedDiagnosis(id: number, waitLimitMs: number): Promise<Waited<object> | { isDone: false; hasFailed: true }> {
  const deadline = Date.now() + waitLimitMs;
  while (Date.now() < deadline) {
    const diagnosis = await findIssueDiagnosis(id);
    if (diagnosis.status === "done" && diagnosis.result !== null) {
      return { isDone: true, result: diagnosis.result };
    }
    if (diagnosis.status === "failed") {
      return { isDone: false, hasFailed: true };
    }
    await waitFor(checkEveryMs);
  }
  return { isDone: false };
}

async function startDiagnosisWithinLimit(issueReport: IssueReport, toolName: string, waitLimitMs: number) {
  const id = await startIssueDiagnosis(issueReport.customerPhone, issueReport.applianceType);

  const diagnosis = handleIssueReport(issueReport, toolName).then(
    async (result) => {
      await saveDiagnosisResult(id, result);
      return result;
    },
    async (error: unknown) => {
      await saveDiagnosisFailure(id, error instanceof Error ? error.message : String(error));
      throw error;
    },
  );

  const finishedInTime: Promise<Waited<Awaited<typeof diagnosis>>> = diagnosis.then((result) => ({ isDone: true, result }));
  const timeLimit: Promise<Waited<never>> = waitFor(waitLimitMs).then(() => ({ isDone: false }));
  const waited = await Promise.race([finishedInTime, timeLimit]);

  if (!waited.isDone) {
    return stillCheckingResponse(issueReport.applianceType);
  }

  await markDiagnosisDelivered(id);
  return waited.result;
}

export async function reportIssueWithinTimeLimit(issueReport: IssueReport, toolName: string, waitLimitMs: number) {
  const startedAt = Date.now();
  const earlierDiagnosis = await findUndeliveredDiagnosis(issueReport.customerPhone, issueReport.applianceType);

  if (earlierDiagnosis === null) {
    return startDiagnosisWithinLimit(issueReport, toolName, waitLimitMs);
  }

  const waited = await waitForSavedDiagnosis(earlierDiagnosis.id, waitLimitMs - (Date.now() - startedAt));
  if (waited.isDone) {
    await markDiagnosisDelivered(earlierDiagnosis.id);
    return waited.result;
  }
  if ("hasFailed" in waited) {
    return startDiagnosisWithinLimit(issueReport, toolName, waitLimitMs - (Date.now() - startedAt));
  }
  return stillCheckingResponse(issueReport.applianceType);
}
