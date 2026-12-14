export type TransferKind = "fee" | "free" | "loan" | "loan_return" | "unknown";

export interface TeamRef {
  extId: number | null;
  name: string | null;
  logo: string | null;
}

/** A player move, normalized from any source. */
export interface TransferRecord {
  source: string;
  playerExtId: number;
  playerName: string;
  date: string; // YYYY-MM-DD
  kind: TransferKind;
  feeText: string | null;
  from: TeamRef;
  to: TeamRef;
}
