import { describe, expect, it } from "vitest";
import { addActivityDay, localDay, weekProgress, weekStart, weeksInARow } from "@/lib/weekly-goal";

describe("weekly goal", () => {
  it("weekStart is the Monday of the week", () => {
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // Sunday
    expect(weekStart("2026-12-07")).toBe("2026-12-07"); // Monday
    expect(weekStart("2027-01-01")).toBe("2026-12-28"); // Friday across a year change
  });
  it("localDay uses local time, not UTC", () => {
    const late = new Date(2026, 11, 6, 23, 30);
    const early = new Date(2026, 11, 7, 0, 10);
    expect(localDay(late)).toBe("2026-12-06");
    expect(localDay(early)).toBe("2026-12-07");
    expect(weekStart(localDay(late))).not.toBe(weekStart(localDay(early)));
  });
  it("weekProgress counts distinct days in this week only", () => {
    const p = weekProgress(["2026-11-29", "2026-11-30", "2026-12-02", "2026-12-02", "2026-12-04"], "2026-12-04");
    expect(p.count).toBe(3);
    expect(p.met).toBe(true);
    expect(p.days).toEqual([true, false, true, false, true, false, false]);
  });
  it("weeksInARow counts met weeks, the current one only once met", () => {
    const prev2 = ["2026-11-16", "2026-11-17", "2026-11-18"];
    const prev1 = ["2026-11-23", "2026-11-25", "2026-11-29"];
    expect(weeksInARow([...prev2, ...prev1, "2026-12-01", "2026-12-02"], "2026-12-04")).toBe(2);
    expect(weeksInARow([...prev2, ...prev1, "2026-12-01", "2026-12-02", "2026-12-03"], "2026-12-04")).toBe(3);
    expect(weeksInARow([...prev2, "2026-12-01"], "2026-12-04")).toBe(0);
  });
  it("addActivityDay dedupes, sorts and keeps the newest 400", () => {
    expect(addActivityDay(["2026-12-02", "2026-12-01"], "2026-12-02")).toEqual(["2026-12-01", "2026-12-02"]);
    const many = Array.from({ length: 400 }, (_, i) => localDay(new Date(2025, 0, 1 + i)));
    const out = addActivityDay(many, "2026-12-04");
    expect(out).toHaveLength(400);
    expect(out[399]).toBe("2026-12-04");
    expect(out[0]).toBe(many[1]);
  });
});
