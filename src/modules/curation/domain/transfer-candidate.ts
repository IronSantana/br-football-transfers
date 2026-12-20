import { isPlayerPosition, type PlayerPosition } from "@/modules/players/domain/player-position";
import { CURATED_SOURCE, type TeamRef, type Transfer, type TransferKind } from "@/modules/transfers/domain/transfer";
import type { MoveDirection } from "./signing-headline";

/** detected → confirmed | rejected. A reviewed candidate does not change again. */
export type CandidateStatus = "detected" | "confirmed" | "rejected";

/** A possible player move found in a club's news, waiting for an admin's review. */
export interface TransferCandidate {
  id: number;
  /** The tracked club whose news mentioned the move. */
  clubSlug: string;
  direction: MoveDirection;
  headline: string;
  sourceUrl: string | null;
  /** ISO date-time the news was published, when the feed says. */
  publishedAt: string | null;
  suggestedPlayerName: string | null;
  status: CandidateStatus;
}

/** What the admin fills in to confirm a candidate. */
export interface ConfirmationDetails {
  playerName: string;
  /** Seen from the candidate's club; the admin may correct the detected direction. */
  direction: MoveDirection;
  /** The club on the other side: a tracked club (with its slug) or any other club by name. */
  otherClub: { name: string; clubSlug: string | null };
  /** YYYY-MM-DD */
  date: string;
  kind: TransferKind;
  /** The player's Transfermarkt profile id, when the admin knows it. Only used for an outbound link. */
  playerTransfermarktId?: number | null;
  /** Where the player plays, when the admin knows it. */
  playerPosition?: PlayerPosition | null;
}

export class CandidateReviewError extends Error {}

function assertDetected(c: TransferCandidate) {
  if (c.status !== "detected") throw new CandidateReviewError("Este candidato já foi revisado.");
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function confirmCandidate(
  c: TransferCandidate,
  d: ConfirmationDetails,
): { candidate: TransferCandidate; transfer: Transfer } {
  assertDetected(c);
  const playerName = d.playerName.trim();
  const otherName = d.otherClub.name.trim();
  if (!playerName) throw new CandidateReviewError("Informe o nome do jogador.");
  if (!otherName) throw new CandidateReviewError("Informe o outro clube.");
  if (d.otherClub.clubSlug === c.clubSlug) throw new CandidateReviewError("O outro clube não pode ser o próprio clube.");
  if (!ISO_DATE.test(d.date) || Number.isNaN(Date.parse(d.date))) throw new CandidateReviewError("Data inválida.");
  const tmId = d.playerTransfermarktId ?? null;
  if (tmId !== null && (!Number.isInteger(tmId) || tmId <= 0)) throw new CandidateReviewError("Link do Transfermarkt inválido.");
  const position = d.playerPosition ?? null;
  if (position !== null && !isPlayerPosition(position)) throw new CandidateReviewError("Posição inválida.");

  const club: TeamRef = { externalId: null, name: null, logoUrl: null, clubSlug: c.clubSlug };
  const other: TeamRef = { externalId: null, name: otherName, logoUrl: null, clubSlug: d.otherClub.clubSlug };
  const [from, to] = d.direction === "arrival" ? [other, club] : [club, other];

  return {
    candidate: { ...c, status: "confirmed" },
    transfer: {
      source: CURATED_SOURCE,
      // A curated move has no player id at an outside source; the candidate id keeps it unique.
      playerExternalId: c.id,
      playerName,
      playerTransfermarktId: tmId,
      playerPosition: position,
      date: d.date,
      kind: d.kind,
      feeText: null,
      from,
      to,
      sourceUrl: c.sourceUrl,
    },
  };
}

export function rejectCandidate(c: TransferCandidate): TransferCandidate {
  assertDetected(c);
  return { ...c, status: "rejected" };
}
