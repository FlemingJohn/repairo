import { GoogleGenAI, Type } from "@google/genai";
import { environmentVariables } from "../config/environment-variables.js";
import type { TechnicianReport } from "../types.js";

const gemini = new GoogleGenAI({ apiKey: environmentVariables.geminiApiKey, httpOptions: { apiVersion: "v1beta" } });
const reasoningModel = "gemini-flash-latest";

const technicianReportSchema = {
  type: Type.OBJECT,
  properties: {
    isProblemSolved: { type: Type.BOOLEAN },
    partUsed: { type: Type.STRING },
    needsCheckAtNextService: { type: Type.BOOLEAN },
  },
  required: ["isProblemSolved", "partUsed", "needsCheckAtNextService"],
};

type RawTechnicianReport = { isProblemSolved: boolean; partUsed: string; needsCheckAtNextService: boolean };

export async function readTechnicianReport(
  technicianVoiceNoteText: string,
  sparePartChoices: Record<string, string>,
): Promise<TechnicianReport> {
  const partList = Object.entries(sparePartChoices)
    .map(([key, name]) => `- ${key}: ${name}`)
    .join("\n");
  const prompt = [
    "Read this technician job update (it may mix Tamil, Hindi and English).",
    `Update: ${technicianVoiceNoteText}`,
    "",
    "Answer:",
    "- isProblemSolved: true if the technician says the appliance is working properly now.",
    "- partUsed: the single part key the technician replaced or used, from this list:",
    partList,
    "- needsCheckAtNextService: true if the technician mentions something to check again at the next service.",
  ].join("\n");

  const response = await gemini.models.generateContent({
    model: reasoningModel,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: { temperature: 0.2, responseMimeType: "application/json", responseSchema: technicianReportSchema },
  });

  const text = response.text;
  if (text === undefined) {
    throw new Error("Gemini returned no technician report");
  }
  const raw = JSON.parse(text) as RawTechnicianReport;

  return {
    isProblemSolved: raw.isProblemSolved,
    partUsed: raw.partUsed,
    needsCheckAtNextService: raw.needsCheckAtNextService,
  };
}
