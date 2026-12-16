import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { recordAgentTrace } from "../database/agent-traces-repository.js";
import { findTicketIdInCallEvent } from "../domain/find-ticket-id-in-call-event.js";

const kippsEventShape = z.record(z.unknown());

export async function kippsEventRoute(server: FastifyInstance): Promise<void> {
  server.post("/kipps-events", async (request, reply) => {
    const kippsEvent = kippsEventShape.parse(request.body);
    const ticketId = findTicketIdInCallEvent(kippsEvent);

    if (ticketId === null) {
      return reply.status(422).send({ error: "No Repairo ticket ID found in the Kipps event" });
    }

    await recordAgentTrace({
      ticketId,
      agentName: "kipps_voice_agent",
      toolName: "call_event",
      step: "kipps_event_received",
      input: kippsEvent,
      output: null,
      status: "success",
      errorMessage: null,
      durationMs: 0,
    });

    return { stored: true, ticketId };
  });
}
