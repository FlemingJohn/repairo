import type { ApplianceType } from "../types.js";

const applianceTypeByName: Record<string, ApplianceType> = {
  "air conditioner": "air_conditioner",
  ac: "air_conditioner",
  "a/c": "air_conditioner",
  aircon: "air_conditioner",
  "split ac": "air_conditioner",
  "window ac": "air_conditioner",
  refrigerator: "refrigerator",
  fridge: "refrigerator",
  "washing machine": "washing_machine",
  washer: "washing_machine",
  television: "television",
  tv: "television",
  "led tv": "television",
  "smart tv": "television",
  inverter: "inverter",
  ups: "inverter",
};

export function parseApplianceType(text: string): ApplianceType | null {
  const applianceName = text.trim().toLowerCase().replace(/[_-]/g, " ").replace(/\s+/g, " ");
  const applianceType = applianceTypeByName[applianceName];
  return applianceType === undefined ? null : applianceType;
}
