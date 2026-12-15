import { describe, expect, it } from "vitest";
import { playerProfileSearchUrl, playerProfileUrl } from "@/presentation/format";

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

describe("playerProfileUrl", () => {
  it("links straight to the profile when the Transfermarkt id is known", () => {
    expect(playerProfileUrl({ playerName: "Carlinhos", playerTransfermarktId: 363173 }, [])).toBe(
      "https://www.transfermarkt.com.br/carlinhos/profil/spieler/363173",
    );
  });

  it("falls back to a search", () => {
    expect(playerProfileUrl({ playerName: "Lorran", playerTransfermarktId: null }, ["Flamengo"])).toBe(
      playerProfileSearchUrl("Lorran", ["Flamengo"]),
    );
  });
});
