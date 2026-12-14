"use client";

import { create, type StoreApi, type UseBoundStore } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";
import { useLearning } from "./learning-store";
import { createOpSender } from "./op-sender";
import { applyOps, enqueue, newOpId, type PendingOp } from "./pending-sync";

/**
 * Concept ticks and prerequisites, kept in localStorage and synced to the account through the
 * same pending-op queue as the learning and build-step stores (see pending-sync.ts): every change
 * is recorded as an op, sent in order, and kept until the server confirms it. On load the server
 * copy is taken and unconfirmed local changes are replayed on top, so a tick made offline (or
 * while a request failed) is never overwritten, and a stale browser cannot undo changes made
 * elsewhere.
 *
 * Ops share one key space: "concept:<id>" -> ISO date when it was used, "prereq:<id>" -> true.
 */
export type ProgressValue = string | true;

export interface ProgressSnapshot {
  used: Record<string, string>;
  prereqs: Record<string, boolean>;
}

export interface ProgressState extends ProgressSnapshot {
  /** Changes not yet confirmed by the server. */
  pending: PendingOp<ProgressValue>[];
  toggleUsed: (conceptId: string) => void;
  setUsed: (conceptId: string, value: boolean) => void;
  togglePrereq: (id: string) => void;
  reset: () => void;
  exportJson: () => string;
  importJson: (json: string) => { ok: boolean; count: number };
  /** Load the account copy and replay unsent changes on top; no-op when signed out or offline. */
  syncWithServer: () => Promise<void>;
  /** Send unsent changes; no-op when signed out. */
  flushPending: () => Promise<void>;
  /**
   * Take the account copy returned by sign-in or sign-up. The server has already merged this
   * browser's ticks into it, so changes queued while signed out are dropped: a reset made while
   * signed out must never wipe the account.
   */
  adoptServerCopy: (snapshot: ProgressSnapshot) => void;
  /** Forget this browser's copy on sign-out (the account keeps its data). */
  clearLocal: () => void;
}

const API = "/api/progress";

export function toProgressMap(s: ProgressSnapshot): Record<string, ProgressValue> {
  const map: Record<string, ProgressValue> = {};
  for (const [id, at] of Object.entries(s.used)) map[`concept:${id}`] = at;
  for (const [id, done] of Object.entries(s.prereqs)) if (done) map[`prereq:${id}`] = true;
  return map;
}

export function fromProgressMap(map: Record<string, ProgressValue>): ProgressSnapshot {
  const out: ProgressSnapshot = { used: {}, prereqs: {} };
  for (const [key, value] of Object.entries(map)) {
    if (key.startsWith("concept:") && typeof value === "string") out.used[key.slice(8)] = value;
    else if (key.startsWith("prereq:")) out.prereqs[key.slice(7)] = true;
  }
  return out;
}

/** Keep only well-formed entries from untrusted data (import, server response, old storage). */
export function sanitizeProgress(value: unknown): ProgressSnapshot {
  const data = (value && typeof value === "object" ? value : {}) as { used?: unknown; prereqs?: unknown };
  const used: Record<string, string> = {};
  if (data.used && typeof data.used === "object") {
    for (const [k, v] of Object.entries(data.used as Record<string, unknown>)) {
      if (typeof v === "string") used[k] = v;
    }
  }
  const prereqs: Record<string, boolean> = {};
  if (data.prereqs && typeof data.prereqs === "object") {
    for (const [k, v] of Object.entries(data.prereqs as Record<string, unknown>)) {
      if (v) prereqs[k] = true;
    }
  }
  return { used, prereqs };
}

/**
 * Storage from before the op queue (version 0) has no pending list. Its ticks match the server
 * as of the last load (the old code replaced local with the server copy), so start with an empty
 * queue: the server stays the source of truth and nothing unticked elsewhere comes back.
 */
export function migrateProgress(persisted: unknown, version: number): ProgressSnapshot & { pending: PendingOp<ProgressValue>[] } {
  const state = (persisted ?? {}) as { pending?: unknown };
  const pending = version >= 1 && Array.isArray(state.pending) ? (state.pending as PendingOp<ProgressValue>[]) : [];
  return { ...sanitizeProgress(persisted), pending };
}

