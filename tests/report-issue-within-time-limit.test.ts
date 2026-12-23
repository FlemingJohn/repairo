import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  findIssueDiagnosis,
  findUndeliveredDiagnosis,
  markDiagnosisDelivered,
  saveDiagnosisFailure,
  saveDiagnosisResult,
  startIssueDiagnosis,
} from "../src/database/issue-diagnoses-repository.js";
import type { IssueReport } from "../src/types.js";
import { handleIssueReport } from "../src/workflows/handle-issue-report.js";
import { reportIssueWithinTimeLimit } from "../src/workflows/report-issue-within-time-limit.js";

vi.mock("../src/database/issue-diagnoses-repository.js", () => ({
  findIssueDiagnosis: vi.fn(),
  findUndeliveredDiagnosis: vi.fn(),
  markDiagnosisDelivered: vi.fn(),
  saveDiagnosisFailure: vi.fn(),
  saveDiagnosisResult: vi.fn(),
  startIssueDiagnosis: vi.fn(),
}));
vi.mock("../src/workflows/handle-issue-report.js", () => ({ handleIssueReport: vi.fn() }));

const remoteProblem: IssueReport = {
  customerPhone: "+919677100001",
  applianceType: "air_conditioner",
  applianceModel: "",
  errorCode: "none",
  errorCodeMeaning: "none",
  problemDescription: "I don't know how to use my AC remote",
  purchaseDate: null,
};

const diagnosedResult = { ticketId: "RP-5", action: "guided_repair_call" };

type HandledReport = Awaited<ReturnType<typeof handleIssueReport>>;

function finishAfter(milliseconds: number): Promise<HandledReport> {
  return new Promise((resolve) => setTimeout(() => resolve(diagnosedResult as unknown as HandledReport), milliseconds));
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(findUndeliveredDiagnosis).mockResolvedValue(null);
  vi.mocked(startIssueDiagnosis).mockResolvedValue(7);
});

describe("reportIssueWithinTimeLimit", () => {
  it("returns the diagnosis straight away when it finishes inside the Kipps wait", async () => {
    vi.mocked(handleIssueReport).mockReturnValue(finishAfter(5));

    const response = await reportIssueWithinTimeLimit(remoteProblem, "report_issue", 200);

    expect(response).toEqual(diagnosedResult);
    expect(saveDiagnosisResult).toHaveBeenCalledWith(7, diagnosedResult);
    expect(markDiagnosisDelivered).toHaveBeenCalledWith(7);
  });

  it("asks the customer to reply OK when the diagnosis takes longer, and keeps thinking", async () => {
    vi.mocked(handleIssueReport).mockReturnValue(finishAfter(120));

    const response = await reportIssueWithinTimeLimit(remoteProblem, "report_issue", 20);

    expect(response).toMatchObject({ ticketId: null, action: "still_checking" });
    expect(JSON.stringify(response)).toContain("Reply *OK*");
    expect(markDiagnosisDelivered).not.toHaveBeenCalled();

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(saveDiagnosisResult).toHaveBeenCalledWith(7, diagnosedResult);
    expect(markDiagnosisDelivered).not.toHaveBeenCalled();
  });

  it("gives the saved diagnosis when the customer replies, without thinking again", async () => {
    vi.mocked(findUndeliveredDiagnosis).mockResolvedValue({ id: 7, status: "done", result: diagnosedResult });
    vi.mocked(findIssueDiagnosis).mockResolvedValue({ id: 7, status: "done", result: diagnosedResult });

    const response = await reportIssueWithinTimeLimit(remoteProblem, "report_issue", 200);

    expect(response).toEqual(diagnosedResult);
    expect(handleIssueReport).not.toHaveBeenCalled();
    expect(markDiagnosisDelivered).toHaveBeenCalledWith(7);
  });

  it("starts again when the earlier diagnosis failed", async () => {
    vi.mocked(findUndeliveredDiagnosis).mockResolvedValue({ id: 7, status: "thinking", result: null });
    vi.mocked(findIssueDiagnosis).mockResolvedValue({ id: 7, status: "failed", result: null });
    vi.mocked(startIssueDiagnosis).mockResolvedValue(8);
    vi.mocked(handleIssueReport).mockReturnValue(finishAfter(5));

    const response = await reportIssueWithinTimeLimit(remoteProblem, "report_issue", 200);

    expect(response).toEqual(diagnosedResult);
    expect(markDiagnosisDelivered).toHaveBeenCalledWith(8);
  });

  it("records a failed diagnosis so the next message can start again", async () => {
    vi.mocked(handleIssueReport).mockRejectedValue(new Error("Gemini returned no reasoning"));

    await expect(reportIssueWithinTimeLimit(remoteProblem, "report_issue", 200)).rejects.toThrow("Gemini returned no reasoning");
    expect(saveDiagnosisFailure).toHaveBeenCalledWith(7, "Gemini returned no reasoning");
  });
});
