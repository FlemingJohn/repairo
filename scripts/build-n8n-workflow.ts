import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { readRequiredEnvironmentVariable } from "../src/config/read-required-environment-variable.js";

type WorkflowTarget = "self-hosted" | "cloud";

type WorkflowSettings = {
  serverUrl: string;
  repairoApiKey: string;
  guidedRepairVoicebotId: string;
  escalationVoicebotId: string;
  kippsCredentialId: string;
  useRepairoNodes: boolean;
  outputFile: string;
};

type WorkflowNode = {
  id: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
  parameters: object;
  webhookId?: string;
  credentials?: object;
};

type Branch = {
  outputName: string;
  matchValue: string;
  targetNode: string;
};

type ManagerAlertReason = "safety_risk" | "repeat_fault" | "human_review" | "low_rating";

function readTarget(): WorkflowTarget {
  const target = process.argv[2];
  if (target !== "self-hosted" && target !== "cloud") {
    throw new Error('Pass the workflow target: "self-hosted" or "cloud"');
  }
  return target;
}

function settingsFor(target: WorkflowTarget): WorkflowSettings {
  if (target === "self-hosted") {
    return {
      serverUrl: "{{ $env.REPAIRO_SERVER_URL }}",
      repairoApiKey: "={{ $env.REPAIRO_API_KEY }}",
      guidedRepairVoicebotId: "={{ $env.REPAIRO_GUIDED_REPAIR_VOICEBOT_ID }}",
      escalationVoicebotId: "={{ $env.REPAIRO_ESCALATION_VOICEBOT_ID }}",
      kippsCredentialId: "RepairoKipps0001",
      useRepairoNodes: true,
      outputFile: "n8n/workflows/repairo-full-flow.json",
    };
  }
  return {
    serverUrl: readRequiredEnvironmentVariable("REPAIRO_SERVER_URL"),
    repairoApiKey: readRequiredEnvironmentVariable("REPAIRO_API_KEY"),
    guidedRepairVoicebotId: readRequiredEnvironmentVariable("REPAIRO_GUIDED_REPAIR_VOICEBOT_ID"),
    escalationVoicebotId: readRequiredEnvironmentVariable("REPAIRO_ESCALATION_VOICEBOT_ID"),
    kippsCredentialId: "",
    useRepairoNodes: false,
    outputFile: "n8n/workflows/repairo-full-flow.cloud.local.json",
  };
}

