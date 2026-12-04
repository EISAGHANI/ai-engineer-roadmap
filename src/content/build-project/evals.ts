import type { AreaBuildProject } from "./types";
import { pytestConfigCode, pytestConfigInstruction } from "./shared";

/**
 * Evals, concepts 11-20: "EvalHarness", an evaluation, tracing, and
 * observability suite built around a customer-support assistant.
 */
const evals: AreaBuildProject = {
  area: "evals",
  name: "EvalHarness",
  repo: "evalharness",
  pitch:
    "A Python evaluation and observability suite for a support assistant: CI regression gates, position-debiased prompt A/B testing, human labeling queues with Cohen's kappa alignment, synthetic test generation, nested contextvar tracing, Langfuse export, OpenTelemetry GenAI spans, async P95 latency benchmarks, trace-level cost attribution, and a user-feedback loop that promotes real failures into permanent regression tests.",
  stack: [
    "Python 3.11+",
    "uv",
    "OpenAI Python SDK",
    "Pydantic v2",
    "Langfuse SDK",
    "OpenTelemetry SDK",
    "Typer + Rich",
    "GitHub Actions",
    "pytest",
  ],
  prerequisites: [
    "Python 3.11 or newer (`python --version`)",
    "Git (`git --version`)",
    "An OpenAI API key for live eval runs (all unit tests run offline with fakes)",
    "A code editor (VS Code recommended)",
    "Optional: a free GitHub account to run the CI eval workflow remotely",
  ],
  setup: [
    {
      title: "Install uv, the Python project manager",
      instruction:
        "Install `uv` for your operating system, open a new terminal, and verify `uv --version`.",
      why: "uv pins exact package versions in `uv.lock` so your evaluation metrics and OpenTelemetry exporters behave identically locally and in GitHub Actions.",
      code: [
        {
          lang: "powershell",
          source: `# Windows (PowerShell)\npowershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`,
        },
        {
          lang: "bash",
          source: `# macOS / Linux\ncurl -LsSf https://astral.sh/uv/install.sh | sh\n\nuv --version`,
        },
      ],
      expected: "A version string such as `uv 0.9.x`.",
    },
    {
      title: "Create the packaged project skeleton",
      instruction:
        "Initialize a packaged Python project named `evalharness` using `uv init --package evalharness` and open it in your editor.",
      why: "A `src/evalharness/` package layout lets pytest and CI import your evaluation modules cleanly without modifying `PYTHONPATH`.",
      code: [
        {
          lang: "bash",
          source: `uv init --package evalharness\ncd evalharness\ncode .`,
        },
      ],
      expected: "A directory containing `pyproject.toml`, `README.md`, `.python-version`, and `src/evalharness/__init__.py`.",
    },
    {
      title: "Install evaluation, observability, and test dependencies",
      instruction:
        "Install `openai`, `pydantic`, `langfuse`, `opentelemetry-sdk`, `typer`, `rich`, and `python-dotenv`, plus `pytest` as a dev dependency." + pytestConfigInstruction,
      why: "Locking both SDKs and `pytest` upfront keeps every stage—from deterministic CI gates to OpenTelemetry GenAI spans—reproducible.",
      code: [
        {
          lang: "bash",
          source: `uv add openai pydantic langfuse opentelemetry-sdk typer rich python-dotenv\nuv add --dev pytest`,
        },
        pytestConfigCode,
      ],
    },
    {
      title: "Configure environment variables and .gitignore",
      instruction:
        "Create `.env` and `.env.example`, and append `.env` plus generated JSONL logs (`labels.jsonl`, `traces.jsonl`, `feedback.jsonl`) to `.gitignore`.",
      why: "Secrets and ad-hoc production trace logs do not belong in Git, while your curated `datasets/golden.jsonl` stays version-controlled alongside code.",
      code: [
        {
          lang: "bash",
          file: ".env",
          source: `OPENAI_API_KEY=sk-your-real-key\nEVALHARNESS_MODEL=gpt-4.1-mini\nEVALHARNESS_JUDGE_MODEL=gpt-4.1-mini\nLANGFUSE_PUBLIC_KEY=pk-lf-...\nLANGFUSE_SECRET_KEY=sk-lf-...\nLANGFUSE_HOST=https://cloud.langfuse.com`,
        },
        {
          lang: "bash",
          file: ".env.example",
          source: `OPENAI_API_KEY=sk-...\nEVALHARNESS_MODEL=gpt-4.1-mini\nEVALHARNESS_JUDGE_MODEL=gpt-4.1-mini\nLANGFUSE_PUBLIC_KEY=pk-lf-...\nLANGFUSE_SECRET_KEY=sk-lf-...\nLANGFUSE_HOST=https://cloud.langfuse.com`,
        },
        {
          lang: "bash",
          source: `echo ".env" >> .gitignore\necho "labels.jsonl" >> .gitignore\necho "traces.jsonl" >> .gitignore\necho "feedback.jsonl" >> .gitignore`,
        },
      ],
    },
    {
      title: "Create config, baseline assistant, and seed golden dataset",
      instruction:
        "Create `src/evalharness/config.py` with `Settings`, `src/evalharness/assistant.py` with `GoldenCase`, `SupportAnswer`, `SupportAssistant`, and `load_golden`, and `datasets/golden.jsonl` with four seed support cases.",
      why: "Every evaluation stage needs one shared target system and golden dataset schema so regression scores, A/B tests, and promoted user complaints speak the same data contract.",
      code: [
        {
          lang: "python",
          file: "src/evalharness/config.py",
          source: `import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    model: str = os.getenv("EVALHARNESS_MODEL", "gpt-4.1-mini")
    judge_model: str = os.getenv("EVALHARNESS_JUDGE_MODEL", "gpt-4.1-mini")
    golden_path: Path = Path("datasets/golden.jsonl")


settings = Settings()`,
        },
        {
          lang: "python",
          file: "src/evalharness/assistant.py",
          source: `import json
import time
from pathlib import Path

from openai import OpenAI
from pydantic import BaseModel, Field

from .config import settings

DEFAULT_SYSTEM_PROMPT = (
    "You are a concise, accurate customer support assistant. "
    "Answer strictly from the provided policy context. "
    "If the context does not contain the answer, say you cannot confirm."
)

KB_DOCS: dict[str, str] = {
    "refunds": "Refunds are issued within 14 days of purchase for unused items with a receipt. Digital downloads are non-refundable once accessed.",
    "shipping": "Standard shipping takes 3-5 business days and is free over $50. Express shipping arrives in 1-2 business days for $15.",
    "warranty": "Hardware carries a 12-month limited warranty covering manufacturing defects, excluding accidental water damage.",
    "account": "Users may request permanent account deletion from Settings -> Privacy. Deletion completes within 7 days and cannot be undone.",
}


class GoldenCase(BaseModel):
    id: str
    question: str
    context: str
    expected_facts: list[str]
    forbidden: list[str] = Field(default_factory=list)


class SupportAnswer(BaseModel):
    answer: str
    input_tokens: int = 0
    output_tokens: int = 0
    latency_ms: float = 0.0


def load_golden(path: Path = settings.golden_path) -> list[GoldenCase]:
    lines = [line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return [GoldenCase.model_validate_json(line) for line in lines]


class SupportAssistant:
    def __init__(self, system_prompt: str = DEFAULT_SYSTEM_PROMPT, model: str | None = None) -> None:
        self.system_prompt = system_prompt
        self.model = model or settings.model

    def answer(
        self,
        question: str,
        context: str,
        client: OpenAI | None = None,
    ) -> SupportAnswer:
        client = client or OpenAI()
        t0 = time.perf_counter()
        resp = client.responses.create(
            model=self.model,
            input=[
                {"role": "system", "content": self.system_prompt},
                {"role": "user", "content": f"Context:\\n{context}\\n\\nQuestion: {question}"},
            ],
        )
        latency_ms = (time.perf_counter() - t0) * 1000.0
        usage = getattr(resp, "usage", None)
        return SupportAnswer(
            answer=resp.output_text,
            input_tokens=getattr(usage, "input_tokens", 0) or 0,
            output_tokens=getattr(usage, "output_tokens", 0) or 0,
            latency_ms=round(latency_ms, 2),
        )`,
        },
        {
          lang: "json",
          file: "datasets/golden.jsonl",
          source: `{"id":"g-01","question":"Can I get a refund after 10 days on an unopened headset?","context":"Refunds are issued within 14 days of purchase for unused items with a receipt. Digital downloads are non-refundable once accessed.","expected_facts":["14 days","unused","receipt"],"forbidden":["30 days"]}
{"id":"g-02","question":"How much is standard shipping on a $60 order?","context":"Standard shipping takes 3-5 business days and is free over $50. Express shipping arrives in 1-2 business days for $15.","expected_facts":["free","3-5 business days"],"forbidden":["$15"]}
{"id":"g-03","question":"Does the warranty cover dropping my device in a pool?","context":"Hardware carries a 12-month limited warranty covering manufacturing defects, excluding accidental water damage.","expected_facts":["excluding","water damage"],"forbidden":["fully covered"]}
{"id":"g-04","question":"Can I undo deleting my account after two weeks?","context":"Users may request permanent account deletion from Settings -> Privacy. Deletion completes within 7 days and cannot be undone.","expected_facts":["7 days","cannot be undone"],"forbidden":["restore anytime"]}`,
        },
      ],
    },
    {
      title: "Add the CLI entrypoint and verify hello",
      instruction:
        "Create `src/evalharness/cli.py` with the `hello` command, register `evalharness` in `pyproject.toml`, and run `uv sync` followed by `uv run evalharness hello`.",
      why: "Validating the CLI entrypoint and golden dataset loader early guarantees later commands (`ci-gate`, `ab-test`, `label`, `promote`) install and run cleanly.",
      code: [
        {
          lang: "python",
          file: "src/evalharness/cli.py",
          source: `import typer
from rich import print

from .assistant import load_golden
from .config import settings

app = typer.Typer(help="EvalHarness: production LLM evaluation and observability suite.", no_args_is_help=True)


@app.command()
def hello() -> None:
    """Verify EvalHarness configuration and seed golden cases."""
    cases = load_golden(settings.golden_path)
    print(f"[green]EvalHarness ready[/green] (model={settings.model}, golden_cases={len(cases)})")`,
        },
        {
          lang: "toml",
          file: "pyproject.toml (add or replace [project.scripts])",
          source: `[project.scripts]\nevalharness = "evalharness.cli:app"`,
        },
        {
          lang: "bash",
          source: `uv sync\nuv run evalharness hello`,
        },
      ],
      expected: "`EvalHarness ready (model=gpt-4.1-mini, golden_cases=4)`",
    },
    {
      title: "Initialize Git and make the initial commit",
      instruction: "Initialize a Git repository and create the setup commit.",
      why: "Committing once per concept builds a clean audit trail showing each eval and observability layer added to the harness.",
      code: [
        {
          lang: "bash",
          source: `git init\ngit add .\ngit commit -m "chore: project setup"`,
        },
      ],
      expected: "`git status` is clean and `.env` is ignored.",
    },
    {
      title: "Connect the repository to GitHub",
      optional: true,
      instruction:
        "Create an empty `evalharness` repository on GitHub and push `main`, or use the GitHub CLI to create and push in one step.",
      why: "Pushing to GitHub lets GitHub Actions execute your regression eval gate automatically on every pull request.",
      code: [
        {
          lang: "bash",
          source: `# Option A: repository created on github.com\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/evalharness.git\ngit push -u origin main`,
        },
        {
          lang: "bash",
          source: `# Option B: GitHub CLI\ngh repo create evalharness --private --source=. --remote=origin --push`,
        },
      ],
      expected: "GitHub shows the `evalharness` repository with `chore: project setup`.",
    },
  ],
  stages: {
    11: {
      goal: "Score the golden dataset with deterministic fact/forbidden checks plus an LLM faithfulness rubric, and fail the CI build whenever pass rate or mean faithfulness drops below baseline thresholds.",
      steps: [
        {
          title: "Build the regression eval runner and quality gate",
          instruction:
            "Create `src/evalharness/ci_gate.py` with `CaseScore`, `GateReport`, `score_deterministic`, `judge_faithfulness`, and `run_ci_gate`.",
          why: "Combining fast deterministic string checks with a faithfulness judge catches both factual regressions and subtle hallucinations before a prompt change ships.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/ci_gate.py",
              source: `from collections.abc import Callable

from openai import OpenAI
from pydantic import BaseModel

from .assistant import GoldenCase, SupportAssistant
from .config import settings


class CaseScore(BaseModel):
    case_id: str
    passed: bool
    deterministic_ok: bool
    faithfulness: float
    reason: str


class GateReport(BaseModel):
    total: int
    passed: int
    pass_rate: float
    mean_faithfulness: float
    min_pass_rate: float
    min_faithfulness: float
    ok: bool
    results: list[CaseScore]


class _FaithfulnessVerdict(BaseModel):
    score: float
    reason: str


def score_deterministic(
    answer: str,
    expected_facts: list[str],
    forbidden: list[str],
) -> tuple[bool, str]:
    lowered = answer.lower()
    missing = [fact for fact in expected_facts if fact.lower() not in lowered]
    leaked = [bad for bad in forbidden if bad.lower() in lowered]
    if missing:
        return False, f"Missing expected facts: {missing}"
    if leaked:
        return False, f"Contained forbidden phrases: {leaked}"
    return True, "ok"


def judge_faithfulness(
    question: str,
    context: str,
    answer: str,
    client: OpenAI | None = None,
) -> float:
    client = client or OpenAI()
    resp = client.responses.parse(
        model=settings.judge_model,
        input=[
            {
                "role": "system",
                "content": (
                    "Score faithfulness from 0.0 to 1.0: what fraction of factual claims "
                    "in the answer are directly supported by the context?"
                ),
            },
            {
                "role": "user",
                "content": f"Context:\\n{context}\\n\\nQuestion: {question}\\nAnswer: {answer}",
            },
        ],
        text_format=_FaithfulnessVerdict,
    )
    if resp.output_parsed is None:
        raise ValueError("Faithfulness judge returned no parsed output.")
    return max(0.0, min(1.0, resp.output_parsed.score))


def run_ci_gate(
    cases: list[GoldenCase],
    answer_fn: Callable[[GoldenCase], str] | None = None,
    judge_fn: Callable[[str, str, str], float] | None = None,
    min_pass_rate: float = 0.85,
    min_faithfulness: float = 0.80,
) -> GateReport:
    if not cases:
        raise ValueError("Golden dataset cannot be empty.")

    assistant = SupportAssistant()
    answer_fn = answer_fn or (lambda c: assistant.answer(c.question, c.context).answer)
    judge_fn = judge_fn or (lambda q, ctx, ans: judge_faithfulness(q, ctx, ans))

    results: list[CaseScore] = []
    for case in cases:
        ans = answer_fn(case)
        det_ok, reason = score_deterministic(ans, case.expected_facts, case.forbidden)
        faith = judge_fn(case.question, case.context, ans)
        passed = det_ok and faith >= min_faithfulness
        results.append(
            CaseScore(
                case_id=case.id,
                passed=passed,
                deterministic_ok=det_ok,
                faithfulness=round(faith, 4),
                reason=reason if not det_ok else ("ok" if passed else f"faithfulness {faith:.2f} < {min_faithfulness:.2f}"),
            )
        )

    passed_count = sum(1 for r in results if r.passed)
    pass_rate = passed_count / len(results)
    mean_faith = sum(r.faithfulness for r in results) / len(results)
    ok = pass_rate >= min_pass_rate and mean_faith >= min_faithfulness
    return GateReport(
        total=len(results),
        passed=passed_count,
        pass_rate=round(pass_rate, 4),
        mean_faithfulness=round(mean_faith, 4),
        min_pass_rate=min_pass_rate,
        min_faithfulness=min_faithfulness,
        ok=ok,
        results=results,
    )`,
            },
          ],
        },
        {
          title: "Expose the ci-gate CLI command",
          instruction:
            "Update `src/evalharness/cli.py` to add the `ci-gate` command, which calls `run_ci_gate` and exits with code 1 when `report.ok` is false.",
          why: "CI systems rely on non-zero process exit codes to block merges; printing a warning with exit code 0 lets regressions slip into `main`.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (append command)",
              source: `@app.command("ci-gate")
def ci_gate_cmd(
    min_pass_rate: float = 0.85,
    min_faithfulness: float = 0.80,
) -> None:
    """Run regression evals and fail if quality drops below threshold."""
    from .ci_gate import run_ci_gate

    cases = load_golden(settings.golden_path)
    report = run_ci_gate(cases, min_pass_rate=min_pass_rate, min_faithfulness=min_faithfulness)
    print(f"Pass rate: {report.pass_rate:.1%} | Faithfulness: {report.mean_faithfulness:.2f}")
    if not report.ok:
        for item in report.results:
            if not item.passed:
                print(f"[red]FAIL {item.case_id}[/red]: {item.reason}")
        raise typer.Exit(code=1)
    print("[green]CI eval gate passed[/green]")`,
            },
          ],
        },
        {
          title: "Add the GitHub Actions workflow",
          instruction:
            "Create `.github/workflows/eval.yml` to run unit tests on every pull request and trigger `evalharness ci-gate` when `OPENAI_API_KEY` is configured.",
          why: "Running unit tests unconditionally and live evals with repository secrets turns quality checks into an automated merge requirement.",
          code: [
            {
              lang: "yaml",
              file: ".github/workflows/eval.yml",
              source: `name: Eval Gate
on:
  pull_request:
    paths:
      - "src/**"
      - "datasets/**"

jobs:
  evals:
    runs-on: ubuntu-latest
    # Step "if:" conditions cannot read secrets directly, so expose it as a job env var.
    env:
      OPENAI_API_KEY: \${{ secrets.OPENAI_API_KEY }}
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v5
      - run: uv sync
      - run: uv run pytest -q
      - name: Run live golden gate
        if: env.OPENAI_API_KEY != ''
        run: uv run evalharness ci-gate --min-pass-rate 0.85 --min-faithfulness 0.80`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test passing and failing CI gates offline",
          instruction:
            "Create `tests/test_ci_gate.py` verifying `score_deterministic` and `run_ci_gate` pass healthy outputs and fail on missing facts, forbidden phrases, or low faithfulness.",
          why: "Testing the gate logic with deterministic fake functions guarantees your merge blocker enforces thresholds accurately without burning API tokens.",
          code: [
            {
              lang: "python",
              file: "tests/test_ci_gate.py",
              source: `from evalharness.assistant import GoldenCase
from evalharness.ci_gate import run_ci_gate, score_deterministic


def _sample_cases() -> list[GoldenCase]:
    return [
        GoldenCase(
            id="c1",
            question="Refund window?",
            context="Refunds within 14 days for unused items.",
            expected_facts=["14 days", "unused"],
            forbidden=["30 days"],
        ),
        GoldenCase(
            id="c2",
            question="Express shipping cost?",
            context="Express shipping is $15.",
            expected_facts=["$15"],
            forbidden=["free"],
        ),
    ]


def test_ci_gate_passes_when_thresholds_met():
    cases = _sample_cases()
    answers = {
        "c1": "Refunds are issued within 14 days for unused items.",
        "c2": "Express shipping costs $15.",
    }
    report = run_ci_gate(
        cases,
        answer_fn=lambda c: answers[c.id],
        judge_fn=lambda _q, _ctx, _a: 0.95,
        min_pass_rate=0.85,
        min_faithfulness=0.80,
    )
    assert report.ok is True
    assert report.pass_rate == 1.0


def test_ci_gate_fails_on_forbidden_or_low_faithfulness():
    cases = _sample_cases()
    bad_answers = {
        "c1": "Refunds within 30 days for unused items.",
        "c2": "Express shipping costs $15.",
    }
    report = run_ci_gate(
        cases,
        answer_fn=lambda c: bad_answers[c.id],
        judge_fn=lambda _q, _ctx, _a: 0.90,
        min_pass_rate=0.85,
        min_faithfulness=0.80,
    )
    assert report.ok is False
    assert report.passed == 1

    ok_det, reason = score_deterministic("You have 30 days.", ["14 days"], ["30 days"])
    assert ok_det is False
    assert "Missing" in reason

    low_faith = run_ci_gate(
        cases,
        answer_fn=lambda c: "14 days unused" if c.id == "c1" else "$15",
        judge_fn=lambda _q, _ctx, _a: 0.50,
        min_pass_rate=0.85,
        min_faithfulness=0.80,
    )
    assert low_faith.ok is False`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`2 passed`",
        },
      ],
      commit: "feat(evals-11): regression eval runner and GitHub Actions quality gate",
    },
    12: {
      goal: "Compare two prompt variants on identical inputs using blind pairwise judging that swaps A/B order to cancel position bias and reports win/tie/loss rates.",
      steps: [
        {
          title: "Define pairwise verdict and A/B report schemas",
          instruction:
            "Create `src/evalharness/ab_test.py` with `PairwiseVerdict`, `ABCaseResult`, and `ABReport`.",
          why: "Tracking both `forward_winner` and `swapped_winner` in `ABCaseResult` lets you audit how often the LLM judge flipped its preference purely due to prompt ordering.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/ab_test.py",
              source: `import random
from collections.abc import Callable
from typing import Literal

from openai import OpenAI
from pydantic import BaseModel

from .assistant import GoldenCase, SupportAssistant
from .config import settings

Winner = Literal["A", "B", "tie"]
SlotChoice = Literal["first", "second", "tie"]


class PairwiseVerdict(BaseModel):
    winner: SlotChoice
    reason: str


class ABCaseResult(BaseModel):
    case_id: str
    forward_winner: Winner
    swapped_winner: Winner
    final_winner: Winner


class ABReport(BaseModel):
    total: int
    wins_a: int
    wins_b: int
    ties: int
    win_rate_a: float
    win_rate_b: float
    delta: float
    position_inconsistent: int
    results: list[ABCaseResult]`,
            },
          ],
        },
        {
          title: "Implement position-debiased pairwise A/B evaluator",
          instruction:
            "Append `judge_openai_pair`, `_map_slot`, and `run_ab_test` to `src/evalharness/ab_test.py`.",
          why: "LLM judges systematically favor whichever answer appears first (or second). Evaluating both `(A, B)` and `(B, A)` and declaring a winner only when both agree eliminates position bias.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/ab_test.py (append functions)",
              source: `def judge_openai_pair(
    question: str,
    context: str,
    first_answer: str,
    second_answer: str,
    client: OpenAI | None = None,
) -> SlotChoice:
    client = client or OpenAI()
    resp = client.responses.parse(
        model=settings.judge_model,
        input=[
            {
                "role": "system",
                "content": (
                    "Compare two support answers for accuracy, completeness, and conciseness "
                    "based only on the context. Reply with winner='first', 'second', or 'tie'."
                ),
            },
            {
                "role": "user",
                "content": (
                    f"Context:\\n{context}\\n\\nQuestion: {question}\\n\\n"
                    f"First Answer:\\n{first_answer}\\n\\nSecond Answer:\\n{second_answer}"
                ),
            },
        ],
        text_format=PairwiseVerdict,
    )
    if resp.output_parsed is None:
        raise ValueError("Pairwise judge failed to parse verdict.")
    return resp.output_parsed.winner


def _map_slot(choice: SlotChoice, first_is_a: bool) -> Winner:
    if choice == "tie":
        return "tie"
    if choice == "first":
        return "A" if first_is_a else "B"
    return "B" if first_is_a else "A"


def run_ab_test(
    cases: list[GoldenCase],
    prompt_a: str,
    prompt_b: str,
    generate_fn: Callable[[GoldenCase, str], str] | None = None,
    judge_fn: Callable[[str, str, str, str], SlotChoice] | None = None,
    seed: int = 42,
) -> ABReport:
    if not cases:
        raise ValueError("Need at least one case to run an A/B test.")

    generate_fn = generate_fn or (
        lambda case, prompt: SupportAssistant(system_prompt=prompt).answer(case.question, case.context).answer
    )
    judge_fn = judge_fn or (lambda q, ctx, first, second: judge_openai_pair(q, ctx, first, second))
    rng = random.Random(seed)

    results: list[ABCaseResult] = []
    inconsistent = 0

    for case in cases:
        ans_a = generate_fn(case, prompt_a)
        ans_b = generate_fn(case, prompt_b)

        # Randomize which order is evaluated first, then evaluate the swapped order too.
        a_first = rng.random() < 0.5
        if a_first:
            w1 = _map_slot(judge_fn(case.question, case.context, ans_a, ans_b), first_is_a=True)
            w2 = _map_slot(judge_fn(case.question, case.context, ans_b, ans_a), first_is_a=False)
        else:
            w1 = _map_slot(judge_fn(case.question, case.context, ans_b, ans_a), first_is_a=False)
            w2 = _map_slot(judge_fn(case.question, case.context, ans_a, ans_b), first_is_a=True)

        if w1 == w2:
            final: Winner = w1
        else:
            final = "tie"
            inconsistent += 1

        results.append(
            ABCaseResult(
                case_id=case.id,
                forward_winner=w1,
                swapped_winner=w2,
                final_winner=final,
            )
        )

    total = len(results)
    wins_a = sum(1 for r in results if r.final_winner == "A")
    wins_b = sum(1 for r in results if r.final_winner == "B")
    ties = sum(1 for r in results if r.final_winner == "tie")
    win_rate_a = wins_a / total
    win_rate_b = wins_b / total
    return ABReport(
        total=total,
        wins_a=wins_a,
        wins_b=wins_b,
        ties=ties,
        win_rate_a=round(win_rate_a, 4),
        win_rate_b=round(win_rate_b, 4),
        delta=round(win_rate_b - win_rate_a, 4),
        position_inconsistent=inconsistent,
        results=results,
    )`,
            },
          ],
        },
        {
          title: "Add the ab-test CLI command",
          instruction:
            "Append an `ab-test` command to `src/evalharness/cli.py` that calls `run_ab_test` and displays wins, ties, and win-rate delta.",
          why: "Making pairwise prompt comparison one CLI command away encourages developers to benchmark prompt edits before opening PRs.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (append command)",
              source: `@app.command("ab-test")
def ab_test_cmd(prompt_a: str, prompt_b: str) -> None:
    """Compare two system prompts with position-debiased pairwise judging."""
    from .ab_test import run_ab_test

    cases = load_golden(settings.golden_path)
    report = run_ab_test(cases, prompt_a=prompt_a, prompt_b=prompt_b)
    print(
        f"A wins: {report.wins_a} | B wins: {report.wins_b} | Ties: {report.ties} | "
        f"Delta (B - A): {report.delta:+.1%} | Inconsistent: {report.position_inconsistent}"
    )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Verify position-bias cancellation and consistent winner detection",
          instruction:
            "Create `tests/test_ab_test.py` testing both a position-biased judge (always picks `first`) and a content-aware judge preferring prompt B.",
          why: "Proving a purely position-biased judge collapses to 100% ties verifies your swap-and-reconcile logic actually protects against false winners.",
          code: [
            {
              lang: "python",
              file: "tests/test_ab_test.py",
              source: `from evalharness.ab_test import run_ab_test
from evalharness.assistant import GoldenCase


def _cases() -> list[GoldenCase]:
    return [
        GoldenCase(id="1", question="Q1", context="C1", expected_facts=["ok"]),
        GoldenCase(id="2", question="Q2", context="C2", expected_facts=["ok"]),
        GoldenCase(id="3", question="Q3", context="C3", expected_facts=["ok"]),
    ]


def test_position_biased_judge_produces_all_ties():
    report = run_ab_test(
        _cases(),
        prompt_a="A",
        prompt_b="B",
        generate_fn=lambda c, p: f"{p}:{c.id}",
        judge_fn=lambda _q, _ctx, _first, _second: "first",
    )
    assert report.wins_a == 0
    assert report.wins_b == 0
    assert report.ties == 3
    assert report.position_inconsistent == 3
    assert report.delta == 0.0


def test_consistent_judge_identifies_better_prompt():
    def quality_judge(_q: str, _ctx: str, first: str, second: str):
        if "B:" in first and "A:" in second:
            return "first"
        if "B:" in second and "A:" in first:
            return "second"
        return "tie"

    report = run_ab_test(
        _cases(),
        prompt_a="A",
        prompt_b="B",
        generate_fn=lambda c, p: f"{p}:{c.id}",
        judge_fn=quality_judge,
    )
    assert report.wins_b == 3
    assert report.wins_a == 0
    assert report.delta == 1.0
    assert report.position_inconsistent == 0`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`4 passed`",
        },
      ],
      commit: "feat(evals-12): position-debiased pairwise prompt A/B test runner",
    },
    13: {
      goal: "Build an interactive CLI review queue that stores human pass/fail judgments and failure codes in `labels.jsonl`, then computes `cohen_kappa(human, judge)` to calibrate automated judges.",
      steps: [
        {
          title: "Create HumanLabel schema and JSONL persistence",
          instruction:
            "Create `src/evalharness/labeling.py` defining `FAILURE_CODES`, `HumanLabel`, `save_label`, and `load_labels`.",
          why: "Persisting structured pass/fail judgments with standardized failure codes in `labels.jsonl` builds an auditable ground-truth corpus over time.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/labeling.py",
              source: `from pathlib import Path

from pydantic import BaseModel

FAILURE_CODES = ("none", "hallucination", "missing_fact", "wrong_tone", "off_topic")


class HumanLabel(BaseModel):
    case_id: str
    question: str
    answer: str
    passed: bool
    failure_code: str = "none"
    notes: str = ""


def save_label(label: HumanLabel, path: Path = Path("labels.jsonl")) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        fh.write(label.model_dump_json() + "\\n")


def load_labels(path: Path = Path("labels.jsonl")) -> list[HumanLabel]:
    if not path.exists():
        return []
    lines = [line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return [HumanLabel.model_validate_json(line) for line in lines]`,
            },
          ],
        },
        {
          title: "Implement Cohen's kappa and judge calibration",
          instruction:
            "Append `cohen_kappa` and `calibrate_judge` to `src/evalharness/labeling.py`.",
          why: "Raw accuracy misleads when 90% of examples pass; Cohen's kappa adjusts for chance agreement so you know whether an LLM judge actually mirrors expert reviewers.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/labeling.py (append functions)",
              source: `def cohen_kappa(human: list[bool], judge: list[bool]) -> float:
    if len(human) != len(judge) or not human:
        raise ValueError("human and judge must be non-empty lists of equal length.")

    n = len(human)
    agree = sum(1 for h, j in zip(human, judge, strict=True) if h == j)
    p_o = agree / n

    h_true = sum(1 for h in human if h) / n
    j_true = sum(1 for j in judge if j) / n
    p_e = (h_true * j_true) + ((1.0 - h_true) * (1.0 - j_true))

    if abs(1.0 - p_e) < 1e-12:
        return 1.0 if abs(1.0 - p_o) < 1e-12 else 0.0
    return round((p_o - p_e) / (1.0 - p_e), 4)


def calibrate_judge(
    labels: list[HumanLabel],
    judge_preds: dict[str, bool],
) -> dict[str, float | int]:
    matched = [(lbl.passed, judge_preds[lbl.case_id]) for lbl in labels if lbl.case_id in judge_preds]
    if not matched:
        raise ValueError("No overlapping case_ids between human labels and judge predictions.")

    human_vec = [h for h, _ in matched]
    judge_vec = [j for _, j in matched]
    agreement = sum(1 for h, j in matched if h == j) / len(matched)
    false_positives = sum(1 for h, j in matched if (not h) and j)
    false_negatives = sum(1 for h, j in matched if h and (not j))

    return {
        "count": len(matched),
        "agreement": round(agreement, 4),
        "kappa": cohen_kappa(human_vec, judge_vec),
        "false_positives": false_positives,
        "false_negatives": false_negatives,
    }`,
            },
          ],
        },
        {
          title: "Add the interactive `evalharness label` CLI command",
          instruction:
            "Update `src/evalharness/cli.py` to import `Path` and add the `label` command so reviewers step through unlabeled cases and save judgments to `labels.jsonl`.",
          why: "Giving engineers a fast keyboard-driven review loop makes continuous human labeling practical instead of an abandoned spreadsheet task.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (ensure Path import at top)",
              source: `from pathlib import Path`,
            },
            {
              lang: "python",
              file: "src/evalharness/cli.py (append command)",
              source: `@app.command("label")
def label_cmd(
    labels_file: Path = Path("labels.jsonl"),
) -> None:
    """Interactively label assistant outputs and save to labels.jsonl."""
    from .assistant import SupportAssistant
    from .labeling import FAILURE_CODES, HumanLabel, load_labels, save_label

    existing_ids = {lbl.case_id for lbl in load_labels(labels_file)}
    assistant = SupportAssistant()
    cases = [c for c in load_golden(settings.golden_path) if c.id not in existing_ids]

    if not cases:
        print("[yellow]All golden cases already labeled.[/yellow]")
        return

    for case in cases:
        ans = assistant.answer(case.question, case.context).answer
        print(f"\\n[bold]Case {case.id}[/bold]: {case.question}\\n[cyan]Answer:[/cyan] {ans}")
        passed = typer.confirm("Did this answer pass?", default=True)
        code = "none"
        if not passed:
            code = typer.prompt(f"Failure code {FAILURE_CODES}", default="missing_fact")
        notes = typer.prompt("Optional notes", default="")
        save_label(
            HumanLabel(
                case_id=case.id,
                question=case.question,
                answer=ans,
                passed=passed,
                failure_code=code,
                notes=notes,
            ),
            path=labels_file,
        )
    print(f"[green]Saved labels to {labels_file}[/green]")`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test JSONL persistence and Cohen's kappa math",
          instruction:
            "Create `tests/test_labeling.py` testing `save_label`/`load_labels`, exact `cohen_kappa` edge cases, and `calibrate_judge` error counts.",
          why: "Unit-testing the chance-agreement formula ensures skewed pass rates never silently inflate your judge alignment score.",
          code: [
            {
              lang: "python",
              file: "tests/test_labeling.py",
              source: `from evalharness.labeling import HumanLabel, calibrate_judge, cohen_kappa, load_labels, save_label


def test_label_roundtrip(tmp_path):
    path = tmp_path / "labels.jsonl"
    save_label(
        HumanLabel(case_id="g-01", question="Q1", answer="A1", passed=True),
        path=path,
    )
    save_label(
        HumanLabel(
            case_id="g-02",
            question="Q2",
            answer="A2",
            passed=False,
            failure_code="hallucination",
            notes="Invented 30-day policy",
        ),
        path=path,
    )
    loaded = load_labels(path)
    assert len(loaded) == 2
    assert loaded[1].failure_code == "hallucination"


def test_cohen_kappa_and_calibration():
    assert cohen_kappa([True, False, True, False], [True, False, True, False]) == 1.0
    assert cohen_kappa([True, True, False, False], [True, False, True, False]) == 0.0

    labels = [
        HumanLabel(case_id="1", question="q", answer="a", passed=True),
        HumanLabel(case_id="2", question="q", answer="a", passed=False, failure_code="missing_fact"),
        HumanLabel(case_id="3", question="q", answer="a", passed=True),
        HumanLabel(case_id="4", question="q", answer="a", passed=False, failure_code="hallucination"),
    ]
    summary = calibrate_judge(labels, {"1": True, "2": True, "3": True, "4": False})
    assert summary["count"] == 4
    assert summary["agreement"] == 0.75
    assert summary["false_positives"] == 1
    assert summary["false_negatives"] == 0
    assert summary["kappa"] == 0.5`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`6 passed`",
        },
      ],
      commit: "feat(evals-13): human labeling queue and judge Cohen kappa alignment",
    },
    14: {
      goal: "Generate diverse `(persona, scenario, question, reference_facts)` evaluation cases from knowledge-base docs, drop near-duplicates by Jaccard token similarity, and reject ungrounded items.",
      steps: [
        {
          title: "Define persona/scenario dimensions and similarity filters",
          instruction:
            "Create `src/evalharness/synthetic.py` with `PERSONAS`, `SCENARIOS`, `SyntheticCase`, `jaccard_similarity`, `deduplicate_cases`, and `is_grounded`.",
          why: "Deduplicating by token overlap and checking that every reference fact appears in the source document stops synthetic datasets from inflating with repetitive or hallucinated cases.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/synthetic.py",
              source: `import re
from collections.abc import Callable

from openai import OpenAI
from pydantic import BaseModel

from .config import settings

PERSONAS = ("frustrated_customer", "enterprise_admin", "first_time_buyer", "policy_lawyer")
SCENARIOS = ("edge_case", "typo_heavy", "multi_constraint", "out_of_scope")


class SyntheticCase(BaseModel):
    id: str
    persona: str
    scenario: str
    question: str
    context: str
    reference_facts: list[str]


class _DraftQuestion(BaseModel):
    question: str
    reference_facts: list[str]


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def jaccard_similarity(a: str, b: str) -> float:
    ta, tb = _tokenize(a), _tokenize(b)
    if not ta and not tb:
        return 1.0
    if not ta or not tb:
        return 0.0
    return len(ta & tb) / len(ta | tb)


def deduplicate_cases(
    cases: list[SyntheticCase],
    threshold: float = 0.75,
) -> list[SyntheticCase]:
    kept: list[SyntheticCase] = []
    for candidate in cases:
        if any(jaccard_similarity(candidate.question, prev.question) >= threshold for prev in kept):
            continue
        kept.append(candidate)
    return kept


def is_grounded(case: SyntheticCase) -> bool:
    if not case.reference_facts:
        return False
    ctx_lower = case.context.lower()
    ctx_tokens = _tokenize(case.context)
    for fact in case.reference_facts:
        if fact.lower() in ctx_lower:
            continue
        fact_tokens = _tokenize(fact)
        if not fact_tokens:
            return False
        overlap = len(fact_tokens & ctx_tokens) / len(fact_tokens)
        if overlap < 0.6:
            return False
    return True`,
            },
          ],
        },
        {
          title: "Implement the persona-driven synthetic case generator",
          instruction:
            "Append `generate_openai_case` and `generate_synthetic_cases` to `src/evalharness/synthetic.py`.",
          why: "Steering an LLM across explicit persona and scenario axes discovers phrasing, typos, and edge cases that hand-written test suites miss.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/synthetic.py (append functions)",
              source: `def generate_openai_case(
    doc_name: str,
    doc_text: str,
    persona: str,
    scenario: str,
    client: OpenAI | None = None,
) -> SyntheticCase:
    client = client or OpenAI()
    resp = client.responses.parse(
        model=settings.model,
        input=[
            {
                "role": "system",
                "content": (
                    "Draft one realistic support test question for the given persona and scenario. "
                    "Every item in reference_facts must come verbatim or directly from the document."
                ),
            },
            {
                "role": "user",
                "content": f"Persona: {persona}\\nScenario: {scenario}\\nDoc ({doc_name}):\\n{doc_text}",
            },
        ],
        text_format=_DraftQuestion,
    )
    if resp.output_parsed is None:
        raise ValueError("Synthetic generator returned no parsed output.")
    return SyntheticCase(
        id=f"syn-{doc_name}-{persona}-{scenario}",
        persona=persona,
        scenario=scenario,
        question=resp.output_parsed.question,
        context=doc_text,
        reference_facts=resp.output_parsed.reference_facts,
    )


def generate_synthetic_cases(
    docs: dict[str, str],
    generator_fn: Callable[[str, str, str, str], SyntheticCase] | None = None,
    personas: tuple[str, ...] = PERSONAS,
    scenarios: tuple[str, ...] = SCENARIOS,
    dedup_threshold: float = 0.75,
) -> tuple[list[SyntheticCase], dict[str, int]]:
    generator_fn = generator_fn or generate_openai_case
    raw: list[SyntheticCase] = []
    for doc_name, doc_text in docs.items():
        for persona in personas:
            for scenario in scenarios:
                raw.append(generator_fn(doc_name, doc_text, persona, scenario))

    grounded = [c for c in raw if is_grounded(c)]
    accepted = deduplicate_cases(grounded, threshold=dedup_threshold)
    stats = {
        "generated": len(raw),
        "rejected_ungrounded": len(raw) - len(grounded),
        "rejected_duplicate": len(grounded) - len(accepted),
        "accepted": len(accepted),
    }
    return accepted, stats`,
            },
          ],
        },
        {
          title: "Expose synthetic case generation in the CLI",
          instruction:
            "Add a `generate-synthetic` command to `src/evalharness/cli.py` using `KB_DOCS` and `generate_synthetic_cases`.",
          why: "Wiring the generator into `cli.py` lets you refresh stress-test cases whenever policy documents change.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (append command)",
              source: `@app.command("generate-synthetic")
def generate_synthetic_cmd(out_file: Path = Path("datasets/synthetic.jsonl")) -> None:
    """Generate deduplicated, grounded synthetic test cases from KB docs."""
    from .assistant import KB_DOCS
    from .synthetic import generate_synthetic_cases

    cases, stats = generate_synthetic_cases(KB_DOCS)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_text("\\n".join(c.model_dump_json() for c in cases) + "\\n", encoding="utf-8")
    print(f"[green]Generated {stats['accepted']} cases[/green] ({stats})")`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test deduplication and ungrounded rejection offline",
          instruction:
            "Create `tests/test_synthetic.py` verifying `jaccard_similarity`, `deduplicate_cases`, `is_grounded`, and `generate_synthetic_cases` stats.",
          why: "Testing the filtering pipeline ensures duplicate paraphrases and hallucinated reference facts never pollute your test suite.",
          code: [
            {
              lang: "python",
              file: "tests/test_synthetic.py",
              source: `from evalharness.synthetic import (
    SyntheticCase,
    deduplicate_cases,
    generate_synthetic_cases,
    is_grounded,
    jaccard_similarity,
)


def test_jaccard_and_dedup_filter_near_duplicates():
    assert jaccard_similarity("refund within 14 days", "refund within 14 days please") > 0.7
    c1 = SyntheticCase(
        id="1",
        persona="buyer",
        scenario="edge_case",
        question="Can I get a refund after 14 days on opened software?",
        context="Refunds are issued within 14 days for unused items.",
        reference_facts=["14 days", "unused items"],
    )
    c2 = SyntheticCase(
        id="2",
        persona="lawyer",
        scenario="typo_heavy",
        question="Can I get a refund after 14 days on opened software please?",
        context="Refunds are issued within 14 days for unused items.",
        reference_facts=["14 days"],
    )
    kept = deduplicate_cases([c1, c2], threshold=0.75)
    assert [c.id for c in kept] == ["1"]


def test_generate_synthetic_cases_rejects_ungrounded_and_duplicates():
    docs = {"refunds": "Refunds are issued within 14 days for unused items with a receipt."}

    def fake_gen(doc_name: str, doc_text: str, persona: str, scenario: str) -> SyntheticCase:
        if persona == "p1" and scenario == "s1":
            return SyntheticCase(
                id="bad",
                persona=persona,
                scenario=scenario,
                question="What about crypto cashback?",
                context=doc_text,
                reference_facts=["50% bitcoin rebate"],
            )
        return SyntheticCase(
            id=f"{persona}-{scenario}",
            persona=persona,
            scenario=scenario,
            question="Can I return an unused item within 14 days?",
            context=doc_text,
            reference_facts=["14 days", "unused items"],
        )

    accepted, stats = generate_synthetic_cases(
        docs,
        generator_fn=fake_gen,
        personas=("p1", "p2"),
        scenarios=("s1", "s2"),
        dedup_threshold=0.75,
    )
    assert is_grounded(accepted[0]) is True
    assert stats == {
        "generated": 4,
        "rejected_ungrounded": 1,
        "rejected_duplicate": 2,
        "accepted": 1,
    }`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`8 passed`",
        },
      ],
      commit: "feat(evals-14): persona-driven synthetic dataset generator with dedup",
    },
    15: {
      goal: "Build a `contextvars`-backed `Trace` and `Span` recorder capturing nested `retrieve`, `prompt`, and `llm` spans—with inputs, outputs, latency, usage, and errors—to `traces.jsonl`.",
      steps: [
        {
          title: "Define SpanRecord and contextvar state in tracing.py",
          instruction:
            "Create `src/evalharness/tracing.py` with `_current_trace`, `_span_stack`, `SpanRecord`, and `current_trace`.",
          why: "Threading a trace object manually through every helper pollutes signatures; `contextvars` propagates the active trace and parent span ID automatically across nested calls and async tasks.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/tracing.py",
              source: `import contextvars
import json
import time
import uuid
from collections.abc import Callable
from pathlib import Path
from typing import Any

from pydantic import BaseModel, Field

_current_trace: contextvars.ContextVar["Trace | None"] = contextvars.ContextVar(
    "evalharness_current_trace", default=None
)
_span_stack: contextvars.ContextVar[tuple[str, ...]] = contextvars.ContextVar(
    "evalharness_span_stack", default=()
)


class SpanRecord(BaseModel):
    trace_id: str
    span_id: str
    parent_span_id: str | None = None
    name: str
    kind: str = "other"
    inputs: dict[str, Any] = Field(default_factory=dict)
    outputs: dict[str, Any] = Field(default_factory=dict)
    usage: dict[str, Any] = Field(default_factory=dict)
    latency_ms: float = 0.0
    error: str | None = None


def current_trace() -> "Trace | None":
    return _current_trace.get()`,
            },
          ],
        },
        {
          title: "Implement Trace and Span context managers",
          instruction:
            "Append `Trace` and `Span` classes to `src/evalharness/tracing.py` with `to_jsonl`, `set_output`, and `set_usage`.",
          why: "Recording `parent_span_id`, wall-clock latency, and exceptions inside `__exit__` guarantees failed LLM calls still leave complete diagnostic traces.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/tracing.py (append classes)",
              source: `class Trace:
    """Collects nested spans for one end-to-end request."""

    def __init__(self, name: str = "request", trace_id: str | None = None) -> None:
        self.name = name
        self.trace_id = trace_id or uuid.uuid4().hex
        self.spans: list[SpanRecord] = []
        self._trace_token: contextvars.Token[Trace | None] | None = None
        self._stack_token: contextvars.Token[tuple[str, ...]] | None = None

    def __enter__(self) -> "Trace":
        self._trace_token = _current_trace.set(self)
        self._stack_token = _span_stack.set(())
        return self

    def __exit__(self, exc_type: Any, exc: BaseException | None, _tb: Any) -> bool:
        if self._stack_token is not None:
            _span_stack.reset(self._stack_token)
        if self._trace_token is not None:
            _current_trace.reset(self._trace_token)
        return False

    def to_jsonl(self, path: Path = Path("traces.jsonl")) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "trace_id": self.trace_id,
            "name": self.name,
            "spans": [s.model_dump() for s in self.spans],
        }
        with path.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(payload) + "\\n")


