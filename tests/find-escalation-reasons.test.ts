import { describe, expect, it } from "vitest";
import { findEscalationReasons } from "../src/domain/find-escalation-reasons.js";

describe("findEscalationReasons", () => {
  it("returns no reasons for a happy customer", () => {
    expect(findEscalationReasons({ rating: 5, sameFaultWithin30Days: false })).toEqual([]);
  });

  it("returns every reason that applies", () => {
    expect(findEscalationReasons({ rating: 2, sameFaultWithin30Days: true })).toEqual(["low_rating", "repeat_fault"]);
  });
});
