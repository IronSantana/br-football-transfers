import { describe, expect, it } from "vitest";
import { readConfirmationForm, readSourceUrl, readTransfermarktId } from "@/presentation/admin/confirmation-form";
import { club } from "../../support/in-memory";

const clubs = [{ ...club("criciuma", "B"), name: "Criciúma", shortName: "Criciúma" }];

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  Object.entries(fields).forEach(([k, v]) => f.set(k, v));
  return f;
};

describe("readConfirmationForm", () => {
  it("uses the picked tracked club", () => {
    const d = readConfirmationForm(
      form({ playerName: " César ", direction: "arrival", otherClubSlug: "criciuma", date: "2026-12-16", kind: "free" }),
      clubs,
    );
    expect(d).toEqual({
      playerName: "César",
      direction: "arrival",
      otherClub: { name: "Criciúma", clubSlug: "criciuma" },
      date: "2026-12-16",
      kind: "free",
      playerTransfermarktId: null,
      playerPosition: null,
    });
  });

  it("reads the picked position", () => {
    expect(readConfirmationForm(form({ playerPosition: "left_winger" }), clubs).playerPosition).toBe("left_winger");
  });

  it("links a typed name to a tracked club, ignoring accents and case", () => {
    expect(readConfirmationForm(form({ otherClubName: "criciuma" }), clubs).otherClub).toEqual({ name: "Criciúma", clubSlug: "criciuma" });
  });

  it("keeps any other club by name and falls back to safe defaults", () => {
    const d = readConfirmationForm(form({ otherClubName: "Nacional-PB", direction: "x", kind: "bogus" }), clubs);
    expect(d).toMatchObject({ otherClub: { name: "Nacional-PB", clubSlug: null }, direction: "arrival", kind: "unknown" });
  });
});

describe("readSourceUrl", () => {
  it("keeps web links only", () => {
    expect(readSourceUrl(form({ sourceUrl: "https://instagram.com/p/1" }))).toBe("https://instagram.com/p/1");
    expect(readSourceUrl(form({ sourceUrl: "javascript:alert(1)" }))).toBeNull();
    expect(readSourceUrl(form({ sourceUrl: "" }))).toBeNull();
  });
});

describe("readTransfermarktId", () => {
  it("reads the id from a player profile link or a bare number", () => {
    expect(readTransfermarktId("https://www.transfermarkt.com.br/cesar-martins/profil/spieler/363173")).toBe(363173);
    expect(readTransfermarktId("https://www.transfermarkt.com/x/leistungsdaten/spieler/42?saison=2026")).toBe(42);
    expect(readTransfermarktId(" 363173 ")).toBe(363173);
    expect(readTransfermarktId("")).toBeNull();
  });

  it("gives 0 for links that are not Transfermarkt player pages", () => {
    expect(readTransfermarktId("https://example.com/profil/spieler/1")).toBe(0);
    expect(readTransfermarktId("https://www.transfermarkt.com.br/verein/startseite/verein/1")).toBe(0);
    expect(readTransfermarktId("não sei")).toBe(0);
  });
});
