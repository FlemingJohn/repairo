import { describe, expect, it } from "vitest";
import { checkWarrantyStatus } from "../src/domain/check-warranty-status.js";

describe("checkWarrantyStatus", () => {
  it("is in warranty within 24 months of purchase", () => {
    expect(checkWarrantyStatus(new Date("2025-03-14"), new Date("2026-12-13"))).toBe("in_warranty");
  });

  it("is out of warranty after 24 months", () => {
    expect(checkWarrantyStatus(new Date("2023-03-14"), new Date("2026-12-13"))).toBe("out_of_warranty");
  });
});
