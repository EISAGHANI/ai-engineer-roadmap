import { AREA_IDS, type AreaId } from "@/content/schema";
import type { QuizRecord } from "./review";
import { MAX_ACTIVITY_DAYS } from "./weekly-goal";

export type Placement = { at: string; perArea: Partial<Record<AreaId, 0 | 1 | 2>> };
/** Values by key: "quiz:<conceptId>" → QuizRecord, "day:<YYYY-MM-DD>" → true, "placement" → Placement. */
export type LearningValue = QuizRecord | true | Placement;

export interface LearningData {
  quiz: Record<string, QuizRecord>;
  activity: string[];
  placement: Placement | null;
}

export const DAY = /^\d{4}-\d{2}-\d{2}$/;
const ISO = (v: unknown): v is string => typeof v === "string" && !Number.isNaN(Date.parse(v));
export const CONCEPT = /^[a-z-]+-\d{2}$/;

export function isQuizRecord(v: unknown): v is QuizRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  return (
    Number.isInteger(r.lastScore) &&
    Number.isInteger(r.total) &&
    (r.lastScore as number) >= 0 &&
    (r.lastScore as number) <= (r.total as number) &&
    (r.total as number) <= 50 &&
    ISO(r.lastAt) &&
    ISO(r.dueAt) &&
    (r.box === 1 || r.box === 2 || r.box === 3) &&
    (r.lastReviewQ === undefined || (typeof r.lastReviewQ === "string" && r.lastReviewQ.length <= 20))
  );
}

export function sanitizePlacement(v: unknown): Placement | null {
  if (!v || typeof v !== "object") return null;
  const p = v as { at?: unknown; perArea?: unknown };
  if (!ISO(p.at) || !p.perArea || typeof p.perArea !== "object") return null;
  const perArea: Placement["perArea"] = {};
  for (const [area, score] of Object.entries(p.perArea as Record<string, unknown>)) {
    if ((AREA_IDS as readonly string[]).includes(area) && (score === 0 || score === 1 || score === 2)) {
      perArea[area as AreaId] = score;
    }
  }
  return { at: p.at, perArea };
}

/** Keep only well-formed learning data from untrusted JSON (imports, server responses). */
export function sanitizeLearning(value: unknown): LearningData {
  const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const quiz: Record<string, QuizRecord> = {};
  if (v.quiz && typeof v.quiz === "object") {
    for (const [id, rec] of Object.entries(v.quiz as Record<string, unknown>)) {
      if (CONCEPT.test(id) && isQuizRecord(rec)) quiz[id] = rec;
    }
  }
  const days = Array.isArray(v.activity) ? v.activity.filter((d): d is string => typeof d === "string" && DAY.test(d)) : [];
  const activity = Array.from(new Set(days)).sort().slice(-MAX_ACTIVITY_DAYS);
  return { quiz, activity, placement: sanitizePlacement(v.placement) };
}

