import { environmentVariables } from "../config/environment-variables.js";
import { sendKippsRequest } from "./send-kipps-request.js";

export type ContactFields = Record<string, string | number | boolean>;

export async function saveContactFields(customerPhone: string, fields: ContactFields): Promise<void> {
  await sendKippsRequest(environmentVariables.kippsContactUpdateWebhookUrl, "POST", {
    phone: customerPhone,
    ...fields,
  });
}
