import type { TechnicianReport } from "../types.js";
import { askGeminiDecisions, readChoice, readYesProbability } from "./ask-gemini-decisions.js";

const yesThreshold = 0.5;

export async function readTechnicianReport(
  technicianVoiceNoteText: string,
  sparePartChoices: Record<string, string>,
): Promise<TechnicianReport> {
  const input = `Technician job update (may mix Tamil, Hindi and English): ${technicianVoiceNoteText}`;

  const answers = await askGeminiDecisions(input, {
    is_problem_solved: {
      type: "noul",
      instructions: "Does the technician say the appliance is working properly now?",
    },
    part_used: {
      type: "choice",
      instructions: "Which spare part did the technician replace or use?",
      criteria: sparePartChoices,
    },
    needs_check_at_next_service: {
      type: "noul",
      instructions: "Does the technician mention something that should be checked again at the next service?",
    },
  });

  return {
    isProblemSolved: readYesProbability(answers, "is_problem_solved") >= yesThreshold,
    partUsed: readChoice(answers, "part_used").choice,
    needsCheckAtNextService: readYesProbability(answers, "needs_check_at_next_service") >= yesThreshold,
  };
}
