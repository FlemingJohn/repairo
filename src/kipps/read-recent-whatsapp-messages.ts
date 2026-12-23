import type { TranscriptLine } from "../ai/audit-conversation.js";
import { findWhatsappConversation } from "./find-whatsapp-conversation.js";

export async function readRecentWhatsappMessages(customerPhone: string): Promise<TranscriptLine[]> {
  const conversation = await findWhatsappConversation(customerPhone);
  if (conversation === null) {
    throw new Error(`No WhatsApp conversation found for ${customerPhone}`);
  }

  return conversation.messages
    .filter((message) => message.content !== null && message.content.trim().length > 0)
    .map((message) => ({
      speaker: message.role === "user" ? "customer" : "assistant",
      text: message.content as string,
    }));
}
