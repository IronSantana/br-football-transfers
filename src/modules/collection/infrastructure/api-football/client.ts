/**
 * HTTP client for API-Football v3 (https://www.api-football.com/documentation-v3).
 * Free plan: 100 requests/day and 10 requests/minute. The API reports errors,
 * including the per-minute limit, with HTTP 200 and an `errors` field.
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
  /** Wait before retrying after hitting the per-minute limit. */
  retryDelayMs?: number;
  /** Minimum time between the start of two requests (free plan: 10/minute). */
  minIntervalMs?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const MAX_ATTEMPTS = 3;

export class ApiFootballClient {
  requestsUsed = 0;
  /** Requests left today, from the `x-ratelimit-requests-remaining` header. */
  remainingToday: number | null = null;

  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly retryDelayMs: number;
  private readonly minIntervalMs: number;
  private readonly now: () => number;
  private readonly sleep: (ms: number) => Promise<void>;
  private lastRequestAt: number | null = null;

  constructor(private readonly options: ApiFootballClientOptions) {
    this.baseUrl = options.baseUrl ?? "https://v3.football.api-sports.io";
    this.fetchImpl = options.fetch ?? fetch;
    this.retryDelayMs = options.retryDelayMs ?? 61_000;
    this.minIntervalMs = options.minIntervalMs ?? 6_500;
    this.now = options.now ?? Date.now;
    this.sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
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
      await this.waitForSlot();
      const res = await this.fetchImpl(url, { headers: { "x-apisports-key": this.options.apiKey } });
      this.requestsUsed++;
      const remaining = res.headers.get("x-ratelimit-requests-remaining");
      if (remaining !== null) this.remainingToday = Number(remaining);

      if (res.status === 429 && attempt < MAX_ATTEMPTS) {
        await this.sleep(this.retryDelayMs);
        continue;
      }
      if (!res.ok) throw new Error(`API-Football ${path} -> HTTP ${res.status}`);

      const body = (await res.json()) as ApiEnvelope<T>;
      const errors = (body.errors ?? {}) as Record<string, unknown>;
      if ("rateLimit" in errors && attempt < MAX_ATTEMPTS) {
        await this.sleep(this.retryDelayMs);
        continue;
      }
      if (Object.keys(errors).length > 0) throw new Error(`API-Football ${path} error: ${JSON.stringify(errors)}`);
      return body.response;
    }
  }

  /** Waits so that requests start at least `minIntervalMs` apart. */
  private async waitForSlot(): Promise<void> {
    if (this.lastRequestAt !== null) {
      const wait = this.lastRequestAt + this.minIntervalMs - this.now();
      if (wait > 0) await this.sleep(wait);
    }
    this.lastRequestAt = this.now();
  }
}
