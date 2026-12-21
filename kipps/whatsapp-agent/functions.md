# Repairo Service Agent: functions

Kipps → WhatsApp AI Agent → Functions → Add Function.

## API Functions

Every API Function uses:
- Method: `POST`
- Header: `x-repairo-api-key: <REPAIRO_API_KEY>`

### report_issue
| Setting | Value |
|---|---|
| Description | Call after the customer confirms the appliance, model, error code, problem and purchase date |
| URL | `<N8N_URL>/webhook/repairo/report-issue` |

| Payload field | Type | Description |
|---|---|---|
| customerPhone | string | Required. Customer's WhatsApp number with country code |
| applianceType | string | Required. One of: air_conditioner, refrigerator, washing_machine, television, inverter |
| problemDescription | string | Required. The problem in the customer's own words |
| applianceModel | string | Optional. Model from the photo or the customer |
| errorCode | string | Optional. Code on the display (leave out if none) |
| errorCodeMeaning | string | Optional. Meaning from the Knowledge Base |
| purchaseDate | string | Optional. From the invoice, YYYY-MM-DD. Only needed to book a technician visit |
| mediaUrls | string | Optional. URL of the appliance photo or video the customer sent |

Returns: `ticketId`, `action`, `outcome`, `steps` (repair steps with an instruction per step, for a fixable fault), `videoHelpUrl` (live video help), `markedImageUrl` (the customer's photo with the fix marked, when a photo was sent), `warrantyStatus`, `isRepeatFault`, `technicianVisit` (with `quote` and `paymentLinkUrl` for paid visits), `messageForCustomer`.

### start_video_intake
| Setting | Value |
|---|---|
| Description | Call when the customer prefers to show the appliance on a live video instead of typing the details |
| URL | `<server>/video-intakes` |

| Payload field | Type | Description |
|---|---|---|
| customerPhone | string | Customer's WhatsApp number with country code |

Returns: `intakeUrl` — send this link to the customer; they show the appliance on video and the details are gathered automatically.

### start_guided_repair_call
| Setting | Value |
|---|---|
| Description | Call when the customer agrees to a phone call to fix the problem together |
| URL | `<N8N_URL>/webhook/repairo/start-guided-repair-call` |

| Payload field | Type | Description |
|---|---|---|
| ticketId | string | ticketId returned by report_issue |

Returns: `callStarted`, `ticketId`.

### submit_technician_report
| Setting | Value |
|---|---|
| Description | Call when a technician sends a job update |
| URL | `<N8N_URL>/webhook/repairo/technician-report` |

| Payload field | Type | Description |
|---|---|---|
| ticketId | string | Ticket ID of the job |
| voiceNoteText | string | The technician's update, as text |

Returns: `ticketStatus` (resolved or escalated), `report`.

## Built-in functions

| Function name | Kipps type | Setting |
|---|---|---|
| find_customer | Find Contact by Field | Field: phone_number |
| tag_customer | Tag Contact | Tags: in_warranty, out_of_warranty, guided_call_done, repeat_fault, safety_risk, escalated |
| open_booking_form | Jump to Flow | Flow: Repairo Booking Flow |
| open_rating_form | Jump to Flow | Flow: Repairo Rating Flow |
| hand_to_service_manager | Assign to Human Agent | Assignment: Specific Person (service manager) |
