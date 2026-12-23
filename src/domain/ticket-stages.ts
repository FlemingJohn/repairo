import type { TicketStatus } from "../types.js";

export const ticketStatusesStillBeingDiagnosed: TicketStatus[] = [
  "human_review",
  "guided_repair_call",
  "guided_text",
  "guided_marked_photo",
  "guided_video",
  "guided_call_started",
  "guided_not_fixed",
];

export const finishedTicketStatuses: TicketStatus[] = ["resolved", "closed"];
