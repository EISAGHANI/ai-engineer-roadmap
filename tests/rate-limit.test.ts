import { describe, expect, it } from "vitest";
import { clientIp, evaluateWindow, rateLimitKey, tooManyAttemptsMessage } from "@/lib/rate-limit";

const rule = { limit: 5, windowSeconds: 900 };

describe("evaluateWindow", () => {
  const start = new Date("2026-12-14T10:00:00Z");

  it("allows hits up to and including the limit", () => {
    expect(evaluateWindow(1, start, start, rule)).toEqual({ ok: true, retryAfter: 0 });
    expect(evaluateWindow(5, start, start, rule)).toEqual({ ok: true, retryAfter: 0 });
  });

  it("blocks past the limit until the window ends", () => {
    const now = new Date("2026-12-14T10:05:00Z");
    expect(evaluateWindow(6, start, now, rule)).toEqual({ ok: false, retryAfter: 600 });
  });

  it("never reports a retry time below one second", () => {
    const now = new Date("2026-12-14T10:15:00Z");
    expect(evaluateWindow(6, start, now, rule).retryAfter).toBe(1);
  });
});

describe("clientIp", () => {
  it("uses the first x-forwarded-for entry", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });

  it("falls back to x-real-ip, then a shared bucket", () => {
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("rateLimitKey", () => {
  it("hashes the value so no raw email or IP is stored", () => {
    const key = rateLimitKey("login-fail", "Ada@Example.com");
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("example");
  });

  it("ignores case and surrounding spaces, and separates scopes", () => {
    expect(rateLimitKey("login-fail", " ada@example.com ")).toBe(rateLimitKey("login-fail", "ADA@example.com"));
    expect(rateLimitKey("login-ip", "1.2.3.4")).not.toBe(rateLimitKey("register-ip", "1.2.3.4"));
  });
});

describe("tooManyAttemptsMessage", () => {
  it("rounds up to whole minutes", () => {
    expect(tooManyAttemptsMessage(30)).toBe("Too many attempts. Try again in 1 minute.");
    expect(tooManyAttemptsMessage(601)).toBe("Too many attempts. Try again in 11 minutes.");
  });
});
