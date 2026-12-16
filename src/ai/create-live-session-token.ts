import { GoogleGenAI, MediaResolution, Modality, Type, type FunctionDeclaration } from "@google/genai";
import { environmentVariables } from "../config/environment-variables.js";

export const liveSessionModel = "gemini-4-live";

const tokenLifetimeInMinutes = 15;
const newSessionWindowInMinutes = 2;
const oneMinuteInMilliseconds = 60 * 1000;

const gemini = new GoogleGenAI({ apiKey: environmentVariables.geminiApiKey, httpOptions: { apiVersion: "v1alpha" } });

const liveSessionTools: FunctionDeclaration[] = [
  {
    name: "highlight_area",
    description: "Draw a box around an object in the customer's latest camera picture.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        label: { type: Type.STRING, description: "Short name of the object, for example MODE button or Air filter" },
        box_2d: {
          type: Type.ARRAY,
          items: { type: Type.NUMBER },
          description: "[ymin, xmin, ymax, xmax] on a 0 to 1000 scale of the latest picture",
        },
      },
      required: ["label", "box_2d"],
    },
  },
  {
    name: "clear_highlight",
    description: "Remove the box when the customer has finished the current step.",
  },
  {
    name: "report_repair_outcome",
    description: "Report whether the appliance works again. Call once, at the end of the help session.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        is_fixed: { type: Type.BOOLEAN, description: "True if the appliance works again" },
        what_was_seen: { type: Type.STRING, description: "One sentence on what was seen and what was tried" },
      },
      required: ["is_fixed", "what_was_seen"],
    },
  },
];

export async function createLiveSessionToken(instructions: string): Promise<string> {
  const now = Date.now();

  const token = await gemini.authTokens.create({
    config: {
      uses: 1,
      expireTime: new Date(now + tokenLifetimeInMinutes * oneMinuteInMilliseconds).toISOString(),
      newSessionExpireTime: new Date(now + newSessionWindowInMinutes * oneMinuteInMilliseconds).toISOString(),
      liveConnectConstraints: {
        model: liveSessionModel,
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: instructions,
          tools: [{ functionDeclarations: liveSessionTools }],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          mediaResolution: MediaResolution.MEDIA_RESOLUTION_LOW,
          contextWindowCompression: { slidingWindow: {} },
        },
      },
      lockAdditionalFields: [],
    },
  });

  if (token.name === undefined) {
    throw new Error("Gemini did not return a live session token");
  }
  return token.name;
}
