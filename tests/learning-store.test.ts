import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { backfillActivity, useLearning } from "@/lib/learning-store";
import { localDay } from "@/lib/weekly-goal";

const empty = { quiz: {}, activity: [], placement: null, pending: [] };

describe("useLearning", () => {
  beforeEach(() => useLearning.setState(empty));
  afterEach(() => vi.unstubAllGlobals());

  it("recordQuiz stores a record and an activity day and queues both ops", () => {
    useLearning.getState().recordQuiz("llm-03", 5, 5);
    const s = useLearning.getState();
    expect(s.quiz["llm-03"]).toMatchObject({ lastScore: 5, total: 5, box: 2 });
    expect(s.activity).toEqual([localDay()]);
    expect(s.pending.map((o) => ("key" in o ? o.key : o.kind))).toEqual(["quiz:llm-03", `day:${localDay()}`]);
  });

  it("recordActivity adds today only once", () => {
    useLearning.getState().recordActivity();
    useLearning.getState().recordActivity();
    expect(useLearning.getState().activity).toEqual([localDay()]);
    expect(useLearning.getState().pending).toHaveLength(1);
  });

  it("recordReview updates the box but not lastScore", () => {
    useLearning.setState({
      ...empty,
      quiz: { "llm-03": { lastScore: 2, total: 5, lastAt: "2026-11-01T00:00:00.000Z", box: 1, dueAt: "2026-11-02T00:00:00.000Z" } },
    });
    useLearning.getState().recordReview("llm-03", true, "0:1");
    expect(useLearning.getState().quiz["llm-03"]).toMatchObject({ box: 2, lastScore: 2, lastReviewQ: "0:1" });
  });

  it("replaceAll keeps valid entries and ignores malformed ones", () => {
    useLearning.getState().replaceAll({
      quiz: {
        "llm-03": { lastScore: 4, total: 5, lastAt: "2026-11-01T00:00:00.000Z", box: 1, dueAt: "2026-11-02T00:00:00.000Z" },
        "llm-04": { lastScore: "x" },
      },
      activity: ["2026-11-01", "not-a-day"],
      placement: { at: "2026-11-01T00:00:00.000Z", perArea: { llm: 2, nope: 9 } },
    });
    const s = useLearning.getState();
    expect(Object.keys(s.quiz)).toEqual(["llm-03"]);
    expect(s.activity).toEqual(["2026-11-01"]);
    expect(s.placement).toEqual({ at: "2026-11-01T00:00:00.000Z", perArea: { llm: 2 } });
    expect(s.pending[0].kind).toBe("clear");
  });

  it("syncWithServer rebuilds from the server copy plus pending", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init?: RequestInit) =>
        !init?.method
          ? new Response(
              JSON.stringify({
                synced: true,
                quiz: { "rag-02": { lastScore: 3, total: 5, lastAt: "2026-11-01T00:00:00.000Z", box: 1, dueAt: "2026-11-02T00:00:00.000Z" } },
                activity: ["2026-11-01"],
                placement: null,
              }),
            )
          : new Response(JSON.stringify({ ok: true, synced: true })),
      ),
    );
    useLearning.setState({ ...empty, activity: ["2020-01-01"] });
    useLearning.getState().recordQuiz("llm-03", 1, 5);
    await useLearning.getState().syncWithServer();
    const s = useLearning.getState();
    expect(Object.keys(s.quiz).sort()).toEqual(["llm-03", "rag-02"]);
    expect(s.activity).toEqual(["2026-11-01", localDay()]);
    expect(s.pending).toEqual([]);
  });

  it("addDays adds only new days and never queues a clear", () => {
    useLearning.setState({ ...empty, activity: ["2026-11-01"] });
    useLearning.getState().addDays(["2026-11-01", "2026-11-03"]);
    const s = useLearning.getState();
    expect(s.activity).toEqual(["2026-11-01", "2026-11-03"]);
    expect(s.pending.map((o) => o.kind)).toEqual(["set"]);
  });

  it("exportData returns quiz, activity and placement", () => {
    useLearning.getState().recordQuiz("llm-03", 5, 5);
    expect(Object.keys(useLearning.getState().exportData())).toEqual(["quiz", "activity", "placement"]);
  });
});

describe("backfillActivity", () => {
  it("adds local days from used timestamps", () => {
    const iso = new Date(2026, 10, 3, 9).toISOString();
    expect(backfillActivity({ "llm-01": iso, "llm-02": iso }, ["2026-11-01"])).toEqual(["2026-11-01", "2026-11-03"]);
  });
});

describe("signing out (learning)", () => {
  it("clearLocal empties quiz, activity, placement and pending without queuing a clear", () => {
    useLearning.setState(empty);
    useLearning.getState().recordQuiz("llm-03", 5, 5);
    useLearning.getState().setPlacement({ at: "2026-11-01T00:00:00.000Z", perArea: { llm: 2 } });
    useLearning.getState().clearLocal();
    expect(useLearning.getState()).toMatchObject({ quiz: {}, activity: [], placement: null, pending: [] });
  });
});
