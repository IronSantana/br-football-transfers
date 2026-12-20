import type { PlayerPosition } from "@/modules/players/domain/player-position";

/** Source id of moves confirmed by hand in the admin panel. */
export const CURATED_SOURCE = "curation";

export type TransferKind = "fee" | "free" | "loan" | "loan_return" | "unknown";

/** A club as a data source names it. It may or may not be a tracked club. */
export interface TeamRef {
  externalId: number | null;
  name: string | null;
  logoUrl: string | null;
  /**
   * Slug of the tracked club, when the source names it directly (curated moves).
   * Otherwise the club is matched through `externalId`.
   */
  clubSlug?: string | null;
}

/** One player move, as reported by a data source. */
export interface Transfer {
  source: string;
  playerExternalId: number;
  playerName: string;
  /** Transfermarkt profile id, when known. */
  playerTransfermarktId: number | null;
  /** Where the player plays, when known. Data sources that do not say leave it out. */
  playerPosition?: PlayerPosition | null;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  kind: TransferKind;
  /** Raw fee label from the source, e.g. "€ 2.5M", when kind is "fee". */
  feeText: string | null;
  from: TeamRef;
  to: TeamRef;
  /** Link to the announcement, when the source has one. */
  sourceUrl?: string | null;
}

/** A move between two different clubs, with at least one side known. */
export function isMeaningfulTransfer(t: Pick<Transfer, "from" | "to">): boolean {
  const fromId = t.from.externalId;
  const toId = t.to.externalId;
  if (fromId === null && toId === null) return false;
  return fromId !== toId;
}
