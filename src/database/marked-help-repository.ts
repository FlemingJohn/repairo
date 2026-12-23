import type { ApplianceType, RepairStep } from "../types.js";
import { database } from "./database-connection.js";

export type MarkedHelp = {
  token: string;
  ticketId: string;
  applianceType: ApplianceType;
  photoJpeg: Buffer;
  steps: RepairStep[];
  markedAt: Date | null;
  createdAt: Date;
};

export type NewMarkedHelp = Omit<MarkedHelp, "markedAt" | "createdAt">;

type MarkedHelpRow = {
  token: string;
  ticket_id: string;
  appliance_type: ApplianceType;
  photo_jpeg: Buffer;
  steps: RepairStep[];
  marked_at: Date | null;
  created_at: Date;
};

export async function saveMarkedHelp(markedHelp: NewMarkedHelp): Promise<void> {
  await database`
    insert into marked_help (token, ticket_id, appliance_type, photo_jpeg, steps)
    values (
      ${markedHelp.token}, ${markedHelp.ticketId}, ${markedHelp.applianceType},
      ${markedHelp.photoJpeg}, ${database.json(markedHelp.steps)}
    )
  `;
}

export async function saveMarkedSteps(token: string, steps: RepairStep[]): Promise<void> {
  await database`
    update marked_help set steps = ${database.json(steps)}, marked_at = now() where token = ${token}
  `;
}

export async function findLatestMarkedHelpToken(ticketId: string, notOlderThanDays: number): Promise<string | null> {
  const rows = await database<{ token: string }[]>`
    select token from marked_help
    where ticket_id = ${ticketId} and created_at > now() - make_interval(days => ${notOlderThanDays})
    order by created_at desc
    limit 1
  `;
  return rows[0]?.token ?? null;
}

export async function findMarkedHelp(token: string): Promise<MarkedHelp | null> {
  const rows = await database<MarkedHelpRow[]>`
    select token, ticket_id, appliance_type, photo_jpeg, steps, marked_at, created_at
    from marked_help where token = ${token}
  `;
  const row = rows[0];
  if (row === undefined) {
    return null;
  }
  return {
    token: row.token,
    ticketId: row.ticket_id,
    applianceType: row.appliance_type,
    photoJpeg: row.photo_jpeg,
    steps: row.steps,
    markedAt: row.marked_at,
    createdAt: row.created_at,
  };
}
