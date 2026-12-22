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

## The workflow (13 nodes)

```
[1] API Trigger: Repairo server ticket event                       SAVE  (contact fields)
 │
[2] Router ticket_status = escalated ── true ──> [3] WhatsApp Notification → service manager
 │ false                                              service_manager_alert: ticket, reason, customer
[4] Router ticket_status = guided_call_started ── true ──> [5] Phone Call: Repairo Voice Agent
 │ false                                     no answer / cut ──> [6] Phone Call again after 5 min
 │                                                   no answer / cut ──> [7] Notification → manager
[8] Router ticket_status = payment_received ── true ──> [9] Template payment_received
 │ false
[10] Router ticket_status = visit_booked ── true ──> [11] Template visit_reminder (visit date, ticket)
 │ false
[12] Router ticket_status = resolved ── true ──> [13] Template feedback_request (after 2 min)
 │ false
 end: the WhatsApp AI agent carries on the chat
```

| Stage | Nodes |
|---|---|
| Trigger + Save to Contacts | 1 |
| Decide | 2, 4, 8, 10, 12 |
| Action (voice call with retry) | 5, 6 |
| Follow-up | 9, 11, 13 |
| Escalate, AI keeps replying | 3, 7 |

## One setting to pick in the dashboard

The phone number list is only available in the dashboard, so open nodes 5 and 6 and pick the calling number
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
