const callRoomNamePattern = /(?:repair-call|escalation)-(RP-\d+)/;

export function findTicketIdInCallEvent(callEvent: unknown): string | null {
  const match = JSON.stringify(callEvent).match(callRoomNamePattern);
  if (match === null || match[1] === undefined) {
    return null;
  }
  return match[1];
}
