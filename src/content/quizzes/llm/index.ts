import type { CustomQuiz } from "../types";
import llm03 from "./llm-03";
import llm04 from "./llm-04";

/** Hand-written topic quizzes for the LLM area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "llm-03": llm03,
  "llm-04": llm04,
};

export default quizzes;