function stableId(text: string): string {
  const hex = createHash("sha1").update(text).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

const settings = settingsFor(readTarget());
const nodes: WorkflowNode[] = [];
const connections: Record<string, { main: { node: string; type: string; index: number }[][] }> = {};
const columnWidth = 300;
const branchSpacing = 150;

function addNode(name: string, type: string, typeVersion: number, position: [number, number], parameters: object, extra: Partial<WorkflowNode> = {}): void {
  nodes.push({ id: stableId(name), name, type, typeVersion, position, parameters, ...extra });
}

function connect(fromNode: string, toNode: string): void {
  connections[fromNode] = { main: [[{ node: toNode, type: "main", index: 0 }]] };
}

function connectOutputs(fromNode: string, targetNodesPerOutput: string[]): void {
  connections[fromNode] = { main: targetNodesPerOutput.map((toNode) => [{ node: toNode, type: "main", index: 0 }]) };
}

function column(index: number): number {
  return index * columnWidth;
}

function addKippsWebhook(name: string, path: string, positionY: number): void {
  addNode(name, "n8n-nodes-base.webhook", 2, [column(0), positionY], {
    httpMethod: "POST",
    path,
    responseMode: "responseNode",
    options: {},
  }, { webhookId: stableId(`webhook ${path}`) });
}

const repairoNodeForRoute: Record<string, { type: string; operation: string }> = {
  "/issue-reports": { type: "CUSTOM.repairoGemini", operation: "diagnoseIssue" },
  "/technician-reports": { type: "CUSTOM.repairoGemini", operation: "readTechnicianReport" },
  "/guided-repair-calls": { type: "CUSTOM.repairo", operation: "prepareGuidedCall" },
  "/guided-call-outcomes": { type: "CUSTOM.repairo", operation: "resolveCallOutcome" },
  "/visit-bookings": { type: "CUSTOM.repairo", operation: "saveVisitBooking" },
  "/feedback": { type: "CUSTOM.repairo", operation: "checkRating" },
  "/open-ticket-checks": { type: "CUSTOM.repairo", operation: "findStuckTickets" },
};

const repairoCredentials = { repairoApi: { id: "RepairoApi0001", name: "Repairo API" } };

function addRepairoNode(name: string, route: string, position: [number, number]): void {
  const repairoNode = repairoNodeForRoute[route];
  if (repairoNode === undefined) {
    throw new Error(`No Repairo node for route ${route}`);
  }
  addNode(name, repairoNode.type, 1, position, { operation: repairoNode.operation }, { credentials: repairoCredentials });
}

function addRepairoCall(name: string, route: string, position: [number, number], jsonBody: string): void {
  if (settings.useRepairoNodes) {
    addRepairoNode(name, route, position);
    return;
  }
  addNode(name, "n8n-nodes-base.httpRequest", 4.2, position, {
    method: "POST",
    url: `=${settings.serverUrl}${route}`,
    sendHeaders: true,
    headerParameters: { parameters: [{ name: "x-repairo-api-key", value: settings.repairoApiKey }] },
    sendBody: true,
    specifyBody: "json",
    jsonBody,
    options: {},
  });
}

function addReplyToKipps(name: string, position: [number, number]): void {
  addNode(name, "n8n-nodes-base.respondToWebhook", 1.1, position, { respondWith: "firstIncomingItem", options: {} });
}

function addManagerAlert(name: string, reason: ManagerAlertReason, position: [number, number]): void {
  if (settings.useRepairoNodes) {
    addNode(name, "CUSTOM.repairo", 1, position, { operation: "alertServiceManager", reason }, { credentials: repairoCredentials });
    return;
  }
  addRepairoCall(name, "/service-manager-alerts", position, `={{ JSON.stringify({ ticketId: $json.ticketId, reason: "${reason}" }) }}`);
}

function addAgentContinues(name: string, position: [number, number]): void {
  addNode(name, "n8n-nodes-base.noOp", 1, position, {});
}

function addKippsVoiceCall(name: string, position: [number, number], voicebotId: string, roomNameExpression: string): void {
  addNode(name, "n8n-nodes-kipps.kippsAi", 1, position, {
    agentType: "voiceAgent",
    voicebotId,
    phoneNumber: "={{ $json.customerPhone }}",
    roomName: roomNameExpression,
  }, { credentials: { kippsAiApi: { id: settings.kippsCredentialId, name: "Kipps.AI API" } } });
}

function addDecision(name: string, fieldExpression: string, branches: Branch[], position: [number, number]): void {
  addNode(name, "n8n-nodes-base.switch", 3.2, position, {
    mode: "rules",
    rules: {
      values: branches.map((branch) => ({
        conditions: {
          options: { caseSensitive: true, leftValue: "", typeValidation: "strict" },
          conditions: [
            {
              id: stableId(`${name} ${branch.matchValue}`),
              leftValue: fieldExpression,
              rightValue: branch.matchValue,
              operator: { type: "string", operation: "equals" },
            },
          ],
          combinator: "and",
        },
        renameOutput: true,
        outputKey: branch.outputName,
      })),
    },
    options: {},
  });
  connectOutputs(name, branches.map((branch) => branch.targetNode));
}

function branchY(sectionY: number, branchIndex: number, branchCount: number): number {
  return sectionY + (branchIndex - (branchCount - 1) / 2) * branchSpacing;
}

function addSectionNote(title: string, lines: string[], position: [number, number], height: number, width: number, color: number): void {
  addNode(title, "n8n-nodes-base.stickyNote", 1, position, {
    content: [`## ${title}`, "", ...lines].join("\n"),
    height,
    width,
    color,
  });
}

function addReportIssueSection(sectionY: number): void {
  addKippsWebhook("WhatsApp: customer reports a problem", "repairo/report-issue", sectionY);
  addRepairoCall("Gemini reasoning + warranty", "/issue-reports", [column(1), sectionY], "={{ JSON.stringify($json.body) }}");
  addReplyToKipps("Reply to WhatsApp agent", [column(2), sectionY]);
  connect("WhatsApp: customer reports a problem", "Gemini reasoning + warranty");
  connect("Gemini reasoning + warranty", "Reply to WhatsApp agent");

  const branches: Branch[] = [
    { outputName: "Safety risk", matchValue: "urgent_safety_escalation", targetNode: "Alert manager: safety risk" },
    { outputName: "Repeat fault", matchValue: "repeat_fault_escalation", targetNode: "Alert manager: repeat fault" },
    { outputName: "Unclear", matchValue: "human_review", targetNode: "Alert manager: needs review" },
    { outputName: "Customer can fix", matchValue: "guided_repair_call", targetNode: "Agent sends steps, offers Gemini Live or a call" },
    { outputName: "Free visit", matchValue: "book_free_visit", targetNode: "Agent opens the booking form" },
    { outputName: "Paid visit", matchValue: "book_paid_visit", targetNode: "Agent sends quote + payment link" },
  ];
  addDecision("Repair decision?", "={{ $json.action }}", branches, [column(3), sectionY]);
  connect("Reply to WhatsApp agent", "Repair decision?");

  const reasons: Record<string, ManagerAlertReason> = {
    "Alert manager: safety risk": "safety_risk",
    "Alert manager: repeat fault": "repeat_fault",
    "Alert manager: needs review": "human_review",
  };
  branches.forEach((branch, index) => {
    const position: [number, number] = [column(4), branchY(sectionY, index, branches.length)];
    const reason = reasons[branch.targetNode];
    if (reason === undefined) {
      addAgentContinues(branch.targetNode, position);
    } else {
      addManagerAlert(branch.targetNode, reason, position);
    }
  });
}

function addGuidedCallSection(sectionY: number): void {
  addKippsWebhook("WhatsApp: customer taps Call me", "repairo/start-guided-repair-call", sectionY);
  addRepairoCall("Prepare guided call", "/guided-repair-calls", [column(1), sectionY], "={{ JSON.stringify($json.body) }}");
  addKippsVoiceCall("Kipps Voice Agent: guided repair call", [column(2), sectionY], settings.guidedRepairVoicebotId, "={{ $json.callRoomName }}");
  addNode("Reply: call started", "n8n-nodes-base.respondToWebhook", 1.1, [column(3), sectionY], {
    respondWith: "json",
    responseBody: "={{ { \"callStarted\": true, \"ticketId\": $('Prepare guided call').item.json.ticketId } }}",
    options: {},
  });
  connect("WhatsApp: customer taps Call me", "Prepare guided call");
  connect("Prepare guided call", "Kipps Voice Agent: guided repair call");
  connect("Kipps Voice Agent: guided repair call", "Reply: call started");
}

function addCallOutcomeSection(sectionY: number): void {
  addKippsWebhook("Voice / video help: outcome", "repairo/call-outcome", sectionY);
  addRepairoCall("Resolve or plan a visit", "/guided-call-outcomes", [column(1), sectionY], "={{ JSON.stringify($json.body) }}");
  addReplyToKipps("Reply: outcome saved", [column(2), sectionY]);
  connect("Voice / video help: outcome", "Resolve or plan a visit");
  connect("Resolve or plan a visit", "Reply: outcome saved");

  const branches: Branch[] = [
    { outputName: "Fixed", matchValue: "resolved", targetNode: "Ticket resolved, feedback tomorrow" },
    { outputName: "Safety risk", matchValue: "urgent_safety_escalation", targetNode: "Alert manager: safety risk on call" },
    { outputName: "Free visit", matchValue: "book_free_visit", targetNode: "Technician visit planned (free)" },
    { outputName: "Paid visit", matchValue: "book_paid_visit", targetNode: "Technician visit planned (paid)" },
  ];
  addDecision("Fixed on the call?", "={{ $json.ticketStatus }}", branches, [column(3), sectionY]);
  connect("Reply: outcome saved", "Fixed on the call?");

  branches.forEach((branch, index) => {
    const position: [number, number] = [column(4), branchY(sectionY, index, branches.length)];
    if (branch.matchValue === "urgent_safety_escalation") {
      addManagerAlert(branch.targetNode, "safety_risk", position);
    } else {
      addAgentContinues(branch.targetNode, position);
    }
  });
}

function addSimpleSection(sectionY: number, webhookName: string, path: string, repairoName: string, route: string, replyName: string): void {
  addKippsWebhook(webhookName, path, sectionY);
  addRepairoCall(repairoName, route, [column(1), sectionY], "={{ JSON.stringify($json.body) }}");
  addReplyToKipps(replyName, [column(2), sectionY]);
  connect(webhookName, repairoName);
  connect(repairoName, replyName);
}

function addFeedbackSection(sectionY: number): void {
  addSimpleSection(sectionY, "WhatsApp: customer rates the repair", "repairo/feedback", "Rating + repeat fault check", "/feedback", "Reply: feedback saved");
  const branches: Branch[] = [
    { outputName: "Escalate", matchValue: "true", targetNode: "Alert manager: unhappy customer" },
    { outputName: "Happy", matchValue: "false", targetNode: "Agent thanks the customer" },
  ];
  addDecision("Unhappy customer?", "={{ String($json.shouldEscalate) }}", branches, [column(3), sectionY]);
  connect("Reply: feedback saved", "Unhappy customer?");
  addManagerAlert("Alert manager: unhappy customer", "low_rating", [column(4), branchY(sectionY, 0, 2)]);
  addAgentContinues("Agent thanks the customer", [column(4), branchY(sectionY, 1, 2)]);
}

function addDailyCheckSection(sectionY: number): void {
  addNode("Every day at 9 AM", "n8n-nodes-base.scheduleTrigger", 1.2, [column(0), sectionY], {
    rule: { interval: [{ field: "days", triggerAtHour: 9 }] },
  });
  addRepairoCall("Find tickets open over 3 days", "/open-ticket-checks", [column(1), sectionY], "{}");
  addNode("One item per stuck ticket", "n8n-nodes-base.splitOut", 1, [column(2), sectionY], {
    fieldToSplitOut: "escalatedTickets",
    options: {},
  });
  addKippsVoiceCall("Kipps Voice Agent: update call", [column(3), sectionY], settings.escalationVoicebotId, "=escalation-{{ $json.ticketId }}");
  connect("Every day at 9 AM", "Find tickets open over 3 days");
  connect("Find tickets open over 3 days", "One item per stuck ticket");
  connect("One item per stuck ticket", "Kipps Voice Agent: update call");
}

const noteX = -80;
const noteWidth = 1640;
const titleSpace = 170;
const bottomSpace = 180;
const sectionGap = 80;
const rowGap = 280;
let nextSectionTop = 0;

function placeSection(title: string, lines: string[], color: number, contentHeight: number): number {
  const sectionTop = nextSectionTop;
  const sectionHeight = titleSpace + contentHeight + bottomSpace;
  addSectionNote(title, lines, [noteX, sectionTop], sectionHeight, noteWidth, color);
  nextSectionTop = sectionTop + sectionHeight + sectionGap;
  return sectionTop + titleSpace;
}

function branchSpan(branchCount: number): number {
  return (branchCount - 1) * branchSpacing;
}

const reportTop = placeSection("1. Report and diagnose", ["Voice note, photo, PDF or video on WhatsApp; one Gemini reasoning call (outcome + repair steps); warranty by date; then one decision with six branches."], 4, branchSpan(6));
addReportIssueSection(reportTop + branchSpan(6) / 2);

const guidedCallTop = placeSection("2. Fix it together", ["The customer agrees to a guided call; the Kipps Voice Agent calls them."], 5, 0);
addGuidedCallSection(guidedCallTop);

const outcomeTop = placeSection("3. Outcome of the call or video help", ["Fixed: ticket resolved. Not fixed: technician visit with the right part. Danger: manager alerted."], 6, branchSpan(4));
addCallOutcomeSection(outcomeTop + branchSpan(4) / 2);

const visitTop = placeSection("4. Visit and technician", ["Visit booked through the Booking Flow; the technician's voice report closes the ticket."], 7, rowGap);
addSimpleSection(visitTop, "WhatsApp: visit slot picked", "repairo/visit-booking", "Save visit + reminder date", "/visit-bookings", "Reply: visit booked");
addSimpleSection(visitTop + rowGap, "WhatsApp: technician sends report", "repairo/technician-report", "Read report, close ticket", "/technician-reports", "Reply: job report saved");

const followUpTop = placeSection("5. Follow-up and escalation", ["Rating after the repair, and a daily check for tickets stuck for more than 3 days."], 3, branchSpan(2) / 2 + rowGap);
addFeedbackSection(followUpTop + branchSpan(2) / 2);
addDailyCheckSection(followUpTop + branchSpan(2) / 2 + rowGap);

const workflow = {
  id: "RepairoFullFlow01",
  name: "Repairo - Full flow",
  nodes,
  connections,
  settings: { executionOrder: "v1" },
};

writeFileSync(settings.outputFile, `${JSON.stringify(workflow, null, 2)}\n`);
console.log(`Wrote ${nodes.length} nodes to ${settings.outputFile}`);
