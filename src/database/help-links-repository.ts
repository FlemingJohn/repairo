import { database } from "./database-connection.js";

export type HelpLink = {
  targetUrl: string;
  createdAt: Date;
};

type HelpLinkRow = {
  target_url: string;
  created_at: Date;
};

export async function saveHelpLink(code: string, targetUrl: string): Promise<void> {
  await database`insert into help_links (code, target_url) values (${code}, ${targetUrl})`;
}

export async function findHelpLink(code: string): Promise<HelpLink | null> {
  const rows = await database<HelpLinkRow[]>`select target_url, created_at from help_links where code = ${code}`;
  const row = rows[0];
  return row === undefined ? null : { targetUrl: row.target_url, createdAt: row.created_at };
}
