import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Route-level checks with the database and session layer mocked:
 * - /api/progress only ever acts for the signed-in user (no ?profile= fallback);
 * - login and register are rate limited.
 */

const db = vi.hoisted(() => ({
  getProgressFromDb: vi.fn(async () => ({ used: {}, prereqs: {} })),
  setConceptUsedInDb: vi.fn(async () => {}),
  setPrereqInDb: vi.fn(async () => {}),
  replaceProgressInDb: vi.fn(async () => {}),
  clearProgressInDb: vi.fn(async () => {}),
  mergeProgressInDb: vi.fn(async () => {}),
}));

const auth = vi.hoisted(() => ({
  getSessionUser: vi.fn(),
  authenticateUser: vi.fn(),
  createUserAccount: vi.fn(),
  createSession: vi.fn(async () => ({ token: "t", expiresAt: new Date(Date.now() + 60_000) })),
  attachSessionCookie: vi.fn(),
}));

const limits = vi.hoisted(() => ({ consume: vi.fn(), peek: vi.fn(), reset: vi.fn(async () => {}) }));

vi.mock("@/lib/db", () => db);
vi.mock("@/lib/auth", () => auth);
vi.mock("@/lib/rate-limit", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/rate-limit")>();
  return { ...real, ...limits };
});

const progress = await import("@/app/api/progress/route");
const login = await import("@/app/api/auth/login/route");
const register = await import("@/app/api/auth/register/route");

const ALLOWED = { ok: true, retryAfter: 0 };
const user = { id: "usr_abc", email: "ada@example.com", name: "Ada", createdAt: "", handle: null, profilePublic: false, profileShowName: false };

