import type { PlayerPosition } from "@/modules/players/domain/player-position";
import type { Division } from "@/modules/clubs/domain/club";
import type { Transfer, TransferKind } from "@/modules/transfers/domain/transfer";

/** A side of a move, resolved against the tracked clubs when possible. */
export interface TransferSide {
  name: string | null;
  logoUrl: string | null;
  /** Slug of the tracked club, or null for clubs the site does not track. */
  clubSlug: string | null;
}

/** Read model used by the pages. */
export interface TransferListItem {
  id: string;
  playerName: string;
  playerTransfermarktId: number | null;
  playerPosition: PlayerPosition | null;
  date: string;
  kind: TransferKind;
  feeText: string | null;
  /** Link to the club's announcement, for moves confirmed by hand. */
  sourceUrl: string | null;
  from: TransferSide;
  to: TransferSide;
}

export interface ClubTransferCounts {
  slug: string;
  logoUrl: string | null;
  arrivals: number;
  departures: number;
}

export interface TransferRepository {
  /** Inserts new moves and refreshes known ones. Returns how many were new. */
  upsertMany(transfers: Transfer[]): Promise<number>;
  /** Moves dated on or after `since` (YYYY-MM-DD), newest first. */
  findLatest(options: { limit: number; since: string; division?: Division }): Promise<TransferListItem[]>;
  findByClub(slug: string, since: string): Promise<TransferListItem[]>;
  countByClub(division: Division, since: string): Promise<ClubTransferCounts[]>;
}
