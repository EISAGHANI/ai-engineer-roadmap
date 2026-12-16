import type { CustomQuiz } from "../types";
import rag01 from "./rag-01";
import rag02 from "./rag-02";
import rag03 from "./rag-03";
import rag04 from "./rag-04";
import rag05 from "./rag-05";

/** Hand-written topic quizzes for the rag area, keyed by concept id. */
const quizzes: Record<string, CustomQuiz> = {
  "rag-01": rag01,
  "rag-02": rag02,
  "rag-03": rag03,
  "rag-04": rag04,
  "rag-05": rag05,
};

export default quizzes;