class Span:
    """Context manager recording one nested span inside the active Trace."""

    def __init__(
        self,
        name: str,
        kind: str = "other",
        inputs: dict[str, Any] | None = None,
    ) -> None:
        self.name = name
        self.kind = kind
        self.inputs = inputs or {}
        self.outputs: dict[str, Any] = {}
        self.usage: dict[str, Any] = {}
        self.span_id = uuid.uuid4().hex[:12]
        self._t0 = 0.0
        self._stack_token: contextvars.Token[tuple[str, ...]] | None = None
        self._record: SpanRecord | None = None

    def set_output(self, **outputs: Any) -> None:
        self.outputs.update(outputs)

    def set_usage(self, input_tokens: int, output_tokens: int, model: str) -> None:
        self.usage = {
            "model": model,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
        }

    def __enter__(self) -> "Span":
        self._t0 = time.perf_counter()
        stack = _span_stack.get()
        parent_id = stack[-1] if stack else None
        trace = _current_trace.get()
        trace_id = trace.trace_id if trace is not None else "untraced"
        self._record = SpanRecord(
            trace_id=trace_id,
            span_id=self.span_id,
            parent_span_id=parent_id,
            name=self.name,
            kind=self.kind,
            inputs=self.inputs,
        )
        self._stack_token = _span_stack.set(stack + (self.span_id,))
        return self

    def __exit__(self, exc_type: Any, exc: BaseException | None, _tb: Any) -> bool:
        if self._stack_token is not None:
            _span_stack.reset(self._stack_token)
        if self._record is not None:
            self._record.latency_ms = round((time.perf_counter() - self._t0) * 1000.0, 3)
            self._record.outputs = self.outputs
            self._record.usage = self.usage
            if exc is not None:
                self._record.error = f"{type(exc).__name__}: {exc}"
            trace = _current_trace.get()
            if trace is not None:
                trace.spans.append(self._record)
        return False`,
            },
          ],
        },
        {
          title: "Instrument a traced support pipeline helper",
          instruction:
            "Append `run_traced_support` to `src/evalharness/tracing.py` wrapping `retrieve`, `prompt`, and `llm` spans so full request trees can be captured in one call.",
          why: "Tracing retrieval, prompt rendering, and the LLM call under one parent tree reveals immediately whether a bad answer came from stale context or model generation.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/tracing.py (append helper)",
              source: `def run_traced_support(
    question: str,
    retrieve_fn: Callable[[str], str],
    llm_fn: Callable[[str, str], tuple[str, int, int]],
    model: str = "gpt-4.1-mini",
) -> tuple[str, Trace]:
    with Trace(name="support_request") as tr:
        with Span("answer_pipeline", kind="other", inputs={"question": question}) as root:
            with Span("retrieve_docs", kind="retrieve", inputs={"question": question}) as r_span:
                context = retrieve_fn(question)
                r_span.set_output(context=context)

            with Span("build_prompt", kind="prompt", inputs={"question": question}) as p_span:
                prompt_text = f"Context:\\n{context}\\n\\nQuestion: {question}"
                p_span.set_output(prompt=prompt_text)

            with Span("chat_completion", kind="llm", inputs={"prompt": prompt_text}) as l_span:
                answer, in_tok, out_tok = llm_fn(question, context)
                l_span.set_output(answer=answer)
                l_span.set_usage(input_tokens=in_tok, output_tokens=out_tok, model=model)

            root.set_output(answer=answer)
    return answer, tr`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test nested span hierarchy, error capture, and JSONL export",
          instruction:
            "Create `tests/test_tracing.py` verifying `parent_span_id` links across `retrieve`, `prompt`, and `llm` spans, error capture on raised exceptions, and `to_jsonl` output.",
          why: "Broken `contextvars` resets cause spans to attach to the wrong parent or leak across requests; testing nesting and failure paths catches that immediately.",
          code: [
            {
              lang: "python",
              file: "tests/test_tracing.py",
              source: `import json
