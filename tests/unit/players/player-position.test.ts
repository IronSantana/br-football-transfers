import { describe, expect, it } from "vitest";
import { PLAYER_POSITIONS, isPlayerPosition, positionGroup } from "@/modules/players/domain/player-position";

describe("player position", () => {
  it("knows each position, from the goal forwards", () => {
    expect(PLAYER_POSITIONS).toEqual([
      "goalkeeper",
      "right_back",
      "centre_back",
      "left_back",
      "defensive_midfielder",
      "central_midfielder",
      "attacking_midfielder",
      "right_winger",
      "left_winger",
      "striker",
    ]);
  });

  it("tells a known position from anything else", () => {
    expect(isPlayerPosition("striker")).toBe(true);
    expect(isPlayerPosition("Striker")).toBe(false);
    expect(isPlayerPosition("")).toBe(false);
    expect(isPlayerPosition(null)).toBe(false);
  });

  it.each([
    ["goalkeeper", "goalkeeper"],
    ["right_back", "defender"],
    ["centre_back", "defender"],
    ["left_back", "defender"],
    ["defensive_midfielder", "midfielder"],
    ["central_midfielder", "midfielder"],
    ["attacking_midfielder", "midfielder"],
    ["right_winger", "forward"],
    ["left_winger", "forward"],
    ["striker", "forward"],
  ] as const)("puts %s in the %s group", (position, group) => {
    expect(positionGroup(position)).toBe(group);
  });
});
