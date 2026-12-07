"use client";

import * as React from "react";
import { create } from "zustand";
import type { AreaId } from "@/content/schema";
import { useAuth } from "./auth-client";
import type { ProjectStatus, UserBuildProject } from "./project-repo";

export type SaveResult = { ok: true } | { ok: false; error: "invalid_url" | "invalid_demo" | "unauthenticated" | "failed" };

interface MyProjectsState {
  /** Whose projects are loaded; null when signed out or not loaded yet. */
  userId: string | null;
  loaded: boolean;
  projects: Partial<Record<AreaId, UserBuildProject>>;
  load: (userId: string) => Promise<void>;
  clear: () => void;
  save: (area: AreaId, repoUrl: string, status: ProjectStatus, demoUrl?: string | null) => Promise<SaveResult>;
  remove: (area: AreaId) => Promise<boolean>;
}

export const useMyProjects = create<MyProjectsState>()((set, get) => ({
  userId: null,
  loaded: false,
  projects: {},
  load: async (userId) => {
    if (get().userId === userId && get().loaded) return;
    set({ userId, loaded: false, projects: {} });
    try {
      const res = await fetch("/api/build-projects", { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { projects: UserBuildProject[] };
      if (get().userId !== userId) return;
      set({ loaded: true, projects: Object.fromEntries(data.projects.map((p) => [p.area, p])) });
    } catch {
      if (get().userId === userId) set({ loaded: true });
    }
  },
  clear: () => set({ userId: null, loaded: false, projects: {} }),
  save: async (area, repoUrl, status, demoUrl) => {
    try {
      const res = await fetch("/api/build-projects", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ area, repoUrl, status, demoUrl: demoUrl ?? "" }),
      });
      if (res.status === 401) return { ok: false, error: "unauthenticated" };
      const data = (await res.json()) as { project?: UserBuildProject; error?: string };
      if (data.error === "INVALID_REPO_URL") return { ok: false, error: "invalid_url" };
      if (data.error === "INVALID_DEMO_URL") return { ok: false, error: "invalid_demo" };
      if (!res.ok || !data.project) return { ok: false, error: "failed" };
      set((s) => ({ projects: { ...s.projects, [area]: data.project } }));
      return { ok: true };
    } catch {
      return { ok: false, error: "failed" };
    }
  },
  remove: async (area) => {
    try {
      const res = await fetch(`/api/build-projects?area=${encodeURIComponent(area)}`, { method: "DELETE" });
      if (!res.ok) return false;
      set((s) => {
        const projects = { ...s.projects };
        delete projects[area];
        return { projects };
      });
      return true;
    } catch {
      return false;
    }
  },
}));

/** Keeps the store in step with the signed-in user and returns the auth state. */
export function useSyncMyProjects() {
  const user = useAuth((s) => s.user);
  const authLoading = useAuth((s) => s.loading);
  React.useEffect(() => {
    if (authLoading) return;
    if (user) void useMyProjects.getState().load(user.id);
    else useMyProjects.getState().clear();
  }, [user, authLoading]);
  return { user, authLoading };
}
