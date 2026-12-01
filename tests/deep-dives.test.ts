import { describe, expect, it } from "vitest";
import { concepts } from "@/content";
import { deepDives } from "@/content/deep-dives";
import { deepDiveFigures } from "@/components/deep-dive/figures";

describe("deep dives", () => {
  it("belong to real concepts, use known figures and unique section ids", () => {
    const ids = new Set(concepts.map((c) => c.id));
    for (const [id, dd] of Object.entries(deepDives)) {
      expect(ids.has(id), id).toBe(true);
      expect(dd.sections.length).toBeGreaterThan(0);
      const sectionIds = dd.sections.map((s) => s.id);
      expect(new Set(sectionIds).size, `${id} section ids`).toBe(sectionIds.length);
      for (const s of dd.sections) {
        for (const b of s.blocks) {
          if (b.type === "figure") expect(deepDiveFigures[b.figure], `${id}: figure ${b.figure}`).toBeDefined();
          if (b.type === "table") for (const row of b.rows) expect(row.length, `${id}: table row`).toBe(b.headers.length);
        }
      }
    }
  });
});
