import { environmentVariables } from "../config/environment-variables.js";

export async function sendKippsRequest(url: string, method: "GET" | "POST", body?: object): Promise<unknown> {
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Api-Key ${environmentVariables.kippsApiKey}`,
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Kipps request to ${url} failed with status ${response.status}: ${errorText}`);
  }

  return response.json();
}
