import type { AreaId } from "@/content/schema";
import llm from "./llm";
import type { AreaBuildProject } from "./types";

export type {
  AreaBuildProject,
  BuildCode,
  BuildStage,
  BuildStep,
} from "./types";

export const buildProjects: Partial<Record<AreaId, AreaBuildProject>> = {
  llm,
};

export function getBuildProject(area: AreaId): AreaBuildProject | undefined {
  return buildProjects[area];
}
