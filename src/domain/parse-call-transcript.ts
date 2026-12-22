import type { TranscriptLine } from "../ai/audit-conversation.js";

const customerPrefix = /^(user|customer|human|caller)\s*:\s*/i;
const assistantPrefix = /^(assistant|agent|bot|ai|repairo)\s*:\s*/i;

export function parseCallTranscript(transcript: string): TranscriptLine[] {
  const lines: TranscriptLine[] = [];
  for (const rawLine of transcript.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line.length === 0) {
      continue;
    }
    if (customerPrefix.test(line)) {
      lines.push({ speaker: "customer", text: line.replace(customerPrefix, "") });
      continue;
    }
    if (assistantPrefix.test(line)) {
      lines.push({ speaker: "assistant", text: line.replace(assistantPrefix, "") });
      continue;
    }
    const previousLine = lines[lines.length - 1];
    if (previousLine === undefined) {
      lines.push({ speaker: "assistant", text: line });
      continue;
    }
    previousLine.text = `${previousLine.text} ${line}`;
  }
  return lines;
}
