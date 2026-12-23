import { environmentVariables } from "../config/environment-variables.js";
import { sendKippsRequest } from "./send-kipps-request.js";

export type KippsMessage = { role: string; content: string | null; created_at: string; s3_media_url: string | null };

export type KippsConversation = { phone_number: string; messages: KippsMessage[] };

const latestConversationsToCheck = [1, 10];

async function readLatestConversations(count: number): Promise<KippsConversation[]> {
  const url =
    `${environmentVariables.kippsApiBaseUrl}/integrations/whatsapp-conversation-by-number/` +
    `?agent=${environmentVariables.kippsWhatsappAgentId}&page_size=${count}`;
  const response = (await sendKippsRequest(url, "GET")) as KippsConversation[] | { results: KippsConversation[] };
  return Array.isArray(response) ? response : response.results;
}

export async function findWhatsappConversation(customerPhone: string): Promise<KippsConversation | null> {
  const phoneDigits = customerPhone.replace(/\D/g, "");
  for (const count of latestConversationsToCheck) {
    const conversations = await readLatestConversations(count);
    const conversation = conversations.find((candidate) => candidate.phone_number.replace(/\D/g, "") === phoneDigits);
    if (conversation !== undefined) {
      return conversation;
    }
  }
  return null;
}
