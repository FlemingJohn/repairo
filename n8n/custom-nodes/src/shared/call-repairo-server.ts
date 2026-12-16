import { type IDataObject, type IExecuteFunctions, type INodeExecutionData, NodeOperationError } from "n8n-workflow";

export async function callRepairoServer(
  context: IExecuteFunctions,
  route: string,
  body: IDataObject,
): Promise<IDataObject> {
  const credentials = await context.getCredentials("repairoApi");
  const serverUrl = String(credentials.serverUrl).replace(/\/$/, "");

  return (await context.helpers.httpRequestWithAuthentication.call(context, "repairoApi", {
    method: "POST",
    url: `${serverUrl}${route}`,
    body,
    json: true,
  })) as IDataObject;
}

export function readWebhookBody(context: IExecuteFunctions, item: INodeExecutionData, itemIndex: number): IDataObject {
  const body = item.json.body;
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new NodeOperationError(context.getNode(), "This step expects the body of a Kipps webhook request in $json.body", { itemIndex });
  }
  return body as IDataObject;
}

export function readTicketId(context: IExecuteFunctions, item: INodeExecutionData, itemIndex: number): string {
  const ticketId = item.json.ticketId;
  if (typeof ticketId !== "string") {
    throw new NodeOperationError(context.getNode(), "This step expects a ticketId from the previous Repairo step", { itemIndex });
  }
  return ticketId;
}
