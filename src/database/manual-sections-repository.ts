import type { ApplianceType } from "../types.js";
import { database } from "./database-connection.js";

export type ManualSection = {
  topic: string;
  content: string;
};

async function findSeriesSections(applianceType: ApplianceType, modelSeries: string): Promise<ManualSection[]> {
  return database<ManualSection[]>`
    select topic, content
    from manual_sections
    where appliance_type = ${applianceType} and model_series = ${modelSeries}
    order by id
  `;
}

async function findApplianceSections(applianceType: ApplianceType): Promise<ManualSection[]> {
  return database<ManualSection[]>`
    select topic, content
    from manual_sections
    where appliance_type = ${applianceType}
    order by id
  `;
}

export async function findManualSections(applianceType: ApplianceType, modelSeries: string | null): Promise<ManualSection[]> {
  const seriesSections = modelSeries === null ? [] : await findSeriesSections(applianceType, modelSeries);
  const sections = seriesSections.length > 0 ? seriesSections : await findApplianceSections(applianceType);

  if (sections.length === 0) {
    throw new Error(`No manual sections for ${applianceType}`);
  }
  return sections;
}
