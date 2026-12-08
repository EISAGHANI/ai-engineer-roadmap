import { describe, expect, it } from "vitest";
import { buildQuizRun, daysUntil, formatDuration, testName } from "@/lib/quiz-run";

describe("quiz run", () => {
  it("makes short snake_case test names", () => {
    expect(testName(1, "What does the KV cache store?")).toBe("test_q2_kv_cache_store");
    expect(testName(0, "Why is `softmax` applied row-wise in self-attention?")).toBe(
      "test_q1_softmax_applied_row_wise",
    );
    expect(testName(4, "???")).toBe("test_q5");
  });

  it("formats durations like pytest", () => {
    expect(formatDuration(9_400)).toBe("9.4s");
    expect(formatDuration(74_000)).toBe("1m 14s");
    expect(formatDuration(-5)).toBe("0.0s");
  });

  it("summarises failures first, as pytest does", () => {
    const run = buildQuizRun({
      path: "quiz/llm-03-self-attention",
      prompts: ["a", "b", "c", "d", "e"],
      correct: [true, true, false, true, true],
      durationMs: 74_000,
    });
    expect(run.command).toBe("pytest quiz/llm-03-self-attention");
    expect(run.passed).toBe(4);
    expect(run.failed).toBe(1);
    expect(run.summary).toBe("1 failed, 4 passed in 1m 14s");
    expect(buildQuizRun({ path: "x", prompts: ["a"], correct: [true], durationMs: 1000 }).summary).toBe("1 passed in 1.0s");
  });

  it("counts whole days until the next review", () => {
    const now = new Date("2026-12-07T10:00:00Z");
    expect(daysUntil("2026-12-14T10:00:00Z", now)).toBe(7);
    expect(daysUntil("2026-12-01T10:00:00Z", now)).toBe(0);
  });
});
