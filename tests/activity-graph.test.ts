import { describe, expect, it } from "vitest";
import { buildActivityGraph, countByDay, dayStreak, levelFor, monthStarts } from "@/lib/activity-graph";

describe("activity graph", () => {
  it("maps counts to five levels", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 40].map(levelFor)).toEqual([0, 1, 2, 2, 3, 3, 4, 4]);
  });

  it("counts events per local day and skips bad dates", () => {
    const m = countByDay([
      new Date(2026, 11, 7, 9).toISOString(),
      new Date(2026, 11, 7, 22).toISOString(),
      new Date(2026, 11, 6, 12).toISOString(),
      "not a date",
    ]);
    expect(m.get("2026-12-07")).toBe(2);
    expect(m.get("2026-12-06")).toBe(1);
    expect(m.size).toBe(2);
  });

  it("builds Monday-first weeks ending with this week", () => {
    const g = buildActivityGraph({
      activity: ["2026-12-01", "2026-12-07"],
      events: new Map([["2026-12-07", 4]]),
      today: "2026-12-09", // Wednesday
      weeks: 3,
    });
    expect(g.columns).toHaveLength(3);
    expect(g.columns[0]![0]!.day).toBe("2026-11-23");
    expect(g.columns[2]![0]!.day).toBe("2026-12-07");
    expect(g.columns[2]![0]!.level).toBe(3);
    expect(g.columns[1]![1]!.level).toBe(1); // 2026-12-01, active without events
    expect(g.columns[2]![3]!.future).toBe(true); // Thursday after "today"
    expect(g.activeDays).toBe(2);
  });

  it("counts a day streak, keeping yesterday's streak alive today", () => {
    const active = new Set(["2026-12-05", "2026-12-06", "2026-12-07"]);
    expect(dayStreak(active, "2026-12-07")).toBe(3);
    expect(dayStreak(active, "2026-12-08")).toBe(3);
    expect(dayStreak(active, "2026-12-09")).toBe(0);
  });

  it("labels the columns where a month starts", () => {
    const g = buildActivityGraph({ activity: [], events: new Map(), today: "2026-12-09", weeks: 6 });
    const starts = monthStarts(g.columns);
    expect(starts.map((s) => s.month)).toContain(11); // December
    expect(starts.every((s, i) => i === 0 || s.column > starts[i - 1]!.column)).toBe(true);
  });
});
