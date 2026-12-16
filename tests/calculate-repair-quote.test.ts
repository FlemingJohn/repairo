import { describe, expect, it } from "vitest";
import { calculateRepairQuote } from "../src/domain/calculate-repair-quote.js";

describe("calculateRepairQuote", () => {
  it("adds the part price and the visit charge", () => {
    const quote = calculateRepairQuote({
      partKey: "temperature_sensor",
      partName: "Temperature or thermistor sensor",
      partPriceRupees: 850,
      visitChargeRupees: 399,
    });
    expect(quote.totalRupees).toBe(1249);
  });

  it("refuses to quote when the price is not set", () => {
    expect(() =>
      calculateRepairQuote({
        partKey: "temperature_sensor",
        partName: "Temperature or thermistor sensor",
        partPriceRupees: null,
        visitChargeRupees: 399,
      }),
    ).toThrow("Price is not set for temperature_sensor");
  });
});
