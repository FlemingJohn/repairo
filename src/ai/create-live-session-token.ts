import { GoogleGenAI, MediaResolution, Modality, Type, type FunctionDeclaration } from "@google/genai";
import { environmentVariables } from "../config/environment-variables.js";
import { liveVoiceName, speechLanguageCode, type HelpLanguage } from "../video-help/help-languages.js";

export const liveSessionModel = "gemini-4-live";

const tokenLifetimeInMinutes = 15;
const newSessionWindowInMinutes = 2;
const oneMinuteInMilliseconds = 60 * 1000;

const gemini = new GoogleGenAI({ apiKey: environmentVariables.geminiApiKey, httpOptions: { apiVersion: "v1alpha" } });

const highlightTool: FunctionDeclaration = {
  name: "highlight_area",
  description:
    "Mark a spot in the customer's latest camera picture. Use box_2d for a whole area such as a filter or a panel. Use point_2d for one small target such as a button or a screw, and an arrow will point to it. Give one of box_2d or point_2d, not both.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      label: { type: Type.STRING, description: "Short name of the object, for example MODE button or Air filter" },
      box_2d: {
        type: Type.ARRAY,
        items: { type: Type.NUMBER },
        description: "[ymin, xmin, ymax, xmax] on a 0 to 1000 scale of the latest picture, for a whole area",
      },
      point_2d: {
        type: Type.ARRAY,
        items: { type: Type.NUMBER },
        description: "[y, x] on a 0 to 1000 scale of the latest picture, for one small target an arrow should point to",
      },
    },
    required: ["label"],
  },
};

const clearHighlightTool: FunctionDeclaration = {
  name: "clear_highlight",
  description: "Remove the box or arrow when the customer has finished the current step.",
};

export const repairSessionTools: FunctionDeclaration[] = [
  highlightTool,
  clearHighlightTool,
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

export const intakeSessionTools: FunctionDeclaration[] = [
  highlightTool,
  clearHighlightTool,
  {
    name: "set_field",
    description: "Show a gathered detail on the customer's screen. Call once as soon as you are confident of each field.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        field: {
          type: Type.STRING,
          description: "One of: applianceType, problemDescription, errorCode, applianceModel, purchaseDate",
        },
        value: { type: Type.STRING, description: "The value for that field" },
      },
      required: ["field", "value"],
    },
  },
  {
    name: "submit_issue_details",
    description: "Submit all the gathered details for diagnosis. Call once, after the customer confirms.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        applianceType: { type: Type.STRING, description: "air_conditioner, refrigerator, washing_machine, television or inverter" },
        problemDescription: { type: Type.STRING, description: "What is going wrong, in the customer's words" },
        errorCode: { type: Type.STRING, description: "Code on the display, or 'none'" },
        applianceModel: { type: Type.STRING, description: "Model from the sticker, if read" },
        purchaseDate: { type: Type.STRING, description: "Purchase date YYYY-MM-DD, if read from the invoice" },
      },
      required: ["applianceType", "problemDescription"],
    },
  },
];

export async function createLiveSessionToken(
  instructions: string,
  tools: FunctionDeclaration[],
  language: HelpLanguage,
): Promise<string> {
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
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: liveVoiceName } },
            languageCode: speechLanguageCode[language],
          },
          systemInstruction: instructions,
          tools: [{ functionDeclarations: tools }],
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          mediaResolution: MediaResolution.MEDIA_RESOLUTION_MEDIUM,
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
