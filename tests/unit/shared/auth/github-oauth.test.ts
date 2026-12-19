import { describe, expect, it } from "vitest";
import { GitHubOAuth } from "@/shared/infrastructure/auth/github-oauth";

describe("GitHubOAuth", () => {
  it("builds the authorize URL", () => {
    const url = new URL(new GitHubOAuth({ clientId: "id", clientSecret: "s" }).authorizeUrl("https://site/cb", "xyz"));
    expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({ client_id: "id", redirect_uri: "https://site/cb", state: "xyz" });
  });

  it("exchanges the code and reads the login", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const replies = [Response.json({ access_token: "tok" }), Response.json({ login: "IronSantana" })];
    const oauth = new GitHubOAuth({
      clientId: "id",
      clientSecret: "s",
      fetch: (async (url: string, init?: RequestInit) => {
        calls.push({ url, init });
        return replies.shift()!;
      }) as unknown as typeof fetch,
    });

    expect(await oauth.loginFromCode("c0de", "https://site/cb")).toBe("IronSantana");
    expect(JSON.parse(String(calls[0].init?.body))).toMatchObject({ client_id: "id", client_secret: "s", code: "c0de" });
    expect(new Headers(calls[1].init?.headers).get("authorization")).toBe("Bearer tok");
  });

  it("fails when GitHub refuses the code", async () => {
    const oauth = new GitHubOAuth({
      clientId: "id",
      clientSecret: "s",
      fetch: (async () => Response.json({ error: "bad_verification_code" })) as unknown as typeof fetch,
    });
    await expect(oauth.loginFromCode("x", "https://site/cb")).rejects.toThrow(/bad_verification_code/);
  });
});
