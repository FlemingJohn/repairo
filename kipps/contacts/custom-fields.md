# Contact custom fields

Kipps → Contacts → Custom Fields → Add Custom Field.
Names must match exactly: the Repairo server writes these keys.

| Field name | Type | Options |
|---|---|---|
| role | Single Select | customer, technician |
| language | Single Select | tamil_english, hindi_english, english, tamil, hindi |
| ticket_id | Text | |
| ticket_status | Single Select | urgent_safety_escalation, repeat_fault_escalation, human_review, guided_repair_call, guided_text, guided_marked_photo, guided_video, guided_call_started, guided_not_fixed, book_free_visit, book_paid_visit, payment_received, visit_booked, resolved, closed, escalated |
| guided_help_mode | Single Select | text, marked_photo, video, call |
| appliance_type | Single Select | air_conditioner, refrigerator, washing_machine, television, inverter |
| model | Text | |
| error_code | Text | |
| issue_summary | Text | |
| purchase_date | Date | |
| warranty_status | Single Select | in_warranty, out_of_warranty |
| likely_part | Text | |
| call_summary | Text | |
| visit_date | Date | |
| reminder_at | Date | |
| follow_up_date | Date | |
| work_done | Text | |
| part_used | Text | |
| needs_check_at_next_service | Boolean | |
| rating | Number | |
| escalation_reasons | Text | |
| payment_status | Single Select | pending, paid |
| payment_timing | Single Select | now, after_repair |
| payment_link_url | Text | |
| quote_total_rupees | Number | |
| amount_paid_rupees | Number | |


## Tags

| Tag | Added by |
|---|---|
| in_warranty | Tag Contact function after `report_issue` |
| out_of_warranty | Tag Contact function after `report_issue` |
| guided_call_done | Tag Contact function after the guided call |
| repeat_fault | Tag Contact function on `repeat_fault_escalation` |
| safety_risk | Tag Contact function on `urgent_safety_escalation` |
| escalated | Tag Contact function before Assign to Human Agent |
