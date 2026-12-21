import { describe, expect, it } from "vitest";
import { normalizeIndianPhone } from "../src/domain/normalize-indian-phone.js";

describe("normalizeIndianPhone", () => {
  it("adds +91 to a bare ten-digit number", () => {
    expect(normalizeIndianPhone("7604831363")).toBe("+917604831363");
  });

  it("adds a plus to a twelve-digit number that starts with 91", () => {
    expect(normalizeIndianPhone("917604831363")).toBe("+917604831363");
  });

  it("keeps a number that is already in +91 form", () => {
    expect(normalizeIndianPhone("+917604831363")).toBe("+917604831363");
  });

  it("strips spaces and punctuation before normalizing", () => {
    expect(normalizeIndianPhone("+91 76048 31363")).toBe("+917604831363");
  });
});
