import type { CustomQuiz } from "../types";
import agents01 from "./agents-01";
import agents02 from "./agents-02";
import agents03 from "./agents-03";
import agents04 from "./agents-04";
import agents05 from "./agents-05";
import agents06 from "./agents-06";
import agents07 from "./agents-07";
import agents08 from "./agents-08";
import agents09 from "./agents-09";
import agents10 from "./agents-10";

/** Hand-written topic quizzes for the agents area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "agents-01": agents01,
  "agents-02": agents02,
  "agents-03": agents03,
  "agents-04": agents04,
  "agents-05": agents05,
  "agents-06": agents06,
  "agents-07": agents07,
  "agents-08": agents08,
  "agents-09": agents09,
  "agents-10": agents10,
};

export default quizzes;
