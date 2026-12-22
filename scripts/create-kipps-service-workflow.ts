import { readRequiredEnvironmentVariable } from "../src/config/read-required-environment-variable.js";
import { contactFields } from "./kipps-contact-fields.js";

type Campaign = {
  uuid: string;
  name: string;
  campaign_status: string;
  webhook_secret: string;
  workflow_data: { nodes?: WorkflowNode[] } | null;
};

type CallingNumber = { integrationId: unknown; phoneNumber: unknown };

type WorkflowIssue = {
  severity: string;
  message?: string;
  node_id?: string;
};

type TemplateComponent = { type: string; text?: string };

type WhatsappTemplate = { name: string; components: TemplateComponent[] };

type WorkflowNode = {
  id: string;
  type: string;
  position: { x: number; y: number };
  data: Record<string, unknown>;
};

type WorkflowEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
};

type Delay = { delayType: "none" } | { delayType: "static"; delayMinutes: number };

const workflowName = "repairo-service-workflow";
const triggerNodeId = "node_1";
const noDelay: Delay = { delayType: "none" };

const kippsApiBaseUrl = readRequiredEnvironmentVariable("KIPPS_API_BASE_URL");
const kippsApiKey = readRequiredEnvironmentVariable("KIPPS_API_KEY");
const contactUpdateWebhookUrl = readRequiredEnvironmentVariable("KIPPS_CONTACT_UPDATE_WEBHOOK_URL");
const whatsappAgentId = readRequiredEnvironmentVariable("KIPPS_WHATSAPP_AGENT_ID");
const whatsappNumberId = readRequiredEnvironmentVariable("KIPPS_WHATSAPP_NUMBER_ID");
const voiceAgentId = readRequiredEnvironmentVariable("KIPPS_VOICE_AGENT_ID");
const serviceManagerPhone = readRequiredEnvironmentVariable("SERVICE_MANAGER_PHONE");
const repairoPublicUrl = readRequiredEnvironmentVariable("REPAIRO_PUBLIC_URL");
const repairoApiKey = readRequiredEnvironmentVariable("REPAIRO_API_KEY");

const column = { trigger: 0, decide: 460, act: 920, retry: 1380, last: 1840 };
const row = { escalated: 0, voiceCall: 360, voiceAudit: 700, payment: 1000, visit: 1340, resolved: 1680, guardrail: 2160 };

const requestHeaders = { Authorization: `Api-Key ${kippsApiKey}`, "Content-Type": "application/json" };

