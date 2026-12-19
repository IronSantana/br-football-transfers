import { createHmac, timingSafeEqual } from "node:crypto";

/** A short JSON payload signed with HMAC-SHA256, for session cookies. Readable, but not forgeable. */
export interface TokenPayload {
  /** GitHub login of the signed-in admin. */
  login: string;
  /** Expiry, in milliseconds since the epoch. */
  exp: number;
}

const signature = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("base64url");

export function signToken(payload: TokenPayload, secret: string): string {
  if (secret.length < 32) throw new Error("ADMIN_SESSION_SECRET must have at least 32 characters.");
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${signature(data, secret)}`;
}

/** Returns the payload of a valid, unexpired token, or null. */
export function verifyToken(token: string | undefined, secret: string, now = Date.now()): TokenPayload | null {
  if (!token) return null;
  const [data, sig, extra] = token.split(".");
  if (!data || !sig || extra !== undefined) return null;

  const expected = Buffer.from(signature(data, secret));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;

  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as TokenPayload;
    if (typeof payload.login !== "string" || typeof payload.exp !== "number" || payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}
