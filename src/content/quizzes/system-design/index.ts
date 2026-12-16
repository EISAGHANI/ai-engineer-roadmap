import type { CustomQuiz } from "../types";
import systemDesign01 from "./system-design-01";
import systemDesign02 from "./system-design-02";
import systemDesign03 from "./system-design-03";
import systemDesign04 from "./system-design-04";
import systemDesign05 from "./system-design-05";
import systemDesign06 from "./system-design-06";

/** Hand-written topic quizzes for the system-design area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "system-design-01": systemDesign01,
  "system-design-02": systemDesign02,
  "system-design-03": systemDesign03,
  "system-design-04": systemDesign04,
  "system-design-05": systemDesign05,
  "system-design-06": systemDesign06,
};

export default quizzes;
