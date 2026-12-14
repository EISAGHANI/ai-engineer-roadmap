import type { CustomQuiz } from "../types";
import backend01 from "./backend-01";
import backend02 from "./backend-02";
import backend03 from "./backend-03";
import backend04 from "./backend-04";

/** Hand-written topic quizzes for the backend area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "backend-01": backend01,
  "backend-02": backend02,
  "backend-03": backend03,
  "backend-04": backend04,
};

export default quizzes;
