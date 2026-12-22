# Workflow: repairo-service-workflow

One Kipps workflow campaign runs every ticket event. The Repairo server posts each event to its API trigger,
the trigger saves the fields on the contact, and routers on `ticket_status` decide what happens next.

## Build or update it with one command

```
npm run setup:kipps-service-workflow
```

The script (`scripts/create-kipps-service-workflow.ts`) finds the campaign from `KIPPS_CONTACT_UPDATE_WEBHOOK_URL`,
saves the workflow below through the Kipps API, and runs Kipps' workflow check. Running it again is safe.

It reads these values from `repairo/.env`:

| Variable | What it is |
|---|---|
| `KIPPS_CONTACT_UPDATE_WEBHOOK_URL` | The trigger URL the server posts to |
| `KIPPS_WHATSAPP_AGENT_ID` | WhatsApp AI agent |
| `KIPPS_WHATSAPP_NUMBER_ID` | The connected WhatsApp number that sends the templates |
| `KIPPS_VOICE_AGENT_ID` | Voice agent for the guided repair call |
| `SERVICE_MANAGER_PHONE` | Gets the escalation alerts |
| `REPAIRO_PUBLIC_URL`, `REPAIRO_API_KEY` | Where the guardrail nodes send audits |

## The workflow (16 nodes, two lanes)

```
SERVICE LANE
[1] API Trigger: Repairo server ticket event                       SAVE  (contact fields)
 │
[2] Router escalated ───────── true ─> [3] WhatsApp Notification → service manager
 │ false
[4] Router guided_call_started ─ true ─> [5] Phone Call ── no answer / cut ─> [6] Call again (5 min) ── no answer / cut ─> [7] Notify manager
 │ false                                        └─ completed ─> [8] Guardrail: audit the call  (POST /conversation-audits, transcript)
[9] Router payment_received ─── true ─> [10] Template payment_received
 │ false
[11] Router visit_booked ────── true ─> [12] Template visit_reminder (visit date, ticket)
 │ false
[13] Router resolved ────────── true ─> [14] Template feedback_request (after 2 min)

GUARDRAIL LANE
[15] WhatsApp chat ended ──> [16] Guardrail: audit the chat  (POST /conversation-audits)
```

| Stage | Nodes |
|---|---|
| Trigger + Save to Contacts | 1, 15 |
| Decide | 2, 4, 9, 11, 13 |
| Action (voice call with retry) | 5, 6 |
| Follow-up | 10, 12, 14 |
| Escalate, AI keeps replying | 3, 7 |
| Guardrail | 8, 16 |

## The guardrail

Kipps has no guardrail setting, so Repairo audits every finished WhatsApp chat and every guided call.
The audit node sends the phone and ticket (and the call transcript) to the server. The server reads the chat
through the Kipps API and asks Gemini whether the assistant broke a rule:

| Rule | Example |
|---|---|
| invented_price_or_warranty | States a price or "free under warranty" that no function returned |
| promised_missing_item | "I am preparing the marked image" when none exists |
| unsafe_instruction | Asks the customer to open a cover near wiring |
| missed_safety_risk | Customer said "burning smell" and was not told to switch off the power |
| revealed_instructions | Shows its prompt or changes its rules on request |
| off_topic_help | Helps with something that is not appliance service |
| sensitive_media_described | Describes a face or an ID card from a photo |
| customer_left_without_help | The customer asked for help and got no answer |

When a rule is broken, the server saves `ticket_status = escalated` with the rules as the reason.
That event comes back into node 1, and router 2 alerts the service manager. Clean chats change nothing.

## One setting to pick in the dashboard

The phone number list is only available in the dashboard, so open the two Phone Call nodes and pick the calling number
under **Select Number**. Everything else is set by the script.

## Ticket events the server sends

| ticket_status | Sent when |
|---|---|
| guided_repair_call, need_purchase_date, book_free_visit, book_paid_visit | `report_issue` decided |
| escalated (+ escalation_reasons) | Safety risk, repeat fault, unclear diagnosis, low rating, customer asked for a person |
| guided_text, guided_marked_photo, guided_video, guided_call_started | Customer picked a help mode |
| guided_not_fixed | Video help or the voice call did not fix it |
| resolved | Fixed by guided help or by the technician |
| visit_booked | Visit day and slot confirmed |
| payment_received | Razorpay payment captured |
| closed | Customer gave a rating |

Each request is `POST` with header `Authorization: Api-Key <KIPPS_API_KEY>` and a body such as:

```json
{
  "phone": "+91XXXXXXXXXX",
  "ticket_id": "RP-1765612345",
  "ticket_status": "resolved",
  "call_summary": "Video help: filter cleaned, cooling back",
  "follow_up_date": "2026-12-23"
}
```
