import { describe, expect, it } from "vitest";
import { nextConcept, type ContinueItem } from "@/lib/continue";
import type { AreaId } from "@/content/schema";

const item = (area: AreaId, number: number): ContinueItem => ({
  id: `${area}-${String(number).padStart(2, "0")}`,
  area,
  areaName: area,
  slug: `${area}-${number}`,
  number,
  name: `${area} ${number}`,
});
const items = [
  ...Array.from({ length: 20 }, (_, i) => item("backend", i + 1)),
  ...Array.from({ length: 20 }, (_, i) => item("llm", i + 1)),
];
const iso = "2026-12-01T10:00:00.000Z";

describe("nextConcept", () => {
  it("returns the first item when nothing is used", () => {
    expect(nextConcept(items, {})?.id).toBe("backend-01");
  });
  it("skips used concepts in order", () => {
    expect(nextConcept(items, { "backend-01": iso })?.id).toBe("backend-02");
  });
  it("returns null when all are used", () => {
    expect(nextConcept(items, Object.fromEntries(items.map((i) => [i.id, iso])))).toBeNull();
  });
  it("skips concepts 01-10 of an area scored 2/2 in placement", () => {
    expect(nextConcept(items, {}, { backend: 2 })?.id).toBe("backend-11");
  });
  it("does not skip concepts 11-20 or areas scored 1", () => {
    const usedEleven = Object.fromEntries(items.filter((i) => i.area === "backend").map((i) => [i.id, iso]));
    delete usedEleven["backend-11"];
    expect(nextConcept(items, usedEleven, { backend: 2 })?.id).toBe("backend-11");
    expect(nextConcept(items, {}, { backend: 1 })?.id).toBe("backend-01");
  });
});
