import { describe, expect, it } from "vitest";
import { PLAYER_POSITIONS } from "@/modules/players/domain/player-position";
import { POSITION_OPTIONS, playerProfileSearchUrl, playerProfileUrl, positionLabel } from "@/presentation/format";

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

describe("positionLabel", () => {
  it("names each position as Brazilian football does", () => {
    expect(POSITION_OPTIONS).toEqual([
      { value: "goalkeeper", label: "Goleiro" },
      { value: "right_back", label: "Lateral-direito" },
      { value: "centre_back", label: "Zagueiro" },
      { value: "left_back", label: "Lateral-esquerdo" },
      { value: "defensive_midfielder", label: "Volante" },
      { value: "central_midfielder", label: "Meio-campista" },
      { value: "attacking_midfielder", label: "Meia" },
      { value: "right_winger", label: "Ponta-direita" },
      { value: "left_winger", label: "Ponta-esquerda" },
      { value: "striker", label: "Atacante" },
    ]);
    expect(POSITION_OPTIONS.map((o) => o.value)).toEqual(PLAYER_POSITIONS);
  });

  it("gives no label when the position is unknown", () => {
    expect(positionLabel("striker")).toBe("Atacante");
    expect(positionLabel(null)).toBeNull();
  });
});
