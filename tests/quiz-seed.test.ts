import { describe, expect, it } from "vitest";
import { concepts } from "@/content";
import { buildQuizSeedRows } from "@/lib/quiz-seed";

describe("topic quiz generator", () => {
  const rows = buildQuizSeedRows(concepts);

  it("builds 3 sets of 5 questions for all 160 concepts", () => {
    expect(rows).toHaveLength(160 * 3 * 5);
  });

  it("gives every question four different, non-empty options and a valid answer", () => {
    for (const r of rows) {
      const id = `${r.conceptId} ${r.setIndex}.${r.questionIndex}`;
      expect(new Set(r.options).size, id).toBe(4);
      expect(r.options.every((o) => o.trim().length > 0), id).toBe(true);
      expect(r.correctAnswer, id).toBeGreaterThanOrEqual(0);
      expect(r.correctAnswer, id).toBeLessThan(4);
    }
  });

  it("spreads the correct answer over all four positions", () => {
    const counts = [0, 0, 0, 0];
    for (const r of rows) counts[r.correctAnswer] += 1;
    for (const n of counts) expect(n).toBeGreaterThan(rows.length * 0.15);
  });

  it("is deterministic between builds", () => {
    expect(buildQuizSeedRows(concepts)).toEqual(rows);
  });
});

describe("hand-written topic quizzes", () => {
  it("are valid: 3 sets of 5, four different options, answer in range", async () => {
    const { customQuizzes } = await import("@/content/quizzes");
    const known = new Set(concepts.map((c) => c.id));
    for (const [id, sets] of Object.entries(customQuizzes)) {
      expect(known.has(id), id).toBe(true);
      expect(sets).toHaveLength(3);
      for (const set of sets) {
        expect(set).toHaveLength(5);
        for (const q of set) {
          expect(new Set(q.options).size, q.prompt).toBe(4);
          expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
          expect(q.correctAnswer).toBeLessThan(4);
        }
      }
    }
  });

  it("replace the generated questions for Self-Attention", async () => {
    const { default: selfAttention } = await import("@/content/quizzes/llm-03");
    const rows = buildQuizSeedRows(concepts).filter((r) => r.conceptId === "llm-03");
    expect(rows).toHaveLength(15);
    expect(rows[0].prompt).toBe(selfAttention[0][0].prompt);
    expect(rows.map((r) => "ABCD"[r.correctAnswer]).join("")).toBe("BCADCBADACBDBDA");
  });
});
