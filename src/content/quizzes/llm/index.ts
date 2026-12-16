import type { CustomQuiz } from "../types";
import llm01 from "./llm-01";
import llm02 from "./llm-02";
import llm03 from "./llm-03";
import llm04 from "./llm-04";
import llm05 from "./llm-05";
import llm06 from "./llm-06";
import llm07 from "./llm-07";
import llm08 from "./llm-08";
import llm09 from "./llm-09";
import llm10 from "./llm-10";
import llm11 from "./llm-11";
import llm12 from "./llm-12";
import llm13 from "./llm-13";
import llm14 from "./llm-14";
import llm15 from "./llm-15";
import llm16 from "./llm-16";
import llm17 from "./llm-17";
import llm18 from "./llm-18";
import llm19 from "./llm-19";
import llm20 from "./llm-20";

/** Hand-written topic quizzes for the LLM area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "llm-01": llm01,
  "llm-02": llm02,
  "llm-03": llm03,
  "llm-04": llm04,
  "llm-05": llm05,
  "llm-06": llm06,
  "llm-07": llm07,
  "llm-08": llm08,
  "llm-09": llm09,
  "llm-10": llm10,
  "llm-11": llm11,
  "llm-12": llm12,
  "llm-13": llm13,
  "llm-14": llm14,
  "llm-15": llm15,
  "llm-16": llm16,
  "llm-17": llm17,
  "llm-18": llm18,
  "llm-19": llm19,
  "llm-20": llm20,
};

export default quizzes;
