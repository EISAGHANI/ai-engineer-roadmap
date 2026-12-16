import type { CustomQuiz } from "./types";
import agents from "./agents";
import backend from "./backend";
import deployment from "./deployment";
import evals from "./evals";
import llm from "./llm";
import rag from "./rag";
import security from "./security";
import systemDesign from "./system-design";

/**
 * Hand-written topic quizzes, keyed by concept id: one file per concept in
 * src/content/quizzes/<area>/<concept-id>.ts, listed in that area's index.ts.
 * They replace the generated questions for that concept (src/lib/quiz-seed.ts).
 * Bump QUIZ_SEED_VERSION when you change one so the database is re-seeded on the next deployment.
 * Authoring rules: docs/quiz-authoring.md. Quality checks: tests/quiz-quality.test.ts.
 */
export const customQuizzes: Record<string, CustomQuiz> = {
  ...llm,
  ...rag,
  ...agents,
  ...evals,
  ...systemDesign,
  ...security,
  ...deployment,
  ...backend,
};

export type { CustomQuiz, CustomQuizQuestion } from "./types";
