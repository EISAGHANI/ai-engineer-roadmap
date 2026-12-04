"use client";

import * as React from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import type { AreaId, Quiz } from "@/content/schema";
import { ContinueButton } from "@/components/roadmap/ContinueButton";
import { Button } from "@/components/ui/Button";
import { useLocale, useLocalePath, useT } from "@/i18n/client";
import type { ContinueItem } from "@/lib/continue";
import { useLearning } from "@/lib/learning-store";
import { dueConcepts, INTERVAL_DAYS, nextDueAt } from "@/lib/review";
import { buildReviewSession, type ReviewItem } from "@/lib/review-session";
import { areaVar, cn, pad2 } from "@/lib/utils";

export interface ReviewConceptMeta {
  name: string;
  area: AreaId;
  areaName: string;
  slug: string;
  number: number;
}

type Phase = "loading" | "never" | "caughtUp" | "unavailable" | "session" | "done";

function useLearningReady() {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    if (useLearning.persist.hasHydrated()) setReady(true);
    return useLearning.persist.onFinishHydration(() => setReady(true));
  }, []);
  return ready;
}

export function ReviewSession({
  concepts,
  continueItems,
}: {
  concepts: Record<string, ReviewConceptMeta>;
  continueItems: ContinueItem[];
}) {
  const t = useT().review;
  const lp = useLocalePath();
  const locale = useLocale();
  const ready = useLearningReady();
  const recordReview = useLearning((s) => s.recordReview);
  const [phase, setPhase] = React.useState<Phase>("loading");
  const [items, setItems] = React.useState<ReviewItem[]>([]);
  const [index, setIndex] = React.useState(0);
  const [chosen, setChosen] = React.useState<number | null>(null);
  const [right, setRight] = React.useState(0);
  const started = React.useRef(false);

  React.useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const { quiz } = useLearning.getState();
    if (Object.keys(quiz).length === 0) return setPhase("never");
    const due = dueConcepts(quiz, new Date()).filter((id) => concepts[id]);
    if (due.length === 0) return setPhase("caughtUp");
    void (async () => {
      try {
        const res = await fetch(`/api/review/questions?concepts=${due.join(",")}`);
        const data = (await res.json()) as { quizzes?: Quiz[] };
        const session = buildReviewSession(due, data.quizzes ?? [], quiz);
        setItems(session);
        setPhase(session.length > 0 ? "session" : "unavailable");
      } catch {
        setPhase("unavailable");
      }
    })();
  }, [ready, concepts]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });

  if (phase === "loading") {
    return (
      <p className="mt-8 text-muted" role="status">
        {t.loading}
      </p>
    );
  }
  if (phase === "never") {
    return (
      <div className="mt-8 rounded-card border border-border bg-surface p-6">
        <p>{t.neverQuizzed}</p>
        <div className="mt-4">
          <ContinueButton items={continueItems} />
        </div>
      </div>
    );
  }
  if (phase === "caughtUp" || phase === "unavailable") {
    const next = nextDueAt(useLearning.getState().quiz);
    return (
      <div className="mt-8 rounded-card border border-border bg-surface p-6">
        <p>{phase === "unavailable" ? t.unavailable : t.caughtUp(next ? formatDate(next) : "—")}</p>
      </div>
    );
  }
  if (phase === "done") {
    return (
      <div className="mt-8 rounded-card border border-border bg-surface p-6" role="status">
        <p className="text-lg font-semibold">{t.done(right, items.length)}</p>
        <p className="mt-2 text-muted">
          {(() => {
            const next = nextDueAt(useLearning.getState().quiz);
            return next ? t.caughtUp(formatDate(next)) : null;
          })()}
        </p>
      </div>
    );
  }

  const item = items[index];
  const meta = concepts[item.conceptId];
  const color = areaVar(meta.area);
  const answered = chosen !== null;
  const isRight = chosen === item.question.correctAnswer;
  const box = useLearning.getState().quiz[item.conceptId]?.box ?? 1;

  function choose(option: number) {
    if (answered) return;
    setChosen(option);
    const correct = option === item.question.correctAnswer;
    if (correct) setRight((r) => r + 1);
    recordReview(item.conceptId, correct, item.key);
  }

  function next() {
    if (index + 1 >= items.length) return setPhase("done");
    setIndex((i) => i + 1);
    setChosen(null);
  }

  return (
    <section className="mt-8 rounded-card border border-border bg-surface p-5 sm:p-6" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="font-mono text-muted">{t.counter(index + 1, items.length)}</span>
        <span className="text-muted">
          {t.fromConcept}{" "}
          <span className="font-medium" style={{ color }}>
            {meta.areaName} {pad2(meta.number)} · {meta.name}
          </span>
        </span>
      </div>
      <h2 lang="en" className="mt-4 text-xl font-semibold leading-snug">
        {item.question.prompt}
      </h2>
      <ul className="mt-4 space-y-2" lang="en">
        {item.question.options.map((option, i) => {
          const isCorrect = i === item.question.correctAnswer;
          return (
            <li key={i}>
              <button
                type="button"
                onClick={() => choose(i)}
                disabled={answered}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-[15px] transition-colors",
                  !answered && "border-border bg-surface-2/50 hover:border-accent/60",
                  answered && isCorrect && "border-good bg-good/10",
                  answered && !isCorrect && chosen === i && "border-bad bg-bad/10",
                  answered && !isCorrect && chosen !== i && "border-border opacity-60",
                )}
              >
                <span className="font-mono text-xs text-muted">{String.fromCharCode(65 + i)}</span>
                <span className="flex-1">{option}</span>
                {answered && isCorrect && <Check className="h-4 w-4 text-good" aria-hidden="true" />}
                {answered && !isCorrect && chosen === i && <X className="h-4 w-4 text-bad" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
      {answered && (
        <div className="mt-4 rounded-xl border border-border bg-surface-2/60 px-4 py-3">
          <p className={cn("font-semibold", isRight ? "text-good" : "text-bad")}>
            {isRight ? t.correct : t.wrong} <span className="font-normal text-muted">{t.nextReview(INTERVAL_DAYS[box])}</span>
          </p>
          <p lang="en" className="mt-1 text-sm leading-relaxed text-text/90">
            {item.question.explanation}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Button onClick={next}>{index + 1 >= items.length ? t.finish : t.next}</Button>
            <Link href={lp(`/${meta.area}/${meta.slug}`)} className="text-sm underline-offset-4 hover:underline" style={{ color }}>
              {t.openConcept}
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
