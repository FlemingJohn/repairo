<p align="center">
  <img src="docs/banner.svg" alt="Repairo — voice-first appliance after-sales service on WhatsApp" width="100%">
</p>

<p align="center">
  Customers speak to Repairo in their own language and send a photo of the problem.
  Repairo diagnoses the fault, fixes simple issues live on a guided video or voice call,
  and sends a technician with the right part only when one is truly needed.
</p>

---

## Problem Statement

After-sales service for home appliances in India is broken.

- Consumer-durables complaints on the National Consumer Helpline rose **59% in one year**.
- Nearly **half** of Indian consumers were stuck with a defective high-value product in the last two years (LocalCircles).
- Technicians arrive **without knowing the fault or carrying the right part**, so repairs take a second visit.
- Simple issues — a child lock, a dirty filter, a wrong setting — still trigger a full technician visit.
- Customers describe problems best by **voice note in their own language**, but service desks only take English text and phone-tree calls.

The result: wasted visits, higher cost, and frustrated customers.

## Solution

Repairo is an autonomous service agent on WhatsApp (and now on a phone call), built on **Kipps.AI**.

| Step | What happens |
|---|---|
| **Report** | Customer sends a voice note and photos of the error code and invoice on WhatsApp |
| **Understand** | Kipps transcribes the voice note, reads the photos, and looks up the error code in the Knowledge Base |
| **Decide** | Safety check → warranty from the invoice date → repeat-fault check → Gemini Decisions diagnosis → plain rules pick one of six actions |
| **Guided repair** | For fixable faults, Repairo opens a **Gemini Live video call** (or the voice agent) and walks the customer through the fix, pointing at the part |
| **Visit** | Otherwise a technician is assigned **with the likely part**; out-of-warranty repairs get a Razorpay link first |
| **Follow-up** | Kipps campaigns send a visit reminder and a feedback request |
| **Escalate** | Low rating, repeat fault, safety risk, unclear diagnosis or a stuck ticket go to a human |

This is a full **SAVE → ACTION → FOLLOW-UP** workflow: every step updates the Kipps Contact and the ticket history, acts, and then follows up.

### Speaks every Indian language

Repairo replies in the **same language and mix the customer uses** — Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and more, English, or a natural mix such as Tamil + English or Hindi + English (Tanglish / Hinglish). It writes native script when the customer does, English letters when they type that way, and replies with a voice note when the customer sends one. The voice agent switches language mid-call to match the caller.

## Architecture & Flow

<p align="center">
  <img src="docs/architecture.svg" alt="Repairo architecture and flow" width="100%">
</p>

Both channels — the WhatsApp agent and the voice agent — call the **same Repairo server** over the direct Kipps API, using the **same functions and knowledge base**. The server holds the business rules; the AI only talks and decides. An optional n8n "full flow" workflow is included as an alternative integration.

## Tech Stack

| Layer | Technology |
|---|---|
| **Conversation** | Kipps.AI WhatsApp AI Agent + Voice Agent, Contacts CMS, Campaigns, Knowledge Base |
| **AI** | Gemini **Decisions API** (diagnosis), Gemini **Live** (video help + realtime voice) |
| **Backend** | TypeScript, Fastify, Zod, Vitest, postgres.js |
| **Database** | Supabase (Postgres) |
| **Payments** | Razorpay (payment links + signature-verified webhook) |
| **Hosting** | Google Cloud Run, Cloud Scheduler (warm-up), Secret Manager |
| **Web** | React + Vite (landing page and the video-help page) |
| **Optional** | n8n (alternative integration), Kipps.AI n8n node |

## How We Used Kipps.AI

