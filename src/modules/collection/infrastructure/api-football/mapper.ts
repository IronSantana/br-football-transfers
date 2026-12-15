/** Pure functions that turn API-Football responses into domain objects. */
import { isMeaningfulTransfer, type Transfer, type TransferKind } from "@/modules/transfers/domain/transfer";
import type { ApiTeam, ApiTeamSide, ApiTransferItem } from "./client";

export const SOURCE_ID = "api-football";

/** API-Football serves every team crest at a fixed address built from the team id. */
export const teamLogoUrl = (teamId: number) => `https://media.api-sports.io/football/teams/${teamId}.png`;

/** Maps the free-text `type` ("Loan", "Free", "Transfer", "€ 2.5M", "N/A", ...) to a kind. */
export function parseTransferType(type: string | null): { kind: TransferKind; feeText: string | null } {
  const t = (type ?? "").trim();
  if (!t || /^n\/?a$/i.test(t) || t === "-") return { kind: "unknown", feeText: null };
  if (/back from loan|return from loan|end of loan|loan return/i.test(t)) return { kind: "loan_return", feeText: null };
  if (/loan/i.test(t)) return { kind: "loan", feeText: null };
  if (/free/i.test(t)) return { kind: "free", feeText: null };
  // "Transfer" is a permanent move with an undisclosed fee.
  if (/^(permanent )?transfer$/i.test(t)) return { kind: "fee", feeText: null };
  if (/[€$£]|\d/.test(t)) return { kind: "fee", feeText: t };
  return { kind: "unknown", feeText: t };
}

const toTeamRef = (side: ApiTeamSide | null | undefined) => ({
  externalId: side?.id ?? null,
  name: side?.name ?? null,
  logoUrl: side?.logo ?? null,
});

/** Flattens a /transfers response into moves dated on or after `since`. */
export function toTransfers(items: ApiTransferItem[], since: string): Transfer[] {
  const out: Transfer[] = [];
  for (const item of items) {
    for (const t of item.transfers ?? []) {
      if (!t.date || t.date < since) continue;
      const move = { from: toTeamRef(t.teams?.out), to: toTeamRef(t.teams?.in) };
      if (!isMeaningfulTransfer(move)) continue;
      out.push({
        source: SOURCE_ID,
        playerExternalId: item.player.id,
        playerName: item.player.name,
        playerTransfermarktId: null,
        date: t.date.slice(0, 10),
        ...parseTransferType(t.type),
        ...move,
      });
    }
  }
  return out;
}

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The single Brazilian team whose name is one of `acceptedNames`, or null. */
export function pickTeam(results: ApiTeam[], acceptedNames: string[]): ApiTeam | null {
  const accepted = new Set(acceptedNames.map(fold));
  const matches = results.filter(
    (t) => (t.country ?? "").toLowerCase() === "brazil" && accepted.has(fold(t.name)),
  );
  return matches.length === 1 ? matches[0] : null;
}
