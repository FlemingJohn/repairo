import { describe, expect, it } from "vitest";
import { findModelSeries } from "../src/domain/find-model-series.js";

describe("findModelSeries", () => {
  it("takes the letters before the number", () => {
    expect(findModelSeries("CX-15")).toBe("CX");
    expect(findModelSeries("inv-900")).toBe("INV");
  });

  it("finds no series when the model is missing or has no leading letters", () => {
    expect(findModelSeries("1500")).toBeNull();
    expect(findModelSeries("")).toBeNull();
  });
});
