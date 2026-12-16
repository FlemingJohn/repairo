# Repairo

**Voice-first appliance service on WhatsApp, built on Kipps.AI.**
Kipps.AI Agentic AI Hackathon, Season 2 · Track: **Customer Support**

Customers speak to Repairo in their own language (Tamil, Hindi or English, mixed the way people really talk) and send a photo of the problem. Repairo diagnoses the fault, fixes simple problems with the customer on a live guided call, and sends a technician with the right part only when needed. A human takes over only when a rule says so.

## The problem

After-sales service for home appliances in India is broken:
- Consumer durables complaints on the National Consumer Helpline rose 59% in one year.
- Nearly half of Indian consumers were stuck with a defective high-value product in the last two years (LocalCircles).
- Technicians arrive without knowing the fault or carrying the right part, so repairs take a second visit, and simple issues like a child lock still trigger a visit.

## What Repairo does

| Step | What happens |
|---|---|
| Report | Customer sends a voice note and photos of the error code and invoice on WhatsApp |
| Understand | Kipps transcribes the voice note, reads the photos, and looks up the error code in the Knowledge Base |
| Decide | Safety check, warranty from the invoice date, repeat-fault check, Gemini Decisions diagnosis, then plain rules pick one of 6 actions |
| Guided repair call | For fixable problems, the Kipps Voice Agent calls and walks the customer through the fix in their language |
| Visit | Otherwise a technician is assigned with the likely part; out-of-warranty repairs get a Razorpay payment link first |
| Technician report | The technician sends a voice note; Gemini reads it and the ticket closes |
| Follow-up | Kipps campaigns send reminders and a feedback request |
| Escalate | Low rating, repeat fault, safety risk, unclear diagnosis or a ticket stuck for 3 days go to a human |

## Video help (Gemini Live)

For problems the customer can fix, the Service Agent also sends a **video help link**. The customer opens it on their phone; Gemini Live sees the appliance through the camera, talks them through the fix in their language using the manual for that model, and draws a box around what to press or clean.

| Part | How |
|---|---|
| Link | Signed with a server secret, tied to one ticket, expires after 30 minutes |
| Gemini connection | The server creates a one-time Gemini Live token with the instructions, manual and tools locked inside; the API key never reaches the phone |
| Manual | `manual_sections` table, chosen by the appliance model series |
| Pointing | Gemini calls `highlight_area`; the page draws the box, hides it when the phone moves, and asks Gemini to point again once it is steady |
| Result | Gemini calls `report_repair_outcome`; the server resolves the ticket or plans a technician visit, exactly like the voice call |
| Limits | 10-minute help sessions, automatic reconnection, the same safety rules as the voice call |

Create a demo ticket and a fresh link: `npm run video-help:test-link`

## SAVE · ACTION · FOLLOW-UP

| Stage | In Repairo |
|---|---|
| SAVE | Every step updates the **Kipps Contact** (ticket, appliance, warranty, diagnosis, payment) and the Supabase ticket history; every agent and tool step is written to `agent_traces` |
| ACTION | Diagnosis, guided repair call, technician assignment, payment link, visit booking, technician report, human handoff |
| FOLLOW-UP | Kipps campaigns driven by contact fields (visit reminder, payment received, feedback) and a daily n8n check for stuck tickets |

## How Kipps.AI is used

