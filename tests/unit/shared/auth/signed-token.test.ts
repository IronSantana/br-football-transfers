import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "@/shared/infrastructure/auth/signed-token";

const secret = "s".repeat(32);

describe("signed tokens", () => {
  it("round-trips a payload until it expires", () => {
    const token = signToken({ login: "IronSantana", exp: 2_000 }, secret);
    expect(verifyToken(token, secret, 1_000)).toEqual({ login: "IronSantana", exp: 2_000 });
    expect(verifyToken(token, secret, 2_000)).toBeNull();
  });

  it("rejects tampered tokens, other secrets and garbage", () => {
    const token = signToken({ login: "IronSantana", exp: 2_000 }, secret);
    const forged = Buffer.from(JSON.stringify({ login: "intruder", exp: 2_000 })).toString("base64url");
    expect(verifyToken(`${forged}.${token.split(".")[1]}`, secret, 1_000)).toBeNull();
    expect(verifyToken(token, "t".repeat(32), 1_000)).toBeNull();
    expect(verifyToken("nope", secret)).toBeNull();
    expect(verifyToken(undefined, secret)).toBeNull();
  });

  it("refuses a short secret", () => {
    expect(() => signToken({ login: "a", exp: 1 }, "short")).toThrow(/32 characters/);
  });
});
