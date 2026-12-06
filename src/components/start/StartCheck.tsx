"use client";

import * as React from "react";
import Link from "next/link";
import type { AreaId, Quiz } from "@/content/schema";
import { Button } from "@/components/ui/Button";
import { useLocalePath, useT } from "@/i18n/client";
import { useLearning } from "@/lib/learning-store";
import { placementConceptIds, recommendedArea, scorePlacement } from "@/lib/placement";
import { areaVar, cn } from "@/lib/utils";

type CheckArea = { id: AreaId; name: string };
type Phase = "closed" | "loading" | "unavailable" | "asking" | "result";

/** Placement check: the first question of concepts 03 and 08 of each area. Records no quiz results. */
export function StartCheck({ areas }: { areas: CheckArea[] }) {
  const t = useT().startCheck;
  const lp = useLocalePath();
  const placement = useLearning((s) => s.placement);
  const setPlacement = useLearning((s) => s.setPlacement);
  const [phase, setPhase] = React.useState<Phase>("closed");
  const [quizzes, setQuizzes] = React.useState<Quiz[]>([]);
  const [answers, setAnswers] = React.useState<Record<string, number>>({});
  const areaIds = React.useMemo(() => areas.map((a) => a.id), [areas]);
  const nameOf = (id: AreaId) => areas.find((a) => a.id === id)?.name ?? id;

  async function start() {
    setAnswers({});
    setPhase("loading");
    try {
      const ids = placementConceptIds(areaIds);
      const res = await fetch(`/api/review/questions?concepts=${ids.join(",")}`);
      const data = (await res.json()) as { quizzes?: Quiz[] };
      const byId = new Map((data.quizzes ?? []).map((q) => [q.conceptId, q]));
      const ordered = ids.map((id) => byId.get(id)).filter((q): q is Quiz => Boolean(q));
      setQuizzes(ordered);
      setPhase(ordered.length === ids.length ? "asking" : "unavailable");
    } catch {
      setPhase("unavailable");
    }
  }

  function submit() {
    const correct = Object.fromEntries(
      quizzes.map((q) => [q.conceptId, answers[q.conceptId] === q.questions[0].correctAnswer]),
    );
    setPlacement({ at: new Date().toISOString(), perArea: scorePlacement(correct, areaIds) });
    setPhase("result");
  }

  const answeredCount = Object.keys(answers).length;
  const showResult = phase === "result" || (phase === "closed" && placement);

  return (
    <section className="mt-10 rounded-card border border-border bg-surface p-5 sm:p-6" aria-labelledby="start-check">
      <h2 id="start-check" className="text-xl font-semibold">
        {t.title}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.intro}</p>

      {showResult && placement ? (
        <div className="mt-4">
          <h3 className="font-semibold">{t.resultTitle}</h3>
          <ul className="mt-2 space-y-1.5 text-sm">
            {areas.map((a) => {
              const level = placement.perArea[a.id] ?? 0;
              return (
                <li key={a.id} className="flex gap-2">
                  <span className="w-44 shrink-0 font-medium" style={{ color: areaVar(a.id) }}>
                    {a.name} · {level}/2
                  </span>
                  <span className="text-muted">{t.level[level]}</span>
                </li>
              );
            })}
          </ul>
          {(() => {
            const rec = recommendedArea(placement.perArea, areaIds);
            return (
              <p className="mt-4 font-medium">
                {rec ? t.recommend(nameOf(rec)) : t.allKnown}{" "}
                {rec && (
                  <Link href={lp(`/${rec}`)} className="underline-offset-4 hover:underline" style={{ color: areaVar(rec) }}>
                    {t.goTo(nameOf(rec))}
                  </Link>
                )}
              </p>
            );
          })()}
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => void start()}>
            {t.retake}
          </Button>
        </div>
      ) : phase === "closed" ? (
        <Button className="mt-4" onClick={() => void start()}>
          {t.open}
        </Button>
      ) : phase === "loading" ? (
        <p className="mt-4 text-sm text-muted" role="status">
          {t.loading}
        </p>
      ) : phase === "unavailable" ? (
        <p className="mt-4 text-sm text-muted">{t.unavailable}</p>
      ) : (
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (answeredCount === quizzes.length) submit();
          }}
        >
          <ol className="space-y-5">
            {quizzes.map((q, qi) => {
              const question = q.questions[0];
              const area = q.conceptId.replace(/-\d{2}$/, "") as AreaId;
              return (
                <li key={q.conceptId}>
                  <fieldset>
                    <legend className="text-[15px] font-medium">
                      <span className="mr-2 font-mono text-xs" style={{ color: areaVar(area) }}>
                        {qi + 1}. {nameOf(area)}
                      </span>
                      <span lang="en">{question.prompt}</span>
                    </legend>
                    <div className="mt-2 grid gap-1.5 sm:grid-cols-2" lang="en">
                      {question.options.map((option, oi) => (
                        <label
                          key={oi}
                          className={cn(
                            "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                            answers[q.conceptId] === oi ? "border-accent bg-accent/10" : "border-border hover:border-accent/60",
                          )}
                        >
                          <input
                            type="radio"
                            name={q.conceptId}
                            className="sr-only"
                            checked={answers[q.conceptId] === oi}
                            onChange={() => setAnswers((a) => ({ ...a, [q.conceptId]: oi }))}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex items-center gap-3">
            <Button type="submit" disabled={answeredCount < quizzes.length}>
              {t.submit}
            </Button>
            <span className="text-sm text-muted">{t.answered(answeredCount, quizzes.length)}</span>
          </div>
        </form>
      )}
    </section>
  );
}

/** One-line hint on an area page from the learner's start check, if they took it. */
export function PlacementHint({ area }: { area: AreaId }) {
  const t = useT().startCheck;
  const placement = useLearning((s) => s.placement);
  const level = placement?.perArea[area];
  if (level === undefined) return null;
  return <p className="mx-auto mt-4 max-w-6xl px-4 text-sm text-muted">{t.areaHint(t.level[level])}</p>;
}
