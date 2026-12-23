<p align="center">
  <img src="docs/banner.svg" alt="Repairo — voice-first appliance after-sales service on WhatsApp" width="100%">
</p>

<p align="center">
  Customers speak to Repairo in their own language and send a photo of the problem.
  Repairo diagnoses the fault, fixes simple issues live on a guided video or voice call,
  and sends a technician with the right part only when one is truly needed.
</p>

<p align="center">
  <a href="https://youtu.be/sZHCKQQJUxE"><img src="https://img.youtube.com/vi/sZHCKQQJUxE/maxresdefault.jpg" alt="Watch the Repairo demo on YouTube" width="80%"></a>
  <br>
  <b><a href="https://youtu.be/sZHCKQQJUxE">▶ Watch the demo video</a></b>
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
| **Report** | Customer sends a voice note, photo, PDF or video of the fault, error code or invoice on WhatsApp |
| **Understand** | Kipps transcribes the voice note, reads the media, and looks up the error code in the Knowledge Base |
| **Decide** | One **Gemini reasoning** call (text + media) returns an outcome and repair steps; warranty (invoice date), repeat-fault and prices stay deterministic; plain rules pick one of seven actions. The invoice is asked for **only when a technician visit is needed**, never up front |
| **Guided repair** | For fixable faults, the customer picks how to be guided — **text steps, their own photo with each step marked (one step at a time on a phone-friendly page), a live Gemini Live video, or a live voice call** — all in the customer's language, pointing at the exact part |
| **Visit** | Otherwise a technician is assigned **with the likely part**. Warranty visits are free; for out-of-warranty visits the customer chooses to **pay now** (link in the chat) or **after the repair** |
| **Close the job** | The assigned technician sends a voice note or text. Repairo checks it is really that technician, reads the part used and the invoice, sends the customer `repair_completed`, and for a paid repair hands the technician a Razorpay link for the **actual part** to collect on the spot (Razorpay also texts it to the customer) |
| **Follow-up** | One Kipps workflow sends the payment receipt, visit reminder and rating request, and places the guided voice call |
| **Escalate** | Low rating, repeat fault, safety risk, unclear diagnosis or a stuck ticket alert the service manager on WhatsApp, and the AI keeps replying (no manual handoff) |

This is a full **SAVE → ACTION → FOLLOW-UP** workflow: every step updates the Kipps Contact and the ticket history, acts, and then follows up.

### Speaks every Indian language

Repairo replies in the **same language and mix the customer uses** — Tamil, Hindi, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia and more, English, or a natural mix such as Tamil + English or Hindi + English (Tanglish / Hinglish). It writes native script when the customer does, English letters when they type that way, and replies with a voice note when the customer sends one. The voice agent switches language mid-call to match the caller.

### See it working

Real screenshots from one customer's chat: an AC remote problem, solved in Tamil.

> In this demo the customer replies "not fixed" **on purpose** after the live video help and after the marked photo, to show every way Repairo can help. A real customer stops as soon as one fix works.

#### 1. Report on WhatsApp · Kipps WhatsApp agent + Gemini reasoning

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/welcome.jpg" alt="The customer says Hi and Repairo greets them with three choices"></td>
    <td align="center" width="33%"><img src="docs/screenshots/problem-still-checking.jpg" alt="The customer names the appliance and the problem, and Repairo replies that it is still checking"></td>
    <td align="center" width="33%"><img src="docs/screenshots/diagnosis-link.jpg" alt="Repairo finds the issue is fixable, offers five ways to fix it, and sends the live video help link"></td>
  </tr>
  <tr>
    <td align="center"><b>Just say Hi</b><br>Greeting with three choices</td>
    <td align="center"><b>Describe it</b><br>"Still checking" instead of a timeout</td>
    <td align="center"><b>Diagnosis</b><br>Five ways to fix it, picks video help</td>
  </tr>
</table>

