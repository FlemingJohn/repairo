import { recordAgentTrace } from "../database/agent-traces-repository.js";

export type TraceContext = {
  ticketId: string;
  agentName: string;
  toolName: string;
};

export async function runTracedStep<Result>(
  context: TraceContext,
  step: string,
  input: object,
  work: () => Promise<Result> | Result,
): Promise<Result> {
  const startedAt = Date.now();

  try {
    const output = await work();
    await recordAgentTrace({
      ...context,
      step,
      input,
      output,
      status: "success",
      errorMessage: null,
      durationMs: Date.now() - startedAt,
    });
    return output;
  } catch (error) {
    await recordAgentTrace({
      ...context,
      step,
      input,
      output: null,
      status: "failed",
      errorMessage: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}
