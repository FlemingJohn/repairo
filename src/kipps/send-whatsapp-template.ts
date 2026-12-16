import { environmentVariables } from "../config/environment-variables.js";
import { sendKippsRequest } from "./send-kipps-request.js";

type WhatsappTemplate = {
  name: string;
  status: string;
  components: unknown[];
};

async function findApprovedTemplate(templateName: string): Promise<WhatsappTemplate> {
  const templatesUrl = `${environmentVariables.kippsApiBaseUrl}/integrations/get-whatsapp-templates/?whatsapp_agent_id=${environmentVariables.kippsWhatsappAgentId}`;
  const templates = (await sendKippsRequest(templatesUrl, "GET")) as WhatsappTemplate[];

  const template = templates.find((candidate) => candidate.name === templateName && candidate.status === "APPROVED");
  if (template === undefined) {
    throw new Error(`No approved WhatsApp template named ${templateName}`);
  }
  return template;
}

export async function sendWhatsappTemplate(
  customerPhone: string,
  templateName: string,
  templateValues: string[],
): Promise<void> {
  const template = await findApprovedTemplate(templateName);

  await sendKippsRequest(`${environmentVariables.kippsApiBaseUrl}/integrations/whatsapp-agent/send-template/`, "POST", {
    to: customerPhone,
    template_name: template.name,
    template_components: template.components,
    parameters: { body: templateValues },
    agent_uuid: environmentVariables.kippsWhatsappAgentId,
  });
}
