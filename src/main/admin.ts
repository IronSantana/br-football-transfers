import "server-only";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { GitHubOAuth } from "@/shared/infrastructure/auth/github-oauth";
import { signToken, verifyToken } from "@/shared/infrastructure/auth/signed-token";
import { requestOrigin, siteOrigin as resolveSiteOrigin } from "@/shared/infrastructure/http/origin";

/**
 * Admin access: one person, identified by their GitHub login (ADMIN_GITHUB_LOGIN).
 * After GitHub confirms who they are, a signed session cookie keeps them signed in.
 */
const SESSION_COOKIE = "admin_session";
const STATE_COOKIE = "admin_oauth_state";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const CALLBACK_PATH = "/admin/auth/callback";

interface AdminConfig {
  clientId: string;
  clientSecret: string;
  adminLogin: string;
  sessionSecret: string;
}

function readConfig(): AdminConfig | null {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const adminLogin = process.env.ADMIN_GITHUB_LOGIN;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (!clientId || !clientSecret || !adminLogin || !sessionSecret) return null;
  return { clientId, clientSecret, adminLogin, sessionSecret };
}

const isAdminLogin = (login: string, config: AdminConfig) => login.toLowerCase() === config.adminLogin.toLowerCase();

const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/admin",
  maxAge: maxAgeSeconds,
});

/** Pins the OAuth callback to SITE_URL when it is set (see `siteOrigin`). */
export const siteOrigin = (requestOrigin: string) => resolveSiteOrigin(process.env.SITE_URL, requestOrigin);
export { requestOrigin };

/** The signed-in admin's GitHub login, or null. */
export async function currentAdmin(): Promise<string | null> {
  const config = readConfig();
  if (!config) return null;
  const session = verifyToken((await cookies()).get(SESSION_COOKIE)?.value, config.sessionSecret);
  // Checked again on every request, so changing ADMIN_GITHUB_LOGIN revokes old sessions.
  return session && isAdminLogin(session.login, config) ? session.login : null;
}

/** For admin pages and actions: the admin's login, or a redirect to the sign-in page. */
export async function requireAdmin(): Promise<string> {
  const login = await currentAdmin();
  if (!login) redirect("/admin/sign-in");
  return login;
}

/** Starts the GitHub sign-in. Returns where to send the browser. */
export async function startSignIn(origin: string): Promise<string> {
  const config = readConfig();
  if (!config) return "/admin/sign-in?error=config";
  const state = randomBytes(16).toString("base64url");
  (await cookies()).set(STATE_COOKIE, state, cookieOptions(10 * 60));
  return new GitHubOAuth(config).authorizeUrl(siteOrigin(origin) + CALLBACK_PATH, state);
}

export type SignInResult = "ok" | "denied" | "failed" | "config";

/** Finishes the GitHub sign-in started by `startSignIn`. */
export async function finishSignIn(origin: string, code: string | null, state: string | null): Promise<SignInResult> {
  const config = readConfig();
  if (!config) return "config";
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  jar.delete({ name: STATE_COOKIE, path: "/admin" });
  if (!code || !state || !expected || state.length !== expected.length || !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) {
    return "failed";
  }

  let login: string;
  try {
    login = await new GitHubOAuth(config).loginFromCode(code, siteOrigin(origin) + CALLBACK_PATH);
  } catch (err) {
    console.warn(`admin sign-in: ${(err as Error).message}`);
    return "failed";
  }
  if (!isAdminLogin(login, config)) return "denied";

  const token = signToken({ login, exp: Date.now() + SESSION_MS }, config.sessionSecret);
  jar.set(SESSION_COOKIE, token, cookieOptions(SESSION_MS / 1000));
  return "ok";
}

export async function signOut(): Promise<void> {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}
