import { describe, expect, it } from "vitest";
import { relativeDays } from "@/lib/utils";

const now = new Date("2026-12-04T12:00:00.000Z");

describe("relativeDays", () => {
  it("says today, yesterday or N days ago", () => {
    expect(relativeDays("2026-12-04T03:00:00.000Z", "en", now)).toBe("today");
    expect(relativeDays("2026-12-03T10:00:00.000Z", "en", now)).toBe("yesterday");
    expect(relativeDays("2026-12-01T12:00:00.000Z", "en", now)).toBe("3 days ago");
    expect(relativeDays("2026-12-01T12:00:00.000Z", "de", now)).toBe("vor 3 Tagen");
  });
});
