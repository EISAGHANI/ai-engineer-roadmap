import type { AreaId } from "@/content/schema";
import type { UserBuildProject } from "./project-repo";

export const RESERVED_HANDLES = ["admin", "api", "review", "progress", "start", "projects", "portfolio", "about", "u", "me"];
const HANDLE = /^[a-z][a-z0-9-]{2,29}$/;

/** Public profile handle: 3-30 chars, lowercase letters, digits and dashes, starting with a letter. */
export function validateHandle(input: string): { ok: true; handle: string } | { ok: false } {
  const handle = input.trim().toLowerCase();
  if (!HANDLE.test(handle) || RESERVED_HANDLES.includes(handle)) return { ok: false };
  return { ok: true, handle };
}

/** What /u/<handle> shows. Never includes the email; `name` only when the learner opted in. */
export interface PublicProfile {
  handle: string;
  name: string | null;
  memberSince: string;
  projects: UserBuildProject[];
  usedPerArea: Partial<Record<AreaId, number>>;
}
