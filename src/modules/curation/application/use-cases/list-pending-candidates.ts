import type { TransferCandidate } from "@/modules/curation/domain/transfer-candidate";
import type { CandidateRepository } from "../ports/candidate-repository";

export class ListPendingCandidates {
  constructor(private readonly candidates: CandidateRepository) {}

  execute(): Promise<TransferCandidate[]> {
    return this.candidates.listPending();
  }
}
