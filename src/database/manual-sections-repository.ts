import type { ApplianceType } from "../types.js";
import { database } from "./database-connection.js";

export type ManualSection = {
  topic: string;
  content: string;
};

export async function findManualSections(applianceType: ApplianceType, modelSeries: string): Promise<ManualSection[]> {
  const sections = await database<ManualSection[]>`
    select topic, content
    from manual_sections
    where appliance_type = ${applianceType} and model_series = ${modelSeries}
    order by id
  `;

  if (sections.length === 0) {
    throw new Error(`No manual sections for ${applianceType} series ${modelSeries}`);
  }
  return sections;
}
