# Follow-up campaigns

Kipps → Campaigns → New campaign → **Workflow Setup**. Start each campaign after building it.

## 1. Visit reminder

| Node | Setting |
|---|---|
| Contact trigger | Filter: `ticket_status` equals `visit_booked` |
| WhatsApp template | Template `visit_reminder`. Delay: Dynamic, until `reminder_at` |
| WhatsApp template | Template `technician_on_the_way`. Delay: Dynamic, until `visit_date` |

Template values: `{{first_name}}`, `{{visit_date}}`, `{{ticket_id}}`.

## 2. Payment received

| Node | Setting |
|---|---|
| Contact trigger | Filter: `ticket_status` equals `payment_received` |
| WhatsApp template | Template `payment_received`. Delay: None |

The customer replies to this template, and the Service Agent opens the Booking Flow.

## 3. Feedback

| Node | Setting |
|---|---|
| Contact trigger | Filter: `ticket_status` equals `resolved` |
| WhatsApp template | Template `feedback_request`. Delay: Dynamic, until `follow_up_date` |

The customer's reply goes to the Service Agent, which opens the rating form (`open_rating_form`, see `../rating-flow.md`).

## Note

A Contact trigger lets each contact enter a campaign only once. A customer with a second ticket will not get a second reminder from the same campaign. For the demo, use a fresh contact per run, or restart the campaign.