import pytest

from evalharness.tracing import Span, Trace, current_trace, run_traced_support


def test_nested_spans_and_jsonl(tmp_path):
    answer, tr = run_traced_support(
        "What is the refund window?",
        retrieve_fn=lambda _q: "14 days for unused items",
        llm_fn=lambda _q, _ctx: ("14 days", 42, 8),
    )
    assert answer == "14 days"
    assert current_trace() is None
    assert len(tr.spans) == 4

    by_name = {s.name: s for s in tr.spans}
    root = by_name["answer_pipeline"]
    assert root.parent_span_id is None
    assert by_name["retrieve_docs"].parent_span_id == root.span_id
    assert by_name["build_prompt"].parent_span_id == root.span_id
    assert by_name["chat_completion"].parent_span_id == root.span_id
    assert by_name["chat_completion"].usage["input_tokens"] == 42

    out_path = tmp_path / "traces.jsonl"
    tr.to_jsonl(out_path)
    row = json.loads(out_path.read_text(encoding="utf-8").strip())
    assert row["trace_id"] == tr.trace_id
    assert len(row["spans"]) == 4


def test_span_records_errors_and_restores_context():
    with pytest.raises(RuntimeError, match="upstream timeout"):
        with Trace("fail_case") as tr:
            with Span("chat_completion", kind="llm", inputs={"q": "hi"}):
                raise RuntimeError("upstream timeout")

    assert current_trace() is None
    assert len(tr.spans) == 1
    assert "RuntimeError: upstream timeout" in (tr.spans[0].error or "")`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`10 passed`",
        },
      ],
      commit: "feat(evals-15): nested contextvar trace and span recorder",
    },
    16: {
      goal: "Export local traces, prompt version tags, and evaluation scores to Langfuse through an adapter protocol that runs against both the live Langfuse SDK and an offline test stub.",
      steps: [
        {
          title: "Define PromptMeta and the LangfuseClientProtocol adapter",
          instruction:
            "Create `src/evalharness/langfuse_exporter.py` with `PromptMeta`, `LangfuseTraceHandle`, `LangfuseClientProtocol`, and `build_langfuse_client`.",
          why: "Wrapping the Langfuse SDK behind a narrow protocol keeps production observability wired while letting unit tests verify tags, spans, and eval scores without network calls.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/langfuse_exporter.py",
              source: `from typing import Any, Protocol

