import type { CustomQuiz } from "../types";
import security01 from "./security-01";
import security02 from "./security-02";
import security03 from "./security-03";
import security04 from "./security-04";
import security05 from "./security-05";
import security06 from "./security-06";
import security07 from "./security-07";

/** Hand-written topic quizzes for the security area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "security-01": security01,
  "security-02": security02,
  "security-03": security03,
  "security-04": security04,
  "security-05": security05,
  "security-06": security06,
  "security-07": security07,
};

export default quizzes;
