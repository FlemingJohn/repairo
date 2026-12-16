# Kipps.AI setup for Repairo

Everything Repairo needs inside the Kipps dashboard, in the order to set it up.
Copy the text from each file into Kipps.

| Step | What | File |
|---|---|---|
| 1 | Connect your WhatsApp number (coexistence) | Integrations → WhatsApp coexistence |
| 2 | Contact custom fields (`npm run setup:kipps-contact-fields`) | `contacts/custom-fields.md` |
| 3 | Campaign: save contact fields (`npm run setup:kipps-contact-save-campaign`, gives `KIPPS_CONTACT_UPDATE_WEBHOOK_URL`) | `campaigns/save-contact-fields.md` |
| 4 | Knowledge Base documents | `knowledge-base/` |
| 5 | WhatsApp AI Agent "Repairo Service Agent": pick the Knowledge Base, connect your WhatsApp number | `whatsapp-agent/` |
| 6 | WhatsApp templates: agent menu → Template (only shows once the agent has a WhatsApp number). Meta approval takes time | `whatsapp-templates.md` |
| 7 | Meta Flow forms + Flow Agents "Repairo Booking Flow" and "Repairo Rating Flow" | `booking-flow.md`, `rating-flow.md`, `meta-flows/` |
| 8 | Voice Agent "Repairo Guided Repair" | `voice-agent/` |
| 9 | Follow-up campaigns: visit reminder, feedback, payment received | `campaigns/` |

## Values used in these files

| Placeholder | Where it comes from |
|---|---|
| `<N8N_URL>` | Public URL of the n8n instance (see `n8n/README.md`) |
| `<REPAIRO_API_KEY>` | `REPAIRO_API_KEY` in `repairo/.env` |

Every API Function sends the header `x-repairo-api-key: <REPAIRO_API_KEY>`.
