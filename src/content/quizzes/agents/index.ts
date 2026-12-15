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
import agents11 from "./agents-11";
import agents12 from "./agents-12";
import agents13 from "./agents-13";
import agents14 from "./agents-14";
import agents15 from "./agents-15";
import agents16 from "./agents-16";
import agents17 from "./agents-17";
import agents18 from "./agents-18";
import agents19 from "./agents-19";
import agents20 from "./agents-20";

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
  "agents-11": agents11,
  "agents-12": agents12,
  "agents-13": agents13,
  "agents-14": agents14,
  "agents-15": agents15,
  "agents-16": agents16,
  "agents-17": agents17,
  "agents-18": agents18,
  "agents-19": agents19,
  "agents-20": agents20,
};

export default quizzes;