| Kipps feature | Use in Repairo |
|---|---|
| **WhatsApp AI Agent** | The Repairo Service Agent — customers and technicians, voice notes, photos, voice replies, all Indian languages |
| **Voice Agent** | A realtime Gemini (3.8 Live) phone agent, same functions and knowledge base as the chat agent; outbound calls working |
| **Contacts (CMS)** | One shared memory per customer — custom fields and tags written by the server, read by the agents and campaigns. `customerPhone` and `ticketId` come from the contact, so the customer is never asked |
| **Knowledge Base** | Error-code meanings, safe troubleshooting steps, warranty policy — the agents answer from the manual |
| **API Functions** | `report_issue`, `confirm_visit_booking`, `submit_rating`, `submit_technician_report` — the agent collects details in the conversation and calls the Repairo server |
| **Built-in functions** | Find Contact by Field, Tag Contact, Assign to Human Agent |
| **Campaigns** | A contact-field webhook (SAVE) and contact-triggered reminder, payment and feedback templates (FOLLOW-UP) |

Setup text for every Kipps piece is in [`kipps/`](kipps/README.md).

## Escalation & Guardrails

**Escalation — a human takes over only when a rule says so:**

| Trigger | Where | Result |
|---|---|---|
| Safety risk (smoke, burning smell, spark) | `/issue-reports` | Switch-off instruction, human takes over |
| Repeat fault within 30 days | `/issue-reports`, `/feedback` | Service manager + senior technician |
| Unclear diagnosis | `/issue-reports` | Human review before any booking |
| Guided fix did not work | `/guided-call-outcomes`, video help | Technician visit with the likely part |
| Technician could not fix | `/technician-reports` | Escalated |
| Rating below 3 / "problem is back" | `/feedback` | Service manager takes over the chat |
| Ticket open more than 3 days | daily check → `/open-ticket-checks` | Escalated |

**Guardrails:**

- Business rules — not the AI — decide **warranty, prices and actions**. The spare part is chosen from the `spare_parts` table, so the AI can never invent a part or a price.
- The agents never ask customers to open covers that expose wiring. Safe steps only.
- Danger words (English, Tamil, Hindi) trigger a safety escalation **before** any AI call.
- Every route needs the `x-repairo-api-key` header; the Razorpay webhook needs a valid signature; only the landing and health pages are public.
- **No fallbacks:** missing settings stop the server at startup; a missing price or technician stops the step with a clear error.
- Every agent and tool step is written to `agent_traces` (agent, tool, input, output, status, duration).

## Gemini Live & Gemini Decisions

Repairo uses Gemini in two distinct ways.

**Gemini Decisions API (diagnosis) — `gemini-decision-1`.**
It only answers **yes/no and multiple-choice** questions, never free text. The server asks it: is this a safety risk? can the customer fix it themselves? which listed part is the likely cause? Those answers feed plain, ordered rules:

| Order | Rule | Action |
|---|---|---|
| 0 | Danger words in the message | urgent safety escalation (Gemini not called) |
| 1 | Gemini safety risk ≥ 0.5 | urgent safety escalation |
| 2 | Same customer + appliance + error code within 30 days | repeat-fault escalation |
| 3 | Gemini "customer can fix" ≥ 0.6 | guided repair (video/voice) |
| 4 | Gemini part confidence < 0.5 | human review |
| 5 | In warranty (purchase date + 24 months) | free visit |
| 6 | Otherwise | paid visit (Razorpay link) |

Because Gemini only chooses from the server's options, it **cannot hallucinate** a part, a price or a warranty decision.

**Gemini Live (guided video help).**
For a fixable fault, Repairo sends a **signed, 30-minute, single-ticket link**. The customer opens it on their phone; Gemini Live **sees the appliance through the camera**, talks them through the fix in their language using the manual for that model, and **draws a box around** what to press or clean (`highlight_area`). When it is done it calls `report_repair_outcome`, and the server resolves the ticket or plans a visit. The server mints a **one-time Gemini Live token** with the instructions, manual and tools locked inside — **the API key never reaches the phone**. The realtime voice agent uses the same Gemini Live model on a phone call.

## Local Setup

