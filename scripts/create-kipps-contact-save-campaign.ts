import { readRequiredEnvironmentVariable } from "../src/config/read-required-environment-variable.js";
import { contactFields } from "./kipps-contact-fields.js";

type Campaign = {
  uuid: string;
  name: string;
  campaign_status: string;
  webhook_secret: string;
};

type WorkflowIssue = {
  severity: string;
  message?: string;
  node_id?: string;
};

const campaignName = "repairo-save-contact-fields";
const triggerNodeId = "node_1";
const routerNodeId = "node_2";

const kippsApiBaseUrl = readRequiredEnvironmentVariable("KIPPS_API_BASE_URL");
const kippsApiKey = readRequiredEnvironmentVariable("KIPPS_API_KEY");
const campaignsApiUrl = `${kippsApiBaseUrl}/campaign/campaigns`;
const requestHeaders = { Authorization: `Api-Key ${kippsApiKey}`, "Content-Type": "application/json" };

async function sendCampaignRequest(path: string, method: "GET" | "POST" | "PATCH", body?: object): Promise<unknown> {
  const response = await fetch(`${campaignsApiUrl}/${path}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

async function findCampaignByName(name: string): Promise<Campaign | undefined> {
  const response = (await sendCampaignRequest("?page_size=100", "GET")) as Campaign[] | { results: Campaign[] };
  const campaigns = Array.isArray(response) ? response : response.results;
  return campaigns.find((campaign) => campaign.name === name);
}

async function createCampaign(name: string): Promise<Campaign> {
  return (await sendCampaignRequest("", "POST", { name, timezone: "Asia/Kolkata" })) as Campaign;
}

function buildFieldMapping(): { payloadField: string; contactField: string }[] {
  const phoneMapping = { payloadField: "phone", contactField: "phone_number" };
  const customFieldMappings = contactFields.map((field) => ({ payloadField: field.name, contactField: field.name }));
  return [phoneMapping, ...customFieldMappings];
}

function buildWorkflow(campaign: Campaign): object {
  return {
    nodes: [
      {
        id: triggerNodeId,
        type: "apiTriggerNode",
        position: { x: 120, y: 120 },
        data: {
          label: "Repairo server saves contact fields",
          campaignUuid: campaign.uuid,
          webhookSecret: campaign.webhook_secret,
          fieldMapping: buildFieldMapping(),
        },
      },
      {
        id: routerNodeId,
        type: "routerNode",
        position: { x: 520, y: 120 },
        data: {
          label: "Ticket saved",
          customName: "Ticket saved",
          contactField: "ticket_id",
          operator: "is_not_empty",
        },
      },
    ],
    edges: [{ id: `${triggerNodeId}-${routerNodeId}`, source: triggerNodeId, target: routerNodeId }],
    viewport: { x: 0, y: 0, zoom: 1 },
  };
}

async function checkWorkflow(campaign: Campaign): Promise<void> {
  const result = (await sendCampaignRequest(`${campaign.uuid}/workflow/check/`, "POST", {})) as {
    can_start: boolean;
    issues: WorkflowIssue[];
  };
  for (const issue of result.issues) {
    console.log(`workflow issue (${issue.severity}): ${issue.message ?? JSON.stringify(issue)}`);
  }
  if (!result.can_start) {
    throw new Error("Kipps says the workflow cannot start yet. See the issues above.");
  }
}

const existingCampaign = await findCampaignByName(campaignName);
const campaign = existingCampaign ?? (await createCampaign(campaignName));
console.log(existingCampaign ? `campaign: already exists (${campaign.uuid})` : `campaign: created (${campaign.uuid})`);

await sendCampaignRequest(`${campaign.uuid}/?validate=true`, "PATCH", { workflow_data: buildWorkflow(campaign) });
console.log(`workflow: saved with ${buildFieldMapping().length} field mappings`);

await checkWorkflow(campaign);
console.log("workflow: check passed");

if (campaign.campaign_status === "active") {
  console.log("campaign: already running");
} else {
  await sendCampaignRequest(`${campaign.uuid}/start/`, "POST", {});
  console.log("campaign: started");
}

console.log(`KIPPS_CONTACT_UPDATE_WEBHOOK_URL=${kippsApiBaseUrl}/campaign/webhook/${campaign.uuid}/${triggerNodeId}/inbound/`);
