import type { AreaId } from "@/content/schema";

export interface ContinueItem {
  id: string;
  area: AreaId;
  areaName: string;
  slug: string;
  number: number;
  name: string;
}

/**
 * The first concept, in learning order, that is not ticked. Areas the start check
 * scored 2/2 skip their basics (01-10). Never ticks anything.
 */
export function nextConcept(
  items: ContinueItem[],
  used: Record<string, string>,
  placement?: Partial<Record<AreaId, 0 | 1 | 2>>,
): ContinueItem | null {
  return (
    items.find((i) => !used[i.id] && !(i.number <= 10 && placement?.[i.area] === 2)) ?? null
  );
}
