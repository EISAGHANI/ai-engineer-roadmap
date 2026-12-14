import { describe, expect, it } from "vitest";
import { concepts } from "@/content";
import { customQuizzes } from "@/content/quizzes";

/**
 * Quality gate for hand-written topic quizzes (rules in docs/quiz-authoring.md).
 * Thresholds are calibrated on the reviewed quizzes for llm-03 and llm-04.
 * Run one area while writing: npx vitest run tests/quiz-quality.test.ts -t "rag-"
 */

const BANNED_OPTION = /\b(all|none|both) of the above\b|\bboth [a-d] and [a-d]\b/i;
/** Prompts of the old generated questions: they test the site, not the concept. */
const TEMPLATE_PROMPT =
  /which area of the roadmap|when should you tick|in which part of the .* area|which of these concepts is also in|which concept is not part of|which one-liner from the roadmap|which simple explanation fits/i;

const known = new Set(concepts.map((c) => c.id));

for (const [id, sets] of Object.entries(customQuizzes)) {
  describe(`quiz ${id}`, () => {
    const questions = sets.flat();
    const where = (s: number, q: number) => `${id} set ${s + 1} question ${q + 1}`;

    it("belongs to a real concept and has 3 sets of 5 questions", () => {
      expect(known.has(id), `${id} is not a concept id`).toBe(true);
      expect(sets).toHaveLength(3);
      sets.forEach((set, s) => expect(set, `${id} set ${s + 1}`).toHaveLength(5));
    });

    it("has well-formed questions", () => {
      sets.forEach((set, s) =>
        set.forEach((q, i) => {
          const at = where(s, i);
          expect(q.options, at).toHaveLength(4);
          expect(new Set(q.options.map((o) => o.trim().toLowerCase())).size, `${at}: options must differ`).toBe(4);
          expect(q.options.every((o) => o.trim().length > 0 && o.length <= 220), `${at}: option length`).toBe(true);
          expect([0, 1, 2, 3], at).toContain(q.correctAnswer);
          expect(q.prompt.trim().length, `${at}: prompt length`).toBeGreaterThanOrEqual(15);
          expect(q.prompt.length, `${at}: prompt length`).toBeLessThanOrEqual(450);
          expect(q.explanation.trim().length, `${at}: explanation length`).toBeGreaterThanOrEqual(20);
          expect(q.explanation.length, `${at}: explanation length`).toBeLessThanOrEqual(300);
          expect(q.options.some((o) => BANNED_OPTION.test(o)), `${at}: no "all/none of the above"`).toBe(false);
          expect(TEMPLATE_PROMPT.test(q.prompt), `${at}: roadmap trivia, not a concept question`).toBe(false);
          const correct = q.options[q.correctAnswer].trim().toLowerCase();
          if (correct.length > 12) {
            expect(q.prompt.toLowerCase().includes(correct), `${at}: prompt gives the answer away`).toBe(false);
          }
        }),
      );
    });

    it("asks 15 different questions with 15 different answers", () => {
      expect(new Set(questions.map((q) => q.prompt.trim().toLowerCase())).size).toBe(15);
      expect(new Set(questions.map((q) => q.options[q.correctAnswer].trim().toLowerCase())).size).toBe(15);
    });

    it("spreads the correct answer evenly over A-D", () => {
      const counts = [0, 0, 0, 0];
      for (const q of questions) counts[q.correctAnswer] += 1;
      for (const n of counts) {
        expect(n, `${id} answer positions ${counts.join("/")} (each must be 3 or 4)`).toBeGreaterThanOrEqual(3);
        expect(n, `${id} answer positions ${counts.join("/")} (each must be 3 or 4)`).toBeLessThanOrEqual(4);
      }
      sets.forEach((set, s) => {
        const inSet = [0, 0, 0, 0];
        for (const q of set) inSet[q.correctAnswer] += 1;
        expect(Math.max(...inSet), `${id} set ${s + 1} uses one letter more than twice`).toBeLessThanOrEqual(2);
      });
    });

    it("does not give the answer away by option length", () => {
      sets.forEach((set, s) =>
        set.forEach((q, i) => {
          const correct = q.options[q.correctAnswer].length;
          const longestWrong = Math.max(...q.options.filter((_, j) => j !== q.correctAnswer).map((o) => o.length));
          expect(correct / longestWrong, `${where(s, i)}: correct option is much longer than the others`).toBeLessThanOrEqual(1.15);
        }),
      );
      const strictly = (pick: (lens: number[]) => number) =>
        questions.filter((q) => {
          const lens = q.options.map((o) => o.length);
          const c = lens[q.correctAnswer];
          return c === pick(lens) && lens.filter((l) => l === c).length === 1;
        }).length;
      expect(strictly((l) => Math.max(...l)), `${id}: correct option is the longest too often`).toBeLessThanOrEqual(5);
      expect(strictly((l) => Math.min(...l)), `${id}: correct option is the shortest too often`).toBeLessThanOrEqual(7);
    });
  });
}

describe("quiz coverage", () => {
  it("reports how many concepts have hand-written quizzes", () => {
    const missing = concepts.filter((c) => !customQuizzes[c.id]).map((c) => c.id);
    expect(missing.length + Object.keys(customQuizzes).length).toBe(concepts.length);
  });
});
