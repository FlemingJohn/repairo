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
| customerPhone | string | Customer's WhatsApp number with country code |
| applianceType | string | One of: air_conditioner, refrigerator, washing_machine, television, inverter |
| applianceModel | string | Model from the photo or the customer |
| errorCode | string | Code on the display, or "none" |
| errorCodeMeaning | string | Meaning from the Knowledge Base, or "none" |
| problemDescription | string | The problem in the customer's own words |
| purchaseDate | string | Purchase date from the invoice, format YYYY-MM-DD |

Returns: `ticketId`, `action`, `warrantyStatus`, `isRepeatFault`, `technicianVisit` (with `quote` and `paymentLinkUrl` for paid visits), `messageForCustomer`.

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

### check_feedback_escalation
| Setting | Value |
|---|---|
| Description | Call when the customer replies to the feedback message with a rating |
| URL | `<N8N_URL>/webhook/repairo/feedback` |

| Payload field | Type | Description |
|---|---|---|
| ticketId | string | Contact field ticket_id |
| rating | number | Rating from 1 to 5 |

Returns: `shouldEscalate`, `reasons`.

## Built-in functions

| Function name | Kipps type | Setting |
|---|---|---|
| find_customer | Find Contact by Field | Field: phone_number |
| tag_customer | Tag Contact | Tags: in_warranty, out_of_warranty, guided_call_done, repeat_fault, safety_risk, escalated |
| open_booking_form | Jump to Flow | Flow: Repairo Booking Flow |
| hand_to_service_manager | Assign to Human Agent | Assignment: Specific Person (service manager) |
