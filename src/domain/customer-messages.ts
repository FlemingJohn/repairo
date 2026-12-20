import type { RepairAction } from "../types.js";

export const customerMessageForAction: Record<RepairAction, string> = {
  urgent_safety_escalation:
    "Please switch off the power to the appliance now and keep away from it. Our team is calling you right away.",
  repeat_fault_escalation:
    "I am sorry the same problem has come back. I have passed your case to our service manager, who will arrange a senior technician.",
  human_review:
    "Thank you. A service expert will check your details and reply here shortly.",
  guided_repair_call:
    "This can usually be fixed in a few minutes. Shall I call you and guide you step by step while you stand at the appliance?",
  need_purchase_date:
    "This one needs a technician. To check your warranty first, please share the purchase invoice, or tell me the month and year you bought it.",
  book_free_visit:
    "Your appliance is under warranty, so this repair is free. Please choose a time for the technician visit.",
  book_paid_visit:
    "Your warranty has ended. I will share the repair charge, then you can choose a visit time.",
};
