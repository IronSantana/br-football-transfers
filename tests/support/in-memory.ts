/** In-memory fakes of the application ports, for use-case tests. */
import type { ClubRepository, ClubWithExternalId } from "@/modules/clubs/application/ports/club-repository";
import type { Club, Division } from "@/modules/clubs/domain/club";
import type { CollectorRunRepository, RunResult } from "@/modules/collection/application/ports/collector-run-repository";
import type { ExternalTeam, TransferSource } from "@/modules/collection/application/ports/transfer-source";
import type { Logger } from "@/shared/application/logger";
import type {
  ClubTransferCounts,
  TransferListItem,
  TransferRepository,
} from "@/modules/transfers/application/ports/transfer-repository";
import type { Transfer } from "@/modules/transfers/domain/transfer";

export const silentLogger: Logger = { info: () => {}, warn: () => {} };

export function club(slug: string, division: Club["division"] = "A"): Club {
  return { slug, name: slug, shortName: slug, state: "SP", division };
}

export function transfer(overrides: Partial<Transfer> = {}): Transfer {
  return {
    source: "fake",
    playerExternalId: 1,
    playerName: "Player",
    playerTransfermarktId: null,
    date: "2026-12-01",
    kind: "free",
    feeText: null,
    from: { externalId: 10, name: "From", logoUrl: null },
    to: { externalId: 20, name: "To", logoUrl: null },
    ...overrides,
  };
}

export class InMemoryClubRepository implements ClubRepository {
  clubs: Club[] = [];
  externalIds = new Map<string, number>();
  collected: string[] = [];

  async replaceAll(clubs: Club[]) {
    this.clubs = [...clubs];
  }
  async listForCollection(): Promise<ClubWithExternalId[]> {
    const order = (slug: string) => this.collected.indexOf(slug);
    return [...this.clubs]
      .sort((a, b) => order(a.slug) - order(b.slug))
      .map((c) => ({ club: c, externalId: this.externalIds.get(c.slug) ?? null }));
  }
  async setExternalId(slug: string, _source: string, externalId: number) {
    this.externalIds.set(slug, externalId);
  }
  async markCollected(slug: string) {
    this.collected = [...this.collected.filter((s) => s !== slug), slug];
  }
  async findLogo() {
    return null;
  }
}

export class InMemoryTransferRepository implements TransferRepository {
  stored = new Map<string, Transfer>();
  items: TransferListItem[] = [];

  async upsertMany(transfers: Transfer[]) {
    let added = 0;
    for (const t of transfers) {
      const key = [t.source, t.playerExternalId, t.date, t.from.externalId, t.to.externalId].join("|");
      if (!this.stored.has(key)) added++;
      this.stored.set(key, t);
    }
    return added;
  }
  async findLatest({ limit, since }: { limit: number; since: string }) {
    return this.items.filter((i) => i.date >= since).slice(0, limit);
  }
  async findByClub(slug: string, since: string) {
    return this.items.filter((i) => i.date >= since && (i.from.clubSlug === slug || i.to.clubSlug === slug));
  }
  countedSince: string | null = null;

  async countByClub(...[, since]: [Division, string]): Promise<ClubTransferCounts[]> {
    this.countedSince = since;
    return [];
  }
}

export class InMemoryRunRepository implements CollectorRunRepository {
  runs: Array<{ source: string; result?: RunResult }> = [];

  async start(source: string) {
    this.runs.push({ source });
    return this.runs.length;
  }
  async finish(runId: number, result: RunResult) {
    this.runs[runId - 1].result = result;
  }
  async lastSuccessfulAt() {
    return null;
  }
}

/** A source with scripted teams and moves, and a request budget. */
export class FakeTransferSource implements TransferSource {
  readonly id = "fake";
  requestsUsed = 0;

  constructor(
    private readonly teams: Record<string, number>,
    private readonly moves: Record<number, Transfer[] | Error>,
    private readonly budget = Infinity,
  ) {}

  hasCapacity() {
    return this.requestsUsed < this.budget;
  }
  async findTeam(c: Club): Promise<ExternalTeam | null> {
    this.requestsUsed++;
    const id = this.teams[c.slug];
    return id ? { externalId: id, logoUrl: null } : null;
  }
  async fetchTeamTransfers(teamId: number) {
    this.requestsUsed++;
    const result = this.moves[teamId] ?? [];
    if (result instanceof Error) throw result;
    return result;
  }
}
