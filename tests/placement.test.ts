import { describe, expect, it } from "vitest";
import { AREA_IDS, type AreaId } from "@/content/schema";
import { placementConceptIds, recommendedArea, scorePlacement } from "@/lib/placement";

const areas: AreaId[] = ["backend", "llm", "rag", "agents", "evals", "system-design", "security", "deployment"];

describe("placement", () => {
  it("asks about concepts 03 and 08 of every area, in order", () => {
    const ids = placementConceptIds(areas);
    expect(ids).toHaveLength(16);
    expect(ids.slice(0, 4)).toEqual(["backend-03", "backend-08", "llm-03", "llm-08"]);
    expect(new Set(areas)).toEqual(new Set(AREA_IDS));
  });
  it("scores 0, 1 or 2 per area", () => {
    const perArea = scorePlacement({ "backend-03": true, "backend-08": true, "llm-03": true, "llm-08": false }, ["backend", "llm", "rag"]);
    expect(perArea).toEqual({ backend: 2, llm: 1, rag: 0 });
  });
  it("recommends the first area below 2/2, or null when all are 2", () => {
    expect(recommendedArea({ backend: 2, llm: 1, rag: 0 }, ["backend", "llm", "rag"])).toBe("llm");
    expect(recommendedArea({ backend: 2, llm: 2 }, ["backend", "llm"])).toBeNull();
  });
});
