import type { ClubRepository } from "../ports/club-repository";

export class GetClubLogo {
  constructor(private readonly clubs: ClubRepository) {}

  execute(slug: string): Promise<string | null> {
    return this.clubs.findLogo(slug);
  }
}
