import type { Club } from "@/modules/clubs/domain/club";
import type { MoveDirection } from "@/modules/curation/domain/signing-headline";
import type { ConfirmationDetails } from "@/modules/curation/domain/transfer-candidate";
import { isPlayerPosition, type PlayerPosition } from "@/modules/players/domain/player-position";
import type { TransferKind } from "@/modules/transfers/domain/transfer";

export const KIND_OPTIONS: Array<{ value: TransferKind; label: string }> = [
  { value: "unknown", label: "Valor não divulgado" },
  { value: "fee", label: "Definitiva (com valor)" },
  { value: "free", label: "Sem custo" },
  { value: "loan", label: "Empréstimo" },
  { value: "loan_return", label: "Fim de empréstimo" },
];

const KINDS = new Set(KIND_OPTIONS.map((k) => k.value));
const comparable = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
export const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** A known kind of move, or "unknown". */
export const readKind = (raw: string): TransferKind => (KINDS.has(raw as TransferKind) ? (raw as TransferKind) : "unknown");

/** A known position, or null when none was picked. */
export const readPosition = (raw: string): PlayerPosition | null => (isPlayerPosition(raw) ? raw : null);

/** A club picked from the list, or a typed name, linked to a tracked club when it names one. */
export function findPickedOrTypedClub(clubs: Club[], pickedSlug: string, typedName: string): Club | undefined {
  const picked = clubs.find((c) => c.slug === pickedSlug);
  if (picked) return picked;
  return typedName ? clubs.find((c) => [c.name, c.shortName].some((n) => comparable(n) === comparable(typedName))) : undefined;
}

/**
 * The profile id in a Transfermarkt player link, e.g. ".../profil/spieler/363173" → 363173.
 * Empty input gives null. Anything else that is not such a link gives 0, which the review
 * rules refuse with a message for the admin. The link is only stored, never fetched.
 */
export function readTransfermarktId(raw: string): number | null {
  const text = raw.trim();
  if (!text) return null;
  if (/^\d+$/.test(text)) return Number(text);
  try {
    const url = new URL(text);
    if (!/(^|\.)transfermarkt\.[a-z.]+$/i.test(url.hostname)) return 0;
    const match = /\/spieler\/(\d+)/.exec(url.pathname);
    return match ? Number(match[1]) : 0;
  } catch {
    return 0;
  }
}

/**
 * Reads the review form. The other club is either picked from the tracked clubs or typed;
 * a typed name that matches a tracked club is linked to it.
 */
export function readConfirmationForm(form: FormData, clubs: Club[]): ConfirmationDetails {
  const typedName = field(form, "otherClubName");
  const club = findPickedOrTypedClub(clubs, field(form, "otherClubSlug"), typedName);

  const direction: MoveDirection = field(form, "direction") === "departure" ? "departure" : "arrival";

  return {
    playerName: field(form, "playerName"),
    direction,
    otherClub: club ? { name: club.shortName, clubSlug: club.slug } : { name: typedName, clubSlug: null },
    date: field(form, "date"),
    kind: readKind(field(form, "kind")),
    playerTransfermarktId: readTransfermarktId(field(form, "transfermarktUrl")),
    playerPosition: readPosition(field(form, "playerPosition")),
  };
}

/** Only web links are stored as the announcement link. */
export function readSourceUrl(form: FormData): string | null {
  const raw = field(form, "sourceUrl");
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}
