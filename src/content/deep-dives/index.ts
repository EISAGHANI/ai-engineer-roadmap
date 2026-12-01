import type { DeepDive } from "./types";
import backend01 from "./backend-01";
import llm from "./llm";
import rag from "./rag";
import agents from "./agents";
import evals from "./evals";
import systemDesign from "./system-design";
import security from "./security";
import deployment from "./deployment";
import backend from "./backend";

/**
 * Deep dives by concept id, shown on each concept's own page. English only for now;
 * German pages show the English text with a note. REST APIs (backend-01) is the long
 * hand-written template; the others are compact (about 5 minutes).
 */
export const deepDives: Record<string, DeepDive> = {
  ...llm,
  ...rag,
  ...agents,
  ...evals,
  ...systemDesign,
  ...security,
  ...deployment,
  ...backend,
  "backend-01": backend01,
};

export type { DeepDive, DeepDiveBlock, DeepDiveSection, DiagramSpec } from "./types";
