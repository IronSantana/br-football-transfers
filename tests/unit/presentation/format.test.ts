import { describe, expect, it } from "vitest";
import { playerProfileSearchUrl } from "@/presentation/format";

describe("playerProfileSearchUrl", () => {
  it("searches Transfermarkt for the player name together with both clubs", () => {
    const url = new URL(playerProfileSearchUrl("Carlinhos", ["Flamengo", "Sharjah FC"]));
    expect(url.origin + url.pathname).toBe("https://www.google.com/search");
    expect(url.searchParams.get("q")).toBe('site:transfermarkt.com.br "Carlinhos" Flamengo Sharjah FC');
  });

  it("skips unknown clubs", () => {
    const url = new URL(playerProfileSearchUrl("Lorran", [null, "Flamengo"]));
    expect(url.searchParams.get("q")).toBe('site:transfermarkt.com.br "Lorran" Flamengo');
  });
});
