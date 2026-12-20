/** Where a player usually plays, from the goal forwards. */
export const PLAYER_POSITIONS = [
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
] as const;

export type PlayerPosition = (typeof PLAYER_POSITIONS)[number];

/** The line of the team a position belongs to; season stats are compared within a group. */
export type PositionGroup = "goalkeeper" | "defender" | "midfielder" | "forward";

const GROUPS: Record<PlayerPosition, PositionGroup> = {
  goalkeeper: "goalkeeper",
  right_back: "defender",
  centre_back: "defender",
  left_back: "defender",
  defensive_midfielder: "midfielder",
  central_midfielder: "midfielder",
  attacking_midfielder: "midfielder",
  right_winger: "forward",
  left_winger: "forward",
  striker: "forward",
};

export function isPlayerPosition(value: unknown): value is PlayerPosition {
  return typeof value === "string" && Object.hasOwn(GROUPS, value);
}

export function positionGroup(position: PlayerPosition): PositionGroup {
  return GROUPS[position];
}
