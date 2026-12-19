import type { Club } from "@/modules/clubs/domain/club";
import type { MoveDirection } from "@/modules/curation/domain/signing-headline";
import type { ConfirmationDetails } from "@/modules/curation/domain/transfer-candidate";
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
const field = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/**
 * Reads the review form. The other club is either picked from the tracked clubs or typed;
 * a typed name that matches a tracked club is linked to it.
 */
export function readConfirmationForm(form: FormData, clubs: Club[]): ConfirmationDetails {
  const pickedSlug = field(form, "otherClubSlug");
  const typedName = field(form, "otherClubName");
  const picked = clubs.find((c) => c.slug === pickedSlug);
  const typed = typedName ? clubs.find((c) => [c.name, c.shortName].some((n) => comparable(n) === comparable(typedName))) : undefined;
  const club = picked ?? typed;

  const direction: MoveDirection = field(form, "direction") === "departure" ? "departure" : "arrival";
  const kind = field(form, "kind") as TransferKind;

  return {
    playerName: field(form, "playerName"),
    direction,
    otherClub: club ? { name: club.shortName, clubSlug: club.slug } : { name: typedName, clubSlug: null },
    date: field(form, "date"),
    kind: KINDS.has(kind) ? kind : "unknown",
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
