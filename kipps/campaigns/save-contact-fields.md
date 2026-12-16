# Campaign: repairo-save-contact-fields

The Repairo server saves every contact update through this campaign.
Custom fields are read-only in the Kipps Contacts API, so a campaign webhook is the way to write them.

## Create it with one command

```
npm run setup:kipps-contact-save-campaign
```

The script (`scripts/create-kipps-contact-save-campaign.ts`) uses the Kipps API:

| Step | Kipps endpoint |
|---|---|
| Find or create the campaign | `GET` / `POST /campaign/campaigns/` |
| Save the workflow | `PATCH /campaign/campaigns/<id>/?validate=true` |
| Validate it | `POST /campaign/campaigns/<id>/workflow/check/` |
| Start it | `POST /campaign/campaigns/<id>/start/` |

It prints the line to put in `repairo/.env`:

```
KIPPS_CONTACT_UPDATE_WEBHOOK_URL=https://backend.kipps.ai/campaign/webhook/<campaign id>/node_1/inbound/
```

Running it again is safe: it reuses the campaign and saves the same workflow.

## The workflow

```
[API / Webhook trigger] ---> [Router: ticket_id is not empty]
```

| Node | Settings |
|---|---|
| API / Webhook trigger | Field mapping: `phone` → `phone_number`, and every custom field to the field with the same name |
| Router | Compares `ticket_id`. Kipps needs a step after the trigger; the router sends nothing and costs nothing |

Campaign names in Kipps may only contain letters, numbers, hyphens and underscores.

## What the server sends

`POST` with header `Authorization: Api-Key <KIPPS_API_KEY>`:

```json
{
  "phone": "+91XXXXXXXXXX",
  "ticket_id": "RP-1765612345",
  "ticket_status": "guided_repair_call",
  "appliance_type": "air_conditioner",
  "model": "CX-15",
  "warranty_status": "in_warranty",
  "likely_part": "no_part"
}
```

Kipps creates or updates the contact by phone and stores every mapped key in its custom field.
Numbers, booleans and dates keep their types. A request without the API key is rejected with 401.
