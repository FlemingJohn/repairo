import type { ApplianceType, SparePart } from "../types.js";
import { database } from "./database-connection.js";

type SparePartRow = {
  part_key: string;
  part_name: string;
  part_price_rupees: number | null;
  visit_charge_rupees: number | null;
};

export async function listSparePartChoices(applianceType: ApplianceType): Promise<Record<string, string>> {
  const rows = await database<SparePartRow[]>`
    select part_key, part_name, part_price_rupees, visit_charge_rupees
    from spare_parts
    where appliance_type = ${applianceType}
    order by part_key
  `;

  if (rows.length === 0) {
    throw new Error(`No spare parts listed for ${applianceType}`);
  }

  return Object.fromEntries(rows.map((row) => [row.part_key, row.part_name]));
}

export async function findSparePart(applianceType: ApplianceType, partKey: string): Promise<SparePart> {
  const rows = await database<SparePartRow[]>`
    select part_key, part_name, part_price_rupees, visit_charge_rupees
    from spare_parts
    where appliance_type = ${applianceType} and part_key = ${partKey}
  `;

  const row = rows[0];
  if (row === undefined) {
    throw new Error(`Unknown spare part ${partKey} for ${applianceType}`);
  }

  return {
    partKey: row.part_key,
    partName: row.part_name,
    partPriceRupees: row.part_price_rupees,
    visitChargeRupees: row.visit_charge_rupees,
  };
}
