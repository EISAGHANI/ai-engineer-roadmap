import { describe, expect, it } from "vitest";
import type { Quiz, QuizQuestion } from "@/content/schema";
import { buildReviewSession, pickQuestion } from "@/lib/review-session";
import type { QuizRecord } from "@/lib/review";

const q = (prompt: string): QuizQuestion => ({ prompt, options: ["a", "b", "c", "d"], correctAnswer: 0, explanation: "e" });
const quiz = (conceptId: string, sets = 1): Quiz => ({
  conceptId,
  questions: Array.from({ length: 5 }, (_, i) => q(`${conceptId} 0:${i}`)),
  retakes: Array.from({ length: sets - 1 }, (_, s) => Array.from({ length: 5 }, (_, i) => q(`${conceptId} ${s + 1}:${i}`))),
});
const rec = (lastReviewQ?: string): QuizRecord => ({
  lastScore: 3, total: 5, lastAt: "2026-11-01T00:00:00.000Z", box: 1, dueAt: "2026-11-02T00:00:00.000Z", lastReviewQ,
});

describe("pickQuestion", () => {
  it("returns a key and its question", () => {
    const p = pickQuestion(quiz("llm-03", 3), undefined, () => 0.99);
    expect(p.key).toBe("2:4");
    expect(p.question.prompt).toBe("llm-03 2:4");
  });
  it("never repeats lastKey when the quiz has more than one question", () => {
    for (const r of [0, 0.2, 0.5, 0.99]) {
      expect(pickQuestion(quiz("llm-03"), "0:0", () => r).key).not.toBe("0:0");
    }
    expect(pickQuestion(quiz("llm-03"), "0:0", () => 0).key).toBe("0:1");
  });
});

describe("buildReviewSession", () => {
  it("keeps due order", () => {
    const s = buildReviewSession(["rag-02", "llm-03"], [quiz("llm-03"), quiz("rag-02")], { "llm-03": rec(), "rag-02": rec() }, () => 0);
    expect(s.map((x) => x.conceptId)).toEqual(["rag-02", "llm-03"]);
  });
  it("skips concepts without a quiz", () => {
    const s = buildReviewSession(["rag-02", "llm-03"], [quiz("llm-03")], { "llm-03": rec(), "rag-02": rec() }, () => 0);
    expect(s.map((x) => x.conceptId)).toEqual(["llm-03"]);
  });
  it("avoids the concept's last review question", () => {
    const s = buildReviewSession(["llm-03"], [quiz("llm-03")], { "llm-03": rec("0:0") }, () => 0);
    expect(s[0].key).toBe("0:1");
  });
});