function req(url: string, method = "GET", body?: unknown) {
  return new NextRequest(`http://localhost${url}`, {
    method,
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  limits.consume.mockResolvedValue(ALLOWED);
  limits.peek.mockResolvedValue(ALLOWED);
});

describe("/api/progress without a session", () => {
  beforeEach(() => auth.getSessionUser.mockResolvedValue(null));

  it("ignores ?profile= when reading", async () => {
    const res = await progress.GET(req("/api/progress?profile=usr_abc"));
    expect(await res.json()).toMatchObject({ synced: false, authenticated: false, used: {} });
    expect(db.getProgressFromDb).not.toHaveBeenCalled();
  });

  it("ignores ?profile= when writing, replacing or deleting", async () => {
    await progress.PATCH(req("/api/progress?profile=usr_abc", "PATCH", { type: "concept", id: "llm-01", value: true }));
    await progress.PUT(req("/api/progress?profile=usr_abc", "PUT", { used: {}, prereqs: {} }));
    const res = await progress.DELETE(req("/api/progress?profile=usr_abc", "DELETE"));
    expect(await res.json()).toMatchObject({ ok: false, synced: false });
    expect(db.setConceptUsedInDb).not.toHaveBeenCalled();
    expect(db.replaceProgressInDb).not.toHaveBeenCalled();
    expect(db.clearProgressInDb).not.toHaveBeenCalled();
  });
});

describe("/api/progress with a session", () => {
  it("acts on the session user, never the query parameter", async () => {
    auth.getSessionUser.mockResolvedValue(user);
    await progress.DELETE(req("/api/progress?profile=someone_else", "DELETE"));
    expect(db.clearProgressInDb).toHaveBeenCalledWith("usr_abc");
  });
});

describe("/api/auth/login rate limits", () => {
  const body = { email: "ada@example.com", password: "wrong-password" };

  it("returns 429 with Retry-After when the IP is over its limit, before checking the password", async () => {
    limits.consume.mockResolvedValueOnce({ ok: false, retryAfter: 120 });
    const res = await login.POST(req("/api/auth/login", "POST", body));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("120");
    expect(auth.authenticateUser).not.toHaveBeenCalled();
  });

  it("returns 429 when the email has too many recent failures, before checking the password", async () => {
    limits.peek.mockResolvedValueOnce({ ok: false, retryAfter: 300 });
    const res = await login.POST(req("/api/auth/login", "POST", body));
    expect(res.status).toBe(429);
    expect(auth.authenticateUser).not.toHaveBeenCalled();
  });

  it("counts a failed sign-in against the email", async () => {
    auth.authenticateUser.mockResolvedValue(null);
    const res = await login.POST(req("/api/auth/login", "POST", body));
    expect(res.status).toBe(401);
    expect(limits.consume).toHaveBeenCalledTimes(2); // IP hit + email failure
    expect(limits.reset).not.toHaveBeenCalled();
  });

  it("clears the email's failures after a successful sign-in", async () => {
    auth.authenticateUser.mockResolvedValue(user);
    const res = await login.POST(req("/api/auth/login", "POST", body));
    expect(res.status).toBe(200);
    expect(limits.consume).toHaveBeenCalledTimes(1); // IP hit only
    expect(limits.reset).toHaveBeenCalledTimes(1);
  });
});

describe("/api/auth/register rate limit", () => {
  it("returns 429 when the IP has made too many accounts", async () => {
    limits.consume.mockResolvedValueOnce({ ok: false, retryAfter: 1800 });
    const res = await register.POST(req("/api/auth/register", "POST", { name: "Ada", email: "a@b.co", password: "long-enough" }));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("1800");
    expect(auth.createUserAccount).not.toHaveBeenCalled();
  });
});

describe("password minimum", () => {
  it("rejects a 9-character password at sign-up", async () => {
    const res = await register.POST(req("/api/auth/register", "POST", { name: "Ada", email: "a@b.co", password: "123456789" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Password must be at least 10 characters");
    expect(auth.createUserAccount).not.toHaveBeenCalled();
  });

  it("accepts a 10-character password at sign-up", async () => {
    auth.createUserAccount.mockResolvedValue(user);
    const res = await register.POST(req("/api/auth/register", "POST", { name: "Ada", email: "a@b.co", password: "1234567890" }));
    expect(res.status).toBe(200);
  });

  it("still lets accounts with older, shorter passwords sign in", async () => {
    auth.authenticateUser.mockResolvedValue(user);
    const res = await login.POST(req("/api/auth/login", "POST", { email: "ada@example.com", password: "abc123" }));
    expect(res.status).toBe(200);
    expect(auth.authenticateUser).toHaveBeenCalledWith({ email: "ada@example.com", password: "abc123" });
  });
});

describe("/api/progress op format", () => {
  const T = "2026-12-01T10:00:00.000Z";
  const patch = (op: unknown) => progress.PATCH(req("/api/progress", "PATCH", { op }));
  beforeEach(() => auth.getSessionUser.mockResolvedValue(user));

  it("applies concept and prerequisite ops for the session user", async () => {
    expect((await patch({ id: "1", kind: "set", key: "concept:llm-01", value: T })).status).toBe(200);
    expect(db.setConceptUsedInDb).toHaveBeenCalledWith("usr_abc", "llm-01", true, T);
    await patch({ id: "2", kind: "delete", key: "concept:llm-01" });
    expect(db.setConceptUsedInDb).toHaveBeenLastCalledWith("usr_abc", "llm-01", false, undefined);
    await patch({ id: "3", kind: "set", key: "prereq:llm-call", value: true });
    expect(db.setPrereqInDb).toHaveBeenCalledWith("usr_abc", "llm-call", true);
    await patch({ id: "4", kind: "clear" });
    expect(db.clearProgressInDb).toHaveBeenCalledWith("usr_abc");
  });

  it("rejects unknown keys and values of the wrong kind with 400", async () => {
    for (const op of [
      { id: "1", kind: "set", key: "quiz:llm-01", value: T },
      { id: "2", kind: "set", key: "concept:llm-01", value: true },
      { id: "3", kind: "set", key: "prereq:python", value: T },
      { id: "4", kind: "set", key: "concept:llm-01", value: "yesterday" },
    ]) {
      expect((await patch(op)).status).toBe(400);
    }
    expect(db.setConceptUsedInDb).not.toHaveBeenCalled();
    expect(db.setPrereqInDb).not.toHaveBeenCalled();
  });

  it("still accepts the older one-change format from tabs opened before the update", async () => {
    const res = await progress.PATCH(req("/api/progress", "PATCH", { type: "concept", id: "llm-02", value: true, usedAt: T }));
    expect(res.status).toBe(200);
    expect(db.setConceptUsedInDb).toHaveBeenCalledWith("usr_abc", "llm-02", true, T);
  });

  it("tells a signed-out client it is not synced, so it keeps the change queued", async () => {
    auth.getSessionUser.mockResolvedValue(null);
    const res = await patch({ id: "1", kind: "set", key: "concept:llm-01", value: T });
    expect(await res.json()).toMatchObject({ synced: false });
    expect(db.setConceptUsedInDb).not.toHaveBeenCalled();
  });
});
