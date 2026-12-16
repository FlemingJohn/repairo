import type { IExecuteFunctions, INodeExecutionData, INodeType, INodeTypeDescription } from "n8n-workflow";
import { callRepairoServer, readWebhookBody } from "../../shared/call-repairo-server";

const routeForOperation = {
  diagnoseIssue: "/issue-reports",
  readTechnicianReport: "/technician-reports",
};

type GeminiOperation = keyof typeof routeForOperation;

export class RepairoGemini implements INodeType {
  description: INodeTypeDescription = {
    displayName: "Gemini (Repairo)",
    name: "repairoGemini",
    icon: "file:gemini.svg",
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"] === "diagnoseIssue" ? "Diagnose the problem" : "Read the technician report"}}',
    description: "Gemini Decisions through the Repairo server: diagnose a problem or read a technician's report",
    defaults: { name: "Gemini diagnosis" },
    inputs: ["main"],
    outputs: ["main"],
    credentials: [{ name: "repairoApi", required: true }],
    properties: [
      {
        displayName: "Operation",
        name: "operation",
        type: "options",
        noDataExpression: true,
        default: "diagnoseIssue",
        options: [
          {
            name: "Diagnose the Problem",
            value: "diagnoseIssue",
            description: "Safety risk, can the customer fix it, likely part, warranty, and the repair decision",
          },
          {
            name: "Read the Technician Report",
            value: "readTechnicianReport",
            description: "Solved or not, part used, and whether to check again at the next service",
          },
        ],
      },
    ],
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const results: INodeExecutionData[] = [];

    for (const [itemIndex, item] of items.entries()) {
      const operation = this.getNodeParameter("operation", itemIndex) as GeminiOperation;
      const response = await callRepairoServer(this, routeForOperation[operation], readWebhookBody(this, item, itemIndex));
      results.push({ json: response, pairedItem: { item: itemIndex } });
    }

    return [results];
  }
}
