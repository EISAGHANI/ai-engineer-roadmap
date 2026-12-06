import type { getContent } from "@/content/localized";
import type { ContinueItem } from "./continue";

/** All 160 concepts in learning order, for the Continue button. Server only. */
export function continueItems(content: ReturnType<typeof getContent>): ContinueItem[] {
  return content.areasInLearningOrder.flatMap((a) =>
    content
      .getConceptsForArea(a.id)
      .slice()
      .sort((x, y) => x.number - y.number)
      .map((c) => ({ id: c.id, area: a.id, areaName: a.name, slug: c.slug, number: c.number, name: c.name })),
  );
}