| Kipps feature | Use in Repairo |
|---|---|
| **WhatsApp AI Agent** | The Repairo Service Agent: customers and technicians, voice notes, photos, voice replies |
| **Contacts (CMS)** | One shared memory per customer: custom fields and tags written by the server, read by the agents and campaigns |
| Voice notes support + text-to-speech | Tamil/Hindi/English mixed voice notes in, voice replies out |
| Image understanding | Reads error codes, models and invoice dates from photos |
| Knowledge Base | Error-code meanings, safe troubleshooting steps, warranty policy |
| API Functions | `report_issue`, `start_guided_repair_call`, `submit_technician_report`, `report_call_outcome`; the booking and rating forms call Repairo from Kipps Flow Agents |
| Built-in functions | Find Contact by Field, Tag Contact, Jump to Flow, Assign to Human Agent |
| WhatsApp Flow Agent | Booking flow: date, time slot, confirmation |
| **Voice Agent** | Guided repair call and update calls, using contact fields in its prompt, with warm transfer to a human |
| Workflow Campaigns | Contact-field webhook (SAVE) and contact-triggered reminders, payment and feedback templates (FOLLOW-UP) |
| **Kipps.AI n8n node** | Starts the guided repair call and the update calls from n8n |

Setup text for every Kipps piece is in [`kipps/`](kipps/README.md).

## Architecture

```
Customer / Technician (WhatsApp voice note + photo, phone call)
        |
Kipps WhatsApp AI Agent  <-- reads -->  Kipps Contacts  <-- Kipps Campaigns (reminders, feedback)
        | API Functions                       ^
        v                                     | saves fields (campaign webhook)
n8n "Repairo - Full flow"                     |
        |  webhook -> Repairo server -> reply |
        |  Kipps.AI node -> Voice Agent call  |
        v                                     |
Repairo server (TypeScript, Fastify) ---------+
        |        |                \
        |        Gemini Decisions  Razorpay payment links + signed webhook
        v
Supabase (spare_parts, technicians, service_tickets, agent_traces)
```

## Decision logic

`src/domain/decide-next-repair-action.ts`

| Order | Rule | Action |
|---|---|---|
| 0 | Danger words in the customer's message (English, Tamil, Hindi) | urgent_safety_escalation, Gemini is not called |
| 1 | Gemini safety risk ≥ 0.5 | urgent_safety_escalation |
| 2 | Same customer, appliance and error code within 30 days | repeat_fault_escalation |
| 3 | Gemini "customer can fix" ≥ 0.6 | guided_repair_call |
| 4 | Gemini part confidence < 0.5 | human_review |
| 5 | In warranty (purchase date + 24 months) | book_free_visit |
| 6 | Otherwise | book_paid_visit |

Gemini (`gemini-decision-1`, the Gemini Decisions API) only answers yes/no and multiple-choice questions. The spare part is chosen from the `spare_parts` table, so it can never invent a part, and prices come only from that table.

## Escalation design

| Trigger | Where | Result |
|---|---|---|
| Safety risk | `/issue-reports` | Switch-off instruction, human takes over |
| Repeat fault within 30 days | `/issue-reports`, `/feedback` | Service manager, senior technician |
| Unclear diagnosis | `/issue-reports` | Human review before booking |
| Guided call fails | `/guided-call-outcomes` | Technician visit with the likely part |
| Technician could not fix | `/technician-reports` | Escalated |
| Rating below 3 | `/feedback` | Service manager takes over the chat |
| Ticket open more than 3 days | n8n daily check → `/open-ticket-checks` | Escalated and a Voice Agent update call |

## Guardrails

- Business rules, not the AI, decide warranty, prices and actions.
- The agents never ask customers to open covers that expose wiring.
- Danger words trigger a safety escalation before any AI call.
- Every API route needs the `x-repairo-api-key` header; the Razorpay webhook needs a valid signature; only the landing page and health check are public.
- No fallbacks: missing settings stop the server at startup, missing prices or technicians stop the step with a clear error.
- Every step is traced in `agent_traces` (agent, tool, step, input, output, status, duration).

## Project structure

