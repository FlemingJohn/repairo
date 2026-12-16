import { describe, expect, it } from "vitest";
import { decideNextRepairAction, decideVisitAction } from "../src/domain/decide-next-repair-action.js";
import type { Diagnosis } from "../src/types.js";

const sensorFault: Diagnosis = {
  safetyRiskProbability: 0.01,
  customerCanFixProbability: 0.2,
  likelyPart: "temperature_sensor",
  likelyPartConfidence: 0.8,
};

describe("decideNextRepairAction", () => {
  it("escalates urgently when Gemini sees a safety risk", () => {
    expect(decideNextRepairAction("in_warranty", false, { ...sensorFault, safetyRiskProbability: 0.9 })).toBe(
      "urgent_safety_escalation",
    );
  });

  it("escalates a repeat fault to the service manager", () => {
    expect(decideNextRepairAction("in_warranty", true, sensorFault)).toBe("repeat_fault_escalation");
  });

  it("offers a guided call when the customer can fix it", () => {
    expect(decideNextRepairAction("in_warranty", false, { ...sensorFault, customerCanFixProbability: 0.8 })).toBe(
      "guided_repair_call",
    );
  });

  it("asks a human when the part is unclear", () => {
    expect(decideNextRepairAction("in_warranty", false, { ...sensorFault, likelyPartConfidence: 0.3 })).toBe(
      "human_review",
    );
  });

  it("books a free visit in warranty", () => {
    expect(decideNextRepairAction("in_warranty", false, sensorFault)).toBe("book_free_visit");
  });

  it("books a paid visit out of warranty", () => {
    expect(decideNextRepairAction("out_of_warranty", false, sensorFault)).toBe("book_paid_visit");
  });
});

describe("decideVisitAction", () => {
  it("picks the visit type from the warranty", () => {
    expect(decideVisitAction("in_warranty")).toBe("book_free_visit");
    expect(decideVisitAction("out_of_warranty")).toBe("book_paid_visit");
  });
});
