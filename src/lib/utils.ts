import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function pad2(n: number) {
  return n.toString().padStart(2, "0");
}

/** CSS variable for an area hue, e.g. areaVar("llm") -> "var(--area-llm)" */
export function areaVar(areaId: string) {
  return `var(--area-${areaId})`;
}

export function formatDate(iso: string, locale: "en" | "de" = "en") {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(locale === "de" ? "de-DE" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** "today", "yesterday", "3 days ago" (whole days, rounded down). */
export function relativeDays(iso: string, locale: "en" | "de", now: Date = new Date()): string {
  const days = Math.floor((now.getTime() - new Date(iso).getTime()) / 86_400_000);
  return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-Math.max(0, days), "day");
}

/** Standard git add/commit/push snippet for one Build-a-Project stage. */
export function buildCommitCommand(commit: string): string {
  return [
    "git add -A",
    `git commit -m "${commit}"`,
    "# If you connected GitHub in Concept 11:",
    "git push",
  ].join("\n");
}
