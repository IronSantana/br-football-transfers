import "server-only";
import { GetClubLogo } from "@/modules/clubs/application/use-cases/get-club-logo";
import { GetClubTransfers } from "@/modules/transfers/application/use-cases/get-club-transfers";
import { GetDivisionSummary } from "@/modules/transfers/application/use-cases/get-division-summary";
import { GetLastUpdate } from "@/modules/collection/application/use-cases/get-last-update";
import { GetLatestTransfers } from "@/modules/transfers/application/use-cases/get-latest-transfers";
import { createPool } from "@/shared/infrastructure/postgres/pool";
import { PgClubRepository } from "@/modules/clubs/infrastructure/pg-club-repository";
import { PgCollectorRunRepository } from "@/modules/collection/infrastructure/pg-collector-run-repository";
import { PgTransferRepository } from "@/modules/transfers/infrastructure/pg-transfer-repository";
import { TRANSFER_WINDOW_START } from "@/modules/transfers/domain/transfer-window";
import { AddManualTransfer } from "@/modules/curation/application/use-cases/add-manual-transfer";
import { ConfirmCandidate } from "@/modules/curation/application/use-cases/confirm-candidate";
import { ListPendingCandidates } from "@/modules/curation/application/use-cases/list-pending-candidates";
import { RejectCandidate } from "@/modules/curation/application/use-cases/reject-candidate";
import { EditTransfer, GetTransferForEdit, HideTransfer, ListTransfersForReview, RestoreTransfer } from "@/modules/transfers/application/use-cases/moderate-transfers";
import { PgCandidateRepository } from "@/modules/curation/infrastructure/pg-candidate-repository";
import { requireEnv } from "./env";

function build() {
  const pool = createPool(requireEnv("DATABASE_URL"), Number(process.env.PG_POOL_MAX ?? 5));
  const clubs = new PgClubRepository(pool);
  const transfers = new PgTransferRepository(pool);
  const runs = new PgCollectorRunRepository(pool);
  const candidates = new PgCandidateRepository(pool);
  return {
    getLatestTransfers: new GetLatestTransfers(transfers, TRANSFER_WINDOW_START),
    getClubTransfers: new GetClubTransfers(transfers, TRANSFER_WINDOW_START),
    getDivisionSummary: new GetDivisionSummary(transfers, TRANSFER_WINDOW_START),
    getClubLogo: new GetClubLogo(clubs),
    getLastUpdate: new GetLastUpdate(runs),
    // Admin panel. Callers must check access with requireAdmin() from "@/main/admin".
    listPendingCandidates: new ListPendingCandidates(candidates),
    confirmCandidate: new ConfirmCandidate(candidates, transfers),
    rejectCandidate: new RejectCandidate(candidates),
    addManualTransfer: new AddManualTransfer(candidates, transfers),
    listTransfersForReview: new ListTransfersForReview(transfers, TRANSFER_WINDOW_START),
    hideTransfer: new HideTransfer(transfers),
    restoreTransfer: new RestoreTransfer(transfers),
    getTransferForEdit: new GetTransferForEdit(transfers),
    editTransfer: new EditTransfer(transfers),
  };
}

declare global {
  var __webUseCases: ReturnType<typeof build> | undefined;
}

/** Composition root for the web app. Built lazily so `next build` needs no database. */
export function getUseCases() {
  globalThis.__webUseCases ??= build();
  return globalThis.__webUseCases;
}