Step by step. Tick each box as you go.

### Prerequisites

- [ ] **Node.js 20.6+** and npm
- [ ] **Supabase** project — [supabase.com](https://supabase.com)
- [ ] **Google Cloud** project with billing (Cloud Run) and the **gcloud** CLI
- [ ] **Kipps.AI** account — [app.kipps.ai](https://app.kipps.ai)
- [ ] **Gemini API key** — [aistudio.google.com](https://aistudio.google.com)
- [ ] **Razorpay** test keys — [dashboard.razorpay.com](https://dashboard.razorpay.com) (Test mode)

### 1. Clone and install

```bash
git clone https://github.com/FlemingJohn/repairo.git
cd repairo
npm install
```

### 2. Environment variables

```bash
cp .env.example .env     # then fill every value
```

| Variable | What it is |
|---|---|
| `PORT` | Local port (default 3100) |
| `REPAIRO_API_KEY` | Secret for the `x-repairo-api-key` header on every function — `openssl rand -hex 32` |
| `KIPPS_API_BASE_URL` | `https://backend.kipps.ai` |
| `KIPPS_API_KEY` | Your Kipps developer API key |
| `KIPPS_WHATSAPP_AGENT_ID` | The WhatsApp agent's UUID |
| `KIPPS_CONTACT_UPDATE_WEBHOOK_URL` | The save-contact campaign's inbound webhook |
| `REPAIRO_GEMINI_API_KEY` | Gemini key (diagnosis + Gemini Live) |
| `DATABASE_URL` | Supabase pooler connection string |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay test keys |
| `RAZORPAY_WEBHOOK_SECRET` | Secret you set on the Razorpay webhook |
| `REPAIRO_SERVER_URL` / `REPAIRO_PUBLIC_URL` | The deployed Cloud Run URL |
| `VIDEO_HELP_LINK_SECRET` | Signs the video-help links — `openssl rand -hex 32` |
| `SERVICE_MANAGER_PHONE` | WhatsApp number that receives escalations |

### 3. Supabase (database)

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # creates tables
# seed spare parts, technicians and demo prices
npx supabase db query --file supabase/seed/spare-parts.sql
```

### 4. Google Cloud (deploy)

```bash
gcloud config set project <your-project-id>
gcloud services enable run.googleapis.com cloudbuild.googleapis.com

# deploy from source to Cloud Run
gcloud run deploy repairo-server \
  --source . \
  --region asia-southeast1 \
  --set-env-vars "$(grep -v '^#' .env | paste -sd, -)" \
  --allow-unauthenticated

# keep it warm (optional)
gcloud scheduler jobs create http repairo-warmup \
  --schedule "*/5 * * * *" --uri "<cloud-run-url>/health" --http-method GET
```

### 5. Kipps.AI

Checklist in the dashboard, then the helper scripts:

- [ ] Create a **WhatsApp AI Agent** and connect your number (coexistence)
- [ ] Upload the **Knowledge Base** files from [`kipps/knowledge-base/`](kipps/knowledge-base/)
- [ ] Add the **API Functions** (`report_issue`, `confirm_visit_booking`, `submit_rating`, `submit_technician_report`) pointing at the Cloud Run URL, with the `x-repairo-api-key` header — see [`kipps/whatsapp-agent/functions.md`](kipps/whatsapp-agent/functions.md)
- [ ] (Optional) Create a **Voice Agent**, set it to **realtime Gemini**, attach your Gemini key, and buy a number for calls

```bash
npm run setup:kipps-contact-fields          # creates custom fields and tags
npm run setup:kipps-contact-save-campaign    # creates and starts the SAVE campaign
npm run build:n8n-workflow                   # optional: writes the n8n workflow
```

### Run and test locally

```bash
npm run typecheck
npm test            # 64 tests
npm run dev         # http://localhost:3100
```

## License

[MIT](LICENSE) © 2026 Fleming John. You own what you build with it.
