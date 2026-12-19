/**
 * The address the browser used. `request.nextUrl.origin` can name the server's own host
 * (on Vercel, the deployment's address) instead, so the forwarded headers come first.
 */
export function requestOrigin(request: { headers: Headers; nextUrl: URL }): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return request.nextUrl.origin;
  const proto = request.headers.get("x-forwarded-proto") ?? request.nextUrl.protocol.replace(":", "");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

/**
 * The address GitHub sends the admin back to must match the OAuth App's callback URL
 * exactly. A configured site URL (SITE_URL) pins it to the production address; without it, the address the
 * request came in on is used (fine locally, wrong on Vercel preview addresses).
 */
export function siteOrigin(configuredUrl: string | undefined, requestOrigin: string): string {
  return configuredUrl ? new URL(configuredUrl).origin : requestOrigin;
}
