export const guidedHelpModes = ["text", "marked_photo", "video", "call"] as const;

export type GuidedHelpMode = (typeof guidedHelpModes)[number];

const guidedHelpModeByName: Record<string, GuidedHelpMode> = {
  text: "text",
  "text steps": "text",
  steps: "text",
  "marked photo": "marked_photo",
  photo: "marked_photo",
  image: "marked_photo",
  video: "video",
  "live video": "video",
  "video help": "video",
  call: "call",
  "voice call": "call",
  "live voice call": "call",
  voice: "call",
};

export function parseGuidedHelpMode(text: string): GuidedHelpMode | null {
  const modeName = text.trim().toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ");
  const mode = guidedHelpModeByName[modeName];
  return mode === undefined ? null : mode;
}
