import type { Quiz, QuizQuestion } from "@/content/schema";
import type { QuizRecord } from "./review";

export interface ReviewItem {
  conceptId: string;
  /** "<set>:<index>" within the concept's quiz. */
  key: string;
  question: QuizQuestion;
}

/** One question from any set of the quiz, never the same as `lastKey` when there is another. */
export function pickQuestion(
  quiz: Quiz,
  lastKey: string | undefined,
  rand: () => number = Math.random,
): { key: string; question: QuizQuestion } {
  const all = [quiz.questions, ...(quiz.retakes ?? [])].flatMap((set, s) =>
    set.map((question, i) => ({ key: `${s}:${i}`, question })),
  );
  const candidates = all.length > 1 ? all.filter((c) => c.key !== lastKey) : all;
  return candidates[Math.min(candidates.length - 1, Math.floor(rand() * candidates.length))];
}

/** One question per due concept, in due order; concepts whose quiz could not be loaded are skipped. */
export function buildReviewSession(
  due: string[],
  quizzes: Quiz[],
  records: Record<string, QuizRecord>,
  rand: () => number = Math.random,
): ReviewItem[] {
  const byId = new Map(quizzes.map((q) => [q.conceptId, q]));
  return due.flatMap((conceptId) => {
    const quiz = byId.get(conceptId);
    return quiz ? [{ conceptId, ...pickQuestion(quiz, records[conceptId]?.lastReviewQ, rand) }] : [];
  });
}
