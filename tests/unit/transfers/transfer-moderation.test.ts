import { describe, expect, it } from "vitest";
import type { ModeratedTransfer } from "@/modules/transfers/application/ports/transfer-moderation";
import { TransferEditError } from "@/modules/transfers/domain/transfer-edit";
import {
  EditTransfer,
  GetTransferForEdit,
  HideTransfer,
  ListTransfersForReview,
  RestoreTransfer,
  TransferNotFoundError,
} from "@/modules/transfers/application/use-cases/moderate-transfers";
import { InMemoryTransferModeration } from "../../support/in-memory";

const moved = (id: string, overrides: Partial<ModeratedTransfer> = {}): ModeratedTransfer => ({
  id,
  playerName: id,
  playerTransfermarktId: null,
  playerPosition: null,
  date: "2026-12-01",
  kind: "free",
  feeText: null,
  sourceUrl: null,
  from: { name: "Vasco", logoUrl: null, clubSlug: "vasco" },
  to: { name: "Santos", logoUrl: null, clubSlug: "santos" },
  source: "api-football",
  hidden: false,
  ...overrides,
});

describe("ListTransfersForReview", () => {
  it("lists the window's moves, hidden ones included, optionally for one club", async () => {
    const repo = new InMemoryTransferModeration();
    repo.items = [
      moved("a"),
      moved("b", { hidden: true }),
      moved("c", { from: { name: "X", logoUrl: null, clubSlug: null }, to: { name: "Ceará", logoUrl: null, clubSlug: "ceara" } }),
      moved("old", { date: "2025-01-01" }),
    ];
    const list = new ListTransfersForReview(repo, "2026-06-01");

    expect((await list.execute()).map((t) => t.id)).toEqual(["a", "b", "c"]);
    expect((await list.execute({ clubSlug: "santos" })).map((t) => t.id)).toEqual(["a", "b"]);
  });
});

describe("HideTransfer and RestoreTransfer", () => {
  it("hides a move from the site and brings it back", async () => {
    const repo = new InMemoryTransferModeration();
    repo.items = [moved("a")];

    await new HideTransfer(repo).execute("a");
    expect(repo.items[0].hidden).toBe(true);

    await new RestoreTransfer(repo).execute("a");
    expect(repo.items[0].hidden).toBe(false);
  });

  it("reports a move that does not exist", async () => {
    const repo = new InMemoryTransferModeration();
    await expect(new HideTransfer(repo).execute("nope")).rejects.toBeInstanceOf(TransferNotFoundError);
    await expect(new RestoreTransfer(repo).execute("nope")).rejects.toBeInstanceOf(TransferNotFoundError);
  });
});

describe("GetTransferForEdit and EditTransfer", () => {
  const changes = {
    playerName: "Rafael Silva",
    date: "2026-12-11",
    kind: "loan" as const,
    from: { clubSlug: null, name: "Al Hilal" },
    to: { clubSlug: "santos", name: null },
    playerTransfermarktId: 363173,
    playerPosition: "striker" as const,
    sourceUrl: null,
  };

  it("finds a move and saves the checked changes", async () => {
    const repo = new InMemoryTransferModeration();
    repo.items = [moved("a")];

    expect((await new GetTransferForEdit(repo).execute("a")).id).toBe("a");
    await new EditTransfer(repo).execute("a", { ...changes, playerName: "  Rafael Silva " });

    expect(repo.edits.get("a")).toEqual(changes);
  });

  it("refuses invalid changes and unknown moves", async () => {
    const repo = new InMemoryTransferModeration();
    repo.items = [moved("a")];

    await expect(new EditTransfer(repo).execute("a", { ...changes, playerName: "" })).rejects.toBeInstanceOf(TransferEditError);
    await expect(new EditTransfer(repo).execute("nope", changes)).rejects.toBeInstanceOf(TransferNotFoundError);
    await expect(new GetTransferForEdit(repo).execute("nope")).rejects.toBeInstanceOf(TransferNotFoundError);
  });
});
