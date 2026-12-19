import { describe, expect, it } from "vitest";
import { requestOrigin, siteOrigin } from "@/shared/infrastructure/http/origin";

const request = (url: string, headers: Record<string, string> = {}) => ({ nextUrl: new URL(url), headers: new Headers(headers) });

describe("requestOrigin", () => {
  it("prefers the forwarded host and protocol over the server's own address", () => {
    const r = request("http://deploy-abc123.vercel.app/admin", {
      host: "deploy-abc123.vercel.app",
      "x-forwarded-host": "br-football-transfers.vercel.app",
      "x-forwarded-proto": "https",
    });
    expect(requestOrigin(r)).toBe("https://br-football-transfers.vercel.app");
  });

  it("falls back to the Host header, then to the URL", () => {
    expect(requestOrigin(request("http://localhost:3000/admin", { host: "127.0.0.1:3000" }))).toBe("http://127.0.0.1:3000");
    expect(requestOrigin(request("http://localhost:3000/admin"))).toBe("http://localhost:3000");
  });
});

describe("siteOrigin", () => {
  it("uses the configured site address when there is one", () => {
    expect(siteOrigin("https://br-football-transfers.vercel.app/", "https://preview.vercel.app")).toBe("https://br-football-transfers.vercel.app");
    expect(siteOrigin(undefined, "http://localhost:3000")).toBe("http://localhost:3000");
  });
});
