export type RunStatus = "ok" | "partial" | "failed";

export interface RunResult {
  status: RunStatus;
  requestsUsed: number;
  newTransfers: number;
  message: string | null;
}

export interface CollectorRunRepository {
  start(source: string): Promise<number>;
  finish(runId: number, result: RunResult): Promise<void>;
  /** End time of the last run that stored data, or null if none. */
  lastSuccessfulAt(): Promise<Date | null>;
}
