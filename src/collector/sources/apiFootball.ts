/**
 * Client for API-Football v3 (https://www.api-football.com/documentation-v3).
 * Free plan: 100 requests/day. The /transfers endpoint is updated several
 * times a week, and the docs recommend calling it once a day per team.
 */
import type { TransferKind, TransferRecord } from "../types";

export const SOURCE = "api-football";
const BASE_URL = process.env.API_FOOTBALL_BASE_URL ?? "https://v3.football.api-sports.io";

export interface ApiTeam {
  id: number;
  name: string;
  country: string | null;
  logo: string | null;
}

interface ApiEnvelope<T> {
  errors: unknown;
  results: number;
  response: T[];
}

export interface ApiTransferItem {
  player: { id: number; name: string };
  update: string;
  transfers: Array<{
    date: string | null;
    type: string | null;
    teams?: {
      in?: { id: number | null; name: string | null; logo: string | null } | null;
      out?: { id: number | null; name: string | null; logo: string | null } | null;
    } | null;
  }>;
}

export class ApiFootballClient {
  requestsUsed = 0;
  remainingToday: number | null = null;

  constructor(private readonly apiKey: string, private readonly fetchImpl: typeof fetch = fetch) {}

  private async get<T>(path: string, params: Record<string, string | number>): Promise<T[]> {
    const url = new URL(path, BASE_URL);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

    for (let attempt = 1; ; attempt++) {
      const res = await this.fetchImpl(url, { headers: { "x-apisports-key": this.apiKey } });
      this.requestsUsed++;
      const remaining = res.headers.get("x-ratelimit-requests-remaining");
      if (remaining !== null) this.remainingToday = Number(remaining);

      if (res.status === 429 && attempt < 3) {
        // Per-minute limit hit: wait and retry.
        await new Promise((r) => setTimeout(r, 65_000));
        continue;
      }
      if (!res.ok) throw new Error(`API-Football ${path} -> HTTP ${res.status}`);

      const body = (await res.json()) as ApiEnvelope<T>;
      // The API reports errors as an object or array with HTTP 200.
      const errors = body.errors && Object.keys(body.errors as object).length > 0 ? body.errors : null;
      if (errors) throw new Error(`API-Football ${path} error: ${JSON.stringify(errors)}`);
      return body.response;
    }
  }

  async searchTeams(search: string): Promise<ApiTeam[]> {
    const rows = await this.get<{ team: ApiTeam }>("/teams", { search });
    return rows.map((r) => r.team);
  }

  async transfersByTeam(teamId: number): Promise<ApiTransferItem[]> {
    return this.get<ApiTransferItem>("/transfers", { team: teamId });
  }
}

/** Maps API-Football's free-text `type` ("Loan", "Free", "€ 2.5M", "N/A", ...) to a kind. */
export function parseTransferType(type: string | null): { kind: TransferKind; feeText: string | null } {
  const t = (type ?? "").trim();
  if (!t || /^n\/?a$/i.test(t) || t === "-") return { kind: "unknown", feeText: null };
  if (/back from loan|return from loan|end of loan|loan return/i.test(t)) return { kind: "loan_return", feeText: null };
  if (/loan/i.test(t)) return { kind: "loan", feeText: null };
  if (/free/i.test(t)) return { kind: "free", feeText: null };
  if (/[€$£]|\d/.test(t)) return { kind: "fee", feeText: t };
  return { kind: "unknown", feeText: t };
}

/**
 * Flattens one team's /transfers response into records dated on or after `since`.
 * Moves with no date or with neither side known are dropped.
 */
export function normalizeTransfers(items: ApiTransferItem[], since: string): TransferRecord[] {
  const out: TransferRecord[] = [];
  for (const item of items) {
    for (const t of item.transfers ?? []) {
      if (!t.date || t.date < since) continue;
      const tin = t.teams?.in ?? null;
      const tout = t.teams?.out ?? null;
      if (!tin?.id && !tout?.id) continue;
      // Some rows list the same club on both sides (contract renewals); skip them.
      if (tin?.id && tin.id === tout?.id) continue;
      const { kind, feeText } = parseTransferType(t.type);
      out.push({
        source: SOURCE,
        playerExtId: item.player.id,
        playerName: item.player.name,
        date: t.date.slice(0, 10),
        kind,
        feeText,
        from: { extId: tout?.id ?? null, name: tout?.name ?? null, logo: tout?.logo ?? null },
        to: { extId: tin?.id ?? null, name: tin?.name ?? null, logo: tin?.logo ?? null },
      });
    }
  }
  return out;
}

const fold = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Picks the team that matches one of `acceptedNames` among Brazilian results.
 * Returns null when there is no single clear match, so a person can pin the id.
 */
export function pickTeam(results: ApiTeam[], acceptedNames: string[]): ApiTeam | null {
  const brazilian = results.filter((t) => (t.country ?? "").toLowerCase() === "brazil");
  const accepted = new Set(acceptedNames.map(fold));
  const exact = brazilian.filter((t) => accepted.has(fold(t.name)));
  if (exact.length === 1) return exact[0];
  return null;
}
