import type { CustomQuiz } from "../types";
import security01 from "./security-01";
import security02 from "./security-02";
import security03 from "./security-03";
import security04 from "./security-04";
import security05 from "./security-05";
import security06 from "./security-06";
import security07 from "./security-07";
import security08 from "./security-08";
import security09 from "./security-09";
import security10 from "./security-10";
import security11 from "./security-11";
import security12 from "./security-12";
import security13 from "./security-13";
import security14 from "./security-14";
import security15 from "./security-15";
import security16 from "./security-16";
import security17 from "./security-17";
import security18 from "./security-18";
import security19 from "./security-19";
import security20 from "./security-20";

/** Hand-written topic quizzes for the security area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "security-01": security01,
  "security-02": security02,
  "security-03": security03,
  "security-04": security04,
  "security-05": security05,
  "security-06": security06,
  "security-07": security07,
  "security-08": security08,
  "security-09": security09,
  "security-10": security10,
  "security-11": security11,
  "security-12": security12,
  "security-13": security13,
  "security-14": security14,
  "security-15": security15,
  "security-16": security16,
  "security-17": security17,
  "security-18": security18,
  "security-19": security19,
  "security-20": security20,
};

export default quizzes;
