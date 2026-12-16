# Repairo Rating Flow

Opened by the Service Agent with `open_rating_form` when the customer answers the `feedback_request` template.

## 1. Publish the rating form (Meta Flow)

Kipps → Repairo Service Agent → Template → **+ Create Meta Flow**.

| Field | Value |
|---|---|
| Name | `repairo_rating_form` |
| Category | SURVEY |
| Flow JSON | Contents of `meta-flows/rating-form.json` |
| Publish | On |

The form asks: is the appliance working now (yes / the problem is back), a rating from 1 to 5, and an optional comment.

## 2. Build the flow

Kipps → WhatsApp → Flow Agent → New flow. Name: `Repairo Rating Flow`.

| # | Node | Setting |
|---|---|---|
| 1 | WhatsApp Flow | Flow: `repairo_rating_form`. Button text: "Rate the repair". Save the answers as `is_working`, `rating`, `feedback_comment` |
| 2 | API / Webhook | `POST <N8N_URL>/webhook/repairo/feedback`, header `x-repairo-api-key: <REPAIRO_API_KEY>`, body below |
| 3 | Text Message | "Thank you for your feedback." |
| 4 | Jump to AI | Back to Repairo Service Agent |

Body of node 2. `is_working` and `rating` have **no quotes**, so they arrive as true/false and a number:

```json
{ "ticketId": "{{ticket_id}}", "rating": {{rating}}, "isWorking": {{is_working}}, "comment": "{{feedback_comment}}" }
```

The server escalates when the rating is 2 or lower, when the problem is back, or when the same fault returned within 30 days.
n8n then alerts the service manager.
