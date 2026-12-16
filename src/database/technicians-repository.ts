import type { ApplianceType, Technician } from "../types.js";
import { database } from "./database-connection.js";

export async function findTechnicianForAppliance(applianceType: ApplianceType): Promise<Technician> {
  const rows = await database<Technician[]>`
    select id, name, phone
    from technicians
    where is_active and ${applianceType} = any (appliance_types)
    order by id
    limit 1
  `;

  const technician = rows[0];
  if (technician === undefined) {
    throw new Error(`No active technician can repair ${applianceType}`);
  }
  return technician;
}
