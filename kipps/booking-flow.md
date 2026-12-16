# Repairo Booking Flow

Kipps → WhatsApp → Flow Agent → New flow. Name: `Repairo Booking Flow`.
Opened by the Service Agent with `open_booking_form`.

| # | Node | Setting |
|---|---|---|
| 1 | Text Message | "Let's book your technician visit for ticket {{ticket_id}}." |
| 2 | Date / Time | Ask: "Which day suits you?" Save as `visit_date` |
| 3 | List / Menu | Ask: "Which time?" Options: 10:00 – 12:00, 14:00 – 16:00, 16:00 – 18:00 |
| 4 | API / Webhook | `POST <N8N_URL>/webhook/repairo/visit-booking`, header `x-repairo-api-key: <REPAIRO_API_KEY>`, body `{ "ticketId": "{{ticket_id}}", "visitDate": "{{visit_date}}" }` |
| 5 | Text Message | "Your visit is booked for {{visit_date}}. We will remind you the day before." |
| 6 | Jump to AI | Back to Repairo Service Agent |

`visitDate` must be in the format YYYY-MM-DD.
