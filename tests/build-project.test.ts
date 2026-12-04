import { describe, expect, it } from "vitest";
import { areas, concepts } from "@/content";
import { AREA_IDS, type AreaId } from "@/content/schema";
import {
  buildProjects,
  getBuildProject,
  type AreaBuildProject,
  type BuildCode,
} from "@/content/build-project";

const VALID_SHIKI_LANGS = new Set([
  "python",
  "bash",
  "powershell",
  "toml",
  "yaml",
  "json",
  "markdown",
  "dockerfile",
  "nginx",
  "text",
]);

function assertValidCodeBlocks(blocks: BuildCode[], label: string) {
  expect(blocks.length, `${label} code blocks`).toBeGreaterThan(0);
  for (const [idx, block] of blocks.entries()) {
    expect(
      VALID_SHIKI_LANGS.has(block.lang),
      `${label} code[${idx}] has unsupported lang "${block.lang}"`,
    ).toBe(true);
    expect(
      block.source.trim().length,
      `${label} code[${idx}] source should be non-empty`,
    ).toBeGreaterThan(0);
  }
}

export function assertValidAreaProject(areaId: AreaId, project: AreaBuildProject) {
  expect(areas.some((a) => a.id === areaId), `unknown area ${areaId}`).toBe(true);
  expect(project.area).toBe(areaId);
  expect(project.name.trim().length, `${areaId} project.name`).toBeGreaterThan(0);
  expect(project.repo, `${areaId} project.repo`).toMatch(/^[a-z0-9-]+$/);
  expect(project.pitch.trim().length, `${areaId} project.pitch`).toBeGreaterThanOrEqual(40);
  expect(project.stack.length, `${areaId} project.stack`).toBeGreaterThanOrEqual(3);
  expect(
    project.prerequisites.length,
    `${areaId} project.prerequisites`,
  ).toBeGreaterThanOrEqual(3);

  expect(project.setup.length, `${areaId} project.setup`).toBeGreaterThanOrEqual(5);
  for (const [idx, step] of project.setup.entries()) {
    const label = `${areaId}.setup[${idx}]`;
    expect(step.title.trim().length, `${label}.title`).toBeGreaterThan(0);
    expect(step.instruction.trim().length, `${label}.instruction`).toBeGreaterThanOrEqual(30);
    expect(step.why.trim().length, `${label}.why`).toBeGreaterThanOrEqual(40);
    if (step.code) {
      assertValidCodeBlocks(step.code, label);
    }
  }

  const hasOptionalGithubStep = project.setup.some((step) => {
    if (step.optional !== true) return false;
    const combined = [
      step.title,
      step.instruction,
      ...(step.code ?? []).map((c) => c.source),
    ].join("\n");
    return (
      combined.includes("GitHub") ||
      combined.includes("gh repo create") ||
      combined.includes("git remote add")
    );
  });
  expect(hasOptionalGithubStep, `${areaId} setup needs an optional GitHub step`).toBe(true);

  for (let baseNum = 1; baseNum <= 10; baseNum++) {
    expect(
      project.stages[baseNum],
      `${areaId}.stages[${baseNum}] should not exist for base concepts`,
    ).toBeUndefined();
  }

  const stageNumbers = Object.keys(project.stages)
    .map(Number)
    .sort((a, b) => a - b);
  expect(stageNumbers, `${areaId} stage keys`).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20]);

  const seenCommits = new Set<string>();
  const areaConcepts = new Map(
    concepts.filter((c) => c.area === areaId).map((c) => [c.number, c]),
  );

  for (const n of [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
    const concept = areaConcepts.get(n);
    expect(concept?.tier, `${areaId}-${n} should be a production concept`).toBe("production");

    const stage = project.stages[n];
    expect(stage, `${areaId}.stages[${n}]`).toBeDefined();
    expect(stage.goal.trim().length, `${areaId}.stages[${n}].goal`).toBeGreaterThanOrEqual(30);
    expect(stage.steps.length, `${areaId}.stages[${n}].steps`).toBeGreaterThanOrEqual(3);

    let stepsWithCode = 0;
    for (const [idx, step] of stage.steps.entries()) {
      const label = `${areaId}.stages[${n}].steps[${idx}]`;
      expect(step.title.trim().length, `${label}.title`).toBeGreaterThan(0);
      expect(step.instruction.trim().length, `${label}.instruction`).toBeGreaterThanOrEqual(30);
      expect(step.why.trim().length, `${label}.why`).toBeGreaterThanOrEqual(40);
      if (step.code && step.code.length > 0) {
        assertValidCodeBlocks(step.code, label);
        stepsWithCode++;
      }
    }
    expect(
      stepsWithCode,
      `${areaId}.stages[${n}] needs at least 2 steps with code`,
    ).toBeGreaterThanOrEqual(2);

    expect(stage.test.length, `${areaId}.stages[${n}].test`).toBeGreaterThanOrEqual(1);
    let hasTestCode = false;
    for (const [idx, testStep] of stage.test.entries()) {
      const label = `${areaId}.stages[${n}].test[${idx}]`;
      expect(testStep.title.trim().length, `${label}.title`).toBeGreaterThan(0);
      expect(testStep.instruction.trim().length, `${label}.instruction`).toBeGreaterThan(0);
      expect(testStep.why.trim().length, `${label}.why`).toBeGreaterThan(0);
      if (testStep.code && testStep.code.length > 0) {
        assertValidCodeBlocks(testStep.code, label);
        hasTestCode = true;
      }
    }
    expect(hasTestCode, `${areaId}.stages[${n}].test needs at least one code block`).toBe(true);

    const commitPattern = new RegExp(`^feat\\(${areaId}-${n}\\): [^"]{10,}$`);
    expect(stage.commit, `${areaId}.stages[${n}].commit`).toMatch(commitPattern);
    expect(
      seenCommits.has(stage.commit),
      `${areaId}.stages[${n}].commit must be unique`,
    ).toBe(false);
    seenCommits.add(stage.commit);
  }

  expect(project.finale.summary.trim().length, `${areaId}.finale.summary`).toBeGreaterThanOrEqual(
    40,
  );
  expect(project.finale.checklist.length, `${areaId}.finale.checklist`).toBeGreaterThanOrEqual(5);
  expect(project.finale.nextIdeas.length, `${areaId}.finale.nextIdeas`).toBeGreaterThanOrEqual(2);
}

