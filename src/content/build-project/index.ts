import type { AreaId } from "@/content/schema";
import agents from "./agents";
import evals from "./evals";
import llm from "./llm";
import rag from "./rag";
import systemDesign from "./system-design";
import type { AreaBuildProject } from "./types";

export type {
  AreaBuildProject,
  BuildCode,
  BuildStage,
  BuildStep,
} from "./types";

export const buildProjects: Partial<Record<AreaId, AreaBuildProject>> = {
  llm,
  rag,
  agents,
  evals,
  "system-design": systemDesign,
};

export function getBuildProject(area: AreaId): AreaBuildProject | undefined {
  return buildProjects[area];
}
