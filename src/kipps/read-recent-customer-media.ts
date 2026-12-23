import { findWhatsappConversation, type KippsMessage } from "./find-whatsapp-conversation.js";

const recentMediaMinutes = 15;
const maxMediaItems = 3;

function sentAt(message: KippsMessage): number {
  const hasTimeZone = /[zZ]|[+-]\d{2}:\d{2}$/.test(message.created_at);
  return new Date(hasTimeZone ? message.created_at : `${message.created_at}Z`).getTime();
}

export async function readRecentCustomerMedia(customerPhone: string, now: Date): Promise<string[]> {
  const conversation = await findWhatsappConversation(customerPhone);
  if (conversation === null) {
    return [];
  }

  const oldestAllowed = now.getTime() - recentMediaMinutes * 60 * 1000;
  return conversation.messages
    .filter((message) => message.role === "user" && message.s3_media_url !== null && sentAt(message) >= oldestAllowed)
    .map((message) => message.s3_media_url as string)
    .slice(-maxMediaItems);
}
