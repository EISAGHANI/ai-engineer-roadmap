import type { AreaId } from "@/content/schema";

export const PROJECT_STATUSES = ["in_progress", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

/** A learner's own copy of an area's Build a Project, linked to their GitHub repository. */
export interface UserBuildProject {
  area: AreaId;
  repoUrl: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  /** Last push to the repository on GitHub; null when unknown (private repo, API error). */
  lastPushAt?: string | null;
}

const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO = /^[A-Za-z0-9._-]{1,100}$/;

/**
 * Turn what a learner pastes ("github.com/me/repo", "https://github.com/me/repo.git",
 * "https://github.com/me/repo/tree/main") into "https://github.com/me/repo".
 * Returns null for anything that is not a GitHub repository URL.
 */
export function normalizeGithubRepoUrl(input: string): string | null {
  let value = input.trim();
  if (!value || value.length > 300) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") return null;
  if (url.username || url.password || url.port) return null;
  const [owner, rawRepo] = url.pathname.split("/").filter(Boolean);
  if (!owner || !rawRepo) return null;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (!OWNER.test(owner) || !REPO.test(repo) || repo === "." || repo === "..") return null;
  return `https://github.com/${owner}/${repo}`;
}

/** "owner/repo" for a GitHub repository URL, or null. */
export function repoFullName(url: string): string | null {
  return normalizeGithubRepoUrl(url)?.replace("https://github.com/", "") ?? null;
}
