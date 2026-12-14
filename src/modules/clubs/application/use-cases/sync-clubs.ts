import type { Club } from "@/modules/clubs/domain/club";
import type { ClubRepository } from "../ports/club-repository";

/** Stores the season's tracked clubs, removing clubs that left the list. */
export class SyncClubs {
  constructor(private readonly clubs: ClubRepository) {}

  execute(clubs: Club[], season: number): Promise<void> {
    return this.clubs.replaceAll(clubs, season);
  }
}
