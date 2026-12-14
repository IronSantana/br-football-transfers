import type { CollectorRunRepository } from "../ports/collector-run-repository";

export class GetLastUpdate {
  constructor(private readonly runs: CollectorRunRepository) {}

  execute(): Promise<Date | null> {
    return this.runs.lastSuccessfulAt();
  }
}
