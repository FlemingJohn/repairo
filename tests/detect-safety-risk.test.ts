import { describe, expect, it } from "vitest";
import { detectSafetyRisk } from "../src/domain/detect-safety-risk.js";

describe("detectSafetyRisk", () => {
  it("finds danger words in English", () => {
    expect(detectSafetyRisk("There is a burning smell from the AC")).toBe(true);
  });

  it("finds danger words in Tanglish", () => {
    expect(detectSafetyRisk("AC la irundhu pugai varudhu")).toBe(true);
  });

  it("does not flag a normal problem", () => {
    expect(detectSafetyRisk("AC cooling aagala, display la E4 nu varudhu")).toBe(false);
  });
});
