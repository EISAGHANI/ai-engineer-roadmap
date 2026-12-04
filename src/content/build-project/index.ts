import type { AreaId } from "@/content/schema";
import agents from "./agents";
import llm from "./llm";
import rag from "./rag";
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
};

export function getBuildProject(area: AreaId): AreaBuildProject | undefined {
  return buildProjects[area];
}