describe("build-a-project content", () => {
  it("validates the llm DocExtract project across concepts 11-20", () => {
    const project = getBuildProject("llm");
    expect(project).toBeDefined();
    expect(buildProjects.llm).toBe(project);
    assertValidAreaProject("llm", project!);
  });

  it("does not include base concepts 1-10 in project stages", () => {
    const project = getBuildProject("llm")!;
    expect(project.stages[1]).toBeUndefined();
    expect(project.stages[10]).toBeUndefined();
  });

  it("validates the rag DocuAsk project across concepts 11-20", () => {
    const project = getBuildProject("rag");
    expect(project).toBeDefined();
    expect(buildProjects.rag).toBe(project);
    assertValidAreaProject("rag", project!);
  });

  it("validates the agents ResearchDesk project across concepts 11-20", () => {
    const project = getBuildProject("agents");
    expect(project).toBeDefined();
    expect(buildProjects.agents).toBe(project);
    assertValidAreaProject("agents", project!);
  });

  it("validates the evals EvalHarness project across concepts 11-20", () => {
    const project = getBuildProject("evals");
    expect(project).toBeDefined();
    expect(buildProjects.evals).toBe(project);
    assertValidAreaProject("evals", project!);
  });

  it("validates the system-design ModelGate project across concepts 11-20", () => {
    const project = getBuildProject("system-design");
    expect(project).toBeDefined();
    expect(buildProjects["system-design"]).toBe(project);
    assertValidAreaProject("system-design", project!);
  });

  it("validates all 8 AREA_IDS with distinct repo slugs and 80 globally unique commits", () => {
    const repos = new Set<string>();
    const commits = new Set<string>();

    for (const areaId of AREA_IDS) {
      const project = buildProjects[areaId];
      expect(project, `missing buildProject for ${areaId}`).toBeDefined();
      expect(getBuildProject(areaId)).toBe(project);
      assertValidAreaProject(areaId, project!);

      expect(repos.has(project!.repo), `duplicate repo slug ${project!.repo}`).toBe(false);
      repos.add(project!.repo);

      for (const n of [11, 12, 13, 14, 15, 16, 17, 18, 19, 20]) {
        const commit = project!.stages[n].commit;
        expect(commits.has(commit), `duplicate commit across areas: ${commit}`).toBe(false);
        commits.add(commit);
      }
    }

    expect(repos.size).toBe(AREA_IDS.length);
    expect(commits.size).toBe(AREA_IDS.length * 10);
  });
});
