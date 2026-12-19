import { describe, expect, it } from "vitest";
import { readConfirmationForm, readSourceUrl } from "@/presentation/admin/confirmation-form";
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
    expect(d).toEqual({ playerName: "César", direction: "arrival", otherClub: { name: "Criciúma", clubSlug: "criciuma" }, date: "2026-12-16", kind: "free" });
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
