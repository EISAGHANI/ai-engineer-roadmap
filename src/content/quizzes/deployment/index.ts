import type { CustomQuiz } from "../types";
import deployment01 from "./deployment-01";
import deployment02 from "./deployment-02";
import deployment03 from "./deployment-03";

/** Hand-written topic quizzes for the deployment area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "deployment-01": deployment01,
  "deployment-02": deployment02,
  "deployment-03": deployment03,
};

export default quizzes;
