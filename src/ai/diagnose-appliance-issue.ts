import type { Diagnosis, IssueReport } from "../types.js";
import { askGeminiDecisions, readChoice, readYesProbability } from "./ask-gemini-decisions.js";

export async function diagnoseApplianceIssue(
  issueReport: IssueReport,
  sparePartChoices: Record<string, string>,
): Promise<Diagnosis> {
  const input = [
    `Appliance: ${issueReport.applianceType}`,
    `Model: ${issueReport.applianceModel}`,
    `Error code: ${issueReport.errorCode}`,
    `Error code meaning from the manual: ${issueReport.errorCodeMeaning}`,
    `Customer said: ${issueReport.problemDescription}`,
  ].join("\n");

  const answers = await askGeminiDecisions(input, {
    has_safety_risk: {
      type: "noul",
      instructions:
        "Does the customer describe a safety danger such as a burning smell, smoke, sparks, fire, water near wiring or an electric shock?",
    },
    customer_can_fix: {
      type: "noul",
      instructions:
        "Can the customer most likely fix this using only safe steps: restarting, cleaning the air filter, changing a remote or panel setting, or checking the power plug?",
    },
    likely_part: {
      type: "choice",
      instructions: "Which spare part will a technician most likely need to fix this problem?",
      criteria: sparePartChoices,
    },
  });

  const likelyPart = readChoice(answers, "likely_part");

  return {
    safetyRiskProbability: readYesProbability(answers, "has_safety_risk"),
    customerCanFixProbability: readYesProbability(answers, "customer_can_fix"),
    likelyPart: likelyPart.choice,
    likelyPartConfidence: likelyPart.confidence,
  };
}
