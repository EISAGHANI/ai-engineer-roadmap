/** One hand-written quiz question. `correctAnswer` is 0-based (0 = A … 3 = D). */
export interface CustomQuizQuestion {
  prompt: string;
  options: [string, string, string, string];
  correctAnswer: 0 | 1 | 2 | 3;
  explanation: string;
}

/** Three sets of five questions; set 1 is shown first, sets 2 and 3 on "Try a new set". */
export type CustomQuiz = [CustomQuizQuestion[], CustomQuizQuestion[], CustomQuizQuestion[]];
