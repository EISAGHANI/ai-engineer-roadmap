/** Weekly goal: active on 3 days a week, weeks run Monday to Sunday in the learner's local time. */

export const WEEKLY_GOAL = 3;
export const MAX_ACTIVITY_DAYS = 400;

const pad = (n: number) => String(n).padStart(2, "0");

export function localDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDay(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(day: string, n: number): string {
  const d = parseDay(day);
  d.setDate(d.getDate() + n);
  return localDay(d);
}

export function weekStart(day: string): string {
  const offset = (parseDay(day).getDay() + 6) % 7; // Monday = 0
  return addDays(day, -offset);
}

export function weekProgress(activity: string[], today: string): { days: boolean[]; count: number; met: boolean } {
  const set = new Set(activity);
  const start = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => set.has(addDays(start, i)));
  const count = days.filter(Boolean).length;
  return { days, count, met: count >= WEEKLY_GOAL };
}

export function weeksInARow(activity: string[], today: string): number {
  let week = weekStart(today);
  let streak = 0;
  if (weekProgress(activity, week).met) streak++;
  for (;;) {
    week = addDays(week, -7);
    if (!weekProgress(activity, week).met) return streak;
    streak++;
  }
}

export function addActivityDay(activity: string[], day: string): string[] {
  const all = Array.from(new Set([...activity, day])).sort();
  return all.slice(Math.max(0, all.length - MAX_ACTIVITY_DAYS));
}
