import type { Club } from "@/modules/clubs/domain/club";
import type { EditedSide, TransferEdit } from "@/modules/transfers/domain/transfer-edit";
import { field, findPickedOrTypedClub, readKind, readPosition, readSourceUrl, readTransfermarktId } from "./confirmation-form";

function readSide(form: FormData, prefix: "from" | "to", clubs: Club[]): EditedSide {
  const typedName = field(form, `${prefix}Name`);
  const club = findPickedOrTypedClub(clubs, field(form, `${prefix}ClubSlug`), typedName);
  return club ? { clubSlug: club.slug, name: null } : { clubSlug: null, name: typedName || null };
}

/** Reads the form that edits a published move. */
export function readTransferEditForm(form: FormData, clubs: Club[]): TransferEdit {
  return {
    playerName: field(form, "playerName"),
    date: field(form, "date"),
    kind: readKind(field(form, "kind")),
    from: readSide(form, "from", clubs),
    to: readSide(form, "to", clubs),
    playerTransfermarktId: readTransfermarktId(field(form, "transfermarktUrl")),
    playerPosition: readPosition(field(form, "playerPosition")),
    sourceUrl: readSourceUrl(form),
  };
}
