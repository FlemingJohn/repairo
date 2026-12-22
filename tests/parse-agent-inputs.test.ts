import { describe, expect, it } from "vitest";
import { parseApplianceType } from "../src/domain/parse-appliance-type.js";
import { parseGuidedHelpMode } from "../src/domain/parse-guided-help-mode.js";
import { parsePurchaseDate } from "../src/domain/parse-purchase-date.js";

describe("parsePurchaseDate", () => {
  it("keeps a full date", () => {
    expect(parsePurchaseDate("2024-03-15")).toBe("2024-03-15");
  });

  it("turns a month and year into the first day of that month", () => {
    expect(parsePurchaseDate("2024-03")).toBe("2024-03-01");
    expect(parsePurchaseDate("03/2024")).toBe("2024-03-01");
    expect(parsePurchaseDate("3/2024")).toBe("2024-03-01");
    expect(parsePurchaseDate("March 2024")).toBe("2024-03-01");
    expect(parsePurchaseDate("mar, 2024")).toBe("2024-03-01");
  });

  it("refuses text that is not a date", () => {
    expect(parsePurchaseDate("last year")).toBeNull();
    expect(parsePurchaseDate("2024-13")).toBeNull();
    expect(parsePurchaseDate("2024-02-30")).toBeNull();
    expect(parsePurchaseDate("Smarch 2024")).toBeNull();
  });
});

describe("parseApplianceType", () => {
  it("accepts the everyday names customers and the agent use", () => {
    expect(parseApplianceType("AC")).toBe("air_conditioner");
    expect(parseApplianceType("Air Conditioner")).toBe("air_conditioner");
    expect(parseApplianceType("air_conditioner")).toBe("air_conditioner");
    expect(parseApplianceType("fridge")).toBe("refrigerator");
    expect(parseApplianceType("Washing-Machine")).toBe("washing_machine");
    expect(parseApplianceType("TV")).toBe("television");
  });

  it("refuses something that is not a supported appliance", () => {
    expect(parseApplianceType("remote")).toBeNull();
    expect(parseApplianceType("microwave")).toBeNull();
  });
});

describe("parseGuidedHelpMode", () => {
  it("accepts the ways the agent may name a help mode", () => {
    expect(parseGuidedHelpMode("marked photo")).toBe("marked_photo");
    expect(parseGuidedHelpMode("Voice Call")).toBe("call");
    expect(parseGuidedHelpMode("live video")).toBe("video");
    expect(parseGuidedHelpMode("text")).toBe("text");
  });

  it("refuses an unknown mode", () => {
    expect(parseGuidedHelpMode("carrier pigeon")).toBeNull();
  });
});
