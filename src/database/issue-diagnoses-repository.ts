import type { ApplianceType } from "../types.js";
import { database } from "./database-connection.js";

export type DiagnosisStatus = "thinking" | "done" | "failed";

export type IssueDiagnosis = {
  id: number;
  status: DiagnosisStatus;
  result: object | null;
};

type IssueDiagnosisRow = {
  id: string;
  status: DiagnosisStatus;
  result: object | null;
};

const diagnosisPickUpMinutes = 10;

function toIssueDiagnosis(row: IssueDiagnosisRow): IssueDiagnosis {
  return { id: Number(row.id), status: row.status, result: row.result };
}

export async function startIssueDiagnosis(customerPhone: string, applianceType: ApplianceType): Promise<number> {
  const rows = await database<{ id: string }[]>`
    insert into issue_diagnoses (customer_phone, appliance_type, status)
    values (${customerPhone}, ${applianceType}, 'thinking')
    returning id
  `;
  const row = rows[0];
  if (row === undefined) {
    throw new Error("Could not start the issue diagnosis");
  }
  return Number(row.id);
}

export async function saveDiagnosisResult(id: number, result: object): Promise<void> {
  await database`update issue_diagnoses set status = 'done', result = ${database.json(result as Parameters<typeof database.json>[0])} where id = ${id}`;
}

export async function saveDiagnosisFailure(id: number, errorMessage: string): Promise<void> {
  await database`update issue_diagnoses set status = 'failed', error_message = ${errorMessage} where id = ${id}`;
}

export async function markDiagnosisDelivered(id: number): Promise<void> {
  await database`update issue_diagnoses set delivered_at = now() where id = ${id}`;
}

export async function findIssueDiagnosis(id: number): Promise<IssueDiagnosis> {
  const rows = await database<IssueDiagnosisRow[]>`select id, status, result from issue_diagnoses where id = ${id}`;
  const row = rows[0];
  if (row === undefined) {
    throw new Error(`No issue diagnosis ${id}`);
  }
  return toIssueDiagnosis(row);
}

export async function findUndeliveredDiagnosis(customerPhone: string, applianceType: ApplianceType): Promise<IssueDiagnosis | null> {
  const rows = await database<IssueDiagnosisRow[]>`
    select id, status, result from issue_diagnoses
    where customer_phone = ${customerPhone}
      and appliance_type = ${applianceType}
      and delivered_at is null
      and status in ('thinking', 'done')
      and created_at > now() - make_interval(mins => ${diagnosisPickUpMinutes})
    order by created_at desc
    limit 1
  `;
  const row = rows[0];
  return row === undefined ? null : toIssueDiagnosis(row);
}
