# Repairo – Plan and status

Voice-first appliance service on WhatsApp, built on Kipps.AI.
Kipps.AI Agentic AI Hackathon, Season 2 · Track: **Customer Support**
Deadline: **20 Dec 2026, 11:59 PM IST** (form: https://forms.gle/evkAvZajzZC7c4UFA)

See `README.md` for the full description, `kipps/README.md` for the Kipps setup and `BUGS.md` for the bugs found.

## Hackathon rules

- Use **both Kipps Contacts and the WhatsApp Agent**, via API or n8n.
- Workflow must **SAVE, ACTION, FOLLOW-UP**, with at least 3 automated steps.
- Submit: a working demo, a video of at most 5 minutes, and a public GitHub repo with a README on how Kipps.AI is used.
- Judging: problem clarity, workflow depth, meaningful use of Contacts and the WhatsApp agent, feasibility, escalation design. Bonus: Indian languages, reported bugs and security issues.

## Status

### Done
| Area | State |
|---|---|
| Server: routes, rules, Gemini Decisions, Razorpay, traces, API key, video help | Built, 55 tests passing |
| Supabase: spare_parts, technicians, service_tickets, agent_traces | Live |
| Cloud Run (`repairo-hackathon-2026`, asia-southeast1) | Live, warm-up ping, ₹100 budget alert |
| Gemini (`repairo-gemini-free`, billing off) | Live |
| Razorpay payment links and signed webhook | Tested in test mode |
| Kipps service workflow (13 nodes) | Built by script through the Kipps API, live |
| Kipps contact custom fields (23) and tags (6) | Created through the Kipps API |
| Kipps setup text and Knowledge Base files | Written in `kipps/` |
| Landing page | `https://repairo-server-478063929006.asia-southeast1.run.app` |

### Pending
| # | Task | Owner | Blocked by |
|---|---|---|---|
| 1 | Move the number to WhatsApp Business and connect it through coexistence | Done (15 Dec) | — |
| 2 | Kipps campaign `repairo-save-contact-fields` (created by script) → its URL into Cloud Run | Done | — |
| 3 | Knowledge Base uploaded and trained, WhatsApp agent created and linked (16 Dec). Left: API Functions, Booking Flow, templates | You | 7 for the API Functions |
| 4 | Voice Agent: phone number, then the agent (API possible) | You and me | — |
| 5 | Supabase: one technician and prices for the demo parts | You | — |
| 6 | Razorpay webhook to `/payment-webhooks` | You | — |
| 7 | Kipps service workflow: built by `npm run setup:kipps-service-workflow` | Me | 4 (voicebot IDs) |
| 8 | End-to-end test on real WhatsApp | Both | 1–7 |
| 9 | Runtime test of BUGS.md #1, then email the bug reports (S1 first) | Me, you send | 3 |
| 10 | Public GitHub repo | Me | Your GitHub account |
| 11 | Architecture diagram image | Me | — |
| 12 | Demo video (5 minutes max) and form submission | Both | 8 |
| 13 | Video help with Gemini Live: built and deployed 14 Dec; test on a real phone | You | — |
| 14 | Rotate the keys shared during the build | You | After the hackathon |
| 15 | Live workflow dashboard (later, after the core works) | Me | 8 |

### Planned: live workflow dashboard
A dark canvas that draws one ticket's journey as connected nodes, with an event card beside each step.
Reference: `design-references/workflow-canvas-reference.png` (git-ignored, not ours to publish).

```
[WhatsApp voice note] -> [Gemini diagnosis] -> [Decision?] -> [Guided video help] -> card "Fixed on video"
                                                          -> [Technician visit]  -> card "Carrying: temperature sensor"
                                                          -> [Payment link]      -> card "Paid, 1,249 rupees"
                                                          -> [Service manager]   -> card "Escalated: safety risk"
```

- Data: `agent_traces` and `service_tickets` in Supabase, read by a new route
- A node turns green when its trace step succeeded and red when it failed; the branch taken is highlighted
- Event cards show the real output of each step: error code meaning, decision, part, payment
- Use: the service manager's view, and a strong visual for the demo video
- Our own design in the Repairo theme, not a copy of the reference

## Demo outline (5 minutes)

| Time | Content |
|---|---|
| 0:00–0:30 | The problem, with data |
| 0:30–1:30 | Customer voice note and photo → diagnosis → "Call me now" |
| 1:30–2:45 | Guided repair call in Tanglish → booking during the call |
| 2:45–3:30 | Technician voice report → contact updated → customer informed |
| 3:30–4:15 | Feedback → low rating → escalation to a human |
| 4:15–5:00 | Architecture, Kipps Contacts record, traces, SAVE / ACTION / FOLLOW-UP |

## Open questions for Kipps

1. Does the WhatsApp agent pass incoming photos or audio to API Functions?
2. Can contact fields be used as variables in the WhatsApp agent prompt?
3. Which voice-note transcription path does WhatsApp use, and is Sarvam available?
4. What is the payload of the Voice Agent call webhooks (for `/kipps-events`)?
5. Is a test WhatsApp number available for hackathon participants?
