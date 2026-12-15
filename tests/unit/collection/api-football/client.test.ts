import { describe, expect, it } from "vitest";
import { ApiFootballClient } from "@/modules/collection/infrastructure/api-football/client";

const json = (body: unknown, status = 200, remaining = "99") =>
  new Response(JSON.stringify(body), { status, headers: { "x-ratelimit-requests-remaining": remaining } });

describe("ApiFootballClient", () => {
  it("sends the key header and surfaces API errors returned with HTTP 200", async () => {
    let headers: Headers | undefined;
    const client = new ApiFootballClient({
      apiKey: "secret",
      fetch: (async (_url: URL, init?: RequestInit) => {
        headers = new Headers(init?.headers);
        return json({ errors: { token: "Error/Missing application key." }, results: 0, response: [] });
      }) as typeof fetch,
    });

    await expect(client.transfersByTeam(1)).rejects.toThrow(/missing application key/i);
    expect(headers?.get("x-apisports-key")).toBe("secret");
    expect(client.remainingToday).toBe(99);
    expect(client.requestsUsed).toBe(1);
  });

  it("retries once after HTTP 429", async () => {
    const replies = [json({}, 429), json({ errors: [], results: 0, response: [] })];
    const client = new ApiFootballClient({
      apiKey: "k",
      retryDelayMs: 0,
      minIntervalMs: 0,
      fetch: (async () => replies.shift()!) as typeof fetch,
    });

    await expect(client.transfersByTeam(1)).resolves.toEqual([]);
    expect(client.requestsUsed).toBe(2);
  });

  it("retries when the API reports the per-minute limit in the body", async () => {
    const replies = [
      json({ errors: { rateLimit: "Too many requests. Your rate limit is 10 requests per minute." }, results: 0, response: [] }),
      json({ errors: [], results: 0, response: [] }),
    ];
    const waits: number[] = [];
    const client = new ApiFootballClient({
      apiKey: "k",
      retryDelayMs: 61_000,
      minIntervalMs: 0,
      sleep: async (ms) => {
        waits.push(ms);
      },
      fetch: (async () => replies.shift()!) as typeof fetch,
    });

    await expect(client.transfersByTeam(1)).resolves.toEqual([]);
    expect(waits).toContain(61_000);
    expect(client.requestsUsed).toBe(2);
  });

  it("spaces requests to stay under the per-minute limit", async () => {
    let clock = 0;
    const waits: number[] = [];
    const client = new ApiFootballClient({
      apiKey: "k",
      minIntervalMs: 6_500,
      now: () => clock,
      sleep: async (ms) => {
        waits.push(ms);
        clock += ms;
      },
      fetch: (async () => {
        clock += 500; // request takes 0.5 s
        return json({ errors: [], results: 0, response: [] });
      }) as typeof fetch,
    });

    await client.transfersByTeam(1);
    await client.transfersByTeam(2);
    await client.transfersByTeam(3);

    expect(waits).toEqual([6_000, 6_000]);
  });
});
