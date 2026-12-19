import type { TransferRepository } from "@/modules/transfers/application/ports/transfer-repository";
import { confirmCandidate, type ConfirmationDetails } from "@/modules/curation/domain/transfer-candidate";
import type { CandidateRepository } from "../ports/candidate-repository";

export interface ManualTransferInput {
  /** The tracked club that announced the move. */
  clubSlug: string;
  /** Link to the announcement, e.g. the club's post. */
  sourceUrl: string | null;
  details: ConfirmationDetails;
}

/** Publishes a move the admin saw announced somewhere the collector does not read. */
export class AddManualTransfer {
  constructor(
    private readonly candidates: CandidateRepository,
    private readonly transfers: TransferRepository,
  ) {}

  async execute(input: ManualTransferInput): Promise<void> {
    const draft = {
      clubSlug: input.clubSlug,
      direction: input.details.direction,
      headline: `Cadastro manual: ${input.details.playerName.trim()}`,
      sourceUrl: input.sourceUrl,
      publishedAt: null,
      suggestedPlayerName: input.details.playerName.trim(),
    };
    // Validate before storing anything, so a bad form leaves no record behind.
    confirmCandidate({ ...draft, id: 0, status: "detected" }, input.details);

    const stored = await this.candidates.create(draft);
    const { candidate, transfer } = confirmCandidate(stored, input.details);
    await this.transfers.upsertMany([transfer]);
    await this.candidates.save(candidate);
  }
}
