import { checkTransferEdit, type TransferEdit } from "@/modules/transfers/domain/transfer-edit";
import type { ModeratedTransfer, TransferModeration } from "../ports/transfer-moderation";

export class TransferNotFoundError extends Error {
  constructor(id: string) {
    super(`Transferência ${id} não encontrada.`);
    this.name = "TransferNotFoundError";
  }
}

export class ListTransfersForReview {
  constructor(
    private readonly moderation: TransferModeration,
    private readonly windowStart: string,
  ) {}

  execute(options: { clubSlug?: string } = {}): Promise<ModeratedTransfer[]> {
    return this.moderation.listForReview({ since: this.windowStart, clubSlug: options.clubSlug });
  }
}

/** Takes a move off the site. */
export class HideTransfer {
  constructor(private readonly moderation: TransferModeration) {}

  async execute(id: string): Promise<void> {
    if (!(await this.moderation.setHidden(id, true))) throw new TransferNotFoundError(id);
  }
}

/** Puts a hidden move back on the site. */
export class RestoreTransfer {
  constructor(private readonly moderation: TransferModeration) {}

  async execute(id: string): Promise<void> {
    if (!(await this.moderation.setHidden(id, false))) throw new TransferNotFoundError(id);
  }
}

export class GetTransferForEdit {
  constructor(private readonly moderation: TransferModeration) {}

  async execute(id: string): Promise<ModeratedTransfer> {
    const transfer = await this.moderation.findById(id);
    if (!transfer) throw new TransferNotFoundError(id);
    return transfer;
  }
}

/** Corrects a published move. Throws TransferEditError for changes the rules refuse. */
export class EditTransfer {
  constructor(private readonly moderation: TransferModeration) {}

  async execute(id: string, edit: TransferEdit): Promise<void> {
    if (!(await this.moderation.update(id, checkTransferEdit(edit)))) throw new TransferNotFoundError(id);
  }
}
