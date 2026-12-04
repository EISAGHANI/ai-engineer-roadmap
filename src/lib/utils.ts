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

/** Standard git add/commit/push snippet for one Build-a-Project stage. */
export function buildCommitCommand(commit: string): string {
  return [
    "git add -A",
    `git commit -m "${commit}"`,
    "# If you connected GitHub in Concept 11:",
    "git push",
  ].join("\n");
}
