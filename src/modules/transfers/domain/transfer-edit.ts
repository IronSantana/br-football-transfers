import { isPlayerPosition, type PlayerPosition } from "@/modules/players/domain/player-position";
import type { TransferKind } from "./transfer";

/** A side of an edited move: a tracked club by slug, or any other club by name. */
export interface EditedSide {
  clubSlug: string | null;
  name: string | null;
}

/** What the admin may change on a published move. */
export interface TransferEdit {
  playerName: string;
  /** YYYY-MM-DD */
  date: string;
  kind: TransferKind;
  from: EditedSide;
  to: EditedSide;
  /** Only used for an outbound link. */
  playerTransfermarktId: number | null;
  playerPosition: PlayerPosition | null;
  sourceUrl: string | null;
}

export class TransferEditError extends Error {}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function isRealDate(iso: string): boolean {
  if (!ISO_DATE.test(iso)) return false;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso);
}

function side(s: EditedSide): EditedSide {
  const name = s.name?.trim() || null;
  if (!s.clubSlug && !name) throw new TransferEditError("Informe os dois clubes.");
  return { clubSlug: s.clubSlug || null, name };
}

/** Checks an edit and returns it tidied up, or throws a TransferEditError for the admin. */
export function checkTransferEdit(e: TransferEdit): TransferEdit {
  const playerName = e.playerName.trim();
  if (!playerName) throw new TransferEditError("Informe o nome do jogador.");
  if (!isRealDate(e.date)) throw new TransferEditError("Data inválida.");
  const from = side(e.from);
  const to = side(e.to);
  if (!from.clubSlug && !to.clubSlug) throw new TransferEditError("Um dos clubes precisa ser da Série A ou B.");
  if (from.clubSlug && from.clubSlug === to.clubSlug) throw new TransferEditError("Os dois clubes não podem ser o mesmo.");
  const tmId = e.playerTransfermarktId;
  if (tmId !== null && (!Number.isInteger(tmId) || tmId <= 0)) throw new TransferEditError("Link do Transfermarkt inválido.");
  if (e.playerPosition !== null && !isPlayerPosition(e.playerPosition)) throw new TransferEditError("Posição inválida.");
  return { ...e, playerName, from, to };
}
