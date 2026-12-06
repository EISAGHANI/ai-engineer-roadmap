"use client";

import { create, type StoreApi, type UseBoundStore } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { useLearning } from "./learning-store";
import { createOpSender } from "./op-sender";
import { applyOps, enqueue, newOpId, type PendingOp } from "./pending-sync";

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
  /** Forget this browser's copy on sign-out (the account keeps its data). */
  clearLocal: () => void;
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

/**
 * Data saved before checkmarks synced had only `done` (version 0). Queue every tick as a pending
 * change so the first sync adds them to the account instead of replacing them with an empty server copy.
 */
export function migrateBuildSteps(persisted: unknown, version: number): { done: Record<string, boolean>; pending: PendingOp<true>[] } {
  const state = (persisted ?? {}) as { done?: unknown; pending?: PendingOp<true>[] };
  const done = sanitizeBuildSteps(state.done);
  if (version >= 1) return { done, pending: Array.isArray(state.pending) ? state.pending : [] };
  return {
    done,
    pending: Object.keys(done).map((key): PendingOp<true> => ({ id: newOpId(), kind: "set", key, value: true })),
  };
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
const sender: ReturnType<typeof createOpSender<true>> = createOpSender<true>(
  API,
  (): PendingOp<true>[] => useBuildSteps.getState().pending,
  (ids: Set<string>): void =>
    useBuildSteps.setState((s: BuildStepsState) => ({ pending: s.pending.filter((op) => !ids.has(op.id)) })),
);

export const useBuildSteps: UseBoundStore<StoreApi<BuildStepsState>> & {
  persist: { hasHydrated: () => boolean; rehydrate: () => Promise<void> | void };
} = create<BuildStepsState>()(
  persist(
    (set, get) => {
      const push = (...ops: PendingOp<true>[]) => {
        set((s) => ({ pending: ops.reduce((q, op) => enqueue(q, op), s.pending) }));
        sender.schedule();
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
          if (!wasDone) useLearning.getState().recordActivity();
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
            sender.setSignedIn(Boolean(data.synced));
            if (!data.synced) return;
            const server = Object.fromEntries((data.keys ?? []).map((k) => [k, true as const]));
            set((s) => ({ done: applyOps<true>(server, s.pending) }));
            await get().flushPending();
          } catch {
            // Offline: keep local state; pending changes are sent next time.
          }
        },
        flushPending: () => sender.flushPending(),
        clearLocal: () => {
          sender.setSignedIn(false);
          set({ done: {}, pending: [] });
        },
      };
    },
    {
      name: "aier-build-steps-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ done: s.done, pending: s.pending }),
      version: 1,
      migrate: (persisted, version) => migrateBuildSteps(persisted, version) as unknown as BuildStepsState,
      // Rehydrated after mount (SettingsEffect, ConceptBuildProject) so SSR and first client render match.
      skipHydration: true,
    },
  ),
);
