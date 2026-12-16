import type { IDataObject, IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from "n8n-workflow";
import { callRepairoServer, readTicketId, readWebhookBody } from "../../shared/call-repairo-server";

type InputSource = "webhookBody" | "ticketWithReason" | "nothing";

const operations = {
  prepareGuidedCall: { route: "/guided-repair-calls", input: "webhookBody", label: "Prepare the guided call" },
  resolveCallOutcome: { route: "/guided-call-outcomes", input: "webhookBody", label: "Resolve or plan a visit" },
  saveVisitBooking: { route: "/visit-bookings", input: "webhookBody", label: "Save the visit and reminder" },
  checkRating: { route: "/feedback", input: "webhookBody", label: "Check the rating" },
  findStuckTickets: { route: "/open-ticket-checks", input: "nothing", label: "Find tickets open over 3 days" },
  alertServiceManager: { route: "/service-manager-alerts", input: "ticketWithReason", label: "Alert the service manager" },
} satisfies Record<string, { route: string; input: InputSource; label: string }>;

type RepairoOperation = keyof typeof operations;

function buildRequestBody(context: IExecuteFunctions, operation: RepairoOperation, item: INodeExecutionData, itemIndex: number): IDataObject {
  const input: InputSource = operations[operation].input;
  if (input === "webhookBody") {
    return readWebhookBody(context, item, itemIndex);
  }
  if (input === "ticketWithReason") {
    return {
      ticketId: readTicketId(context, item, itemIndex),
      reason: context.getNodeParameter("reason", itemIndex) as string,
    };
  }
  return {};
}

export class Repairo implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Repairo",
    name: "repairo",
    icon: "file:repairo.svg",
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: "Repairo appliance service steps: calls, visits, ratings, stuck tickets and manager alerts",
    defaults: { name: "Repairo" },
    inputs: ["main"],
    outputs: ["main"],
    credentials: [{ name: "repairoApi", required: true }],
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        default: "prepareGuidedCall",
        options: Object.entries(operations).map(([value, operation]) => ({ name: operation.label, value })),
      },
      {
        displayName: "Reason",
        name: "reason",
        type: "options",
        default: "safety_risk",
        displayOptions: { show: { operation: ["alertServiceManager"] } },
        options: [
          { name: "Safety Risk", value: "safety_risk" },
          { name: "Repeat Fault", value: "repeat_fault" },
          { name: "Needs Review", value: "human_review" },
          { name: "Low Rating", value: "low_rating" },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const results: INodeExecutionData[] = [];

    for (const [itemIndex, item] of items.entries()) {
      const operation = this.getNodeParameter("operation", itemIndex) as RepairoOperation;
      const requestBody = buildRequestBody(this, operation, item, itemIndex);
      const response = await callRepairoServer(this, operations[operation].route, requestBody);
      results.push({ json: response, pairedItem: { item: itemIndex } });
    }

    return [results];
  }
}
