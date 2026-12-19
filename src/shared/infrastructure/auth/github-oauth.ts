/**
 * Minimal GitHub OAuth (web application flow) to identify the admin by their GitHub login.
 * Docs: https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
 */
export interface GitHubOAuthOptions {
  clientId: string;
  clientSecret: string;
  fetch?: typeof fetch;
}

export class GitHubOAuth {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: GitHubOAuthOptions) {
    this.fetchImpl = options.fetch ?? fetch;
  }

  /** Where to send the browser to sign in. No scope: only the public profile is needed. */
  authorizeUrl(redirectUri: string, state: string): string {
    const url = new URL("https://github.com/login/oauth/authorize");
    url.searchParams.set("client_id", this.options.clientId);
    url.searchParams.set("redirect_uri", redirectUri);
    url.searchParams.set("state", state);
    url.searchParams.set("allow_signup", "false");
    return url.toString();
  }

  /** Exchanges the code GitHub sent back for the signed-in user's login. */
  async loginFromCode(code: string, redirectUri: string): Promise<string> {
    const tokenRes = await this.fetchImpl("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({
        client_id: this.options.clientId,
        client_secret: this.options.clientSecret,
        code,
        redirect_uri: redirectUri,
      }),
    });
    const token = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenRes.ok || !token.access_token) throw new Error(`GitHub sign-in failed: ${token.error ?? tokenRes.status}`);

    const userRes = await this.fetchImpl("https://api.github.com/user", {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token.access_token}`, "user-agent": "br-football-transfers" },
    });
    const user = (await userRes.json()) as { login?: string };
    if (!userRes.ok || !user.login) throw new Error(`GitHub user lookup failed: ${userRes.status}`);
    return user.login;
  }
}
