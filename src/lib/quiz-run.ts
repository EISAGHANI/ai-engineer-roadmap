/**
 * Turns a finished topic check into the lines of a test run, so the result reads like
 * `pytest` output: one PASSED/FAILED line per question and a summary line.
 */

export interface QuizRunLine {
  index: number;
  /** Short snake_case test name made from the question, e.g. "test_q1_what_does_the_query". */
  name: string;
  passed: boolean;
}

export interface QuizRun {
  command: string;
  lines: QuizRunLine[];
  passed: number;
  failed: number;
  summary: string;
}

const STOP = new Set(["a", "an", "the", "is", "are", "of", "to", "in", "on", "for", "and", "or", "which", "what", "why", "how", "does", "do", "you", "your", "with", "this", "that", "it", "be", "when"]);

/** "What does the KV cache store?" -> "test_q2_kv_cache_store" (at most four words). */
export function testName(index: number, prompt: string): string {
  const words = prompt
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .slice(0, 4);
  return [`test_q${index + 1}`, ...words].join("_");
}

/** 74_000 -> "1m 14s"; 9_400 -> "9.4s". */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return "0.0s";
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function buildQuizRun(args: {
  path: string;
  prompts: string[];
  correct: boolean[];
  durationMs: number;
}): QuizRun {
  const lines = args.prompts.map((p, i) => ({ index: i, name: testName(i, p), passed: Boolean(args.correct[i]) }));
  const passed = lines.filter((l) => l.passed).length;
  const failed = lines.length - passed;
  const parts = [failed > 0 ? `${failed} failed` : "", passed > 0 ? `${passed} passed` : ""].filter(Boolean);
  return {
    command: `pytest ${args.path}`,
    lines,
    passed,
    failed,
    summary: `${parts.join(", ")} in ${formatDuration(args.durationMs)}`,
  };
}

/** Whole days from now until an ISO date, never below 0. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const ms = Date.parse(iso) - now.getTime();
  return Number.isFinite(ms) ? Math.max(0, Math.round(ms / 86_400_000)) : 0;
}
