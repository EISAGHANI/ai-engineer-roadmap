import { describe, expect, it } from "vitest";
import { concepts } from "@/content";
import { deepDives } from "@/content/deep-dives";
import { deepDiveFigures } from "@/components/deep-dive/figures";

describe("deep dives", () => {
  it("cover all 160 concepts", () => {
    for (const c of concepts) expect(deepDives[c.id], c.id).toBeDefined();
  });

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
          if (b.type === "diagram" && b.diagram.kind === "flow") {
            expect(b.diagram.nodes.length, `${id}: flow nodes`).toBeGreaterThanOrEqual(2);
            expect(b.diagram.nodes.length, `${id}: flow nodes`).toBeLessThanOrEqual(5);
          }
          if (b.type === "diagram" && b.diagram.kind === "sequence") {
            for (const st of b.diagram.steps) {
              expect(st.from, `${id}: sequence actor`).toBeLessThan(b.diagram.actors.length);
              expect(st.to, `${id}: sequence actor`).toBeLessThan(b.diagram.actors.length);
            }
          }
          if (b.type === "table") for (const row of b.rows) expect(row.length, `${id}: table row`).toBe(b.headers.length);
        }
      }
    }
  });
});
