"use client";

import * as React from "react";
import { useLearning } from "@/lib/learning-store";
import { motion } from "motion/react";
import { Check, ChevronDown, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressRing";
import { transitions, useMotionSafe } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { Quiz } from "@/content/schema";
import { useT } from "@/i18n/client";
import { buildQuizRun, daysUntil } from "@/lib/quiz-run";

interface TopicQuizProps {
  quiz: Quiz;
  color: string;
  /** Concept slug, used in the test-run command line ("pytest quiz/llm-03-self-attention"). */
  slug?: string;
}

const LETTERS = ["A", "B", "C", "D"];

export function TopicQuiz({ quiz, color, slug }: TopicQuizProps) {
  const t = useT();
  const motionSafe = useMotionSafe();
  const questionSets = React.useMemo(() => [quiz.questions, ...(quiz.retakes ?? [])], [quiz]);
  const [open, setOpen] = React.useState(false);
  const [setIndex, setSetIndex] = React.useState(0);
  const questions = questionSets[setIndex] ?? quiz.questions;
  const [answers, setAnswers] = React.useState<Array<number | null>>(() =>
    questions.map(() => null),
  );
  const [submitted, setSubmitted] = React.useState(false);
  const startedAt = React.useRef<number | null>(null);
  const [durationMs, setDurationMs] = React.useState(0);
  const record = useLearning((s) => s.quiz[quiz.conceptId]);

  React.useEffect(() => {
    setOpen(false);
    setSetIndex(0);
    setAnswers(quiz.questions.map(() => null));
    setSubmitted(false);
    startedAt.current = null;
  }, [quiz]);

  const answeredCount = answers.filter((a) => a !== null).length;
  const allAnswered = answeredCount === questions.length;
  const score = submitted ? questions.filter((q, i) => answers[i] === q.correctAnswer).length : 0;

  function choose(questionIndex: number, optionIndex: number) {
    if (submitted) return;
    if (startedAt.current === null) startedAt.current = Date.now();
    setAnswers((current) => current.map((a, i) => (i === questionIndex ? optionIndex : a)));
  }

  function submit() {
    if (!allAnswered) return;
    setSubmitted(true);
    setDurationMs(startedAt.current === null ? 0 : Date.now() - startedAt.current);
    const correct = questions.filter((q, i) => answers[i] === q.correctAnswer).length;
    useLearning.getState().recordQuiz(quiz.conceptId, correct, questions.length);
  }

  function nextSet() {
    const next = (setIndex + 1) % questionSets.length;
    setSetIndex(next);
    setAnswers(questionSets[next].map(() => null));
    setSubmitted(false);
    startedAt.current = null;
  }

  const run = submitted
    ? buildQuizRun({
        path: `quiz/${quiz.conceptId}${slug ? `-${slug}` : ""}`,
        prompts: questions.map((q) => q.prompt),
        correct: questions.map((q, i) => answers[i] === q.correctAnswer),
        durationMs,
      })
    : null;
  const reviewDays = submitted && record ? daysUntil(record.dueAt) : null;

  const headingId = `quiz-${quiz.conceptId}`;
  const panelId = `quiz-panel-${quiz.conceptId}`;

  return (
    <section
      className={cn(
        "mt-6 rounded-card border bg-surface-2/60 transition-colors",
        open ? "border-accent/60" : "border-border hover:border-accent/40",
      )}
      aria-labelledby={headingId}
    >
      <h3>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full items-center justify-between gap-3 p-4 text-left sm:px-6"
        >
          <span className="min-w-0 flex-1">
            <span
              id={headingId}
              className="block font-mono text-xs font-semibold tracking-widest uppercase"
              style={{ color }}
            >
              {t.quiz.title}
            </span>
            <span className="mt-1 block text-sm font-normal text-muted">
              {t.quiz.intro}
              {questionSets.length > 1 && (
                <span className="ml-2 font-mono text-xs">
                  · {t.quiz.setOf(setIndex + 1, questionSets.length)}
                </span>
              )}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-3">
            {submitted ? (
              <span
                className="rounded-full px-3 py-1 font-mono text-sm font-semibold"
                style={{ backgroundColor: color, color: "var(--accent-ink)" }}
                role="status"
              >
                {score}/{questions.length}
              </span>
            ) : (
              (open || answeredCount > 0) && (
                <span className="font-mono text-xs font-normal text-muted">
                  {answeredCount}/{questions.length}
                </span>
              )
            )}
            <ChevronDown
              className={cn("h-5 w-5 text-muted transition-transform", open && "rotate-180")}
              aria-hidden="true"
            />
          </span>
        </button>
      </h3>

      <motion.div
        id={panelId}
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={motionSafe ? transitions.card : { duration: 0 }}
        className="overflow-hidden"
        aria-hidden={!open}
      >
        {open && (
          <div className="border-t border-border p-4 sm:p-6">
            {!submitted && (
              <ProgressBar
                value={answeredCount / questions.length}
                color={color}
                label={t.quiz.answered(answeredCount, questions.length)}
              />
            )}
            {t.quiz.languageNote && (
              <p className={cn("text-xs text-muted", !submitted && "mt-3")}>
                {t.quiz.languageNote}
              </p>
            )}

            {run && (
              <div
                className="mt-1 overflow-x-auto rounded-lg border border-border px-4 py-3 font-mono text-[13px] leading-relaxed"
                style={{ backgroundColor: "#0d1117", color: "#c9d1d9" }}
                aria-label={t.quiz.runLabel}
                role="group"
              >
                <p style={{ color: "#8b949e" }}>
                  <span aria-hidden="true">$ </span>
                  {run.command}
                </p>
                <ol className="mt-1">
                  {run.lines.map((line) => (
                    <li key={line.index}>
                      <a
                        href={`#${panelId}-q${line.index}`}
                        className="flex justify-between gap-4 rounded px-1 -mx-1 hover:bg-white/5 focus-visible:outline-1 focus-visible:outline-offset-0"
                      >
                        <span className="truncate">{line.name}</span>
                        <span className="shrink-0 font-semibold" style={{ color: line.passed ? "#3fb950" : "#f85149" }}>
                          {line.passed ? "PASSED" : "FAILED"}
                        </span>
                      </a>
                    </li>
                  ))}
                </ol>
                <p
                  className="mt-2 border-t pt-2 font-semibold"
                  style={{ borderColor: "#30363d", color: run.failed > 0 ? "#f85149" : "#3fb950" }}
                >
                  {run.summary}
                </p>
                {reviewDays !== null && (
                  <p className="mt-0.5" style={{ color: "#8b949e" }}>
                    <span aria-hidden="true">→ </span>
                    {t.quiz.nextReview(reviewDays)}
                  </p>
                )}
              </div>
            )}

            <ol
              className={cn("space-y-6", !submitted || t.quiz.languageNote ? "mt-5" : "")}
              lang="en"
            >
              {questions.map((question, qi) => {
                const selected = answers[qi];
                const name = `quiz-${quiz.conceptId}-${setIndex}-${qi}`;
                const wasRight = submitted && selected === question.correctAnswer;
                return (
                  <li key={`${setIndex}-${qi}`} id={`${panelId}-q${qi}`} className="scroll-mt-24">
                    <fieldset>
                      <legend className="flex w-full gap-3 text-[15px] leading-snug font-medium">
                        <span
                          className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-xs"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
                            color,
                          }}
                          aria-hidden="true"
                        >
                          {qi + 1}
                        </span>
                        <span>{question.prompt}</span>
                      </legend>

                      <div className="mt-3 grid gap-2 pl-9">
                        {question.options.map((option, oi) => {
                          const isSelected = selected === oi;
                          const isCorrect = submitted && oi === question.correctAnswer;
                          const isWrong = submitted && isSelected && oi !== question.correctAnswer;
                          return (
                            <label
                              key={oi}
                              className={cn(
                                "group relative flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm leading-snug transition-colors",
                                "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                                submitted
                                  ? "cursor-default"
                                  : "cursor-pointer hover:border-accent/50 hover:bg-surface",
                                isCorrect
                                  ? "border-good bg-good/10"
                                  : isWrong
                                    ? "border-bad bg-bad/10"
                                    : isSelected
                                      ? "border-accent bg-accent/10"
                                      : "border-border bg-surface/60",
                                submitted && !isCorrect && !isWrong && "opacity-60",
                              )}
                            >
                              <input
                                type="radio"
                                name={name}
                                value={oi}
                                checked={isSelected}
                                disabled={submitted}
                                onChange={() => choose(qi, oi)}
                                className="sr-only"
                              />
                              <span
                                className={cn(
                                  "grid h-6 w-6 shrink-0 place-items-center rounded-md border font-mono text-xs font-semibold",
                                  isCorrect
                                    ? "border-good bg-good text-bg"
                                    : isWrong
                                      ? "border-bad bg-bad text-bg"
                                      : isSelected
                                        ? "border-accent bg-accent text-accent-ink"
                                        : "border-border text-muted group-hover:text-text",
                                )}
                                aria-hidden="true"
                              >
                                {isCorrect ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : isWrong ? (
                                  <X className="h-3.5 w-3.5" />
                                ) : (
                                  LETTERS[oi]
                                )}
                              </span>
                              <span className="flex-1 pt-0.5">{option}</span>
                              {isCorrect && <span className="sr-only">{t.quiz.correct}</span>}
                              {isWrong && <span className="sr-only">{t.quiz.incorrect}</span>}
                            </label>
                          );
                        })}
                      </div>

                      {submitted && (
                        <p
                          className={cn(
                            "mt-2 ml-9 rounded-lg border-l-2 bg-surface/60 px-3 py-2 text-sm text-muted",
                            wasRight ? "border-good" : "border-bad",
                          )}
                        >
                          {!wasRight && (
                            <strong className="text-text">
                              {t.quiz.correctAnswer} {LETTERS[question.correctAnswer]}.{" "}
                            </strong>
                          )}
                          {question.explanation}
                        </p>
                      )}
                    </fieldset>
                  </li>
                );
              })}
            </ol>

            <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-sm text-muted" role="status">
                {submitted
                  ? score === questions.length
                    ? t.quiz.perfect
                    : t.quiz.keepGoing(score, questions.length)
                  : allAnswered
                    ? t.quiz.ready
                    : t.quiz.answered(answeredCount, questions.length)}
              </p>
              {!submitted ? (
                <Button onClick={submit} disabled={!allAnswered}>
                  {t.quiz.submit}
                </Button>
              ) : (
                <Button variant="secondary" onClick={nextSet}>
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  {questionSets.length > 1 ? t.quiz.nextSet : t.quiz.again}
                </Button>
              )}
            </footer>
          </div>
        )}
      </motion.div>
    </section>
  );
}
