import { CURATED_SOURCE } from "@/modules/transfers/domain/transfer";

const LABELS: Record<string, string> = { [CURATED_SOURCE]: "Curadoria", "api-football": "API-Football" };

/** How the admin panel names where a move came from. */
export const sourceLabel = (source: string) => LABELS[source] ?? source;
