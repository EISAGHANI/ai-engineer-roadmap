"use client";

import * as React from "react";
import Link from "next/link";
import { Download, Upload, Trash2, CalendarCheck } from "lucide-react";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { Button } from "@/components/ui/Button";
import { AccountCard } from "@/components/auth/AccountCard";
import { MyProjects, type MyProjectsArea } from "./MyProjects";
import { ActivityGraph } from "./ActivityGraph";
import { useProgress, useHydrated, countUsed } from "@/lib/progress";
import { localDay, WEEKLY_GOAL, weekProgress, weeksInARow } from "@/lib/weekly-goal";
import { useBuildSteps } from "@/lib/build-steps-store";
import { useLearning } from "@/lib/learning-store";
import { areaVar, pad2, cn } from "@/lib/utils";
import type { Prerequisite } from "@/content/schema";
import { useLocalePath, useT } from "@/i18n/client";

interface ProgressViewProps {
  areas: Array<{
    id: string;
    name: string;
    number: number;
    concepts: Array<{ id: string; name: string; slug: string; number: number }>;
  }>;
  prerequisites: Prerequisite[];
  projectAreas: MyProjectsArea[];
}

export function ProgressView({ areas, prerequisites, projectAreas }: ProgressViewProps) {
  const t = useT();
  const lp = useLocalePath();
  const used = useProgress((s) => s.used);
  const prereqs = useProgress((s) => s.prereqs);
  const reset = useProgress((s) => s.reset);
  const exportJson = useProgress((s) => s.exportJson);
  const importJson = useProgress((s) => s.importJson);
  const hydrated = useHydrated();
  const fileRef = React.useRef<HTMLInputElement>(null);
  const [message, setMessage] = React.useState<string | null>(null);

  // Build-a-Project checkmarks live in their own store, which only loads on concept pages.
  // Load it here too so export, import and reset include them.
  React.useEffect(() => {
    if (!useBuildSteps.persist.hasHydrated()) {
      void useBuildSteps.persist.rehydrate();
    }
  }, []);

  const total = hydrated ? countUsed(used) : 0;
  const activity = useLearning((s) => s.activity);
  const today = localDay();
  const week = hydrated ? weekProgress(activity, today) : { days: Array<boolean>(7).fill(false), count: 0, met: false };
  const inARow = hydrated ? weeksInARow(activity, today) : 0;
  const todayIndex = (new Date().getDay() + 6) % 7;
  const prereqDone = prerequisites.filter((p) => hydrated && prereqs[p.id]).length;

  function download() {
    const data = {
      ...JSON.parse(exportJson()),
      buildSteps: useBuildSteps.getState().done,
      learning: useLearning.getState().exportData(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ai-roadmap-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    const r = importJson(text);
    if (r.ok) {
      // Older exports have no buildSteps: keep the current checkmarks in that case.
      const { buildSteps, learning } = JSON.parse(text) as { buildSteps?: unknown; learning?: unknown };
      if (buildSteps !== undefined) useBuildSteps.getState().replaceAll(buildSteps);
      if (learning !== undefined) useLearning.getState().replaceAll(learning);
    }
    setMessage(r.ok ? t.progress.imported(r.count) : t.progress.importFailed);
    e.target.value = "";
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-4xl font-semibold sm:text-5xl">{t.progress.title}</h1>
      <p className="prose-max mt-3 text-muted">
        {t.progress.lead}
      </p>

      <AccountCard />

      <MyProjects areas={projectAreas} />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Stat label={t.progress.conceptsUsed} value={`${total} / 160`} />
        <div className="rounded-card border border-border bg-surface p-5">
          <div className="flex items-center gap-2 text-sm text-muted" title={t.progress.weeklyHint}>
            <CalendarCheck className={cn("h-5 w-5", week.met ? "text-good" : "text-warn")} aria-hidden="true" />
            {t.progress.weekly}
          </div>
          <div className="mt-1 font-mono text-3xl">{t.progress.weeklyValue(week.count, WEEKLY_GOAL)}</div>
          <ol className="mt-2 flex gap-1.5" aria-label={t.progress.weeklyHint}>
            {week.days.map((active, i) => (
              <li
                key={i}
                title={t.progress.weekdays[i]}
                aria-label={t.progress.activeDay(t.progress.weekdays[i], active)}
                className={cn(
                  "h-3 w-3 rounded-full",
                  active ? "bg-good" : "border border-muted/50",
                  hydrated && i === todayIndex && "ring-2 ring-accent/70",
                )}
              />
            ))}
          </ol>
          <p className="mt-2 text-xs text-muted">{t.progress.weeksInARow(inARow)}</p>
        </div>
        <Stat label={t.progress.prerequisites} value={`${prereqDone} / ${prerequisites.length}`} />
      </div>

      <ActivityGraph />

      <div className="mt-6 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={download}>
          <Download className="h-4 w-4" aria-hidden="true" /> {t.progress.export}
        </Button>
        <Button variant="secondary" onClick={() => fileRef.current?.click()}>
          <Upload className="h-4 w-4" aria-hidden="true" /> {t.progress.import}
        </Button>
        <input ref={fileRef} type="file" accept="application/json" onChange={onFile} className="hidden" aria-label={t.progress.importAria} />
        <Button
          variant="ghost"
          onClick={() => {
            if (window.confirm(t.progress.resetConfirm)) {
              reset();
              useBuildSteps.getState().resetAll();
              useLearning.getState().resetAll();
              setMessage(t.progress.resetDone);
            }
          }}
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" /> {t.progress.reset}
        </Button>
        {message && (
          <span className="self-center text-sm text-muted" role="status">
            {message}
          </span>
        )}
      </div>

      <div className="mt-10 space-y-6">
        {areas.map((a) => {
          const done = hydrated ? countUsed(used, a.id) : 0;
          const color = areaVar(a.id);
          return (
            <section key={a.id} className="rounded-card border border-border bg-surface p-5" aria-labelledby={`pa-${a.id}`}>
              <div className="flex items-center gap-4">
                <ProgressRing value={done / 20} size={56} stroke={6} color={color} label={t.progress.areaProgress(a.name)}>
                  {done}
                </ProgressRing>
                <div className="flex-1">
                  <h2 id={`pa-${a.id}`} className="text-lg font-semibold">
                    <Link href={lp(`/${a.id}`)} className="hover:underline">
                      {pad2(a.number)} {a.name}
                    </Link>
                  </h2>
                  <p className="text-sm text-muted">{t.progress.usedOf(done)}</p>
                </div>
              </div>
              <ul className="mt-4 grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {a.concepts.map((c) => {
                  const isUsed = hydrated && Boolean(used[c.id]);
                  return (
                    <li key={c.id}>
                      <Link
                        href={lp(`/${a.id}/${c.slug}`)}
                        title={`${pad2(c.number)} ${c.name}${isUsed ? t.progress.usedSuffix : ""}`}
                        className={cn(
                          "flex h-8 items-center justify-center rounded-md font-mono text-xs transition-colors",
                          isUsed ? "text-accent-ink" : "bg-surface-2 text-muted hover:text-text",
                        )}
                        style={isUsed ? { backgroundColor: color } : undefined}
                      >
                        {pad2(c.number)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="rounded-card border border-border bg-surface p-5">
      <div className="flex items-center gap-2 text-sm text-muted">
        {icon}
        {label}
      </div>
      <div className="mt-1 font-mono text-3xl">{value}</div>
    </div>
  );
}
