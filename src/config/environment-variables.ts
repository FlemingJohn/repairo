import { readRequiredEnvironmentVariable } from "./read-required-environment-variable.js";

export const environmentVariables = {
  port: Number(readRequiredEnvironmentVariable("PORT")),
  repairoApiKey: readRequiredEnvironmentVariable("REPAIRO_API_KEY"),
  repairoPublicUrl: readRequiredEnvironmentVariable("REPAIRO_PUBLIC_URL"),
  videoHelpLinkSecret: readRequiredEnvironmentVariable("VIDEO_HELP_LINK_SECRET"),
  kippsApiBaseUrl: readRequiredEnvironmentVariable("KIPPS_API_BASE_URL"),
  kippsApiKey: readRequiredEnvironmentVariable("KIPPS_API_KEY"),
  kippsWhatsappAgentId: readRequiredEnvironmentVariable("KIPPS_WHATSAPP_AGENT_ID"),
  kippsContactUpdateWebhookUrl: readRequiredEnvironmentVariable("KIPPS_CONTACT_UPDATE_WEBHOOK_URL"),
  geminiApiKey: readRequiredEnvironmentVariable("REPAIRO_GEMINI_API_KEY"),
  databaseUrl: readRequiredEnvironmentVariable("DATABASE_URL"),
  razorpayKeyId: readRequiredEnvironmentVariable("RAZORPAY_KEY_ID"),
  razorpayKeySecret: readRequiredEnvironmentVariable("RAZORPAY_KEY_SECRET"),
  razorpayWebhookSecret: readRequiredEnvironmentVariable("RAZORPAY_WEBHOOK_SECRET"),
  repairoWhatsappNumber: readRequiredEnvironmentVariable("REPAIRO_WHATSAPP_NUMBER"),
};
