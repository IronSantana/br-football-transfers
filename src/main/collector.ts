import type { Pool } from "pg";
import { CollectTransfers } from "@/modules/collection/application/use-cases/collect-transfers";
import { ResolveClubIds } from "@/modules/collection/application/use-cases/resolve-club-ids";
import { RunCollector } from "@/modules/collection/application/use-cases/run-collector";
import { SyncClubs } from "@/modules/clubs/application/use-cases/sync-clubs";
import { ApiFootballSource } from "@/modules/collection/infrastructure/api-football/api-football-source";
import { ApiFootballClient } from "@/modules/collection/infrastructure/api-football/client";
import { PLAYER_NAME_FIXES } from "@/modules/collection/infrastructure/api-football/player-name-fixes";
import { TEAM_HINTS } from "@/modules/collection/infrastructure/api-football/team-hints";
import { consoleLogger } from "@/shared/infrastructure/logging/console-logger";
import { PgClubRepository } from "@/modules/clubs/infrastructure/pg-club-repository";
import { PgCollectorRunRepository } from "@/modules/collection/infrastructure/pg-collector-run-repository";
import { PgTransferRepository } from "@/modules/transfers/infrastructure/pg-transfer-repository";

export interface CollectorConfig {
  apiKey: string;
  apiBaseUrl?: string;
  maxRequests: number;
}

/** Composition root for the collector: wires adapters into the use cases. */
export function createCollector(pool: Pool, config: CollectorConfig): RunCollector {
  const clubs = new PgClubRepository(pool);
  const transfers = new PgTransferRepository(pool);
  const runs = new PgCollectorRunRepository(pool);
  const client = new ApiFootballClient({ apiKey: config.apiKey, baseUrl: config.apiBaseUrl });
  const source = new ApiFootballSource(client, TEAM_HINTS, config.maxRequests, consoleLogger, PLAYER_NAME_FIXES);

  return new RunCollector(
    new SyncClubs(clubs),
    new ResolveClubIds(clubs, source, consoleLogger),
    new CollectTransfers(clubs, transfers, source, consoleLogger),
    runs,
    source,
  );
}
