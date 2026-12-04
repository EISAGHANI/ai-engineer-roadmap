"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { applyOps, enqueue, flush, newOpId, type PendingOp } from "./pending-sync";

export type BuildStepGroup = "setup" | "impl" | "test" | "commit";

export interface BuildStepsState {
  /** "<conceptId>:<group>:<index>" -> true when checked */
  done: Record<string, boolean>;
  toggleStep: (key: string) => void;
  resetConcept: (conceptIdOrPrefix: string) => void;
  /** Clear every checked step (used by "Reset all progress"). */
  resetAll: () => void;
  /** Replace all checked steps with the valid entries of untrusted data (used by progress import). */
  replaceAll: (done: unknown) => void;
  /** Changes not yet confirmed by the server (see pending-sync.ts). */
  pending: PendingOp<true>[];
  /** Load the account copy and re-apply unsent changes; no-op when signed out. */
  syncWithServer: () => Promise<void>;
  /** Send unsent changes; no-op when signed out. */
  flushPending: () => Promise<void>;
}

/** Keep only well-formed entries ("<conceptId>:<group>:<index>" -> true) from untrusted JSON. */
export function sanitizeBuildSteps(value: unknown): Record<string, boolean> {
  const done: Record<string, boolean> = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return done;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === true && /^[a-z0-9-]+:(setup|impl|test|commit):\d+$/.test(k)) done[k] = true;
  }
  return done;
}

/** Build a stable persistence key for one Build-a-Project checklist item. */
export function stepKey(conceptId: string, group: BuildStepGroup, index: number): string {
  return `${conceptId}:${group}:${index}`;
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined" || !window.localStorage) return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or restricted-context errors.
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined" || !window.localStorage) return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors.
    }
  },
};

const API = "/api/build-steps";
let signedIn = false;
let flushing = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleFlush() {
  if (!signedIn) return;
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => void useBuildSteps.getState().flushPending(), 300);
}

async function sendOp(op: PendingOp<true>): Promise<boolean> {
  try {
    const res = await fetch(API, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ op }),
    });
    // A change the server rejects as invalid would block the queue forever: drop it.
    if (res.status === 400) return true;
    if (!res.ok) return false;
    const data = (await res.json()) as { synced?: boolean };
    if (!data.synced) signedIn = false;
    return Boolean(data.synced);
  } catch {
    return false;
  }
}

export const useBuildSteps = create<BuildStepsState>()(
  persist(
    (set, get) => {
      const push = (...ops: PendingOp<true>[]) => {
        set((s) => ({ pending: ops.reduce((q, op) => enqueue(q, op), s.pending) }));
        scheduleFlush();
      };
      return {
        done: {},
        pending: [],
        toggleStep: (key) => {
          const wasDone = Boolean(get().done[key]);
          set((s) => {
            const done = { ...s.done };
            if (wasDone) delete done[key];
            else done[key] = true;
            return { done };
          });
          push(wasDone ? { id: newOpId(), kind: "delete", key } : { id: newOpId(), kind: "set", key, value: true });
        },
        resetConcept: (conceptIdOrPrefix) => {
          const prefix = conceptIdOrPrefix.endsWith(":") ? conceptIdOrPrefix : `${conceptIdOrPrefix}:`;
          const removed = Object.keys(get().done).filter((k) => k.startsWith(prefix));
          set((s) => {
            const done: Record<string, boolean> = {};
            for (const [k, v] of Object.entries(s.done)) {
              if (!k.startsWith(prefix)) done[k] = v;
            }
            return { done };
          });
          push(...removed.map((key): PendingOp<true> => ({ id: newOpId(), kind: "delete", key })));
        },
        resetAll: () => {
          set({ done: {} });
          push({ id: newOpId(), kind: "clear" });
        },
        replaceAll: (value) => {
          const done = sanitizeBuildSteps(value);
          set({ done });
          push(
            { id: newOpId(), kind: "clear" },
            ...Object.keys(done).map((key): PendingOp<true> => ({ id: newOpId(), kind: "set", key, value: true })),
          );
        },
        syncWithServer: async () => {
          try {
            const res = await fetch(API, { cache: "no-store" });
            if (!res.ok) return;
            const data = (await res.json()) as { keys?: string[]; synced?: boolean };
            signedIn = Boolean(data.synced);
            if (!signedIn) return;
            const server = Object.fromEntries((data.keys ?? []).map((k) => [k, true as const]));
            set((s) => ({ done: applyOps<true>(server, s.pending) }));
            await get().flushPending();
          } catch {
            // Offline: keep local state; pending changes are sent next time.
          }
        },
        flushPending: async () => {
          if (!signedIn || flushing || get().pending.length === 0) return;
          flushing = true;
          try {
            const confirmed = new Set(await flush(get().pending, sendOp));
            set((s) => ({ pending: s.pending.filter((op) => !confirmed.has(op.id)) }));
          } finally {
            flushing = false;
          }
        },
      };
    },
    {
      name: "aier-build-steps-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ done: s.done, pending: s.pending }),
      // Rehydrated after mount (SettingsEffect, ConceptBuildProject) so SSR and first client render match.
      skipHydration: true,
    },
  ),
);
