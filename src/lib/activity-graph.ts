/**
 * Data for the contribution-style activity graph on the Progress page: one cell per day,
 * weeks as columns (Monday on top), like a GitHub contribution graph.
 *
 * A day counts as active when it is in the learning activity list. Its strength comes
 * from how much happened that day: concepts ticked plus topic checks taken.
 */
import { localDay, weekStart } from "./weekly-goal";

export type Level = 0 | 1 | 2 | 3 | 4;

export interface ActivityCell {
  day: string;
  /** Things done that day (ticks and quizzes); at least 1 on an active day. */
  count: number;
  level: Level;
  /** After today: drawn empty, not counted. */
  future: boolean;
}

const pad = (n: number) => String(n).padStart(2, "0");

function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function shift(day: string, n: number): string {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function levelFor(count: number): Level {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count <= 3) return 2;
  if (count <= 5) return 3;
  return 4;
}

/** Events per local day from ISO timestamps (concept ticks, quiz results). Invalid dates are skipped. */
export function countByDay(timestamps: string[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const iso of timestamps) {
    const t = Date.parse(iso);
    if (Number.isNaN(t)) continue;
    const day = localDay(new Date(t));
    map.set(day, (map.get(day) ?? 0) + 1);
  }
  return map;
}

/**
 * `weeks` columns of 7 days ending with the week that contains `today`.
 * Returns the columns (Monday first in each) and summary numbers.
 */
export function buildActivityGraph(args: {
  activity: string[];
  events: Map<string, number>;
  today: string;
  weeks?: number;
}): { columns: ActivityCell[][]; activeDays: number; streak: number } {
  const weeks = args.weeks ?? 26;
  const active = new Set(args.activity);
  for (const day of args.events.keys()) active.add(day);
  const first = shift(weekStart(args.today), -7 * (weeks - 1));
  const columns: ActivityCell[][] = [];
  let activeDays = 0;
  for (let w = 0; w < weeks; w++) {
    const col: ActivityCell[] = [];
    for (let d = 0; d < 7; d++) {
      const day = shift(first, w * 7 + d);
      const future = day > args.today;
      const count = future || !active.has(day) ? 0 : Math.max(1, args.events.get(day) ?? 0);
      if (count > 0) activeDays++;
      col.push({ day, count, level: levelFor(count), future });
    }
    columns.push(col);
  }
  return { columns, activeDays, streak: dayStreak(active, args.today) };
}

/** Active days in a row up to today; a streak that ended yesterday still counts until today ends. */
export function dayStreak(active: Set<string>, today: string): number {
  let day = active.has(today) ? today : shift(today, -1);
  let n = 0;
  while (active.has(day)) {
    n++;
    day = shift(day, -1);
  }
  return n;
}

/**
 * Column index and month (0-11) for each month label above the grid. A label sits on the
 * first column of each month; the first column's label is dropped when the next month
 * starts less than three columns later, so labels never overlap.
 */
export function monthStarts(columns: ActivityCell[][]): Array<{ column: number; month: number }> {
  const out: Array<{ column: number; month: number }> = [];
  columns.forEach((col, i) => {
    const month = parseDay(col[0]!.day).getMonth();
    if (out.length === 0 || out[out.length - 1]!.month !== month) out.push({ column: i, month });
  });
  if (out.length > 1 && out[1]!.column - out[0]!.column < 3) out.shift();
  return out;
}
