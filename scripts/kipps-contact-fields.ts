export type ContactFieldDefinition = {
  name: string;
  type: "text" | "number" | "date" | "boolean" | "single_select";
  options?: string[];
};

export const contactFields: ContactFieldDefinition[] = [
  { name: "role", type: "single_select", options: ["customer", "technician"] },
  { name: "language", type: "single_select", options: ["tamil_english", "hindi_english", "english", "tamil", "hindi"] },
  { name: "ticket_id", type: "text" },
  {
    name: "ticket_status",
    type: "single_select",
    options: [
      "urgent_safety_escalation",
      "repeat_fault_escalation",
      "human_review",
      "guided_repair_call",
      "guided_text",
      "guided_marked_photo",
      "guided_video",
      "guided_call_started",
      "guided_not_fixed",
      "book_free_visit",
      "book_paid_visit",
      "payment_received",
      "visit_booked",
      "resolved",
      "closed",
      "escalated",
    ],
  },
  {
    name: "guided_help_mode",
    type: "single_select",
    options: ["text", "marked_photo", "video", "call"],
  },
  {
    name: "appliance_type",
    type: "single_select",
    options: ["air_conditioner", "refrigerator", "washing_machine", "television", "inverter"],
  },
  { name: "model", type: "text" },
  { name: "error_code", type: "text" },
  { name: "issue_summary", type: "text" },
  { name: "purchase_date", type: "date" },
  { name: "warranty_status", type: "single_select", options: ["in_warranty", "out_of_warranty"] },
  { name: "likely_part", type: "text" },
  { name: "call_summary", type: "text" },
  { name: "visit_date", type: "date" },
  { name: "visit_slot", type: "single_select", options: ["morning", "afternoon", "evening"] },
  { name: "reminder_at", type: "date" },
  { name: "follow_up_date", type: "date" },
  { name: "work_done", type: "text" },
  { name: "part_used", type: "text" },
  { name: "needs_check_at_next_service", type: "boolean" },
  { name: "rating", type: "number" },
  { name: "is_working", type: "boolean" },
  { name: "escalation_reasons", type: "text" },
  { name: "payment_status", type: "single_select", options: ["pending", "paid"] },
  { name: "payment_timing", type: "single_select", options: ["now", "after_repair"] },
  { name: "payment_link_url", type: "text" },
  { name: "quote_total_rupees", type: "number" },
  { name: "amount_paid_rupees", type: "number" },
];

export const contactTags = ["in_warranty", "out_of_warranty", "guided_call_done", "repeat_fault", "safety_risk", "escalated"];
