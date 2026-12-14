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
      fetch: (async () => replies.shift()!) as typeof fetch,
    });

    await expect(client.transfersByTeam(1)).resolves.toEqual([]);
    expect(client.requestsUsed).toBe(2);
  });
});
