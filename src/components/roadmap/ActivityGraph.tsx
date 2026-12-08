"use client";

import * as React from "react";
import { GitCommitHorizontal } from "lucide-react";
import { buildActivityGraph, countByDay, monthStarts, type Level } from "@/lib/activity-graph";
import { localDay } from "@/lib/weekly-goal";
import { useLearning } from "@/lib/learning-store";
import { useHydrated, useProgress } from "@/lib/progress";
import { LOCALE_TAGS } from "@/i18n/config";
import { useLocale, useT } from "@/i18n/client";

const WEEKS = 26;

const LEVEL_BG: Record<Level, string> = {
  0: "var(--surface-2)",
  1: "color-mix(in srgb, var(--good) 30%, var(--surface-2))",
  2: "color-mix(in srgb, var(--good) 55%, var(--surface-2))",
  3: "color-mix(in srgb, var(--good) 78%, var(--surface-2))",
  4: "var(--good)",
};

/** Contribution-style graph of the last 26 weeks of learning, like the one on a GitHub profile. */
export function ActivityGraph() {
  const t = useT().progress;
  const locale = useLocale();
  const hydrated = useHydrated();
  const activity = useLearning((s) => s.activity);
  const quiz = useLearning((s) => s.quiz);
  const used = useProgress((s) => s.used);
  const scroller = React.useRef<HTMLDivElement>(null);

  const graph = React.useMemo(() => {
    const events = hydrated
      ? countByDay([...Object.values(used), ...Object.values(quiz).map((r) => r.lastAt)])
      : new Map<string, number>();
    return buildActivityGraph({ activity: hydrated ? activity : [], events, today: localDay(), weeks: WEEKS });
  }, [hydrated, activity, quiz, used]);

  // On narrow screens show the most recent weeks first.
  React.useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [hydrated]);

  const tag = LOCALE_TAGS[locale];
  const monthFmt = new Intl.DateTimeFormat(tag, { month: "short" });
  const dayFmt = new Intl.DateTimeFormat(tag, { weekday: "short", day: "numeric", month: "short" });
  const months = monthStarts(graph.columns);
  const label = (day: string) => {
    const [y, m, d] = day.split("-").map(Number);
    return dayFmt.format(new Date(y, m - 1, d));
  };

  return (
    <section className="mt-6 rounded-card border border-border bg-surface p-5" aria-labelledby="activity-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="activity-heading" className="flex items-center gap-2 text-sm text-muted">
          <GitCommitHorizontal className="h-5 w-5 text-good" aria-hidden="true" />
          {t.activityTitle}
        </h2>
        <p className="font-mono text-xs text-muted">
          {t.activitySummary(graph.activeDays, WEEKS)} · {t.activityStreak(graph.streak)}
        </p>
      </div>

      <div ref={scroller} className="mt-3 overflow-x-auto pb-1">
        <div className="inline-grid min-w-max gap-[3px]" style={{ gridTemplateColumns: `auto repeat(${WEEKS}, 11px)` }}>
          {/* Month labels */}
          <span aria-hidden="true" />
          {graph.columns.map((_, i) => {
            const m = months.find((x) => x.column === i);
            return (
              <span key={`m${i}`} className="h-4 font-mono text-[10px] leading-4 whitespace-nowrap text-muted" aria-hidden="true">
                {m ? monthFmt.format(new Date(2026, m.month, 1)) : ""}
              </span>
            );
          })}

          {/* Seven rows, Monday first; weekday labels on Mon, Wed and Fri */}
          {Array.from({ length: 7 }, (_, row) => (
            <React.Fragment key={`r${row}`}>
              <span className="pr-1.5 font-mono text-[10px] leading-[11px] text-muted" aria-hidden="true">
                {row % 2 === 0 && row < 6 ? t.weekdays[row] : ""}
              </span>
              {graph.columns.map((col) => {
                const cell = col[row]!;
                return (
                  <span
                    key={cell.day}
                    title={cell.future ? undefined : t.activityCell(label(cell.day), cell.count)}
                    className="block h-[11px] w-[11px] rounded-[2px]"
                    style={{
                      background: cell.future ? "transparent" : LEVEL_BG[cell.level],
                      outline: cell.level === 0 && !cell.future ? "1px solid var(--border)" : undefined,
                      outlineOffset: -1,
                    }}
                    aria-hidden="true"
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
      <p className="sr-only">{t.activitySummary(graph.activeDays, WEEKS)}</p>

      <div className="mt-2 flex items-center justify-end gap-1 font-mono text-[10px] text-muted" aria-hidden="true">
        {t.activityLess}
        {([0, 1, 2, 3, 4] as const).map((l) => (
          <span
            key={l}
            className="inline-block h-[11px] w-[11px] rounded-[2px]"
            style={{ background: LEVEL_BG[l], outline: l === 0 ? "1px solid var(--border)" : undefined, outlineOffset: -1 }}
          />
        ))}
        {t.activityMore}
      </div>
    </section>
  );
}