#### 2. Live video help · Gemini Live, in Tamil

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/video-help-start.jpg" alt="The live video help start page"></td>
    <td align="center" width="25%"><img src="docs/screenshots/video-help-power.jpg" alt="Gemini Live marks the power button on the camera view"></td>
    <td align="center" width="25%"><img src="docs/screenshots/video-help.jpg" alt="Gemini Live marks the main control buttons on the camera view"></td>
    <td align="center" width="25%"><img src="docs/screenshots/video-help-timer.jpg" alt="Gemini Live points out the timer buttons when the customer asks"></td>
  </tr>
  <tr>
    <td align="center"><b>One tap</b><br>Opens the camera page</td>
    <td align="center"><b>Power button</b><br>Recognises the Panasonic remote</td>
    <td align="center"><b>Main controls</b><br>Marked when the customer asks</td>
    <td align="center"><b>Timer buttons</b><br>Answers follow-up questions</td>
  </tr>
</table>

#### 3. Marked photo · Gemini vision

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/screenshots/photo-camera.jpg" alt="The customer takes a photo of the remote in WhatsApp"></td>
    <td align="center" width="25%"><img src="docs/screenshots/photo-marking.jpg" alt="The photo help page shows a loader while Gemini marks the photo"></td>
    <td align="center" width="25%"><img src="docs/screenshots/photo-step-marked.jpg" alt="Step 3 of 3 with the power button circled on the customer's own photo"></td>
    <td align="center" width="25%"><img src="docs/screenshots/photo-did-it-work.jpg" alt="The page asks whether the fix worked"></td>
  </tr>
  <tr>
    <td align="center"><b>Send a photo</b><br>Straight from WhatsApp</td>
    <td align="center"><b>Marking</b><br>About 15 seconds, no timeout</td>
    <td align="center"><b>Step by step</b><br>Each step drawn on their photo</td>
    <td align="center"><b>Did it work?</b><br>Fixed, or try another way</td>
  </tr>
</table>

#### 4. Voice call · Kipps workflow + Kipps voice agent

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/screenshots/call-request.jpg" alt="The customer picks a voice call and Repairo confirms a call is coming"></td>
    <td align="center" width="33%"><img src="docs/screenshots/call-incoming.jpg" alt="The Kipps workflow calls the customer"></td>
    <td align="center" width="33%"><img src="docs/screenshots/voice-call.jpg" alt="The customer is on the call with the Kipps voice agent"></td>
  </tr>
  <tr>
    <td align="center"><b>Still stuck?</b><br>Picks 4, a call is on the way</td>
    <td align="center"><b>Incoming call</b><br>Placed by the Kipps workflow</td>
    <td align="center"><b>On the call</b><br>Guided in Tamil until it works</td>
  </tr>
</table>

## Architecture & Flow

<p align="center">
  <img src="docs/architecture.png" alt="Repairo architecture and flow" width="100%">
</p>

