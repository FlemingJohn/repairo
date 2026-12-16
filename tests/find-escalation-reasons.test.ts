import { describe, expect, it } from "vitest";
import { findEscalationReasons } from "../src/domain/find-escalation-reasons.js";

describe("findEscalationReasons", () => {
  it("returns no reasons for a happy customer", () => {
    expect(findEscalationReasons({ rating: 5, isWorking: true, sameFaultWithin30Days: false })).toEqual([]);
  });

  it("escalates when the problem is back, even with a good rating", () => {
    expect(findEscalationReasons({ rating: 5, isWorking: false, sameFaultWithin30Days: false })).toEqual(["problem_back"]);
  });

  it("returns every reason that applies", () => {
    expect(findEscalationReasons({ rating: 2, isWorking: false, sameFaultWithin30Days: true })).toEqual([
      "low_rating",
      "problem_back",
      "repeat_fault",
    ]);
  });
});
