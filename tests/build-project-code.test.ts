import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { buildProjects } from "@/content/build-project";
import type { AreaBuildProject, BuildCode } from "@/content/build-project";

/**
 * Checks on the Python the learner copies, beyond the shape checks in build-project.test.ts:
 * - every Python block is valid syntax (needs a Python interpreter; skipped without one)
 * - every "N passed" claim matches the number of test functions written up to that concept
 */

interface Block {
  where: string;
  code: BuildCode;
}

function blocksOf(project: AreaBuildProject): Block[] {
  const out: Block[] = [];
  project.setup.forEach((step, i) =>
    (step.code ?? []).forEach((code) => out.push({ where: `${project.area}.setup[${i}]`, code })),
  );
  for (let n = 11; n <= 20; n++) {
    const stage = project.stages[n];
    [...stage.steps, ...stage.test].forEach((step, i) =>
      (step.code ?? []).forEach((code) => out.push({ where: `${project.area}.${n}[${i}]`, code })),
    );
  }
  return out;
}

function findPython(): string | null {
  for (const cmd of ["python3", "python"]) {
    const r = spawnSync(cmd, ["-c", "import sys; print(sys.version_info[0])"], { encoding: "utf8" });
    if (r.status === 0 && r.stdout.trim() === "3") return cmd;
  }
  return null;
}

const python = findPython();

describe("Build a Project Python code", () => {
  it.skipIf(!python)("every Python block parses", () => {
    const blocks = Object.values(buildProjects)
      .flatMap(blocksOf)
      .filter((b) => b.code.lang === "python")
      .map((b) => ({ where: `${b.where} ${b.code.file ?? "(terminal)"}`, source: b.code.source }));
    const script = [
      "import ast, json, sys, textwrap",
      "bad = []",
      "for b in json.load(sys.stdin):",
      "    try:",
      "        ast.parse(textwrap.dedent(b['source']))",
      "    except SyntaxError as e:",
      "        bad.append(f\"{b['where']}: {e.msg} (line {e.lineno})\")",
      "print(json.dumps(bad))",
    ].join("\n");
    const r = spawnSync(python!, ["-c", script], { input: JSON.stringify(blocks), encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    expect(JSON.parse(r.stdout) as string[]).toEqual([]);
  });

  for (const project of Object.values(buildProjects)) {
    it(`${project.area}: "N passed" claims match the tests written so far`, () => {
      // Test files at each point of the project: a plain path creates or replaces the file,
      // an annotated path ("tests/x.py (append ...)") adds to an existing one.
      const testsPerFile = new Map<string, number>();
      for (let n = 11; n <= 20; n++) {
        const stage = project.stages[n];
        for (const step of [...stage.steps, ...stage.test]) {
          for (const code of step.code ?? []) {
            const file = code.file ?? "";
            const path = file.split(" ")[0];
            if (code.lang !== "python" || !path.startsWith("tests/")) continue;
            const count = (code.source.match(/^\s*(?:async\s+)?def test_/gm) ?? []).length;
            if (file.includes("(") && testsPerFile.has(path)) {
              testsPerFile.set(path, testsPerFile.get(path)! + count);
            } else {
              testsPerFile.set(path, count);
            }
          }
        }
        const written = [...testsPerFile.values()].reduce((a, b) => a + b, 0);
        for (const step of stage.test) {
          const claim = step.expected?.match(/(\d+)\s+passed/);
          if (claim) {
            expect(Number(claim[1]), `${project.area} concept ${n}: "${step.expected}"`).toBe(written);
          }
        }
      }
    });
  }
});
