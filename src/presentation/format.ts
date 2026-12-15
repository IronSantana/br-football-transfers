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

export function transfermarktSearchUrl(playerName: string): string {
  return `https://www.transfermarkt.com.br/schnellsuche/ergebnis/schnellsuche?query=${encodeURIComponent(playerName)}`;
}
