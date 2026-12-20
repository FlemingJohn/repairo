import { describe, expect, it } from "vitest";
import { decideNextRepairAction, decideVisitAction } from "../src/domain/decide-next-repair-action.js";

describe("decideNextRepairAction", () => {
  it("escalates urgently when the outcome is dangerous", () => {
    expect(decideNextRepairAction("dangerous", "in_warranty", false, "temperature_sensor")).toBe("urgent_safety_escalation");
  });

  it("escalates a repeat fault to the service manager", () => {
    expect(decideNextRepairAction("needs_technician", "in_warranty", true, "temperature_sensor")).toBe("repeat_fault_escalation");
  });

  it("offers a guided call when the customer can fix it", () => {
    expect(decideNextRepairAction("fixable_now", "in_warranty", false, null)).toBe("guided_repair_call");
  });

  it("asks a human when more information is needed", () => {
    expect(decideNextRepairAction("need_more_info", "in_warranty", false, "temperature_sensor")).toBe("human_review");
  });

  it("asks a human when a technician is needed but the part is unclear", () => {
    expect(decideNextRepairAction("needs_technician", "in_warranty", false, null)).toBe("human_review");
  });

  it("books a free visit in warranty", () => {
    expect(decideNextRepairAction("needs_technician", "in_warranty", false, "temperature_sensor")).toBe("book_free_visit");
  });

  it("books a paid visit out of warranty", () => {
    expect(decideNextRepairAction("needs_technician", "out_of_warranty", false, "temperature_sensor")).toBe("book_paid_visit");
  });

  it("asks for the purchase date when a technician is needed but the warranty is unknown", () => {
    expect(decideNextRepairAction("needs_technician", null, false, "temperature_sensor")).toBe("need_purchase_date");
  });
});

describe("decideVisitAction", () => {
  it("picks the visit type from the warranty", () => {
    expect(decideVisitAction("in_warranty")).toBe("book_free_visit");
    expect(decideVisitAction("out_of_warranty")).toBe("book_paid_visit");
  });
});
