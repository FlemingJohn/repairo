import { GoogleGenAI } from "@google/genai";
import { environmentVariables } from "../config/environment-variables.js";

const gemini = new GoogleGenAI({ apiKey: environmentVariables.geminiApiKey, apiVersion: "v1beta" });

type YesNoQuestion = {
  type: "noul";
  instructions: string;
};

type ChoiceQuestion = {
  type: "choice";
  instructions: string;
  criteria: Record<string, string>;
};

export type DecisionQuestions = Record<string, YesNoQuestion | ChoiceQuestion>;

type DecisionAnswers = Awaited<ReturnType<typeof gemini.decisions.create>>["answers"];

export async function askGeminiDecisions(input: string, questions: DecisionQuestions): Promise<DecisionAnswers> {
  const result = await gemini.decisions.create({
    model: "gemini-decision-1",
    input,
    questions,
  });
  return result.answers;
}

export function readYesProbability(answers: DecisionAnswers, questionName: string): number {
  const answer = answers?.[questionName];
  if (answer?.type !== "noul") {
    throw new Error(`Gemini did not return a yes/no answer for ${questionName}`);
  }
  return answer.noul;
}

export function readChoice(answers: DecisionAnswers, questionName: string): { choice: string; confidence: number } {
  const answer = answers?.[questionName];
  if (answer?.type !== "choice") {
    throw new Error(`Gemini did not return a choice answer for ${questionName}`);
  }
  return { choice: answer.choice, confidence: answer.confidence };
}
