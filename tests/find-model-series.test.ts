import { describe, expect, it } from "vitest";
import { findModelSeries } from "../src/domain/find-model-series.js";

describe("findModelSeries", () => {
  it("takes the letters before the number", () => {
    expect(findModelSeries("CX-15")).toBe("CX");
    expect(findModelSeries("inv-900")).toBe("INV");
  });

  it("refuses a model without leading letters", () => {
    expect(() => findModelSeries("1500")).toThrow('Cannot find a model series in "1500"');
  });
});
