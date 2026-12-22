import type { RepairStep } from "../types.js";
import { database } from "./database-connection.js";

export type MarkedHelp = {
  token: string;
  ticketId: string;
  photoJpeg: Buffer;
  steps: RepairStep[];
  createdAt: Date;
};

type MarkedHelpRow = {
  token: string;
  ticket_id: string;
  photo_jpeg: Buffer;
  steps: RepairStep[];
  created_at: Date;
};

export async function saveMarkedHelp(token: string, ticketId: string, photoJpeg: Buffer, steps: RepairStep[]): Promise<void> {
  await database`
    insert into marked_help (token, ticket_id, photo_jpeg, steps)
    values (${token}, ${ticketId}, ${photoJpeg}, ${database.json(steps)})
  `;
}

export async function findMarkedHelp(token: string): Promise<MarkedHelp | null> {
  const rows = await database<MarkedHelpRow[]>`
    select token, ticket_id, photo_jpeg, steps, created_at from marked_help where token = ${token}
  `;
  const row = rows[0];
  if (row === undefined) {
    return null;
  }
  return {
    token: row.token,
    ticketId: row.ticket_id,
    photoJpeg: row.photo_jpeg,
    steps: row.steps,
    createdAt: row.created_at,
  };
}
