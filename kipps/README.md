# Kipps.AI setup for Repairo

Everything Repairo needs inside Kipps, in the order to set it up.

| Step | What | File |
|---|---|---|
| 1 | Connect your WhatsApp number (coexistence) | Integrations → WhatsApp coexistence |
| 2 | Contact custom fields (`npm run setup:kipps-contact-fields`) | `contacts/custom-fields.md` |
| 3 | Knowledge Base documents | `knowledge-base/` |
| 4 | WhatsApp AI Agent "Repairo Service Agent": instructions, functions, Knowledge Base | `whatsapp-agent/` |
| 5 | WhatsApp templates (Meta approval takes time) | `whatsapp-templates.md` |
| 6 | Voice Agent "Repairo Voice Agent" | `voice-agent/` |
| 7 | Workflow "repairo-service-workflow" (`npm run setup:kipps-service-workflow`), then pick the calling number on the two Phone Call nodes (16 nodes, includes the guardrail lane) | `workflow/repairo-service-workflow.md` |

## Values used in these files

| Placeholder | Where it comes from |
|---|---|
| `<REPAIRO_API_KEY>` | `REPAIRO_API_KEY` in `repairo/.env` |

Every API Function sends the header `x-repairo-api-key: <REPAIRO_API_KEY>`.
