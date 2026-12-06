/** Spaced review (Leitner boxes): a concept comes back after 1, 7, then 30 days; a miss sends it back to 1 day. */

export type Box = 1 | 2 | 3;

export interface QuizRecord {
  /** Last topic-quiz score; review answers do not change it. */
  lastScore: number;
  total: number;
  lastAt: string;
  box: Box;
  dueAt: string;
  /** "<set>:<index>" of the last review question, so the next one differs. */
  lastReviewQ?: string;
}

export const INTERVAL_DAYS: Record<Box, number> = { 1: 1, 2: 7, 3: 30 };
const DAY_MS = 86_400_000;

function schedule(box: Box, now: Date): { box: Box; dueAt: string } {
  return { box, dueAt: new Date(now.getTime() + INTERVAL_DAYS[box] * DAY_MS).toISOString() };
}

const up = (box: Box): Box => (box === 1 ? 2 : 3);

export function applyQuizResult(rec: QuizRecord | undefined, score: number, total: number, now: Date): QuizRecord {
  const perfect = score === total;
  const base = { lastScore: score, total, lastAt: now.toISOString() };
  if (!rec) return { ...base, ...schedule(perfect ? 2 : 1, now) };
  // Retaking before the concept is due updates the score but never shortens the wait.
  if (new Date(rec.dueAt).getTime() > now.getTime()) return { ...rec, ...base };
  return { ...rec, ...base, ...schedule(perfect ? up(rec.box) : 1, now) };
}

export function applyReviewAnswer(rec: QuizRecord, correct: boolean, questionKey: string, now: Date): QuizRecord {
  return { ...rec, ...schedule(correct ? up(rec.box) : 1, now), lastReviewQ: questionKey };
}

export function dueConcepts(quiz: Record<string, QuizRecord>, now: Date, limit = 10): string[] {
  return Object.entries(quiz)
    .filter(([, r]) => new Date(r.dueAt).getTime() <= now.getTime())
    .sort(([, a], [, b]) => a.dueAt.localeCompare(b.dueAt))
    .slice(0, limit)
    .map(([id]) => id);
}

export function nextDueAt(quiz: Record<string, QuizRecord>): string | null {
  const dates = Object.values(quiz).map((r) => r.dueAt).sort();
  return dates[0] ?? null;
}
