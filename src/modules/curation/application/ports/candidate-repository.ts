import type { TransferCandidate } from "@/modules/curation/domain/transfer-candidate";

export type NewCandidate = Omit<TransferCandidate, "id" | "status">;

export interface CandidateRepository {
  /** Stores candidates whose news link is not stored yet. Returns how many were new. */
  addNew(candidates: NewCandidate[]): Promise<number>;
  /** Stores one candidate and returns it with its id (used for moves entered by hand). */
  create(candidate: NewCandidate): Promise<TransferCandidate>;
  findById(id: number): Promise<TransferCandidate | null>;
  /** Candidates waiting for review, newest first. */
  listPending(): Promise<TransferCandidate[]>;
  /** Saves the candidate's review status. */
  save(candidate: TransferCandidate): Promise<void>;
}
