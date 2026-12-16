import { describe, expect, it } from "vitest";
import { isAfterToday, todayInIndia } from "../src/domain/dates.js";

describe("todayInIndia", () => {
  it("uses the Indian date, which is ahead of UTC late in the evening", () => {
    expect(todayInIndia(new Date("2026-12-16T20:00:00Z"))).toBe("2026-12-17");
  });
});

describe("isAfterToday", () => {
  it("accepts tomorrow", () => {
    expect(isAfterToday("2026-12-17", "2026-12-16")).toBe(true);
  });

  it("rejects today and earlier days", () => {
    expect(isAfterToday("2026-12-16", "2026-12-16")).toBe(false);
    expect(isAfterToday("2026-12-01", "2026-12-16")).toBe(false);
  });
});
