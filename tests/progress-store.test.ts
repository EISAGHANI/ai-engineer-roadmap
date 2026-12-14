import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fromProgressMap, migrateProgress, toProgressMap, useProgress } from "@/lib/progress";

const empty = { used: {}, prereqs: {}, pending: [] };
const T1 = "2026-12-01T10:00:00.000Z";

type Call = { method: string; body: unknown };

/** A fake /api/progress (and /api/learning) that records PATCHes and can be taken offline. */
function fakeServer(initial: { used?: Record<string, string>; prereqs?: Record<string, boolean> } = {}) {
  const state = { used: { ...(initial.used ?? {}) }, prereqs: { ...(initial.prereqs ?? {}) } };
  const calls: Call[] = [];
  let online = true;
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (!online) throw new TypeError("Failed to fetch");
    const method = init?.method ?? "GET";
    if (!String(url).startsWith("/api/progress")) return new Response(JSON.stringify({ ok: true, synced: true }));
    if (method === "GET") return new Response(JSON.stringify({ ...state, authenticated: true, synced: true }));
    const body = JSON.parse(init!.body as string);
    calls.push({ method, body });
    const { op } = body;
    if (op.kind === "clear") {
      state.used = {};
      state.prereqs = {};
    } else {
      const [kind, id] = [op.key.slice(0, op.key.indexOf(":")), op.key.slice(op.key.indexOf(":") + 1)];
      const target = kind === "concept" ? state.used : state.prereqs;
      if (op.kind === "set") (target as Record<string, unknown>)[id] = op.value;
      else delete (target as Record<string, unknown>)[id];
    }
    return new Response(JSON.stringify({ ok: true, synced: true }));
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    state,
    calls,
    goOffline: () => (online = false),
    goOnline: () => (online = true),
  };
}

beforeEach(() => useProgress.setState(empty));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("progress map helpers", () => {
  it("round-trip concepts and prerequisites through one key space", () => {
    const map = toProgressMap({ used: { "llm-01": T1 }, prereqs: { python: true, git: false } });
    expect(map).toEqual({ "concept:llm-01": T1, "prereq:python": true });
    expect(fromProgressMap(map)).toEqual({ used: { "llm-01": T1 }, prereqs: { python: true } });
  });

  it("migration from the old store keeps ticks and starts with an empty queue", () => {
    expect(migrateProgress({ used: { "llm-01": T1 }, prereqs: { python: true } }, 0)).toEqual({
      used: { "llm-01": T1 },
      prereqs: { python: true },
      pending: [],
    });
  });
});

describe("useProgress queues every change", () => {
  it("tick, untick, prerequisite, reset and import each record an op", () => {
    const p = useProgress.getState();
    p.setUsed("llm-01", true);
    p.setUsed("llm-01", false);
    p.togglePrereq("python");
    p.reset();
    p.importJson(JSON.stringify({ used: { "rag-02": T1 }, prereqs: { git: true } }));
    const ops = useProgress.getState().pending.map((o) => (o.kind === "clear" ? "clear" : `${o.kind} ${o.key}`));
    // A clear supersedes everything queued before it (reset, then the import's own clear).
    expect(ops).toEqual(["clear", "set concept:rag-02", "set prereq:git"]);
    expect(useProgress.getState().used).toEqual({ "rag-02": T1 });
  });
});

describe("offline ticks are not lost", () => {
  it("a tick made offline survives a reload and reaches the server when back online", async () => {
    const server = fakeServer({ used: { "llm-01": T1 } });
    await useProgress.getState().syncWithServer(); // signed in, nothing pending

    server.goOffline();
    useProgress.getState().setUsed("rag-05", true); // fails to send
    await useProgress.getState().flushPending();
    expect(useProgress.getState().pending).toHaveLength(1);
    expect(server.state.used["rag-05"]).toBeUndefined();

    // "Reload" while the server copy still lacks the tick: the old code replaced local with it.
    server.goOnline();
    await useProgress.getState().syncWithServer();

    expect(Object.keys(useProgress.getState().used).sort()).toEqual(["llm-01", "rag-05"]);
    expect(server.state.used["rag-05"]).toBeDefined();
    expect(useProgress.getState().pending).toEqual([]);
  });

  it("an untick made offline is not undone by the stale server copy", async () => {
    const server = fakeServer({ used: { "llm-01": T1, "llm-02": T1 } });
    await useProgress.getState().syncWithServer();
    server.goOffline();
    useProgress.getState().setUsed("llm-02", false);
    server.goOnline();
    await useProgress.getState().syncWithServer();
    expect(Object.keys(useProgress.getState().used)).toEqual(["llm-01"]);
    expect(Object.keys(server.state.used)).toEqual(["llm-01"]);
  });

  it("changes are sent in the order they were made", async () => {
    const server = fakeServer();
    await useProgress.getState().syncWithServer();
    server.goOffline();
    const p = useProgress.getState();
    p.setUsed("llm-01", true);
    p.setUsed("llm-01", false);
    p.setUsed("llm-01", true);
    server.goOnline();
    await useProgress.getState().syncWithServer();
    expect(server.calls.map((c) => (c.body as { op: { kind: string } }).op.kind)).toEqual(["set", "delete", "set"]);
    expect(server.state.used["llm-01"]).toBeDefined();
  });

  it("server wins for what this browser did not change", async () => {
    fakeServer({ used: { "llm-03": T1 } });
    useProgress.setState({ ...empty, used: { "llm-09": T1 } }); // stale local copy, nothing pending
    await useProgress.getState().syncWithServer();
    expect(Object.keys(useProgress.getState().used)).toEqual(["llm-03"]);
  });
});

describe("signed out", () => {
  it("keeps local ticks and does not send anything", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init?: RequestInit) =>
        new Response(JSON.stringify({ used: {}, prereqs: {}, authenticated: false, synced: false })),
    );
    vi.stubGlobal("fetch", fetchMock);
    useProgress.getState().setUsed("llm-01", true);
    await useProgress.getState().syncWithServer();
    expect(Object.keys(useProgress.getState().used)).toEqual(["llm-01"]);
    expect(fetchMock.mock.calls.every(([, init]) => !init?.method)).toBe(true);
  });

  it("adopting the account copy at sign-in drops changes queued while signed out", () => {
    useProgress.getState().reset(); // a signed-out reset must never wipe the account
    useProgress.getState().adoptServerCopy({ used: { "llm-01": T1 }, prereqs: {} });
    expect(useProgress.getState().pending).toEqual([]);
    expect(Object.keys(useProgress.getState().used)).toEqual(["llm-01"]);
  });

  it("clearLocal forgets ticks and unsent changes on sign-out", () => {
    useProgress.getState().setUsed("llm-01", true);
    useProgress.getState().clearLocal();
    expect(useProgress.getState()).toMatchObject(empty);
  });
});
