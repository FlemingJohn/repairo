# Repairo Booking Flow

Opened by the Service Agent with `open_booking_form`.

## 1. Publish the booking form (Meta Flow)

Kipps → Repairo Service Agent → Template → **+ Create Meta Flow**.

| Field | Value |
|---|---|
| Name | `repairo_booking_form` |
| Category | APPOINTMENT_BOOKING |
| Flow JSON | Contents of `meta-flows/booking-form.json` |
| Publish | On |

The form asks for: visit day (date picker), time slot (10–12, 14–16, 16–18) and an optional note for the technician.

## 2. Build the flow

Kipps → WhatsApp → Flow Agent → New flow. Name: `Repairo Booking Flow`.

| # | Node | Setting |
|---|---|---|
| 1 | Text Message | "Let's book your technician visit for ticket {{ticket_id}}." |
| 2 | WhatsApp Flow | Flow: `repairo_booking_form`. Button text: "Pick a day". Save the answers as `visit_date`, `visit_slot`, `visit_note` |
| 3 | API / Webhook | `POST <N8N_URL>/webhook/repairo/visit-booking`, header `x-repairo-api-key: <REPAIRO_API_KEY>`, body below |
| 4 | Text Message | "Your visit is booked for {{visit_date}}. We will remind you the day before." |
| 5 | Jump to AI | Back to Repairo Service Agent |

Body of node 3:

```json
{ "ticketId": "{{ticket_id}}", "visitDate": "{{visit_date}}", "visitSlot": "{{visit_slot}}", "visitNote": "{{visit_note}}" }
```

`visit_date` comes from the date picker as YYYY-MM-DD. `visit_slot` is `morning`, `afternoon` or `evening`.
If the customer picks today or an earlier day, the server answers 400 "Pick a visit day from tomorrow onwards".
