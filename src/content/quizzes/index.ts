import type { CustomQuiz } from "./types";
import llm03 from "./llm-03";

/**
 * Hand-written topic quizzes, keyed by concept id. They replace the generated questions
 * for that concept (src/lib/quiz-seed.ts). Bump QUIZ_SEED_VERSION when you change one so
 * the database is re-seeded on the next deployment.
 */
export const customQuizzes: Record<string, CustomQuiz> = {
  "llm-03": llm03,
};

export type { CustomQuiz, CustomQuizQuestion } from "./types";
