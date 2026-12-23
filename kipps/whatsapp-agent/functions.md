# Repairo Service Agent: functions

Kipps → WhatsApp AI Agent → Functions.

## API Functions

Every API Function uses:
- Method: `POST`
- URL base: `https://repairo-server-478063929006.asia-southeast1.run.app`
- Header: `x-repairo-api-key: <REPAIRO_API_KEY>`

### report_issue → `/issue-reports`
Description: Call as soon as you know which appliance and what is wrong. Diagnoses the problem and creates a ticket.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| applianceType | yes | AC, fridge, washing machine, TV or inverter |
| problemDescription | yes | The problem in the customer's own words |
| applianceModel | no | Model from the photo or the customer |
| errorCode | no | Code or letters on the screen |
| errorCodeMeaning | no | Meaning of the code from the Knowledge Base |
| purchaseDate | no | Purchase date or month and year, for example 2024-03-15 or March 2024 |

Returns: `ticketId`, `action`, `steps`, `markedHelpUrl` (a page that shows the customer's photo with one step marked at a time), `videoHelpUrl`, `technicianVisit` (with `quote` and `paymentLinkUrl`), `messageForCustomer`.

### choose_guided_help → `/guided-help-choices`
Description: Call when the customer picks how to be guided. The voice call is placed automatically.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId from report_issue |
| mode | yes | text, marked_photo, video or call |

Returns: `messageForCustomer` (send it exactly; it holds the link for video and marked photo), `linkForCustomer`, `steps` (for text), `needsPhoto` (marked photo picked before a photo was sent), `available` (false for a call outside 9 AM to 8 PM).

### request_technician_visit → `/technician-visit-requests`
Description: Call when the customer wants a technician after guided help did not fix it.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId from report_issue |
| purchaseDate | no | Purchase date or month and year, when the customer gives it |

Returns: `action` (need_purchase_date, book_free_visit or book_paid_visit), `technicianVisit` (with the estimate in `quote`), `messageForCustomer`.

### choose_payment_timing → `/payment-choices`
Description: Call for a paid visit after asking the customer whether they want to pay now or after the repair.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId |
| timing | yes | now or after_repair |

Returns: `timing`, `estimateRupees`, `paymentLinkUrl` (only when timing is now; Razorpay also sends it by SMS), `messageForCustomer`.

### confirm_visit_booking → `/visit-bookings`
Description: Call after the customer confirms the visit day and slot.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId |
| visitDate | yes | YYYY-MM-DD, from tomorrow onwards |
| visitSlot | yes | morning, afternoon or evening |
| visitNote | no | Anything the technician should know |

### submit_rating → `/feedback`
Description: Call when the customer gives a rating from 1 to 5.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId |
| rating | yes | 1 to 5 |
| isWorking | yes | true if the appliance works now |
| comment | no | What the customer said |

### alert_service_manager → `/service-manager-alerts`
Description: Call when the customer asks for a person, or it is still not fixed and they do not want a visit. The chat stays with you.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |
| ticketId | no | ticketId, if there is one |
| reason | yes | customer_request, not_fixed or human_review |

### start_video_intake → `/video-intakes`
Description: Call when the customer would rather show the appliance on live video than type.

| Attribute | Required | Description |
|---|---|---|
| customerPhone | yes | The customer's WhatsApp number |

Returns: `intakeUrl`.

### submit_technician_report → `/technician-reports`
Description: Call when a technician sends a job update after a visit. Closes the job and, for a paid repair, returns the payment link the technician collects.

| Attribute | Required | Description |
|---|---|---|
| ticketId | yes | Ticket ID of the job |
| technicianPhone | yes | The technician's WhatsApp number (the sender) |
| voiceNoteText | yes | The technician's update, as text: working or not, part replaced, invoice matched or not |

Returns: `accepted` (false with a `reason` when the number is not the assigned technician or the visit is not booked), `ticketStatus` (resolved or escalated), `payment`, `amountToCollectRupees`, `paymentLinkUrl`, `messageForTechnician`.

## Built-in functions

| Function name | Kipps type | Setting |
|---|---|---|
| find_customer | Find Contact by Field | Field: phone_number |
| tag_safety_risk | Tag Contact | Tag: safety_risk |
| tag_repeat_fault | Tag Contact | Tag: repeat_fault |

## Remove these

| Function | Why |
|---|---|
| hand_to_service_manager (Assign to Human Agent) | It switches the chat to manual and the AI stops replying. `alert_service_manager` replaces it. |
| start_guided_repair_call | Replaced by `choose_guided_help` with mode `call`. Its old URL no longer exists. |
