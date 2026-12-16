# WhatsApp templates

Kipps → WhatsApp → Templates → Create. Category: **Utility**. Language: English.
Submit all of them on day 1: Meta approval can take hours.

## repair_completed

Sent by the Repairo server when the technician reports the job is done.

```
Your repair is complete. Ticket {{1}}: {{2}} was replaced and your appliance is working.
We will check in with you tomorrow.
```
`{{1}}` ticket ID, `{{2}}` part name.

## visit_reminder

```
Reminder: our technician will visit you on {{1}} for ticket {{2}}.
Reply 1 to confirm or 2 to reschedule.
```

## technician_on_the_way

```
Our technician is on the way for ticket {{1}}. Please keep the appliance accessible.
```

## payment_received

```
Payment received for ticket {{1}}. Thank you!
Reply BOOK to choose your technician visit time.
```

## feedback_request

```
Is your appliance working well after the repair (ticket {{1}})?
Please reply with a rating from 1 to 5.
```

## service_manager_alert

Sent by the Repairo server to the service manager's WhatsApp when a ticket needs a person
(safety risk, repeat fault, unclear diagnosis, low rating).

```
Repairo alert: ticket {{1}} needs you.
Reason: {{2}}
Customer: {{3}}
```
`{{1}}` ticket ID, `{{2}}` reason, `{{3}}` customer phone.
