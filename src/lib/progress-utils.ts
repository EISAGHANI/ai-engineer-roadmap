/** Pure helpers over the persisted progress state (no React, no browser APIs). */

/** Count of used concepts, optionally within one area (ids look like "llm-05"). */
export function countUsed(used: Record<string, string>, areaId?: string) {
  const keys = Object.keys(used);
  if (!areaId) return keys.length;
  return keys.filter((k) => k.startsWith(`${areaId}-`)).length;
}

