import { readRequiredEnvironmentVariable } from "../src/config/read-required-environment-variable.js";
import { contactFields, contactTags, type ContactFieldDefinition } from "./kipps-contact-fields.js";

type ExistingField = {
  id: string;
  name: string;
  type: string;
  options: string[] | null;
};

const kippsApiBaseUrl = readRequiredEnvironmentVariable("KIPPS_API_BASE_URL");
const kippsApiKey = readRequiredEnvironmentVariable("KIPPS_API_KEY");
const contactsApiUrl = `${kippsApiBaseUrl}/api/v1/contacts`;
const requestHeaders = { Authorization: `Api-Key ${kippsApiKey}`, "Content-Type": "application/json" };

async function sendContactsRequest(path: string, method: "GET" | "POST" | "PATCH", body?: object): Promise<unknown> {
  const response = await fetch(`${contactsApiUrl}/${path}`, {
    method,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${method} ${path} failed with status ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

function findMissingOptions(wanted: ContactFieldDefinition, existing: ExistingField): string[] {
  const existingOptions = existing.options === null ? [] : existing.options;
  const wantedOptions = wanted.options === undefined ? [] : wanted.options;
  return wantedOptions.filter((option) => !existingOptions.includes(option));
}

async function syncField(wanted: ContactFieldDefinition, existingFields: Map<string, ExistingField>): Promise<void> {
  const existing = existingFields.get(wanted.name);
  if (existing === undefined) {
    await sendContactsRequest("custom-fields/", "POST", wanted);
    console.log(`field ${wanted.name}: created`);
    return;
  }

  const missingOptions = findMissingOptions(wanted, existing);
  if (missingOptions.length === 0) {
    console.log(`field ${wanted.name}: up to date`);
    return;
  }

  const existingOptions = existing.options === null ? [] : existing.options;
  await sendContactsRequest(`custom-fields/${existing.id}/`, "PATCH", { options: [...existingOptions, ...missingOptions] });
  console.log(`field ${wanted.name}: added options ${missingOptions.join(", ")}`);
}

const existingFieldList = (await sendContactsRequest("custom-fields/", "GET")) as ExistingField[];
const existingFields = new Map(existingFieldList.map((field) => [field.name, field]));
for (const field of contactFields) {
  await syncField(field, existingFields);
}

const existingTags = (await sendContactsRequest("tags/", "GET")) as { name: string }[];
const existingTagNames = new Set(existingTags.map((tag) => tag.name));
for (const tag of contactTags) {
  if (existingTagNames.has(tag)) {
    console.log(`tag ${tag}: already exists`);
    continue;
  }
  await sendContactsRequest("tags/", "POST", { name: tag });
  console.log(`tag ${tag}: created`);
}
