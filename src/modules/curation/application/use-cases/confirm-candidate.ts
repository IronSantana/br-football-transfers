import type { TransferRepository } from "@/modules/transfers/application/ports/transfer-repository";
import { CandidateReviewError, confirmCandidate, type ConfirmationDetails } from "@/modules/curation/domain/transfer-candidate";
import type { CandidateRepository } from "../ports/candidate-repository";

/** Confirms a candidate and publishes its move on the site. */
export class ConfirmCandidate {
  constructor(
    private readonly candidates: CandidateRepository,
    private readonly transfers: TransferRepository,
  ) {}

  async execute(id: number, details: ConfirmationDetails): Promise<void> {
    const found = await this.candidates.findById(id);
    if (!found) throw new CandidateReviewError("Candidato não encontrado.");
    const { candidate, transfer } = confirmCandidate(found, details);
    // The move is stored first: storing it again is harmless if saving the status fails.
    await this.transfers.upsertMany([transfer]);
    await this.candidates.save(candidate);
  }
}
