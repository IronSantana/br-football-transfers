import type { Club } from "@/modules/clubs/domain/club";

export interface ClubWithExternalId {
  club: Club;
  externalId: number | null;
}

export interface ClubRepository {
  /** Makes the stored clubs match `clubs`: inserts, updates and removes. */
  replaceAll(clubs: Club[], season: number): Promise<void>;
  /** Clubs with their id at `source`, least recently collected first. */
  listForCollection(source: string): Promise<ClubWithExternalId[]>;
  setExternalId(slug: string, source: string, externalId: number, logoUrl: string | null): Promise<void>;
  markCollected(slug: string): Promise<void>;
  findLogo(slug: string): Promise<string | null>;
}