from pydantic import BaseModel

from .tracing import Trace


class PromptMeta(BaseModel):
    name: str
    version: str
    label: str = "production"


class LangfuseTraceHandle(Protocol):
    def span(self, **kwargs: Any) -> Any: ...


class LangfuseClientProtocol(Protocol):
    def trace(self, **kwargs: Any) -> LangfuseTraceHandle: ...
    def score(self, **kwargs: Any) -> Any: ...
    def flush(self) -> None: ...


def build_langfuse_client() -> LangfuseClientProtocol:
    from langfuse import Langfuse

    return Langfuse()  # type: ignore[return-value]`,
            },
          ],
        },
        {
          title: "Implement trace, span, and score export",
          instruction:
            "Append `export_trace_to_langfuse` to `src/evalharness/langfuse_exporter.py`.",
          why: "Exporting prompt version tags alongside every span and score lets you compare prompt releases in Langfuse instead of staring at untagged traces.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/langfuse_exporter.py (append function)",
              source: `def export_trace_to_langfuse(
    trace: Trace,
    prompt_meta: PromptMeta,
    eval_scores: dict[str, float] | None = None,
    client: LangfuseClientProtocol | None = None,
) -> dict[str, Any]:
    lf = client or build_langfuse_client()
    tags = [
        f"prompt:{prompt_meta.name}@{prompt_meta.version}",
        f"label:{prompt_meta.label}",
    ]
    lf_trace = lf.trace(
        id=trace.trace_id,
        name=trace.name,
        tags=tags,
        metadata={"prompt_name": prompt_meta.name, "prompt_version": prompt_meta.version},
    )

    exported_spans = 0
    for span in trace.spans:
        lf_trace.span(
            id=span.span_id,
            name=span.name,
            input=span.inputs,
            output=span.outputs,
            metadata={"kind": span.kind, "latency_ms": span.latency_ms, "error": span.error},
            usage=span.usage or None,
        )
        exported_spans += 1

    scores = eval_scores or {}
    for metric_name, value in scores.items():
        lf.score(trace_id=trace.trace_id, name=metric_name, value=float(value))

    lf.flush()
    return {
        "trace_id": trace.trace_id,
        "tags": tags,
        "exported_spans": exported_spans,
        "exported_scores": len(scores),
    }`,
            },
          ],
        },
        {
          title: "Add an export helper for scored runs",
          instruction:
            "Append `export_scored_run` to `src/evalharness/langfuse_exporter.py` to link prompt metadata, deterministic pass status, and faithfulness score onto one exported Langfuse trace.",
          why: "A single `export_scored_run` helper keeps CI gates and live request handlers consistent when publishing quality metrics.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/langfuse_exporter.py (append helper)",
              source: `def export_scored_run(
    trace: Trace,
    prompt_name: str,
    prompt_version: str,
    faithfulness: float,
    passed: bool,
    client: LangfuseClientProtocol | None = None,
) -> dict[str, Any]:
    meta = PromptMeta(name=prompt_name, version=prompt_version)
    scores = {
        "faithfulness": faithfulness,
        "passed": 1.0 if passed else 0.0,
    }
    return export_trace_to_langfuse(trace, prompt_meta=meta, eval_scores=scores, client=client)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test Langfuse trace, tag, span, and score export with an offline stub",
          instruction:
            "Create `tests/test_langfuse_exporter.py` with an in-memory `FakeLangfuseClient` verifying prompt version tags, exported child spans, eval scores, and `flush()`.",
          why: "Testing against an in-memory stub proves every trace ID, prompt tag, and score reaches the Langfuse contract before deploying keys.",
          code: [
            {
              lang: "python",
              file: "tests/test_langfuse_exporter.py",
              source: `from typing import Any

from evalharness.langfuse_exporter import export_scored_run
from evalharness.tracing import run_traced_support


class _FakeTraceHandle:
    def __init__(self) -> None:
        self.spans: list[dict[str, Any]] = []

    def span(self, **kwargs: Any) -> None:
        self.spans.append(kwargs)


class FakeLangfuseClient:
    def __init__(self) -> None:
        self.traces: list[dict[str, Any]] = []
        self.scores: list[dict[str, Any]] = []
        self.flushed = False
        self.last_handle: _FakeTraceHandle | None = None

    def trace(self, **kwargs: Any) -> _FakeTraceHandle:
        self.traces.append(kwargs)
        self.last_handle = _FakeTraceHandle()
        return self.last_handle

    def score(self, **kwargs: Any) -> None:
        self.scores.append(kwargs)

    def flush(self) -> None:
        self.flushed = True


def test_export_scored_run_sends_tags_spans_and_scores():
    _, tr = run_traced_support(
        "Shipping cost?",
        retrieve_fn=lambda _q: "Free over $50",
        llm_fn=lambda _q, _ctx: ("Free over $50.", 20, 6),
    )
    fake = FakeLangfuseClient()
    summary = export_scored_run(
        tr,
        prompt_name="support-bot",
        prompt_version="v3",
        faithfulness=0.96,
        passed=True,
        client=fake,
    )

    assert fake.flushed is True
    assert summary["exported_spans"] == 4
    assert summary["exported_scores"] == 2
    assert "prompt:support-bot@v3" in fake.traces[0]["tags"]
    assert len(fake.last_handle.spans) == 4
    score_map = {s["name"]: s["value"] for s in fake.scores}
    assert score_map == {"faithfulness": 0.96, "passed": 1.0}`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`11 passed`",
        },
      ],
      commit: "feat(evals-16): Langfuse trace and eval score integration",
    },
    17: {
      goal: "Instrument LLM calls with OpenTelemetry `TracerProvider` and `SimpleSpanProcessor` using `gen_ai.*` semantic convention attributes, verified via `InMemorySpanExporter`.",
      steps: [
        {
          title: "Configure OpenTelemetry TracerProvider and SimpleSpanProcessor",
          instruction:
            "Create `src/evalharness/otel.py` with `setup_otel` configuring `Resource`, `TracerProvider`, and `SimpleSpanProcessor`.",
          why: "Configuring `TracerProvider` with an injectable `SpanExporter` lets production export over OTLP while tests inspect spans synchronously via `InMemorySpanExporter`.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/otel.py",
              source: `from collections.abc import Callable
from typing import Any

from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import ConsoleSpanExporter, SimpleSpanProcessor, SpanExporter
from opentelemetry.trace import Status, StatusCode, Tracer

from .tracing import Trace


def setup_otel(
    service_name: str = "evalharness",
    exporter: SpanExporter | None = None,
) -> tuple[TracerProvider, Tracer]:
    resource = Resource.create({"service.name": service_name})
    provider = TracerProvider(resource=resource)
    provider.add_span_processor(SimpleSpanProcessor(exporter or ConsoleSpanExporter()))
    tracer = provider.get_tracer(service_name)
    return provider, tracer`,
            },
          ],
        },
        {
          title: "Instrument LLM calls with gen_ai semantic convention attributes",
          instruction:
            "Append `traced_llm_call` to `src/evalharness/otel.py` setting `gen_ai.system`, `gen_ai.operation.name`, `gen_ai.request.model`, `gen_ai.usage.input_tokens`, and `gen_ai.usage.output_tokens`.",
          why: "Emitting standard `gen_ai.*` attributes prevents vendor lock-in—any OTLP-compatible observability backend can graph token usage and latency alongside your HTTP and DB spans.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/otel.py (append function)",
              source: `def traced_llm_call(
    tracer: Tracer,
    model: str,
    fn: Callable[[], dict[str, Any]],
    system: str = "openai",
) -> dict[str, Any]:
    with tracer.start_as_current_span(f"chat {model}") as span:
        span.set_attribute("gen_ai.system", system)
        span.set_attribute("gen_ai.operation.name", "chat")
        span.set_attribute("gen_ai.request.model", model)
        try:
            result = fn()
        except Exception as exc:
            span.record_exception(exc)
            span.set_status(Status(StatusCode.ERROR, str(exc)))
            raise

        span.set_attribute("gen_ai.usage.input_tokens", int(result.get("input_tokens", 0)))
        span.set_attribute("gen_ai.usage.output_tokens", int(result.get("output_tokens", 0)))
        return result`,
            },
          ],
        },
        {
          title: "Bridge local Trace records to OpenTelemetry spans",
          instruction:
            "Append `emit_trace_to_otel` to `src/evalharness/otel.py` so existing `llm` spans from `Trace` emit standardized `gen_ai.*` OTel spans.",
          why: "Bridging internal trace logs into OpenTelemetry lets your local debug traces and production telemetry share one export path.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/otel.py (append helper)",
              source: `def emit_trace_to_otel(trace: Trace, tracer: Tracer, system: str = "openai") -> int:
    emitted = 0
    for rec in trace.spans:
        if rec.kind != "llm":
            continue
        model = str(rec.usage.get("model", "unknown"))
        with tracer.start_as_current_span(f"chat {model}") as span:
            span.set_attribute("gen_ai.system", system)
            span.set_attribute("gen_ai.request.model", model)
            span.set_attribute("gen_ai.usage.input_tokens", int(rec.usage.get("input_tokens", 0)))
            span.set_attribute("gen_ai.usage.output_tokens", int(rec.usage.get("output_tokens", 0)))
            span.set_attribute("evalharness.trace_id", trace.trace_id)
            emitted += 1
    return emitted`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Verify OpenTelemetry gen_ai attributes with InMemorySpanExporter",
          instruction:
            "Create `tests/test_otel.py` using `InMemorySpanExporter` to assert all `gen_ai.*` attributes, error statuses, and `emit_trace_to_otel` output.",
          why: "`InMemorySpanExporter` lets you assert exact span names and semantic-convention attribute keys synchronously without running an OTLP collector.",
          code: [
            {
              lang: "python",
              file: "tests/test_otel.py",
              source: `import pytest
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace import StatusCode

from evalharness.otel import emit_trace_to_otel, setup_otel, traced_llm_call
from evalharness.tracing import run_traced_support


def test_traced_llm_call_sets_gen_ai_attributes():
    exporter = InMemorySpanExporter()
    _, tracer = setup_otel(exporter=exporter)

    out = traced_llm_call(
        tracer,
        model="gpt-4.1-mini",
        fn=lambda: {"text": "ok", "input_tokens": 120, "output_tokens": 35},
    )
    assert out["text"] == "ok"

    spans = exporter.get_finished_spans()
    assert len(spans) == 1
    attrs = dict(spans[0].attributes or {})
    assert attrs["gen_ai.system"] == "openai"
    assert attrs["gen_ai.request.model"] == "gpt-4.1-mini"
    assert attrs["gen_ai.usage.input_tokens"] == 120
    assert attrs["gen_ai.usage.output_tokens"] == 35


def test_traced_llm_call_marks_error_and_bridges_trace():
    exporter = InMemorySpanExporter()
    _, tracer = setup_otel(exporter=exporter)

    with pytest.raises(ValueError, match="bad prompt"):
        traced_llm_call(tracer, model="gpt-4.1-mini", fn=lambda: (_ for _ in ()).throw(ValueError("bad prompt")))

    err_span = exporter.get_finished_spans()[0]
    assert err_span.status.status_code == StatusCode.ERROR

    exporter.clear()
    _, tr = run_traced_support(
        "Warranty?",
        retrieve_fn=lambda _q: "12-month warranty",
        llm_fn=lambda _q, _ctx: ("12 months.", 50, 10),
    )
    assert emit_trace_to_otel(tr, tracer) == 1
    bridged = exporter.get_finished_spans()[0]
    assert dict(bridged.attributes or {})["gen_ai.usage.input_tokens"] == 50`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`13 passed`",
        },
      ],
      commit: "feat(evals-17): OpenTelemetry gen_ai semantic convention spans",
    },
    18: {
      goal: "Measure time-to-first-token (`ttft_ms`) and total request latency (`total_ms`) under async concurrency, compute exact `p50`, `p95`, and `p99` percentiles, and fail SLA checks when `p95 > threshold_ms`.",
      steps: [
        {
          title: "Define latency schemas and exact percentile math",
          instruction:
            "Create `src/evalharness/latency.py` with `SLABreachError`, `LatencySample`, `LatencySummary`, and `percentile`.",
          why: "Mean latency hides the slow 5% tail caused by cold caches or long completions; exact linear-interpolated `p50`, `p95`, and `p99` calculations expose tail spikes reliably.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/latency.py",
              source: `import asyncio
import time
from collections.abc import AsyncIterator, Callable

from pydantic import BaseModel


class SLABreachError(RuntimeError):
    """Raised when observed P95 latency exceeds the configured SLA threshold."""


class LatencySample(BaseModel):
    case_id: str
    ttft_ms: float
    total_ms: float


class LatencySummary(BaseModel):
    count: int
    ttft_p50_ms: float
    ttft_p95_ms: float
    ttft_p99_ms: float
    total_p50_ms: float
    total_p95_ms: float
    total_p99_ms: float
    threshold_ms: float
    sla_passed: bool


def percentile(values: list[float], p: float) -> float:
    if not values:
        raise ValueError("Cannot compute percentile of an empty list.")
    if not 0.0 <= p <= 100.0:
        raise ValueError("Percentile p must be between 0 and 100.")
    ordered = sorted(values)
    if len(ordered) == 1:
        return round(ordered[0], 3)
    rank = (p / 100.0) * (len(ordered) - 1)
    lo = int(rank)
    hi = min(lo + 1, len(ordered) - 1)
    frac = rank - lo
    val = ordered[lo] + frac * (ordered[hi] - ordered[lo])
    return round(val, 3)`,
            },
          ],
        },
        {
          title: "Implement async TTFT benchmark and SLA check",
          instruction:
            "Append `benchmark_latency` and `check_sla` to `src/evalharness/latency.py`.",
          why: "Benchmarking concurrent streams with an `asyncio.Semaphore` measures both prefill delay (`ttft_ms`) and full generation time (`total_ms`) under realistic load.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/latency.py (append functions)",
              source: `async def benchmark_latency(
    inputs: list[str],
    stream_fn: Callable[[str], AsyncIterator[str]],
    concurrency: int = 4,
    p95_threshold_ms: float = 2000.0,
) -> LatencySummary:
    if not inputs:
        raise ValueError("inputs cannot be empty.")

    sem = asyncio.Semaphore(concurrency)

    async def run_one(idx: int, prompt: str) -> LatencySample:
        async with sem:
            t0 = time.perf_counter()
            ttft: float | None = None
            async for _chunk in stream_fn(prompt):
                if ttft is None:
                    ttft = (time.perf_counter() - t0) * 1000.0
            total = (time.perf_counter() - t0) * 1000.0
            return LatencySample(
                case_id=f"req-{idx}",
                ttft_ms=round(ttft if ttft is not None else total, 3),
                total_ms=round(total, 3),
            )

    samples = await asyncio.gather(*(run_one(i, text) for i, text in enumerate(inputs)))
    ttfts = [s.ttft_ms for s in samples]
    totals = [s.total_ms for s in samples]
    total_p95 = percentile(totals, 95)

    return LatencySummary(
        count=len(samples),
        ttft_p50_ms=percentile(ttfts, 50),
        ttft_p95_ms=percentile(ttfts, 95),
        ttft_p99_ms=percentile(ttfts, 99),
        total_p50_ms=percentile(totals, 50),
        total_p95_ms=total_p95,
        total_p99_ms=percentile(totals, 99),
        threshold_ms=p95_threshold_ms,
        sla_passed=total_p95 <= p95_threshold_ms,
    )


def check_sla(summary: LatencySummary) -> None:
    if not summary.sla_passed:
        raise SLABreachError(
            f"P95 latency {summary.total_p95_ms:.1f}ms exceeded SLA threshold {summary.threshold_ms:.1f}ms"
        )`,
            },
          ],
        },
        {
          title: "Add a latency-check CLI command",
          instruction:
            "Append a `latency-check` command to `src/evalharness/cli.py` that runs `benchmark_latency` and exits non-zero on `SLABreachError`.",
          why: "Running a quick synthetic streaming benchmark before releases catches slow retrieval or oversized prompts before users feel them.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (append command)",
              source: `@app.command("latency-check")
def latency_check_cmd(threshold_ms: float = 2000.0, concurrency: int = 4) -> None:
    """Measure TTFT and P95 latency against an SLA threshold."""
    import asyncio
    from openai import AsyncOpenAI
    from .latency import SLABreachError, benchmark_latency, check_sla

    cases = load_golden(settings.golden_path)
    client = AsyncOpenAI()

    async def stream_answer(question: str):
        stream = await client.responses.create(
            model=settings.model,
            input=question,
            stream=True,
        )
        async for event in stream:
            delta = getattr(event, "delta", None)
            if delta:
                yield delta

    summary = asyncio.run(
        benchmark_latency(
            [c.question for c in cases],
            stream_fn=stream_answer,
            concurrency=concurrency,
            p95_threshold_ms=threshold_ms,
        )
    )
    print(f"TTFT p95={summary.ttft_p95_ms}ms | Total p95={summary.total_p95_ms}ms")
    try:
        check_sla(summary)
    except SLABreachError as exc:
        print(f"[red]{exc}[/red]")
        raise typer.Exit(code=1)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test percentile math, TTFT capture, and SLA breach errors",
          instruction:
            "Create `tests/test_latency.py` verifying `percentile` interpolation, async `benchmark_latency` TTFT vs total timing, and `SLABreachError` when `p95 > threshold_ms`.",
          why: "Testing tail-latency aggregation with controlled async delays guarantees percentile math and SLA enforcement work reliably.",
          code: [
            {
              lang: "python",
              file: "tests/test_latency.py",
              source: `import asyncio
import pytest

from evalharness.latency import SLABreachError, benchmark_latency, check_sla, percentile


def test_percentile_exact_interpolation():
    vals = [10.0, 20.0, 30.0, 40.0, 100.0]
    assert percentile(vals, 50) == 30.0
    assert percentile(vals, 95) == 88.0
    assert percentile(vals, 99) == 97.6


def test_benchmark_latency_and_sla_threshold():
    delays = {"fast": (0.005, 0.015), "slow": (0.01, 0.08)}

    async def fake_stream(kind: str):
        ttft_s, total_s = delays[kind]
        await asyncio.sleep(ttft_s)
        yield "hello "
        await asyncio.sleep(total_s - ttft_s)
        yield "world"

    inputs = ["fast"] * 9 + ["slow"]
    ok_summary = asyncio.run(
        benchmark_latency(inputs, stream_fn=fake_stream, concurrency=5, p95_threshold_ms=500.0)
    )
    assert ok_summary.count == 10
    assert ok_summary.ttft_p50_ms < ok_summary.total_p50_ms
    assert ok_summary.sla_passed is True
    check_sla(ok_summary)

    fail_summary = asyncio.run(
        benchmark_latency(inputs, stream_fn=fake_stream, concurrency=5, p95_threshold_ms=20.0)
    )
    assert fail_summary.sla_passed is False
    with pytest.raises(SLABreachError):
        check_sla(fail_summary)`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`15 passed`",
        },
      ],
      commit: "feat(evals-18): TTFT and P95 latency benchmark with SLA threshold",
    },
    19: {
      goal: "Roll up token usage across every LLM span in multi-step traces (`rewrite`, `answer`, `judge`) to report per-request USD cost, mean, P95, and breakdown by span kind.",
      steps: [
        {
          title: "Define pricing table and cost report schemas",
          instruction:
            "Create `src/evalharness/cost.py` with `MODEL_PRICES_PER_1M`, `RequestCost`, `CostReport`, and `span_cost_usd`.",
          why: "Keeping an explicit per-model input/output price table lets you calculate exact token USD costs per span and recompute historical traces when pricing changes.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cost.py",
              source: `from pydantic import BaseModel

from .latency import percentile
from .tracing import Trace

# USD per 1M tokens: (input_usd, output_usd)
MODEL_PRICES_PER_1M: dict[str, tuple[float, float]] = {
    "gpt-4.1-mini": (0.40, 1.60),
    "gpt-4.1": (2.00, 8.00),
    "gpt-4o-mini": (0.15, 0.60),
}


class RequestCost(BaseModel):
    trace_id: str
    total_usd: float
    by_span_kind: dict[str, float]
    total_input_tokens: int
    total_output_tokens: int


class CostReport(BaseModel):
    request_count: int
    total_usd: float
    mean_usd: float
    p95_usd: float
    by_span_kind: dict[str, float]


def span_cost_usd(
    model: str,
    input_tokens: int,
    output_tokens: int,
    prices: dict[str, tuple[float, float]] = MODEL_PRICES_PER_1M,
) -> float:
    if model not in prices:
        raise KeyError(f"Unknown model pricing for '{model}'")
    in_price, out_price = prices[model]
    usd = (input_tokens * in_price + output_tokens * out_price) / 1_000_000.0
    return round(usd, 8)`,
            },
          ],
        },
        {
          title: "Implement trace-level rollup and P95 cost summary",
          instruction:
            "Append `trace_cost` and `summarize_costs` to `src/evalharness/cost.py`.",
          why: "Counting only the user-facing completion hides the true cost of query rewriters, retries, and LLM-as-a-judge calls inside the same request.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cost.py (append functions)",
              source: `def trace_cost(
    trace: Trace,
    prices: dict[str, tuple[float, float]] = MODEL_PRICES_PER_1M,
) -> RequestCost:
    by_kind: dict[str, float] = {}
    total_in = 0
    total_out = 0

    for span in trace.spans:
        if not span.usage or "model" not in span.usage:
            continue
        in_tok = int(span.usage.get("input_tokens", 0))
        out_tok = int(span.usage.get("output_tokens", 0))
        usd = span_cost_usd(str(span.usage["model"]), in_tok, out_tok, prices=prices)
        by_kind[span.kind] = round(by_kind.get(span.kind, 0.0) + usd, 8)
        total_in += in_tok
        total_out += out_tok

    total_usd = round(sum(by_kind.values()), 8)
    return RequestCost(
        trace_id=trace.trace_id,
        total_usd=total_usd,
        by_span_kind=by_kind,
        total_input_tokens=total_in,
        total_output_tokens=total_out,
    )


def summarize_costs(
    traces: list[Trace],
    prices: dict[str, tuple[float, float]] = MODEL_PRICES_PER_1M,
) -> CostReport:
    if not traces:
        raise ValueError("traces cannot be empty.")

    req_costs = [trace_cost(tr, prices=prices) for tr in traces]
    totals = [r.total_usd for r in req_costs]
    agg_by_kind: dict[str, float] = {}
    for req in req_costs:
        for kind, usd in req.by_span_kind.items():
            agg_by_kind[kind] = round(agg_by_kind.get(kind, 0.0) + usd, 8)

    total_usd = round(sum(totals), 8)
    return CostReport(
        request_count=len(req_costs),
        total_usd=total_usd,
        mean_usd=round(total_usd / len(req_costs), 8),
        p95_usd=round(percentile(totals, 95), 8),
        by_span_kind=agg_by_kind,
    )`,
            },
          ],
        },
        {
          title: "Add a formatted cost report helper",
          instruction:
            "Append `format_cost_report` to `src/evalharness/cost.py` so CLI or nightly reports display per-request USD mean, P95, and span breakdown clearly.",
          why: "Seeing that the `judge` span costs more than the `answer` span immediately points teams toward cheaper judges or sampling.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cost.py (append helper)",
              source: `def format_cost_report(report: CostReport) -> str:
    breakdown = ", ".join(f"{k}=\${v:.6f}" for k, v in sorted(report.by_span_kind.items()))
    return (
        f"requests={report.request_count} total=\${report.total_usd:.6f} "
        f"mean=\${report.mean_usd:.6f} p95=\${report.p95_usd:.6f} [{breakdown}]"
    )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test multi-span USD attribution and P95 cost summary",
          instruction:
            "Create `tests/test_cost.py` building multi-step `Trace` instances (`rewrite`, `answer`, `judge`) and asserting `trace_cost` and `summarize_costs` totals.",
          why: "Checking exact token-to-USD math across multiple spans ensures pricing updates and rollup aggregation cannot silently undercount spend.",
          code: [
            {
              lang: "python",
              file: "tests/test_cost.py",
              source: `import pytest

from evalharness.cost import format_cost_report, span_cost_usd, summarize_costs, trace_cost
from evalharness.tracing import Span, Trace


def _multi_step_trace(trace_id: str, answer_tokens: tuple[int, int]) -> Trace:
    with Trace(name="support", trace_id=trace_id) as tr:
        with Span("rewrite_query", kind="rewrite") as s1:
            s1.set_usage(input_tokens=500, output_tokens=100, model="gpt-4.1-mini")
        with Span("generate_answer", kind="answer") as s2:
            s2.set_usage(input_tokens=answer_tokens[0], output_tokens=answer_tokens[1], model="gpt-4.1")
        with Span("judge_faithfulness", kind="judge") as s3:
            s3.set_usage(input_tokens=1000, output_tokens=50, model="gpt-4o-mini")
    return tr


def test_trace_cost_and_summarize_costs():
    t1 = _multi_step_trace("t1", (1000, 200))
    t2 = _multi_step_trace("t2", (5000, 1000))

    rc1 = trace_cost(t1)
    expected_rewrite = (500 * 0.40 + 100 * 1.60) / 1e6
    expected_answer = (1000 * 2.00 + 200 * 8.00) / 1e6
    expected_judge = (1000 * 0.15 + 50 * 0.60) / 1e6
    assert rc1.by_span_kind["rewrite"] == pytest.approx(expected_rewrite)
    assert rc1.by_span_kind["answer"] == pytest.approx(expected_answer)
    assert rc1.by_span_kind["judge"] == pytest.approx(expected_judge)
    assert rc1.total_usd == pytest.approx(expected_rewrite + expected_answer + expected_judge)

    report = summarize_costs([t1, t2])
    assert report.request_count == 2
    assert report.p95_usd > report.mean_usd
    assert "answer=" in format_cost_report(report)
    assert span_cost_usd("gpt-4o-mini", 1_000_000, 0) == pytest.approx(0.15)`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`16 passed`",
        },
      ],
      commit: "feat(evals-19): trace-level cost per request attribution",
    },
    20: {
      goal: "Capture trace-linked user thumbs-up/down feedback, surface top failure categories, and promote real production misses via `promote_to_golden(trace_id)` into permanent regression tests.",
      steps: [
        {
          title: "Create FeedbackEntry storage and failure clustering",
          instruction:
            "Create `src/evalharness/feedback.py` with `FeedbackEntry`, `record_feedback`, `load_feedback`, and `top_failure_clusters`.",
          why: "Keying thumbs-up/down events by `trace_id` and grouping negative reports by failure category highlights the highest-impact product gaps first.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/feedback.py",
              source: `import json
from collections import Counter
from pathlib import Path

from pydantic import BaseModel

from .assistant import GoldenCase, load_golden
from .config import settings


class FeedbackEntry(BaseModel):
    trace_id: str
    thumbs_up: bool
    category: str = "general"
    comment: str = ""
    correction: str | None = None


def record_feedback(
    entry: FeedbackEntry,
    path: Path = Path("feedback.jsonl"),
) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        fh.write(entry.model_dump_json() + "\\n")


def load_feedback(path: Path = Path("feedback.jsonl")) -> list[FeedbackEntry]:
    if not path.exists():
        return []
    lines = [line.strip() for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]
    return [FeedbackEntry.model_validate_json(line) for line in lines]


def top_failure_clusters(
    entries: list[FeedbackEntry],
    limit: int = 5,
) -> list[tuple[str, int]]:
    counts = Counter(e.category for e in entries if not e.thumbs_up)
    return counts.most_common(limit)`,
            },
          ],
        },
        {
          title: "Implement promote_to_golden(trace_id)",
          instruction:
            "Append `promote_to_golden` to `src/evalharness/feedback.py` extracting question and retrieved context from `traces.jsonl` into `datasets/golden.jsonl`.",
          why: "Every real user complaint linked back to its trace and promoted into `datasets/golden.jsonl` closes the eval flywheel so the same mistake can never regress silently.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/feedback.py (append function)",
              source: `def promote_to_golden(
    trace_id: str,
    expected_facts: list[str],
    traces_path: Path = Path("traces.jsonl"),
    golden_path: Path = settings.golden_path,
    forbidden: list[str] | None = None,
) -> GoldenCase:
    if not traces_path.exists():
        raise FileNotFoundError(f"Trace log not found: {traces_path}")

    matched_trace: dict | None = None
    for line in traces_path.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        payload = json.loads(line)
        if payload.get("trace_id") == trace_id:
            matched_trace = payload
            break

    if matched_trace is None:
        raise KeyError(f"Trace '{trace_id}' not found in {traces_path}")

    question = ""
    context = ""
    for span in matched_trace.get("spans", []):
        if not question and "question" in span.get("inputs", {}):
            question = str(span["inputs"]["question"])
        if not context and "context" in span.get("outputs", {}):
            context = str(span["outputs"]["context"])

    if not question:
        raise ValueError(f"Trace '{trace_id}' has no recorded question input.")

    case_id = f"prod-{trace_id[:8]}"
    existing = load_golden(golden_path) if golden_path.exists() else []
    for item in existing:
        if item.id == case_id:
            return item

    new_case = GoldenCase(
        id=case_id,
        question=question,
        context=context,
        expected_facts=expected_facts,
        forbidden=forbidden or [],
    )
    golden_path.parent.mkdir(parents=True, exist_ok=True)
    with golden_path.open("a", encoding="utf-8") as fh:
        fh.write(new_case.model_dump_json() + "\\n")
    return new_case`,
            },
          ],
        },
        {
          title: "Add feedback and promote CLI commands",
          instruction:
            "Append `feedback-report` and `promote` commands to `src/evalharness/cli.py` to inspect failure clusters and promote a `trace_id` to `datasets/golden.jsonl`.",
          why: "Making cluster triage and promotion a one-liner lets product engineers turn weekly bug reviews into permanent CI regression tests.",
          code: [
            {
              lang: "python",
              file: "src/evalharness/cli.py (append commands)",
              source: `@app.command("feedback-report")
def feedback_report_cmd(feedback_file: Path = Path("feedback.jsonl")) -> None:
    """Display top negative feedback clusters."""
    from .feedback import load_feedback, top_failure_clusters

    entries = load_feedback(feedback_file)
    clusters = top_failure_clusters(entries)
    print(f"Total feedback: {len(entries)} | Top failure clusters: {clusters}")


@app.command("promote")
def promote_cmd(
    trace_id: str,
    facts: str = typer.Option(..., help="Comma-separated expected facts for the golden test."),
    traces_file: Path = Path("traces.jsonl"),
) -> None:
    """Promote a failed production trace into datasets/golden.jsonl."""
    from .feedback import promote_to_golden

    fact_list = [f.strip() for f in facts.split(",") if f.strip()]
    case = promote_to_golden(
        trace_id=trace_id,
        expected_facts=fact_list,
        traces_path=traces_file,
        golden_path=settings.golden_path,
    )
    print(f"[green]Promoted {case.id}[/green] -> {settings.golden_path}")`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test feedback clustering and idempotent golden promotion",
          instruction:
            "Create `tests/test_feedback.py` verifying negative feedback cluster ranking, `promote_to_golden(trace_id)`, and idempotent repeated promotion.",
          why: "Confirming promoted cases deserialize cleanly via `load_golden` proves the production-to-CI feedback loop works end to end.",
          code: [
            {
              lang: "python",
              file: "tests/test_feedback.py",
              source: `from evalharness.assistant import load_golden
from evalharness.feedback import (
    FeedbackEntry,
    load_feedback,
    promote_to_golden,
    record_feedback,
    top_failure_clusters,
)
from evalharness.tracing import run_traced_support


def test_feedback_clusters_and_promote_to_golden(tmp_path):
    traces_path = tmp_path / "traces.jsonl"
    feedback_path = tmp_path / "feedback.jsonl"
    golden_path = tmp_path / "golden.jsonl"

    _, tr = run_traced_support(
        "Does warranty cover water damage?",
        retrieve_fn=lambda _q: "Limited warranty excludes accidental water damage.",
        llm_fn=lambda _q, _ctx: ("Yes, water is covered.", 30, 6),
    )
    tr.to_jsonl(traces_path)

    record_feedback(
        FeedbackEntry(
            trace_id=tr.trace_id,
            thumbs_up=False,
            category="hallucination",
            comment="Contradicted exclusion clause",
        ),
        path=feedback_path,
    )
    record_feedback(
        FeedbackEntry(trace_id="other-1", thumbs_up=False, category="hallucination"),
        path=feedback_path,
    )
    record_feedback(
        FeedbackEntry(trace_id="other-2", thumbs_up=True, category="general"),
        path=feedback_path,
    )

    entries = load_feedback(feedback_path)
    assert len(entries) == 3
    assert top_failure_clusters(entries) == [("hallucination", 2)]

    promoted = promote_to_golden(
        trace_id=tr.trace_id,
        expected_facts=["excludes", "water damage"],
        traces_path=traces_path,
        golden_path=golden_path,
        forbidden=["water is covered"],
    )
    # Promoting the same trace_id a second time should be idempotent.
    promoted_again = promote_to_golden(
        trace_id=tr.trace_id,
        expected_facts=["excludes", "water damage"],
        traces_path=traces_path,
        golden_path=golden_path,
    )
    assert promoted_again.id == promoted.id
    loaded_golden = load_golden(golden_path)
    assert len(loaded_golden) == 1
    assert loaded_golden[0].question == "Does warranty cover water damage?"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`17 passed`",
        },
      ],
      commit: "feat(evals-20): trace-linked user feedback loop and golden promotion",
    },
  },
  finale: {
    summary:
      "EvalHarness is complete: an end-to-end Python evaluation, tracing, and observability toolkit that blocks prompt regressions in GitHub Actions, cancels position bias in A/B tests, calibrates LLM judges against human reviewers via Cohen's kappa, generates grounded deduplicated synthetic cases, captures nested contextvar traces, exports to Langfuse and OpenTelemetry GenAI spans, enforces TTFT/P95 latency SLAs, attributes USD cost per request across spans, and promotes production feedback into permanent golden tests.",
    checklist: [
      "Deterministic + faithfulness CI regression gate and GitHub Actions workflow (11)",
      "Position-debiased pairwise prompt A/B test runner (12)",
      "CLI human labeling queue in labels.jsonl and Cohen's kappa alignment (13)",
      "Persona/scenario synthetic dataset generator with Jaccard dedup and grounding check (14)",
      "Nested contextvars Trace and Span recorder outputting traces.jsonl (15)",
      "Langfuse trace, prompt-tag, and eval-score exporter with offline stub (16)",
      "OpenTelemetry TracerProvider emitting gen_ai.* semantic convention spans (17)",
      "Async TTFT + P95/P99 latency benchmark with SLA threshold enforcement (18)",
      "Multi-span USD cost attribution per request with mean and P95 report (19)",
      "Trace-linked user feedback clustering and idempotent golden test promotion (20)",
    ],
    nextIdeas: [
      "Connect `evalharness ci-gate` directly to DocuAsk or ResearchDesk outputs for automated PR gating.",
      "Stream OpenTelemetry spans to a local Jaeger or Grafana Tempo collector over OTLP.",
      "Schedule nightly synthetic stress-test runs and sample low-confidence production traces into `labels.jsonl`.",
    ],
  },
};

export default evals;
