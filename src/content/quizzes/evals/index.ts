import type { CustomQuiz } from "../types";
import evals01 from "./evals-01";
import evals02 from "./evals-02";
import evals03 from "./evals-03";

/** Hand-written topic quizzes for the evals area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "evals-01": evals01,
  "evals-02": evals02,
  "evals-03": evals03,
};

export default quizzes;