```
repairo/
├── src/
│   ├── config/          environment variables (all required)
│   ├── routes/          HTTP routes
│   ├── video-help/      signed links and Gemini Live instructions
│   ├── domain/          business rules (warranty, safety, decisions, escalation, quotes)
│   ├── ai/              Gemini Decisions API questions
│   ├── kipps/           Kipps API: save contact fields, send templates
│   ├── payments/        Razorpay payment links and signature check
│   ├── database/        Supabase (Postgres) repositories
│   ├── workflows/       technician visit: plan (read-only checks) then confirm (writes)
│   ├── traces/          step tracing
│   ├── security/        API key check
│   ├── build-server.ts  registers every route (used by the server and the tests)
│   └── server.ts        starts the server
├── tests/               rule tests and route tests (in-memory server, outside services replaced)
├── landing/             public landing page (React + Vite), built into the Cloud Run image
├── public/              video help page
├── scripts/             Kipps setup (contact fields, save campaign), n8n workflow builder, video help test link
├── supabase/            migrations and parts seed
├── n8n/                 full-flow workflow with decision branches, custom Repairo and Gemini nodes, setup
├── kipps/               Kipps dashboard setup text and Knowledge Base files
├── Dockerfile           Cloud Run image
├── PLAN.md
└── BUGS.md              Kipps bugs and security issues found, with steps to reproduce
```

## API routes

| Route | Called by | Protection |
|---|---|---|
| `GET /` | Landing page | Public |
| `GET /health` | Cloud Scheduler warm-up ping | Public |
| `POST /issue-reports` | Service Agent → `report_issue` | API key |
| `POST /guided-repair-calls` | Service Agent → `start_guided_repair_call` | API key |
| `POST /guided-call-outcomes` | Voice Agent → `report_call_outcome` | API key |
| `POST /visit-bookings` | Booking Flow (Meta Flow form: day, time slot, note) | API key |
| `POST /technician-reports` | Service Agent → `submit_technician_report` | API key |
| `POST /feedback` | Rating Flow (Meta Flow form: working now, rating, comment) | API key |
| `POST /open-ticket-checks` | n8n daily schedule | API key |
| `POST /service-manager-alerts` | n8n decision branches (safety risk, repeat fault, needs review, low rating) | API key |
| `POST /kipps-events` | Kipps call webhooks (transcripts and call results, stored as traces) | API key |
| `POST /payment-webhooks` | Razorpay (`payment_link.paid`) | Razorpay signature |
| `GET /video-help/:link`, `POST /video-help/:link/session`, `POST /video-help/:link/outcome` | Customer's phone browser | Signed 30-minute link |

## Deployment

| Part | Where |
|---|---|
| Server | Google Cloud Run, `asia-southeast1` (next to the database), min 0 / max 2 instances, warm-up ping every 5 minutes |
| Secrets | Google Secret Manager |
| Database | Supabase Postgres (Singapore), reached through the IPv4 connection pooler |
| Gemini | Separate billing-free Google Cloud project (free tier) |
| Cost guard | ₹100 budget alert on the Cloud Run project |

## Run it

Requirements: Node.js 20.6+, a Supabase project, a Kipps.AI account, a Gemini API key, Razorpay test keys.

```
cd repairo
npm install
cp .env.example .env                  # fill in every value
npx supabase db push --db-url "$DATABASE_URL"
npm run typecheck
npm test                              # 55 tests
npm run setup:kipps-contact-fields    # creates the Kipps custom fields and tags
npm run setup:kipps-contact-save-campaign   # creates and starts the contact save campaign
npm run build:n8n-workflow            # writes n8n/workflows/repairo-full-flow.json
npm run dev                           # http://localhost:3100
```

Then set up n8n ([`n8n/README.md`](n8n/README.md)) and Kipps ([`kipps/README.md`](kipps/README.md)).

## Kipps bugs and security issues found

See [`BUGS.md`](BUGS.md): 11 bugs and 2 security issues with steps to reproduce, including shared workflow templates that expose a real campaign's webhook secrets, the n8n node sending WhatsApp templates with empty parameters, and the documented API host not responding.

## Demo data

CoolCare, its models and its error codes are a fictional demo brand. Prices and technicians are entered by the service centre in Supabase.
