import type { AreaId } from "@/content/schema";

/**
 * "Build a Project": one hands-on project per area that grows across the ten
 * production concepts (11-20). Concept 11 sets the project up (local folder,
 * tooling, optional GitHub repo) and adds the first feature; every following
 * concept continues the same codebase; concept 20 finishes it.
 *
 * Text fields may use `backticks` for inline code and **double stars** for bold.
 * English only for now; German pages show the English text with a note.
 */

export interface BuildCode {
  /** Shiki language id: "bash", "powershell", "python", "toml", "yaml", "json", "dockerfile", "text", ... */
  lang: string;
  /**
   * File path relative to the project root, e.g. "src/docextract/extract.py". Omit for terminal commands.
   * A plain path means "create or replace this file with `source`". A path followed by a note in
   * parentheses marks a partial snippet: "src/x.py (append run_batch)" adds to the end of the file,
   * "src/x.py (update build_messages)" replaces that function, "src/x.py (add property inside the
   * CallStats class, indented one level)" says where it goes. The note is shown to the learner.
   */
  file?: string;
  source: string;
}

export interface BuildStep {
  /** Short imperative title: "Create the Pydantic schema". */
  title: string;
  /** What the learner does, written as an instruction ("Create ...", "Run ...", "Open ..."). */
  instruction: string;
  /** Why this step exists: the reasoning a senior engineer would give. */
  why: string;
  /** Files to create or edit and commands to run, in order. */
  code?: BuildCode[];
  /** What the learner should see when the step worked (output, behaviour). */
  expected?: string;
  /** Marks a step the learner may skip (e.g. connecting GitHub). */
  optional?: boolean;
}

export interface BuildStage {
  /** One or two sentences: what this concept adds to the project and why it matters. */
  goal: string;
  /** Implementation steps for this concept, in order. */
  steps: BuildStep[];
  /** How to test that the concept works (automated test and/or manual check). */
  test: BuildStep[];
  /** Conventional-commit message for this concept's own commit, e.g. "feat(llm-11): structured outputs with Pydantic". */
  commit: string;
}

export interface AreaBuildProject {
  area: AreaId;
  /** Project name, e.g. "DocExtract". */
  name: string;
  /** Folder and GitHub repository name, kebab-case, e.g. "docextract". */
  repo: string;
  /** What the learner has at the end of concept 20. */
  pitch: string;
  /** Main tools and libraries. */
  stack: string[];
  /** What must be installed or available before starting. */
  prerequisites: string[];
  /** Project creation, shown only on concept 11 before its stage. Must include an optional GitHub step. */
  setup: BuildStep[];
  /** One stage per production concept, keyed by concept number 11..20. */
  stages: Record<number, BuildStage>;
  /** Shown at the end of concept 20. */
  finale: {
    summary: string;
    /** What the finished project can do / proves. */
    checklist: string[];
    /** Ideas to take it further. */
    nextIdeas: string[];
  };
}
