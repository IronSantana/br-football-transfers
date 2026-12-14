/**
 * HTTP client for API-Football v3 (https://www.api-football.com/documentation-v3).
 * Free plan: 100 requests/day. The API reports errors with HTTP 200 and an `errors` field.
 */
export interface ApiTeam {
  id: number;
  name: string;
  country: string | null;
  logo: string | null;
}

export interface ApiTeamSide {
  id: number | null;
  name: string | null;
  logo: string | null;
}

export interface ApiTransferItem {
  player: { id: number; name: string };
  update: string;
  transfers: Array<{
    date: string | null;
    type: string | null;
    teams?: { in?: ApiTeamSide | null; out?: ApiTeamSide | null } | null;
  }>;
}

interface ApiEnvelope<T> {
  errors: unknown;
  results: number;
  response: T[];
}

export interface ApiFootballClientOptions {
  apiKey: string;
  baseUrl?: string;
  fetch?: typeof fetch;
  /** Wait before retrying after HTTP 429 (per-minute limit). */
  retryDelayMs?: number;
}

export class ApiFootballClient {
  requestsUsed = 0;
  /** Requests left today, from the `x-ratelimit-requests-remaining` header. */
  remainingToday: number | null = null;

  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly retryDelayMs: number;

  constructor(private readonly options: ApiFootballClientOptions) {
    this.baseUrl = options.baseUrl ?? "https://v3.football.api-sports.io";
    this.fetchImpl = options.fetch ?? fetch;
    this.retryDelayMs = options.retryDelayMs ?? 65_000;
  }

  searchTeams(search: string): Promise<{ team: ApiTeam }[]> {
    return this.get("/teams", { search });
  }

  transfersByTeam(teamId: number): Promise<ApiTransferItem[]> {
    return this.get("/transfers", { team: teamId });
  }

  private async get<T>(path: string, params: Record<string, string | number>): Promise<T[]> {
    const url = new URL(path, this.baseUrl);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));

    for (let attempt = 1; ; attempt++) {
      const res = await this.fetchImpl(url, { headers: { "x-apisports-key": this.options.apiKey } });
      this.requestsUsed++;
      const remaining = res.headers.get("x-ratelimit-requests-remaining");
      if (remaining !== null) this.remainingToday = Number(remaining);

      if (res.status === 429 && attempt < 3) {
        await new Promise((r) => setTimeout(r, this.retryDelayMs));
        continue;
      }
      if (!res.ok) throw new Error(`API-Football ${path} -> HTTP ${res.status}`);

      const body = (await res.json()) as ApiEnvelope<T>;
      const hasErrors = body.errors && Object.keys(body.errors as object).length > 0;
      if (hasErrors) throw new Error(`API-Football ${path} error: ${JSON.stringify(body.errors)}`);
      return body.response;
    }
  }
}
