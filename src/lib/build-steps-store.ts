"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

export type BuildStepGroup = "setup" | "impl" | "test" | "commit";

export interface BuildStepsState {
  /** "<conceptId>:<group>:<index>" -> true when checked */
  done: Record<string, boolean>;
  toggleStep: (key: string) => void;
  resetConcept: (conceptIdOrPrefix: string) => void;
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

export const useBuildSteps = create<BuildStepsState>()(
  persist(
    (set) => ({
      done: {},
      toggleStep: (key) =>
        set((s) => {
          const done = { ...s.done };
          if (done[key]) delete done[key];
          else done[key] = true;
          return { done };
        }),
      resetConcept: (conceptIdOrPrefix) =>
        set((s) => {
          const prefix = conceptIdOrPrefix.endsWith(":")
            ? conceptIdOrPrefix
            : `${conceptIdOrPrefix}:`;
          const done: Record<string, boolean> = {};
          for (const [k, v] of Object.entries(s.done)) {
            if (!k.startsWith(prefix)) done[k] = v;
          }
          return { done };
        }),
    }),
    {
      name: "aier-build-steps-v1",
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ done: s.done }),
      // Rehydrated after mount in ConceptBuildProject so SSR and first client render match.
      skipHydration: true,
    },
  ),
);
