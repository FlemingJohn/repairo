import { database } from "./database-connection.js";

export type AgentTrace = {
  ticketId: string;
  agentName: string;
  toolName: string;
  step: string;
  input: object;
  output: unknown;
  status: "success" | "failed";
  errorMessage: string | null;
  durationMs: number;
};

export async function recordAgentTrace(trace: AgentTrace): Promise<void> {
  const output = trace.output === undefined ? null : database.json(trace.output as never);

  await database`
    insert into agent_traces (
      ticket_id, agent_name, tool_name, step, input, output, status, error_message, duration_ms
    ) values (
      ${trace.ticketId}, ${trace.agentName}, ${trace.toolName}, ${trace.step},
      ${database.json(trace.input as never)}, ${output}, ${trace.status}, ${trace.errorMessage}, ${trace.durationMs}
    )
  `;
}
