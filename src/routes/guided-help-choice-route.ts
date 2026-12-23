import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { environmentVariables } from "../config/environment-variables.js";
import { findLatestMarkedHelpToken } from "../database/marked-help-repository.js";
import { setTicketStatus } from "../database/service-tickets-repository.js";
import { callingHoursText, indiaTimeText, isWithinCallingHours, nextCallingTimeText } from "../domain/calling-hours.js";
import type { GuidedHelpMode } from "../domain/parse-guided-help-mode.js";
import { saveContactFields } from "../kipps/save-contact-fields.js";
import { createShortLink } from "../links/create-short-link.js";
import { runTracedStep, type TraceContext } from "../traces/run-traced-step.js";
import type { ServiceTicket, TicketStatus } from "../types.js";
import { createVideoHelpUrl } from "../video-help/video-help-url.js";
import { findCustomerTicket } from "../workflows/find-customer-ticket.js";
import { guidedHelpModeText, lookupTicketIdText, optionalPhoneText } from "./request-fields.js";

const markedHelpLifetimeDays = 7;

const ticketStatusForMode: Record<GuidedHelpMode, TicketStatus> = {
  text: "guided_text",
  marked_photo: "guided_marked_photo",
  video: "guided_video",
  call: "guided_call_started",
};

const guidedHelpChoiceShape = z.object({
  ticketId: lookupTicketIdText,
  customerPhone: optionalPhoneText,
  mode: guidedHelpModeText,
});

type HelpDelivery = {
  linkForCustomer: string | null;
  messageForCustomer: string;
};

function callNotAvailableMessage(now: Date): string {
  return (
    `Voice calls are available from ${callingHoursText}. It is ${indiaTimeText(now)} now, ` +
    `so the next call can be ${nextCallingTimeText(now)}. ` +
    "Meanwhile you can try the step-by-step text, your marked photo or live video help right away."
  );
}

async function videoHelpDelivery(ticket: ServiceTicket): Promise<HelpDelivery> {
  const link = await createShortLink(createVideoHelpUrl(ticket.ticketId));
  return {
    linkForCustomer: link,
    messageForCustomer: `Open this link and point your camera at the appliance: ${link}\nWhen you finish, tap Back to WhatsApp.`,
  };
}

async function markedPhotoDelivery(markedHelpToken: string): Promise<HelpDelivery> {
  const link = await createShortLink(`${environmentVariables.repairoPublicUrl}/marked-help/${markedHelpToken}`);
  return {
    linkForCustomer: link,
    messageForCustomer:
      `Open this link to see your own photo with each step marked, one step at a time: ${link}\n` +
      "When you finish, tap the button to come back here.",
  };
}

function textDelivery(ticket: ServiceTicket): HelpDelivery {
  return {
    linkForCustomer: null,
    messageForCustomer: `Here are the steps, one at a time. There are ${ticket.repairSteps.length} steps.`,
  };
}

const callDelivery: HelpDelivery = {
  linkForCustomer: null,
  messageForCustomer: "You will get a call from us in a minute. Please keep your phone near the appliance.",
};

const askForPhotoMessage =
  "Please send me a photo of the appliance (the part you need help with) and I will mark each step on it.";

export async function guidedHelpChoiceRoute(server: FastifyInstance): Promise<void> {
  server.post("/guided-help-choices", async (request) => {
    const choice = guidedHelpChoiceShape.parse(request.body);
    const ticket = await findCustomerTicket(choice.ticketId, choice.customerPhone);
    const trace: TraceContext = { ticketId: ticket.ticketId, agentName: "repairo_service_agent", toolName: "choose_guided_help" };
    const now = new Date();

    if (choice.mode === "call" && !isWithinCallingHours(now)) {
      return {
        ticketId: ticket.ticketId,
        mode: choice.mode,
        available: false,
        availableHours: callingHoursText,
        linkForCustomer: null,
        messageForCustomer: callNotAvailableMessage(now),
      };
    }

    const markedHelpToken =
      choice.mode === "marked_photo" ? await findLatestMarkedHelpToken(ticket.ticketId, markedHelpLifetimeDays) : null;
    if (choice.mode === "marked_photo" && markedHelpToken === null) {
      return {
        ticketId: ticket.ticketId,
        mode: choice.mode,
        available: true,
        needsPhoto: true,
        linkForCustomer: null,
        messageForCustomer: askForPhotoMessage,
      };
    }

    const ticketStatus = ticketStatusForMode[choice.mode];
    await runTracedStep(trace, "update_ticket_status", { ticketStatus }, () => setTicketStatus(ticket.ticketId, ticketStatus));
    await runTracedStep(trace, "save_kipps_contact", { ticketStatus, mode: choice.mode }, () =>
      saveContactFields(ticket.customerPhone, {
        ticket_id: ticket.ticketId,
        ticket_status: ticketStatus,
        guided_help_mode: choice.mode,
      }),
    );

    const delivery =
      choice.mode === "video"
        ? await videoHelpDelivery(ticket)
        : markedHelpToken !== null
          ? await markedPhotoDelivery(markedHelpToken)
          : choice.mode === "text"
            ? textDelivery(ticket)
            : callDelivery;

    return {
      ticketId: ticket.ticketId,
      mode: choice.mode,
      available: true,
      ticketStatus,
      steps: choice.mode === "text" ? ticket.repairSteps.map((step) => step.instruction) : [],
      ...delivery,
    };
  });
}
