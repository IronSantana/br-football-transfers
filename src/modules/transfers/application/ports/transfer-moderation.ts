import type { TransferEdit } from "@/modules/transfers/domain/transfer-edit";
import type { TransferListItem } from "./transfer-repository";

/** A move as the admin reviews it: where it came from and whether the site hides it. */
export interface ModeratedTransfer extends TransferListItem {
  source: string;
  hidden: boolean;
}

/** Lets the admin take moves off the site. A hidden move stays hidden when its source reports it again. */
export interface TransferModeration {
  /** Moves dated on or after `since` that touch a tracked club (or `clubSlug`), newest first, hidden ones included. */
  listForReview(options: { since: string; clubSlug?: string }): Promise<ModeratedTransfer[]>;
  findById(id: string): Promise<ModeratedTransfer | null>;
  /**
   * Saves the admin's changes. An edited move keeps them when its source reports it again.
   * Returns false when there is no move with this id.
   */
  update(id: string, edit: TransferEdit): Promise<boolean>;
  /** Returns false when there is no move with this id. */
  setHidden(id: string, hidden: boolean): Promise<boolean>;
}