const sender: ReturnType<typeof createOpSender<ProgressValue>> = createOpSender<ProgressValue>(
  API,
  (): PendingOp<ProgressValue>[] => useProgress.getState().pending,
  (ids: Set<string>): void =>
    useProgress.setState((s: ProgressState) => ({ pending: s.pending.filter((op) => !ids.has(op.id)) })),
);

const setOp = (key: string, value: ProgressValue): PendingOp<ProgressValue> => ({ id: newOpId(), kind: "set", key, value });
const deleteOp = (key: string): PendingOp<ProgressValue> => ({ id: newOpId(), kind: "delete", key });
const clearOp = (): PendingOp<ProgressValue> => ({ id: newOpId(), kind: "clear" });

export const useProgress: UseBoundStore<StoreApi<ProgressState>> & {
  persist: { hasHydrated: () => boolean; rehydrate: () => Promise<void> | void };
} = create<ProgressState>()(
  persist(
    (set, get) => {
      const push = (...ops: PendingOp<ProgressValue>[]) => {
        set((s) => ({ pending: ops.reduce((q, op) => enqueue(q, op), s.pending) }));
        sender.schedule();
      };
      return {
        used: {},
        prereqs: {},
        pending: [],
        toggleUsed: (id) => get().setUsed(id, !get().used[id]),
        setUsed: (id, value) => {
          if (value) {
            const usedAt = new Date().toISOString();
            set((s) => ({ used: { ...s.used, [id]: usedAt } }));
            push(setOp(`concept:${id}`, usedAt));
            useLearning.getState().recordActivity();
          } else {
            set((s) => {
              const used = { ...s.used };
              delete used[id];
              return { used };
            });
            push(deleteOp(`concept:${id}`));
          }
        },
        togglePrereq: (id) => {
          const nextValue = !get().prereqs[id];
          set((s) => {
            const prereqs = { ...s.prereqs };
            if (nextValue) prereqs[id] = true;
            else delete prereqs[id];
            return { prereqs };
          });
          push(nextValue ? setOp(`prereq:${id}`, true) : deleteOp(`prereq:${id}`));
          if (nextValue) useLearning.getState().recordActivity();
        },
        reset: () => {
          set({ used: {}, prereqs: {} });
          push(clearOp());
        },
        exportJson: () =>
          JSON.stringify(
            { version: 1, exportedAt: new Date().toISOString(), used: get().used, prereqs: get().prereqs },
            null,
            2,
          ),
        importJson: (json) => {
          try {
            const data = sanitizeProgress(JSON.parse(json));
            set(data);
            push(clearOp(), ...Object.entries(toProgressMap(data)).map(([key, v]) => setOp(key, v)));
            return { ok: true, count: Object.keys(data.used).length };
          } catch {
            return { ok: false, count: 0 };
          }
        },
        syncWithServer: async () => {
          try {
            const res = await fetch(API, { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as { synced?: boolean };
            sender.setSignedIn(Boolean(data.synced));
            if (!data.synced) return;
            const server = toProgressMap(sanitizeProgress(data));
            set((s) => fromProgressMap(applyOps(server, s.pending)));
            await sender.flushPending();
          } catch {
            // Offline: keep local state; pending changes are sent next time.
          }
        },
        flushPending: () => sender.flushPending(),
        adoptServerCopy: (snapshot) => {
          sender.setSignedIn(true);
          set({ ...sanitizeProgress(snapshot), pending: [] });
        },
        clearLocal: () => {
          sender.setSignedIn(false);
          set({ used: {}, prereqs: {}, pending: [] });
        },
      };
    },
    {
      name: "roadmap-progress",
      partialize: (s) => ({ used: s.used, prereqs: s.prereqs, pending: s.pending }),
      version: 1,
      migrate: (persisted, version) => migrateProgress(persisted, version) as unknown as ProgressState,
      // Rehydrated after mount by <SettingsEffect /> so server and first client render match.
      skipHydration: true,
    },
  ),
);

/** Kept for callers: load the account copy of progress and send unsent changes. */
export function syncProgressWithServer(): Promise<void> {
  return useProgress.getState().syncWithServer();
}

export { countUsed } from "./progress-utils";

/**
 * Persisted stores are empty on the server and during the first client render.
 * Use this to avoid hydration mismatches when rendering progress-dependent UI.
 */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
