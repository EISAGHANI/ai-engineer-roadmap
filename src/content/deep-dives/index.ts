import type { DeepDive } from "./types";
import backend01 from "./backend-01";

/** Deep dives by concept id. English only for now; German pages show the English text. */
export const deepDives: Record<string, DeepDive> = {
  "backend-01": backend01,
};

export type { DeepDive, DeepDiveBlock, DeepDiveSection, DiagramSpec } from "./types";
