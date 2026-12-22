import { describe, expect, it } from "vitest";
import { expertCallbackText, indiaTimeText, isWithinCallingHours, nextCallingTimeText } from "../src/domain/calling-hours.js";

describe("calling hours in India", () => {
  it("allows calls from 9 AM up to 8 PM India time", () => {
    expect(isWithinCallingHours(new Date("2026-12-22T03:30:00Z"))).toBe(true);
    expect(isWithinCallingHours(new Date("2026-12-22T14:29:00Z"))).toBe(true);
  });

  it("blocks calls before 9 AM and from 8 PM India time", () => {
    expect(isWithinCallingHours(new Date("2026-12-22T03:29:00Z"))).toBe(false);
    expect(isWithinCallingHours(new Date("2026-12-22T14:30:00Z"))).toBe(false);
  });

  it("names the next calling time", () => {
    expect(nextCallingTimeText(new Date("2026-12-22T01:00:00Z"))).toBe("today at 9 AM");
    expect(nextCallingTimeText(new Date("2026-12-22T16:00:00Z"))).toBe("tomorrow at 9 AM");
  });

  it("writes the India time for the customer", () => {
    expect(indiaTimeText(new Date("2026-12-22T16:00:00Z"))).toMatch(/9:30\s?pm/i);
  });
});

describe("expert callback wording", () => {
  it("says shortly inside calling hours", () => {
    expect(expertCallbackText(new Date("2026-12-22T06:00:00Z"))).toBe("shortly");
  });

  it("names the morning outside calling hours", () => {
    expect(expertCallbackText(new Date("2026-12-22T16:00:00Z"))).toBe("tomorrow at 9 AM");
    expect(expertCallbackText(new Date("2026-12-22T01:00:00Z"))).toBe("today at 9 AM");
  });
});
