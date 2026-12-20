import { describe, expect, it } from "vitest";
import { readTransferEditForm } from "@/presentation/admin/transfer-edit-form";
import { club } from "../../support/in-memory";

const clubs = [{ ...club("criciuma", "B"), name: "Criciúma", shortName: "Criciúma" }, club("santos")];

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => f.set(k, v));
  return f;
};

describe("readTransferEditForm", () => {
  it("reads every field", () => {
    expect(
      readTransferEditForm(
        form({
          playerName: " César ",
          date: "2026-12-16",
          kind: "loan",
          fromClubSlug: "",
          fromName: "Al Hilal",
          toClubSlug: "santos",
          toName: "",
          transfermarktUrl: "https://www.transfermarkt.com.br/cesar/profil/spieler/363173",
          playerPosition: "centre_back",
          sourceUrl: "https://santosfc.com.br/x",
        }),
        clubs,
      ),
    ).toEqual({
      playerName: "César",
      date: "2026-12-16",
      kind: "loan",
      from: { clubSlug: null, name: "Al Hilal" },
      to: { clubSlug: "santos", name: null },
      playerTransfermarktId: 363173,
      playerPosition: "centre_back",
      sourceUrl: "https://santosfc.com.br/x",
    });
  });

  it("links a typed name to a tracked club and ignores unknown slugs, kinds and positions", () => {
    const e = readTransferEditForm(
      form({ fromName: "criciuma", toClubSlug: "nope", toName: "Nacional-PB", kind: "x", playerPosition: "libero" }),
      clubs,
    );
    expect(e.playerPosition).toBeNull();
    expect(e.from).toEqual({ clubSlug: "criciuma", name: null });
    expect(e.to).toEqual({ clubSlug: null, name: "Nacional-PB" });
    expect(e.kind).toBe("unknown");
  });
});
