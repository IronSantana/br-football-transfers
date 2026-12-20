import { describe, expect, it } from "vitest";
import { TransferEditError, checkTransferEdit, type TransferEdit } from "@/modules/transfers/domain/transfer-edit";

const edit = (overrides: Partial<TransferEdit> = {}): TransferEdit => ({
  playerName: " Rafael ",
  date: "2026-12-10",
  kind: "loan",
  from: { clubSlug: null, name: " Al Hilal " },
  to: { clubSlug: "santos", name: null },
  playerTransfermarktId: 363173,
  playerPosition: "striker",
  sourceUrl: "https://santosfc.com.br/rafael",
  ...overrides,
});

describe("checkTransferEdit", () => {
  it("trims the names and keeps the rest", () => {
    expect(checkTransferEdit(edit())).toEqual(edit({ playerName: "Rafael", from: { clubSlug: null, name: "Al Hilal" } }));
  });

  it.each<[string, Partial<TransferEdit>, string]>([
    ["no player", { playerName: "  " }, "Informe o nome do jogador."],
    ["a bad date", { date: "2026-13-40" }, "Data inválida."],
    ["a side with no club", { from: { clubSlug: null, name: " " } }, "Informe os dois clubes."],
    ["no tracked club", { to: { clubSlug: null, name: "Nacional-PB" } }, "Um dos clubes precisa ser da Série A ou B."],
    ["the same club on both sides", { from: { clubSlug: "santos", name: null } }, "Os dois clubes não podem ser o mesmo."],
    ["a bad Transfermarkt id", { playerTransfermarktId: 0 }, "Link do Transfermarkt inválido."],
    ["an unknown position", { playerPosition: "libero" as never }, "Posição inválida."],
  ])("refuses %s", (_, overrides, message) => {
    expect(() => checkTransferEdit(edit(overrides))).toThrow(new TransferEditError(message));
  });

  it("accepts a move with no Transfermarkt id, position or announcement link", () => {
    expect(checkTransferEdit(edit({ playerTransfermarktId: null, playerPosition: null, sourceUrl: null }))).toMatchObject({
      playerTransfermarktId: null,
      playerPosition: null,
      sourceUrl: null,
    });
  });
});
