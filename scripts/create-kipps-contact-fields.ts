import { readRequiredEnvironmentVariable } from "../src/config/read-required-environment-variable.js";
import { contactFields, contactTags } from "./kipps-contact-fields.js";

const kippsApiBaseUrl = readRequiredEnvironmentVariable("KIPPS_API_BASE_URL");
const kippsApiKey = readRequiredEnvironmentVariable("KIPPS_API_KEY");
const contactsApiUrl = `${kippsApiBaseUrl}/api/v1/contacts`;
const requestHeaders = { Authorization: `Api-Key ${kippsApiKey}`, "Content-Type": "application/json" };

async function listExistingNames(path: string): Promise<Set<string>> {
  const response = await fetch(`${contactsApiUrl}/${path}/`, { headers: requestHeaders });
  if (!response.ok) {
    throw new Error(`Listing ${path} failed with status ${response.status}: ${await response.text()}`);
  }
  const items = (await response.json()) as { name: string }[];
  return new Set(items.map((item) => item.name));
}

async function createItem(path: string, body: object): Promise<void> {
  const response = await fetch(`${contactsApiUrl}/${path}/`, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`Creating ${path} item failed with status ${response.status}: ${await response.text()}`);
  }
}

const existingFieldNames = await listExistingNames("custom-fields");
for (const field of contactFields) {
  if (existingFieldNames.has(field.name)) {
    console.log(`field ${field.name}: already exists`);
    continue;
  }
  await createItem("custom-fields", field);
  console.log(`field ${field.name}: created`);
}

const existingTagNames = await listExistingNames("tags");
for (const tag of contactTags) {
  if (existingTagNames.has(tag)) {
    console.log(`tag ${tag}: already exists`);
    continue;
  }
  await createItem("tags", { name: tag });
  console.log(`tag ${tag}: created`);
}
