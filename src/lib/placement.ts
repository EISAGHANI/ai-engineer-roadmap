import type { AreaId } from "@/content/schema";
import type { Placement } from "./learning-data";

/** The start check asks one question about concept 03 and one about concept 08 of each area. */
export const PLACEMENT_CONCEPTS = ["03", "08"] as const;

export function placementConceptIds(areas: AreaId[]): string[] {
  return areas.flatMap((a) => PLACEMENT_CONCEPTS.map((n) => `${a}-${n}`));
}

export function scorePlacement(answers: Record<string, boolean>, areas: AreaId[]): Placement["perArea"] {
  return Object.fromEntries(
    areas.map((a) => [a, PLACEMENT_CONCEPTS.filter((n) => answers[`${a}-${n}`]).length as 0 | 1 | 2]),
  );
}

export function recommendedArea(perArea: Placement["perArea"], areas: AreaId[]): AreaId | null {
  return areas.find((a) => (perArea[a] ?? 0) < 2) ?? null;
}