async function sendKippsRequest(path: string, method: "GET" | "POST" | "PATCH", body?: object): Promise<unknown> {
  const response = await fetch(`${kippsApiBaseUrl}/${path}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

function readCampaignIdFromWebhookUrl(webhookUrl: string): string {
  const match = webhookUrl.match(/\/campaign\/webhook\/([0-9a-f-]{36})\//);
  if (match === null || match[1] === undefined) {
    throw new Error(`KIPPS_CONTACT_UPDATE_WEBHOOK_URL does not contain a campaign id: ${webhookUrl}`);
  }
  return match[1];
}

async function loadApprovedTemplates(): Promise<Map<string, WhatsappTemplate>> {
  const templates = (await sendKippsRequest(
    `integrations/get-whatsapp-templates/?whatsapp_agent_id=${whatsappAgentId}`,
    "GET",
  )) as WhatsappTemplate[];
  return new Map(templates.map((template) => [template.name, template]));
}

function bodyParameters(values: string[]): { BODY: { id: string; key: string; value: string; useValue: boolean }[] } {
  return {
    BODY: values.map((value, index) => ({ id: String(index + 1), key: String(index + 1), value, useValue: true })),
  };
}

function buildFieldMapping(): { payloadField: string; contactField: string }[] {
  const phoneMapping = { payloadField: "phone", contactField: "phone_number" };
  const customFieldMappings = contactFields.map((field) => ({ payloadField: field.name, contactField: field.name }));
  return [phoneMapping, ...customFieldMappings];
}

function triggerNode(campaign: Campaign): WorkflowNode {
  return {
    id: triggerNodeId,
    type: "apiTriggerNode",
    position: { x: column.trigger, y: row.escalated },
    data: {
      label: "Repairo server: ticket event",
      customName: "Repairo server: ticket event",
      campaignUuid: campaign.uuid,
      webhookSecret: campaign.webhook_secret,
      fieldMapping: buildFieldMapping(),
    },
  };
}

function ticketStatusRouter(id: string, y: number, ticketStatus: string, name: string): WorkflowNode {
  return {
    id,
    type: "routerNode",
    position: { x: column.decide, y },
    data: { label: name, customName: name, contactField: "ticket_status", operator: "equals", value: ticketStatus },
  };
}

function templateNode(
  id: string,
  position: { x: number; y: number },
  name: string,
  template: WhatsappTemplate,
  values: string[],
  delay: Delay,
): WorkflowNode {
  return {
    id,
    type: "whatsappNode",
    position,
    data: {
      label: name,
      customName: name,
      agentId: whatsappAgentId,
      numberId: whatsappNumberId,
      templateName: template.name,
      parameters: bodyParameters(values),
      components: template.components,
      ...delay,
    },
  };
}

function managerNotificationNode(
  id: string,
  position: { x: number; y: number },
  name: string,
  template: WhatsappTemplate,
  values: string[],
): WorkflowNode {
  return {
    id,
    type: "whatsappNotificationNode",
    position,
    data: {
      label: name,
      customName: name,
      useKippsNumber: false,
      agentId: whatsappAgentId,
      numberId: whatsappNumberId,
      notifyNumbers: [serviceManagerPhone.replace(/\D/g, "")],
      templateName: template.name,
      parameters: bodyParameters(values),
      components: template.components,
      ...noDelay,
    },
  };
}

function readChosenCallingNumbers(campaign: Campaign): Map<string, CallingNumber> {
  const existingNodes = campaign.workflow_data === null ? [] : (campaign.workflow_data.nodes ?? []);
  const chosen = new Map<string, CallingNumber>();
  for (const node of existingNodes) {
    if (node.type === "callNode" && node.data.integrationId !== undefined) {
      chosen.set(node.id, { integrationId: node.data.integrationId, phoneNumber: node.data.phoneNumber });
    }
  }
  return chosen;
}

function voiceCallNode(
  id: string,
  position: { x: number; y: number },
  name: string,
  delay: Delay,
  chosenCallingNumbers: Map<string, CallingNumber>,
): WorkflowNode {
  const callingNumber = chosenCallingNumbers.get(id);
  return {
    id,
    type: "callNode",
    position,
    data: {
      label: name,
      customName: name,
      agentId: voiceAgentId,
      agentName: "Repairo Voice Agent",
      ...delay,
      ...(callingNumber === undefined ? {} : callingNumber),
    },
  };
}

type BodyField = { key: string; mode: "field"; field: string } | { key: string; mode: "static"; value: string };

function guardrailAuditNode(id: string, position: { x: number; y: number }, name: string, body: BodyField[]): WorkflowNode {
  return {
    id,
    type: "apiCallNode",
    position,
    data: {
      label: name,
      customName: name,
      method: "POST",
      url: `${repairoPublicUrl}/conversation-audits`,
      headers: [{ key: "x-repairo-api-key", value: repairoApiKey }],
      bodyMapping: body,
    },
  };
}

function conversationEndTriggerNode(id: string, position: { x: number; y: number }, name: string): WorkflowNode {
  return { id, type: "whatsappConversationEndTriggerNode", position, data: { label: name, customName: name } };
}

function edge(source: string, target: string, sourceHandle?: string): WorkflowEdge {
  const handlePart = sourceHandle === undefined ? "" : `-${sourceHandle.replace(/\s+/g, "_")}`;
  const base = { id: `${source}${handlePart}-${target}`, source, target };
  return sourceHandle === undefined ? base : { ...base, sourceHandle };
}

function requireTemplate(templates: Map<string, WhatsappTemplate>, name: string): WhatsappTemplate {
  const template = templates.get(name);
  if (template === undefined) {
    throw new Error(`WhatsApp template ${name} is not approved on this agent`);
  }
  return template;
}

function buildWorkflow(campaign: Campaign, templates: Map<string, WhatsappTemplate>): object {
  const chosenCallingNumbers = readChosenCallingNumbers(campaign);
  const managerAlert = requireTemplate(templates, "service_manager_alert");

  const nodes: WorkflowNode[] = [
    triggerNode(campaign),
    ticketStatusRouter("router_escalated", row.escalated, "escalated", "Escalated?"),
    managerNotificationNode("notify_manager", { x: column.act, y: row.escalated }, "Alert service manager", managerAlert, [
      "{{ticket_id}}",
      "{{escalation_reasons}}",
      "{{phone_number}}",
    ]),
    ticketStatusRouter("router_call", row.voiceCall, "guided_call_started", "Voice call chosen?"),
    voiceCallNode("call_customer", { x: column.act, y: row.voiceCall }, "Guided repair call", noDelay, chosenCallingNumbers),
    voiceCallNode("call_retry", { x: column.retry, y: row.voiceCall }, "Call again in 5 minutes", { delayType: "static", delayMinutes: 5 }, chosenCallingNumbers),
    managerNotificationNode("notify_unreachable", { x: column.last, y: row.voiceCall }, "Alert manager: customer unreachable", managerAlert, [
      "{{ticket_id}}",
      "Customer did not pick up the guided repair call",
      "{{phone_number}}",
    ]),
    guardrailAuditNode("audit_voice_call", { x: column.retry, y: row.voiceAudit }, "Guardrail: audit the call", [
      { key: "customerPhone", mode: "field", field: "phone_number" },
      { key: "ticketId", mode: "field", field: "ticket_id" },
      { key: "channel", mode: "static", value: "voice" },
      { key: "transcript", mode: "field", field: "call:call_customer:transcript" },
    ]),
    ticketStatusRouter("router_payment", row.payment, "payment_received", "Payment received?"),
    templateNode("send_payment_received", { x: column.act, y: row.payment }, "Payment received", requireTemplate(templates, "payment_received"), [
      "{{ticket_id}}",
    ], noDelay),
    ticketStatusRouter("router_visit", row.visit, "visit_booked", "Visit booked?"),
    templateNode("send_visit_reminder", { x: column.act, y: row.visit }, "Visit reminder", requireTemplate(templates, "visit_reminder"), [
      "{{visit_date}}",
      "{{ticket_id}}",
    ], noDelay),
    ticketStatusRouter("router_resolved", row.resolved, "resolved", "Resolved?"),
    templateNode("send_feedback_request", { x: column.act, y: row.resolved }, "Ask for a rating", requireTemplate(templates, "feedback_request"), [
      "{{ticket_id}}",
    ], { delayType: "static", delayMinutes: 2 }),
    conversationEndTriggerNode("chat_ended", { x: column.trigger, y: row.guardrail }, "WhatsApp chat ended"),
    guardrailAuditNode("audit_whatsapp_chat", { x: column.decide, y: row.guardrail }, "Guardrail: audit the chat", [
      { key: "customerPhone", mode: "field", field: "phone_number" },
      { key: "ticketId", mode: "field", field: "ticket_id" },
      { key: "channel", mode: "static", value: "whatsapp" },
    ]),
  ];

  const edges: WorkflowEdge[] = [
    edge(triggerNodeId, "router_escalated"),
    edge("router_escalated", "notify_manager", "true"),
    edge("router_escalated", "router_call", "false"),
    edge("router_call", "call_customer", "true"),
    edge("router_call", "router_payment", "false"),
    edge("call_customer", "call_retry", "no answer"),
    edge("call_customer", "call_retry", "cut mid ring"),
    edge("call_customer", "audit_voice_call", "completed"),
    edge("call_retry", "notify_unreachable", "no answer"),
    edge("call_retry", "notify_unreachable", "cut mid ring"),
    edge("router_payment", "send_payment_received", "true"),
    edge("router_payment", "router_visit", "false"),
    edge("router_visit", "send_visit_reminder", "true"),
    edge("router_visit", "router_resolved", "false"),
    edge("router_resolved", "send_feedback_request", "true"),
    edge("chat_ended", "audit_whatsapp_chat"),
  ];

  return { nodes, edges, viewport: { x: 40, y: 40, zoom: 0.45 } };
}

async function checkWorkflow(campaign: Campaign): Promise<boolean> {
  const result = (await sendKippsRequest(`campaign/campaigns/${campaign.uuid}/workflow/check/`, "POST", {})) as {
    can_start: boolean;
    issues: WorkflowIssue[];
  };
  for (const issue of result.issues) {
    console.log(`workflow issue (${issue.severity}) on ${issue.node_id ?? "workflow"}: ${issue.message ?? JSON.stringify(issue)}`);
  }
  return result.can_start;
}

const campaignId = readCampaignIdFromWebhookUrl(contactUpdateWebhookUrl);
const campaign = (await sendKippsRequest(`campaign/campaigns/${campaignId}/`, "GET")) as Campaign;
console.log(`campaign: ${campaign.name} (${campaign.uuid}), ${campaign.campaign_status}`);

const templates = await loadApprovedTemplates();
const workflow = buildWorkflow(campaign, templates);

await sendKippsRequest(`campaign/campaigns/${campaign.uuid}/`, "PATCH", { name: workflowName, workflow_data: workflow });
console.log(`workflow: saved as ${workflowName}`);

const canStart = await checkWorkflow(campaign);
console.log(canStart ? "workflow: check passed" : "workflow: Kipps reports issues above");

if (campaign.campaign_status === "active") {
  console.log("campaign: already running");
} else if (canStart) {
  await sendKippsRequest(`campaign/campaigns/${campaign.uuid}/start/`, "POST", {});
  console.log("campaign: started");
} else {
  console.log("campaign: not started until the issues above are fixed");
}
