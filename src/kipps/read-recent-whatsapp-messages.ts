import type { TranscriptLine } from "../ai/audit-conversation.js";
import { environmentVariables } from "../config/environment-variables.js";
import { sendKippsRequest } from "./send-kipps-request.js";

type KippsMessage = { role: string; content: string | null };

type KippsConversation = { phone_number: string; messages: KippsMessage[] };

export async function readRecentWhatsappMessages(customerPhone: string): Promise<TranscriptLine[]> {
  const phoneDigits = customerPhone.replace(/\D/g, "");
  const url =
    `${environmentVariables.kippsApiBaseUrl}/integrations/whatsapp-conversation-by-number/` +
    `?agent=${environmentVariables.kippsWhatsappAgentId}&search=${phoneDigits}`;
  const response = (await sendKippsRequest(url, "GET")) as KippsConversation[] | { results: KippsConversation[] };
  const conversations = Array.isArray(response) ? response : response.results;

  const conversation = conversations.find((candidate) => candidate.phone_number.replace(/\D/g, "") === phoneDigits);
  if (conversation === undefined) {
    throw new Error(`No WhatsApp conversation found for ${customerPhone}`);
  }

  return conversation.messages
    .filter((message) => message.content !== null && message.content.trim().length > 0)
    .map((message) => ({
      speaker: message.role === "user" ? "customer" : "assistant",
      text: message.content as string,
    }));
}
