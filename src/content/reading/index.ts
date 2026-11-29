import type { ReadingLink } from "../schema";
import llm from "./llm";
import rag from "./rag";
import agents from "./agents";
import evals from "./evals";
import systemDesign from "./system-design";
import security from "./security";
import deployment from "./deployment";
import backend from "./backend";

/** Further-reading links keyed by concept id (e.g. "llm-01"). */
export type ReadingList = Record<string, ReadingLink[]>;

/**
 * All further-reading links, merged into the concepts in ../index.ts.
 * Kept apart from the concept files so links can be checked and updated
 * without touching the explanations. Run `npm run check:links` after edits.
 */
const reading: ReadingList = {
  ...llm,
  ...rag,
  ...agents,
  ...evals,
  ...systemDesign,
  ...security,
  ...deployment,
  ...backend,
};

export default reading;
