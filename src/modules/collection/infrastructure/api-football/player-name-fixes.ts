/**
 * Manual corrections for player names that API-Football has wrong, keyed by the
 * API-Football player id. The collector writes the fixed name on its next run.
 *
 * Add an entry only after checking the player's real name in another source,
 * and say in `reason` what was wrong.
 */
export interface PlayerNameFix {
  name: string;
  reason: string;
}

export const PLAYER_NAME_FIXES: Record<number, PlayerNameFix> = {
  453423: {
    name: "Lorran",
    reason: "API-Football lists him as Arafat Al Haj; the Flamengo to Sharjah move on 2026-09-17 is Lorran's.",
  },
};
