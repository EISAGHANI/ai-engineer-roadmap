import { describe, expect, it } from "vitest";
import { applyQuizResult, applyReviewAnswer, dueConcepts, nextDueAt, type QuizRecord } from "@/lib/review";

const now = new Date("2026-12-04T12:00:00.000Z");
const plusDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000).toISOString();

describe("applyQuizResult", () => {
  it("first quiz all right goes to box 2, due in 7 days", () => {
    expect(applyQuizResult(undefined, 5, 5, now)).toMatchObject({ box: 2, dueAt: plusDays(now, 7), lastScore: 5, total: 5 });
  });
  it("first quiz with a miss goes to box 1, due tomorrow", () => {
    expect(applyQuizResult(undefined, 4, 5, now)).toMatchObject({ box: 1, dueAt: plusDays(now, 1) });
  });
  it("early retake does not move the box", () => {
    const rec = applyQuizResult(undefined, 3, 5, now);
    const later = new Date(now.getTime() + 3_600_000);
    const retake = applyQuizResult(rec, 5, 5, later);
    expect(retake.box).toBe(1);
    expect(retake.dueAt).toBe(rec.dueAt);
    expect(retake.lastScore).toBe(5);
    expect(retake.lastAt).toBe(later.toISOString());
  });
  it("a due retake all right moves up a box; box 3 stays 3 with 30 days", () => {
    const rec: QuizRecord = { lastScore: 5, total: 5, lastAt: now.toISOString(), box: 3, dueAt: now.toISOString() };
    expect(applyQuizResult(rec, 5, 5, now)).toMatchObject({ box: 3, dueAt: plusDays(now, 30) });
    expect(applyQuizResult({ ...rec, box: 1 }, 5, 5, now)).toMatchObject({ box: 2, dueAt: plusDays(now, 7) });
  });
  it("a due retake with a miss goes back to box 1", () => {
    const rec: QuizRecord = { lastScore: 5, total: 5, lastAt: now.toISOString(), box: 3, dueAt: now.toISOString() };
    expect(applyQuizResult(rec, 4, 5, now)).toMatchObject({ box: 1, dueAt: plusDays(now, 1) });
  });
});

describe("applyReviewAnswer", () => {
  const rec: QuizRecord = { lastScore: 3, total: 5, lastAt: "2026-11-01T00:00:00.000Z", box: 1, dueAt: now.toISOString() };
  it("right moves up a box and remembers the question, keeping lastScore", () => {
    const r = applyReviewAnswer(rec, true, "0:2", now);
    expect(r).toMatchObject({ box: 2, dueAt: plusDays(now, 7), lastReviewQ: "0:2", lastScore: 3, total: 5, lastAt: rec.lastAt });
  });
  it("wrong goes to box 1, due tomorrow", () => {
    expect(applyReviewAnswer({ ...rec, box: 3 }, false, "1:0", now)).toMatchObject({ box: 1, dueAt: plusDays(now, 1) });
  });
});

describe("dueConcepts", () => {
  const mk = (dueAt: string): QuizRecord => ({ lastScore: 1, total: 5, lastAt: dueAt, box: 1, dueAt });
  it("returns due concepts oldest first, capped at the limit", () => {
    const quiz = {
      a: mk("2026-12-03T00:00:00.000Z"),
      b: mk("2026-12-01T00:00:00.000Z"),
      c: mk("2026-12-05T00:00:00.000Z"),
      ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`x${i}`, mk("2026-11-20T00:00:00.000Z")])),
    };
    const due = dueConcepts(quiz, now);
    expect(due).toHaveLength(10);
    expect(dueConcepts({ a: quiz.a, b: quiz.b, c: quiz.c }, now)).toEqual(["b", "a"]);
  });
  it("nextDueAt returns the earliest future due date or null", () => {
    expect(nextDueAt({ c: mk("2026-12-09T00:00:00.000Z"), d: mk("2026-12-06T00:00:00.000Z") })).toBe("2026-12-06T00:00:00.000Z");
    expect(nextDueAt({})).toBeNull();
  });
});