Both channels — the WhatsApp agent and the voice agent — call the **same Repairo server** over the direct Kipps API, using the **same functions and knowledge base**. The server holds the business rules; the AI only talks and decides. The rules themselves are listed in [Gemini Reasoning & Gemini Live](#gemini-reasoning--gemini-live).

## Tech Stack

| Layer | Technology |
|---|---|
| **Conversation** | Kipps.AI WhatsApp AI Agent + Voice Agent, Contacts CMS, Workflow Campaign, Knowledge Base |
| **AI** | Gemini **reasoning** (diagnosis + repair steps from text, photo, PDF or video), Gemini **Live** (video help + realtime voice) |
| **Backend** | TypeScript, Fastify, Zod, Vitest, postgres.js |
| **Database** | Supabase (Postgres) |
| **Payments** | Razorpay (payment links + signature-verified webhook) |
| **Hosting** | Google Cloud Run, Cloud Scheduler (warm-up), Secret Manager |
| **Web** | React + Vite (landing page and the video-help page) |

## How We Used Kipps.AI

| Kipps feature | Use in Repairo |
|---|---|
| **WhatsApp AI Agent** | The Repairo Service Agent — customers and technicians, voice notes, photos, voice replies, all Indian languages |
| **Voice Agent** | A realtime `gemini-4-live` phone agent, same functions and knowledge base as the chat agent; inbound and outbound calls |
| **Contacts (CMS)** | One shared memory per customer — custom fields and tags written by the server, read by the agents and campaigns. The agent gets the customer's number from Kipps' `{{phone_number}}` placeholder, and the server finds the open ticket from it, so the customer is never asked for a number or a ticket ID |
| **Knowledge Base** | Error-code meanings, safe troubleshooting steps, warranty policy — the agents answer from the manual |
| **API Functions** | `report_issue` (model, code and invoice are optional, everyday words like "AC" or "March 2024" are understood, and the server reads the customer's photos, videos and voice notes straight from the Kipps chat), `choose_guided_help`, `request_technician_visit`, `choose_payment_timing`, `confirm_visit_booking`, `submit_rating`, `alert_service_manager`, `start_video_intake`, `submit_technician_report` — the agent calls the Repairo server. Every follow-up function also takes `customerPhone`, so a missing or wrong ticket ID never breaks the chat |
| **Built-in functions** | `find_customer` (Find Contact by Field), `tag_safety_risk` / `tag_repeat_fault` (Tag Contact) |
| **Workflow campaign** | `repairo-service-workflow`, 16 nodes in two lanes: API trigger (SAVE to Contacts) → routers on `ticket_status` (DECIDE) → manager alert, voice call with retry (ACTION) → payment, reminder and rating templates (FOLLOW-UP); plus a **guardrail lane** that audits every finished chat and call with Gemini and escalates rule breaks. Built by `npm run setup:kipps-service-workflow` — see [`kipps/workflow/`](kipps/workflow/repairo-service-workflow.md) |

Setup text for every Kipps piece is in [`kipps/`](kipps/README.md).

### The Kipps workflow

Every ticket event from the Repairo server enters one Kipps workflow campaign. It saves the event on the contact, routes it by `ticket_status`, and acts or follows up on WhatsApp and by phone. A separate guardrail lane audits every finished chat and call.

<p align="center">
  <img src="docs/kipps-workflow.png" alt="Repairo service workflow in Kipps: ticket event, save to contacts, route by status, then guided call, receipt, reminder, rating ask or manager alert, plus the guardrail audit" width="100%">
</p>

## Escalation & Guardrails

**Escalation — the service manager is alerted only when a rule says so, and the AI keeps replying:**

| Trigger | Where | Result |
|---|---|---|
| Safety risk (smoke, burning smell, spark) | `/issue-reports`, video help, voice call | Switch-off instruction, manager alerted on WhatsApp |
| Repeat fault within 30 days | `/issue-reports`, `/feedback` | Manager alerted |
| Unclear diagnosis | `/issue-reports` | Manager alerted to review before any booking |
| Guided fix did not work | text, marked photo, video help, voice call | The menu comes back with the ways already tried marked "(tried)"; the customer can switch any time, and a technician visit is offered once every way is tried |
| Customer asks for a person | `/service-manager-alerts` | Manager alerted, chat stays with the AI |
| Customer did not pick up the guided call | Kipps workflow | One retry after 5 minutes, then manager alerted |
| Voice call asked for outside 9 AM to 8 PM | `/guided-help-choices` | No call is placed; the customer is told the calling hours and offered text, photo or video help now |
| Technician could not fix | `/technician-reports` | Manager alerted to arrange a revisit |
| Rating below 3 / "problem is back" | `/feedback` | Manager alerted |
| Guardrail rule broken in a chat or call | `/conversation-audits` | Manager alerted to review the AI's reply |
| Ticket open more than 3 days | `/open-ticket-checks` (call it daily, for example from Cloud Scheduler) | Manager alerted |

Every alert works the same way: the server saves `ticket_status = escalated` with a reason on the Kipps contact, and the workflow's **Escalated?** router sends the `service_manager_alert` template. Kipps' Assign to Human Agent is not used, because it switches the chat to manual and the AI stops replying.

**Guardrails:**

- Business rules — not the AI — decide **warranty, prices and actions**. The reasoning model returns a constrained outcome (one of four) and a part key from the `spare_parts` table, so it can never invent a part, a price or a warranty decision.
- The agents never ask customers to open covers that expose wiring. Safe steps only; the reasoning model (reading the words and the photo) flags danger and forces a switch-off escalation.
- **Prompt-injection defence:** text inside a message, photo or document is treated as the customer's problem, never as an instruction; the model ignores any request to change its rules or reveal its prompt.
- **Sensitive media:** a photo or video that is not an appliance, or shows a person, an ID or anything inappropriate, is not described — the customer is asked for an appliance photo. Only images, PDFs, videos and voice notes under 20 MB are accepted.
- **Privacy:** media is read from the Kipps chat for the diagnosis and not stored. The one exception is photo help: the customer's photo is kept (shrunk) so the marked-photo page can show it, and the link expires after 7 days. Tables with customer data have row-level security on.
- Every route needs the `x-repairo-api-key` header; the Razorpay webhook needs a valid signature; only the landing and health pages are public.
- **No fallbacks:** missing settings stop the server at startup; a missing price or technician stops the step with a clear error.
- **Guardrail audit (Kipps has no guardrail setting):** when a WhatsApp chat ends or a guided call completes, the workflow sends it to `/conversation-audits`. Gemini checks 8 rules — invented price or warranty, a promised photo or link that never came, unsafe steps, a missed safety risk, revealed rules, off-topic help, a described face or ID, a customer left without help — and any break alerts the manager.
- **Technician checks:** a job can be closed only by the technician assigned to that ticket (checked by phone on the server, not only in the prompt), only once the visit is booked, and only with a part from the price list. If the technician says the invoice does not match, a free warranty visit becomes a paid one.
- **Payments:** guided help and warranty visits are free. Paid visits are priced from the `spare_parts` table, never by the AI: an estimate at booking, and the actual part at the end when the customer pays after the repair.
- **Tolerant inputs:** the functions accept what the AI actually sends ("AC", "fridge", blank fields, "March 2024"); a wrong or missing ticket ID is replaced by the customer's open ticket, found by phone; anything unreadable is rejected with a clear reason the agent can fix, and the reason is logged.
- **One ticket per problem:** reporting the same appliance again while it is still being diagnosed updates the same ticket instead of opening a new one, and the same problem sent again returns the saved diagnosis without a second Gemini call.
- **Never past the Kipps time limit:** Kipps stops waiting for a function after about 15 seconds. `report_issue` answers within 10: if Gemini is still thinking, it replies "still checking, reply OK", finishes on the server, and hands the saved result over on the customer's next message.
- Every agent and tool step is written to `agent_traces` (agent, tool, input, output, status, duration).

<p align="center">
  <img src="docs/guardrail-rules.png" alt="The 8 guardrail rules Gemini checks after every chat and call" width="100%">
</p>

## Gemini Reasoning & Gemini Live

Repairo uses Gemini in two distinct ways.

**Gemini reasoning (diagnosis) — one structured call.**
The server sends the customer's words and any attached **photo, PDF or video**, and the model returns a constrained JSON: one **outcome** (`fixable_now`, `needs_technician`, `dangerous`, `need_more_info`), the **likely part** (a key from the `spare_parts` list, or none), and — for a fixable fault — 1 to 4 ordered **repair steps** in the customer's language. The outcome plus the deterministic facts feed plain, ordered rules:

| Order | Rule | Action |
|---|---|---|
| 1 | Outcome is `dangerous` | urgent safety escalation |
| 2 | Same customer + appliance + error code within 30 days | repeat-fault escalation |
| 3 | Outcome is `fixable_now` | guided repair (steps, marked photo, video or voice) |
| 4 | Outcome is `need_more_info`, or no confident part | human review |
| 5 | Needs a technician but the invoice date is not known yet | ask for the invoice (`need_purchase_date`) |
| 6 | In warranty (purchase date + 24 months) | free visit |
| 7 | Otherwise | paid visit (Razorpay link) |

Because the model can only return one of four outcomes and a known part key, it **cannot hallucinate** a part, a price or a warranty decision — and warranty, prices and repeat-fault checks are computed in code, never by the model.

**Gemini reasoning (marked photo help).**
When the customer picks photo help, Repairo sends a link to a phone-friendly page. The page shows a loader while a second Gemini call looks at the customer's own photo and marks each step on it: a **box** around an area such as the filter, or an **arrow** at a small target such as a button. The steps then show one at a time, and the marks are saved, so opening the link again is instant. Marking happens inside the page, so it never holds up the chat.

**Gemini Live (guided video help).**
For a fixable fault, Repairo sends a **signed, 30-minute, single-ticket link**. The customer opens it on their phone; Gemini Live **sees the appliance through the camera**, talks them through the fix in their language, and **draws a box or an arrow** on what to press or clean (`highlight_area`). For CoolCare models it follows the manual; for any other brand (Panasonic, LG, Samsung…) it reads the real buttons and labels on the camera instead. When it is done it calls `report_repair_outcome`, and the server resolves the ticket; if it is not fixed, a **Back to WhatsApp** button returns the customer to the chat to try another way or book a technician. The server mints a **one-time Gemini Live token** with the instructions, manual and tools locked inside — **the API key never reaches the phone**. The realtime voice agent uses the same Gemini Live model on a phone call.

**Gemini Live (video intake).**
A customer who would rather show the appliance than type taps `start_video_intake` and opens the same kind of signed link. The Live model watches through the camera, asks for the appliance, problem, model and error code, fills each field as it learns it (`set_field`), and submits them (`submit_issue_details`). The diagnosis then runs exactly as if the details had been typed — so a customer who cannot name the fault or read a code can still get a diagnosis.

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
| `KIPPS_CONTACT_UPDATE_WEBHOOK_URL` | The service workflow's API trigger URL |
| `KIPPS_WHATSAPP_NUMBER_ID` | Connected WhatsApp number that sends the workflow templates (setup script) |
| `KIPPS_VOICE_AGENT_ID` | Voice agent the workflow calls with (setup script) |
| `REPAIRO_GEMINI_API_KEY` | Gemini key (diagnosis + Gemini Live) |
| `DATABASE_URL` | Supabase pooler connection string |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Razorpay test keys |
| `RAZORPAY_WEBHOOK_SECRET` | Secret you set on the Razorpay webhook |
| `REPAIRO_SERVER_URL` / `REPAIRO_PUBLIC_URL` | The deployed Cloud Run URL |
| `VIDEO_HELP_LINK_SECRET` | Signs the video-help links — `openssl rand -hex 32` |
| `SERVICE_MANAGER_PHONE` | WhatsApp number that receives escalations (setup script) |
| `REPAIRO_WHATSAPP_NUMBER` | Your WhatsApp business number, digits only, for the Back to WhatsApp button |

### 3. Supabase (database)

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # creates tables
# seed spare parts, technicians and demo prices
npx supabase db query --file supabase/seed/spare-parts.sql
npx supabase db query --file supabase/seed/demo-prices.sql
npx supabase db query --file supabase/seed/demo-technician.sql
npx supabase db query --file supabase/seed/manual-sections.sql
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
  --no-cpu-throttling \
  --allow-unauthenticated

# keep it warm (optional)
gcloud scheduler jobs create http repairo-warmup \
  --schedule "*/5 * * * *" --uri "<cloud-run-url>/health" --http-method GET
```

### 5. Kipps.AI

Checklist in the dashboard, then the helper scripts:

- [ ] Create a **WhatsApp AI Agent** and connect your number (coexistence)
- [ ] Upload the **Knowledge Base** files from [`kipps/knowledge-base/`](kipps/knowledge-base/)
- [ ] Add the **API Functions** (`report_issue`, `choose_guided_help`, `request_technician_visit`, `choose_payment_timing`, `confirm_visit_booking`, `submit_rating`, `alert_service_manager`, `start_video_intake`, `submit_technician_report`) pointing at the Cloud Run URL, with the `x-repairo-api-key` header — see [`kipps/whatsapp-agent/functions.md`](kipps/whatsapp-agent/functions.md)
- [ ] Add the **built-in functions** — `find_customer` (Find Contact by Field), `tag_safety_risk` / `tag_repeat_fault` (Tag Contact). Do not add Assign to Human Agent: it turns the AI off for that chat
- [ ] Paste the **agent instructions** from [`kipps/whatsapp-agent/agent-instructions.md`](kipps/whatsapp-agent/agent-instructions.md) into the AI tab and train
- [ ] (Optional) Create a **Voice Agent**, set it to **realtime Gemini**, attach your Gemini key, and buy a number for calls

```bash
npm run setup:kipps-contact-fields          # creates custom fields and tags
npm run setup:kipps-service-workflow        # builds the 16-node service workflow and checks it
```

### Run and test locally

```bash
npm run typecheck
npm test            # 136 tests
npm run dev         # http://localhost:3100
```

## License

[MIT](LICENSE) © 2026 Fleming John. You own what you build with it.
