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

export async function findTechnicianById(technicianId: number): Promise<Technician> {
  const rows = await database<Technician[]>`
    select id, name, phone
    from technicians
    where id = ${technicianId}
  `;

  const technician = rows[0];
  if (technician === undefined) {
    throw new Error(`No technician with id ${technicianId}`);
  }
  return technician;
}
