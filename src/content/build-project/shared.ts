import type { BuildCode } from "./types";

/**
 * pytest settings every project appends to `pyproject.toml` during setup.
 * `pythonpath = ["."]` puts the project root on the import path, so test files
 * can import shared helpers (`from tests.conftest import ...`) and top-level
 * folders such as `deploy/`. Without it, pytest stops at collection errors.
 */
export const pytestConfigCode: BuildCode = {
  lang: "toml",
  file: "pyproject.toml (append at the end)",
  source: `[tool.pytest.ini_options]
pythonpath = ["."]
testpaths = ["tests"]`,
};

/** Sentence appended to each setup "dependencies" step's instruction. */
export const pytestConfigInstruction =
  " Then append the `[tool.pytest.ini_options]` block below to the end of `pyproject.toml`, so tests can import shared helpers from `tests/` and top-level folders.";
