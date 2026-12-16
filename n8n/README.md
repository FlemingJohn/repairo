# Repairo n8n workflow

`workflows/repairo-full-flow.json` holds the whole Repairo flow on one canvas.
Business rules run in the Repairo server. n8n connects Kipps to the server and starts calls with the official Kipps.AI node.

| Row | Entry point | Steps |
|---|---|---|
| 1 | Kipps tool `report_issue` | Webhook → Repairo `/issue-reports` → reply to Kipps |
| 2 | Kipps tool `start_guided_repair_call` | Webhook → Repairo `/guided-repair-calls` → **Kipps.AI node: Voice Agent call** → reply |
| 3 | Voice Agent tool `report_call_outcome` | Webhook → Repairo `/guided-call-outcomes` → reply |
| 4 | Booking Flow `confirm_visit_booking` | Webhook → Repairo `/visit-bookings` → reply |
| 5 | Kipps tool `submit_technician_report` | Webhook → Repairo `/technician-reports` → reply |
| 6 | Kipps tool `check_feedback_escalation` | Webhook → Repairo `/feedback` → reply |
| 7 | Every day at 9 AM | Repairo `/open-ticket-checks` → one item per ticket → **Kipps.AI node: update call** |

## Webhook URLs for the Kipps API Functions

Use the **Production URL** shown on each webhook node (workflow must be active):

| Kipps API Function | n8n path |
|---|---|
| `report_issue` | `/webhook/repairo/report-issue` |
| `start_guided_repair_call` | `/webhook/repairo/start-guided-repair-call` |
| `report_call_outcome` | `/webhook/repairo/call-outcome` |
| `confirm_visit_booking` | `/webhook/repairo/visit-booking` |
| `submit_technician_report` | `/webhook/repairo/technician-report` |
| `check_feedback_escalation` | `/webhook/repairo/feedback` |

Kipps must reach these URLs over the internet, so n8n needs a public URL (n8n Cloud, or a tunnel for local n8n).

## Settings

The workflow reads four values from the n8n environment:

| Variable | Value |
|---|---|
| `REPAIRO_SERVER_URL` | Repairo server URL, e.g. `http://127.0.0.1:3100` |
| `REPAIRO_API_KEY` | Same value as `REPAIRO_API_KEY` in the server's `.env`. Sent as the `x-repairo-api-key` header |
| `REPAIRO_GUIDED_REPAIR_VOICEBOT_ID` | Kipps Voice Agent for guided repair calls |
| `REPAIRO_ESCALATION_VOICEBOT_ID` | Kipps Voice Agent for update calls |

Self-hosted n8n also needs `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` so workflows can read these values.

## Setup

1. Install the Kipps.AI node: open a workflow, click **+**, search **Kipps.AI** (verified node).
   Self-hosted: Settings → Community nodes → install `n8n-nodes-kipps`.
2. Add a **Kipps.AI API** credential with your Kipps Developer API key, and select it on both Kipps Voice Agent nodes.
3. Import `workflows/repairo-full-flow.json` (Workflows → Import from file).
4. Set the four environment values above and start n8n.
5. Activate the workflow.

## Run locally

```
N8N_BLOCK_ENV_ACCESS_IN_NODE=false REPAIRO_SERVER_URL=http://127.0.0.1:3100 REPAIRO_API_KEY=<key> REPAIRO_GUIDED_REPAIR_VOICEBOT_ID=<id> REPAIRO_ESCALATION_VOICEBOT_ID=<id> npx n8n start
```

Open http://localhost:5678

## Custom Repairo nodes

`custom-nodes/` is a small n8n node package, so the canvas shows what each step does instead of plain HTTP calls.

| Node | Icon | Operations |
|---|---|---|
| Gemini (Repairo) | Google Gemini mark (Simple Icons, brand colour #8E75B2) | Diagnose the problem, Read the technician report |
| Repairo | Repairo wrench | Prepare the guided call, Resolve or plan a visit, Save the visit and reminder, Check the rating, Find tickets open over 3 days, Alert the service manager |

Both use a **Repairo API** credential (server URL and API key); the key travels in the `x-repairo-api-key` header.
Self-hosted n8n only: n8n Cloud does not load custom nodes, so `build:n8n-cloud-workflow` keeps plain HTTP Request nodes.

```
cd n8n/custom-nodes && npm install && npm run build
N8N_CUSTOM_EXTENSIONS=<path to repairo>/n8n/custom-nodes/dist npx n8n start
```

## Update the workflow from the command line

n8n 2.x keeps drafts and published versions apart: only a published workflow answers on its webhook URLs.

```
npm run build:n8n-workflow
npx n8n import:workflow --input=n8n/workflows/repairo-full-flow.json
npx n8n publish:workflow --id=RepairoFullFlow01
```

## Decisions in the workflow

| Section | Decision | Branches |
|---|---|---|
| Report and diagnose | `action` from the server | Safety risk, Repeat fault, Unclear → alert the service manager. Customer can fix, Free visit, Paid visit → the WhatsApp agent continues |
| Outcome of the call or video help | `ticketStatus` | Fixed, Safety risk (alert the manager), Free visit, Paid visit |
| Follow-up | `shouldEscalate` | Unhappy customer → alert the manager, otherwise the agent thanks the customer |

Each section replies to Kipps first, then branches, so Kipps gets its answer within its 5-second limit.
Manager alerts call `POST /service-manager-alerts`, which sends the `service_manager_alert` WhatsApp template.

## n8n Cloud

n8n Cloud cannot read environment values in workflows, so the values are written into a separate file.

1. In `repairo/.env`, set `REPAIRO_SERVER_URL` (the Cloud Run URL), `REPAIRO_GUIDED_REPAIR_VOICEBOT_ID` and `REPAIRO_ESCALATION_VOICEBOT_ID`.
2. Run `npm run build:n8n-cloud-workflow`. It writes `n8n/workflows/repairo-full-flow.cloud.local.json`.
   This file contains the Repairo API key, so it is git-ignored. Never commit it.
3. In n8n Cloud, import that file, select the Kipps.AI API credential on both Kipps Voice Agent nodes, and activate the workflow.
4. Use the n8n Cloud webhook URLs in the Kipps API Functions.

## Rebuilding the workflow

Both workflow files are generated by `scripts/build-n8n-workflow.ts`. Change the script, not the JSON:

```
npm run build:n8n-workflow          # self-hosted: repairo-full-flow.json
npm run build:n8n-cloud-workflow    # n8n Cloud: repairo-full-flow.cloud.local.json
```
