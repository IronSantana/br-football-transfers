/**
 * Manual corrections for players, keyed by the API-Football player id. The
 * collector applies them on its next run.
 *
 * - `name`: the right name, when API-Football has it wrong.
 * - `transfermarktId`: the number at the end of the player's Transfermarkt
 *   profile URL (`/profil/spieler/<id>`), so the site links straight to it.
 *
 * Check each value in another source first, and say in `reason` why the entry exists.
 */
export interface PlayerFix {
  name?: string;
  transfermarktId?: number;
  reason: string;
}

export const PLAYER_FIXES: Record<number, PlayerFix> = {
  453423: {
    name: "Lorran",
    reason: "API-Football lists him as Arafat Al Haj; the Flamengo to Sharjah move on 2026-09-17 is Lorran's.",
  },
  70297: {
    transfermarktId: 363173,
    reason: "Many players are called Carlinhos; this is the Flamengo one.",
  },
};
