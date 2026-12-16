import { describe, expect, it } from "vitest";
import { findTicketIdInCallEvent } from "../src/domain/find-ticket-id-in-call-event.js";

describe("findTicketIdInCallEvent", () => {
  it("finds the ticket in a guided repair call room name", () => {
    expect(findTicketIdInCallEvent({ room_name: "repair-call-RP-1765612345", status: "completed" })).toBe("RP-1765612345");
  });

  it("finds the ticket in an escalation call room name nested in the event", () => {
    expect(findTicketIdInCallEvent({ call: { details: { room: "escalation-RP-42" } } })).toBe("RP-42");
  });

  it("returns null when the event has no Repairo room name", () => {
    expect(findTicketIdInCallEvent({ room_name: "some-other-call" })).toBeNull();
  });
});
