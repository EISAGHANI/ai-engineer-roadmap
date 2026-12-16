import { describe, expect, it } from "vitest";
import { PASSWORD_MIN_LENGTH } from "@/lib/password";
import { contentSecurityPolicy, securityHeaders } from "@/lib/security-headers";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d === name || d.startsWith(`${name} `));

describe("contentSecurityPolicy (production)", () => {
  const csp = contentSecurityPolicy(false);

  it("only loads scripts, styles, fonts and data from this origin", () => {
    expect(directive(csp, "default-src")).toBe("default-src 'self'");
    expect(directive(csp, "script-src")).toBe("script-src 'self' 'unsafe-inline'");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self'");
    expect(directive(csp, "font-src")).toBe("font-src 'self' data:");
  });

  it("never allows eval, plugins, framing or foreign form targets", () => {
    expect(csp).not.toContain("unsafe-eval");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(directive(csp, "form-action")).toBe("form-action 'self'");
    expect(directive(csp, "base-uri")).toBe("base-uri 'self'");
    expect(directive(csp, "upgrade-insecure-requests")).toBeDefined();
  });

  it("allows the GitHub image hosts used by next/image", () => {
    expect(directive(csp, "img-src")).toContain("https://avatars.githubusercontent.com");
    expect(directive(csp, "img-src")).toContain("https://opengraph.githubassets.com");
  });
});

describe("contentSecurityPolicy (development)", () => {
  it("adds only what hot reload needs, and does not upgrade localhost to HTTPS", () => {
    const csp = contentSecurityPolicy(true);
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(directive(csp, "connect-src")).toContain("ws:");
    expect(directive(csp, "upgrade-insecure-requests")).toBeUndefined();
  });
});

describe("securityHeaders", () => {
  const keys = (dev: boolean) => securityHeaders(dev).map((h) => h.key);

  it("sends the full set in production", () => {
    expect(keys(false)).toEqual(
      expect.arrayContaining([
        "Content-Security-Policy",
        "Strict-Transport-Security",
        "X-Content-Type-Options",
        "X-Frame-Options",
        "Referrer-Policy",
        "Permissions-Policy",
        "Cross-Origin-Opener-Policy",
      ]),
    );
  });

  it("skips HSTS in development", () => {
    expect(keys(true)).not.toContain("Strict-Transport-Security");
  });
});

describe("password policy", () => {
  it("requires at least 10 characters for new accounts", () => {
    expect(PASSWORD_MIN_LENGTH).toBe(10);
  });
});
