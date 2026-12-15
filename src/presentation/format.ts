import type { TransferKind } from "@/modules/transfers/domain/transfer";

const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** '2026-12-03' -> '3 dez 2026' (no time zone shifts). */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function kindLabel(kind: TransferKind, feeText: string | null): string {
  switch (kind) {
    case "fee":
      return feeText ?? "Definitiva";
    case "free":
      return "Sem custo";
    case "loan":
      return "Empréstimo";
    case "loan_return":
      return "Fim de empréstimo";
    default:
      return "Valor não divulgado";
  }
}

export function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(date);
}

/**
 * Web search for the player's Transfermarkt profile. Adding the clubs tells apart
 * players with the same name, which Transfermarkt's own search cannot do.
 */
export function playerProfileSearchUrl(playerName: string, clubNames: (string | null)[]): string {
  const clubs = clubNames.filter((name): name is string => Boolean(name));
  const query = [`site:transfermarkt.com.br "${playerName}"`, ...clubs].join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

const slugify = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** The player's Transfermarkt profile when its id is known, else a search for it. */
export function playerProfileUrl(
  player: { playerName: string; playerTransfermarktId: number | null },
  clubNames: (string | null)[],
): string {
  if (player.playerTransfermarktId === null) return playerProfileSearchUrl(player.playerName, clubNames);
  return `https://www.transfermarkt.com.br/${slugify(player.playerName) || "-"}/profil/spieler/${player.playerTransfermarktId}`;
}
