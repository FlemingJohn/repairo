import type { IAuthenticateGeneric, ICredentialTestRequest, ICredentialType, INodeProperties } from "n8n-workflow";

export class RepairoApi implements ICredentialType {
  name = "repairoApi";

  displayName = "Repairo API";

  icon = "file:repairo.svg" as const;

  properties: INodeProperties[] = [
    {
      displayName: "Server URL",
      name: "serverUrl",
      type: "string",
      default: "",
      placeholder: "https://repairo-server-478063929006.asia-southeast1.run.app",
      required: true,
    },
    {
      displayName: "API Key",
      name: "apiKey",
      type: "string",
      typeOptions: { password: true },
      default: "",
      required: true,
    },
  ];

  authenticate: IAuthenticateGeneric = {
    type: "generic",
    properties: {
      headers: { "x-repairo-api-key": "={{$credentials.apiKey}}" },
    },
  };

  test: ICredentialTestRequest = {
    request: {
      baseURL: "={{$credentials.serverUrl}}",
      url: "/health",
    },
  };
}
