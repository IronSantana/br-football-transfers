export type Division = "A" | "B";

/** A club tracked by the site in the current season. */
export interface Club {
  slug: string;
  name: string;
  shortName: string;
  state: string;
  division: Division;
}

export const DIVISION_LABELS: Record<Division, string> = {
  A: "Série A",
  B: "Série B",
};
