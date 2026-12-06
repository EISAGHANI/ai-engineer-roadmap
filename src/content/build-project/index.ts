import type { AreaId } from "@/content/schema";
import agents from "./agents";
import backend from "./backend";
import deployment from "./deployment";
import evals from "./evals";
import llm from "./llm";
import rag from "./rag";
import security from "./security";
import systemDesign from "./system-design";
import type { AreaBuildProject } from "./types";

export type {
  AreaBuildProject,
  BuildCode,
  BuildStage,
  BuildStep,
} from "./types";

export const buildProjects: Record<AreaId, AreaBuildProject> = {
  llm,
  rag,
  agents,
  evals,
  "system-design": systemDesign,
  security,
  deployment,
  backend,
};

export function getBuildProject(area: AreaId): AreaBuildProject {
  return buildProjects[area];
}
