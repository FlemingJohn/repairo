export const callingHoursText = "9 AM to 8 PM";

const firstCallingHour = 9;
const lastCallingHour = 20;

function indiaHourAndMinute(now: Date): { hour: number; minute: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  return { hour: readTimePart(parts, "hour"), minute: readTimePart(parts, "minute") };
}

function readTimePart(parts: Intl.DateTimeFormatPart[], partType: "hour" | "minute"): number {
  const part = parts.find((candidate) => candidate.type === partType);
  if (part === undefined) {
    throw new Error(`Could not read the ${partType} of the India time`);
  }
  return Number(part.value);
}

export function isWithinCallingHours(now: Date): boolean {
  const { hour } = indiaHourAndMinute(now);
  return hour >= firstCallingHour && hour < lastCallingHour;
}

export function indiaTimeText(now: Date): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(now);
}

export function nextCallingTimeText(now: Date): string {
  const { hour } = indiaHourAndMinute(now);
  return hour < firstCallingHour ? "today at 9 AM" : "tomorrow at 9 AM";
}

export function expertCallbackText(now: Date): string {
  return isWithinCallingHours(now) ? "shortly" : nextCallingTimeText(now);
}
