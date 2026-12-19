import { CandidateReviewError, rejectCandidate } from "@/modules/curation/domain/transfer-candidate";
import type { CandidateRepository } from "../ports/candidate-repository";

export class RejectCandidate {
  constructor(private readonly candidates: CandidateRepository) {}

  async execute(id: number): Promise<void> {
    const found = await this.candidates.findById(id);
    if (!found) throw new CandidateReviewError("Candidato não encontrado.");
    await this.candidates.save(rejectCandidate(found));
  }
}
