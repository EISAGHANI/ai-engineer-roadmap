import type { AreaBuildProject } from "./types";
import { pytestConfigCode, pytestConfigInstruction } from "./shared";

/**
 * System Design, concepts 11-20: "ModelGate", a high-efficiency multi-tenant AI
 * gateway covering PagedAttention KV-block simulation, speculative decoding, GPU vs API
 * TCO modeling, batch inference, async job pipelines, RPM/TPM rate governing,
 * multi-tenant isolation, RAG vs fine-tuning routing, context window management,
 * and unified cost optimization.
 */
const systemDesign: AreaBuildProject = {
  area: "system-design",
  name: "ModelGate",
  repo: "modelgate",
  pitch:
    "A Python FastAPI multi-tenant AI gateway and inference architecture toolkit: PagedAttention KV-block allocator and vLLM config, lossless speculative decoding verifier, GPU vs API TCO break-even simulator, JSONL batch inference reconciler, async job queues, RPM/TPM rate-limit governor, tenant-isolated quotas and caches, RAG vs fine-tuned workload router, token-counted context window manager, and a live cost-optimization metrics dashboard.",
  stack: [
    "Python 3.11+",
    "uv",
    "FastAPI + Uvicorn",
    "OpenAI Python SDK",
    "Pydantic v2",
    "httpx",
    "tiktoken",
    "Typer + Rich",
    "pytest",
  ],
  prerequisites: [
    "Python 3.11 or newer (`python --version`)",
    "Git (`git --version`)",
    "An OpenAI API key for live gateway calls (all unit and TestClient tests run offline with fakes)",
    "A code editor (VS Code recommended)",
    "Optional: a free GitHub account to host your repository",
  ],
  setup: [
    {
      title: "Install uv, the Python project manager",
      instruction:
        "Install `uv` for your operating system, open a new terminal, and check `uv --version`.",
      why: "uv locks FastAPI, Pydantic, httpx, and tiktoken in `uv.lock` so gateway behavior and token counts stay deterministic across dev and production.",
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
        "Initialize a packaged Python project named `modelgate` with `uv init --package modelgate` and open it in your editor.",
      why: "Using a `src/modelgate/` layout keeps library modules cleanly separated from `deploy/` serving scripts and `tests/`.",
      code: [
        {
          lang: "bash",
          source: `uv init --package modelgate\ncd modelgate\ncode .`,
        },
      ],
      expected: "A folder containing `pyproject.toml`, `README.md`, `.python-version`, and `src/modelgate/__init__.py`.",
    },
    {
      title: "Install FastAPI gateway, token, and testing dependencies",
      instruction:
        "Add `fastapi`, `uvicorn`, `openai`, `pydantic`, `httpx`, `tiktoken`, `typer`, `rich`, and `python-dotenv`, plus `pytest` as a dev dependency." + pytestConfigInstruction,
      why: "Installing the web framework, HTTP client, tokenizer, and `TestClient` transport (`httpx`) upfront avoids mid-project dependency churn.",
      code: [
        {
          lang: "bash",
          source: `uv add fastapi uvicorn openai pydantic httpx tiktoken typer rich python-dotenv\nuv add --dev pytest`,
        },
        pytestConfigCode,
      ],
    },
    {
      title: "Configure environment variables and .gitignore",
      instruction:
        "Create `.env` and `.env.example`, and append `.env` plus `*.jsonl` batch artifacts to `.gitignore`.",
      why: "Gateway API keys and generated batch JSONL files must never be committed to source control.",
      code: [
        {
          lang: "bash",
          file: ".env",
          source: `OPENAI_API_KEY=sk-your-real-key\nMODELGATE_DEFAULT_MODEL=gpt-4.1-mini\nMODELGATE_STRONG_MODEL=gpt-4.1`,
        },
        {
          lang: "bash",
          file: ".env.example",
          source: `OPENAI_API_KEY=sk-...\nMODELGATE_DEFAULT_MODEL=gpt-4.1-mini\nMODELGATE_STRONG_MODEL=gpt-4.1`,
        },
        {
          lang: "bash",
          source: `echo ".env" >> .gitignore\necho "*.jsonl" >> .gitignore`,
        },
      ],
    },
    {
      title: "Create gateway config and baseline FastAPI /v1/generate app",
      instruction:
        "Create `src/modelgate/config.py` with `Settings` and `src/modelgate/app.py` with `GenerateRequest`, `GenerateResponse`, and `create_app` exposing `GET /health` and `POST /v1/generate`.",
      why: "A factory function `create_app(...)` lets tests inject fake LLM handlers and isolated state stores without global singletons colliding across tests.",
      code: [
        {
          lang: "python",
          file: "src/modelgate/config.py",
          source: `import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    default_model: str = os.getenv("MODELGATE_DEFAULT_MODEL", "gpt-4.1-mini")
    strong_model: str = os.getenv("MODELGATE_STRONG_MODEL", "gpt-4.1")


settings = Settings()`,
        },
        {
          lang: "python",
          file: "src/modelgate/app.py",
          source: `from collections.abc import Callable

from fastapi import FastAPI
from openai import OpenAI
from pydantic import BaseModel

from .config import settings


class GenerateRequest(BaseModel):
    prompt: str
    model: str | None = None
    max_output_tokens: int = 256


class GenerateResponse(BaseModel):
    text: str
    model: str
    cached: bool = False


def default_generate(prompt: str, model: str) -> str:
    client = OpenAI()
    resp = client.responses.create(model=model, input=prompt)
    return resp.output_text


def create_app(
    generate_fn: Callable[[str, str], str] | None = None,
) -> FastAPI:
    app = FastAPI(title="ModelGate", version="0.1.0")
    gen = generate_fn or default_generate

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/generate", response_model=GenerateResponse)
    def generate(req: GenerateRequest) -> GenerateResponse:
        model = req.model or settings.default_model
        return GenerateResponse(text=gen(req.prompt, model), model=model)

    return app


app = create_app()`,
        },
      ],
    },
    {
      title: "Add the CLI entrypoint and verify hello",
      instruction:
        "Create `src/modelgate/cli.py` with `hello` and `serve` commands, register `modelgate` in `pyproject.toml`, and run `uv sync` + `uv run modelgate hello`.",
      why: "Confirming the CLI and FastAPI app import cleanly early prevents packaging friction when adding `cost-sim` and server extensions later.",
      code: [
        {
          lang: "python",
          file: "src/modelgate/cli.py",
          source: `import typer
import uvicorn
from rich import print

from .config import settings

app = typer.Typer(help="ModelGate: high-efficiency multi-tenant AI gateway.", no_args_is_help=True)


@app.command()
def hello() -> None:
    """Verify ModelGate configuration."""
    print(
        f"[green]ModelGate ready[/green] "
        f"(default_model={settings.default_model}, strong_model={settings.strong_model})"
    )


@app.command()
def serve(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Run the ModelGate FastAPI server."""
    uvicorn.run("modelgate.app:app", host=host, port=port, reload=False)`,
        },
        {
          lang: "toml",
          file: "pyproject.toml (add or replace [project.scripts])",
          source: `[project.scripts]\nmodelgate = "modelgate.cli:app"`,
        },
        {
          lang: "bash",
          source: `uv sync\nuv run modelgate hello`,
        },
      ],
      expected: "`ModelGate ready (default_model=gpt-4.1-mini, strong_model=gpt-4.1)`",
    },
    {
      title: "Initialize Git and make the initial commit",
      instruction: "Initialize Git in the project folder and create the setup commit.",
      why: "Committing one stage per concept keeps every scaling, isolation, and cost lever cleanly separated in history.",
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
        "Create an empty `modelgate` repository on GitHub and push `main`, or run the GitHub CLI command to create and push in one step.",
      why: "Keeping your gateway architecture milestones in a remote repository makes it easy to review and share each system design pattern.",
      code: [
        {
          lang: "bash",
          source: `# Option A: repository created on github.com\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/modelgate.git\ngit push -u origin main`,
        },
        {
          lang: "bash",
          source: `# Option B: GitHub CLI\ngh repo create modelgate --private --source=. --remote=origin --push`,
        },
      ],
      expected: "GitHub shows the `modelgate` repository with `chore: project setup`.",
    },
  ],
  stages: {
    11: {
      goal: "Simulate PagedAttention fixed-size KV-block allocation with copy-on-write prefix sharing to eliminate contiguous memory waste, alongside a validated vLLM launch config.",
      steps: [
        {
          title: "Implement KVBlock and PagedKVAllocator prefix allocation",
          instruction:
            "Create `src/modelgate/kv_blocks.py` with `KVBlock` and `PagedKVAllocator` (`allocate_sequence` and `_alloc_block`) sharing full prefix blocks across requests.",
          why: "Contiguous reservation wastes up to 80% of GPU KV memory on short prompts; fixed-size blocks with reference-counted prefix sharing pack several times more concurrent sequences into the same VRAM.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/kv_blocks.py",
              source: `from dataclasses import dataclass


@dataclass
class KVBlock:
    block_id: int
    ref_count: int = 0
    tokens: tuple[int, ...] = ()


class PagedKVAllocator:
    """Simulates OS-style paged KV cache blocks with copy-on-write prefix sharing."""

    def __init__(self, total_blocks: int, block_size: int = 16) -> None:
        if total_blocks <= 0 or block_size <= 0:
            raise ValueError("total_blocks and block_size must be positive.")
        self.total_blocks = total_blocks
        self.block_size = block_size
        self.blocks: dict[int, KVBlock] = {i: KVBlock(block_id=i) for i in range(total_blocks)}
        self.free_list: list[int] = list(range(total_blocks))
        self.block_tables: dict[str, list[int]] = {}
        self.seq_lengths: dict[str, int] = {}
        self.prefix_index: dict[tuple[int, ...], int] = {}

    def _alloc_block(self, tokens: tuple[int, ...] = ()) -> int:
        if not self.free_list:
            raise MemoryError("KV cache exhausted: preemption required.")
        bid = self.free_list.pop(0)
        blk = self.blocks[bid]
        blk.ref_count = 1
        blk.tokens = tokens
        return bid

    def allocate_sequence(self, seq_id: str, prompt_tokens: list[int]) -> list[int]:
        if seq_id in self.block_tables:
            raise ValueError(f"Sequence '{seq_id}' is already allocated.")

        table: list[int] = []
        for start in range(0, max(1, len(prompt_tokens)), self.block_size):
            chunk = tuple(prompt_tokens[start : start + self.block_size])
            # Only full blocks are eligible for deterministic prefix sharing.
            if len(chunk) == self.block_size and chunk in self.prefix_index:
                shared_id = self.prefix_index[chunk]
                self.blocks[shared_id].ref_count += 1
                table.append(shared_id)
            else:
                new_id = self._alloc_block(tokens=chunk)
                if len(chunk) == self.block_size:
                    self.prefix_index[chunk] = new_id
                table.append(new_id)

        self.block_tables[seq_id] = table
        self.seq_lengths[seq_id] = len(prompt_tokens)
        return list(table)`,
            },
          ],
        },
        {
          title: "Add copy-on-write token append and memory utilization stats",
          instruction:
            "Append `append_token_slot`, `free_sequence`, and `utilization_stats` to `PagedKVAllocator` in `src/modelgate/kv_blocks.py`.",
          why: "When two sequences share a prefix block and diverge during decoding, copy-on-write forks only the tail block while `utilization_stats` quantifies slots saved versus contiguous reservation.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/kv_blocks.py (append methods on PagedKVAllocator)",
              source: `    def append_token_slot(self, seq_id: str, token_id: int) -> int:
        table = self.block_tables[seq_id]
        seq_len = self.seq_lengths[seq_id]
        offset = seq_len % self.block_size

        if seq_len > 0 and offset == 0:
            new_id = self._alloc_block(tokens=(token_id,))
            table.append(new_id)
        else:
            last_id = table[-1]
            last_blk = self.blocks[last_id]
            if last_blk.ref_count > 1:
                # Copy-on-write: fork the shared block before mutating it for this sequence.
                last_blk.ref_count -= 1
                forked_id = self._alloc_block(tokens=last_blk.tokens + (token_id,))
                table[-1] = forked_id
                last_id = forked_id
            else:
                last_blk.tokens = last_blk.tokens + (token_id,)
        self.seq_lengths[seq_id] = seq_len + 1
        return table[-1]

    def free_sequence(self, seq_id: str) -> None:
        table = self.block_tables.pop(seq_id)
        self.seq_lengths.pop(seq_id)
        for bid in table:
            blk = self.blocks[bid]
            blk.ref_count -= 1
            if blk.ref_count == 0:
                if blk.tokens in self.prefix_index and self.prefix_index[blk.tokens] == bid:
                    del self.prefix_index[blk.tokens]
                blk.tokens = ()
                self.free_list.append(bid)

    def utilization_stats(self, max_seq_len: int) -> dict[str, float | int]:
        used_blocks = self.total_blocks - len(self.free_list)
        paged_slots = used_blocks * self.block_size
        contiguous_slots = len(self.block_tables) * max_seq_len
        waste_saved = max(0, contiguous_slots - paged_slots)
        return {
            "active_sequences": len(self.block_tables),
            "used_blocks": used_blocks,
            "paged_slots": paged_slots,
            "contiguous_slots": contiguous_slots,
            "slots_saved": waste_saved,
        }`,
            },
          ],
        },
        {
          title: "Add validated vLLM serving flags",
          instruction:
            "Create `deploy/vllm_args.py` with `VllmServingConfig` and `build_vllm_cli_args` emitting `--block-size 16` and `--enable-prefix-caching`.",
          why: "Validating vLLM launch flags in Pydantic prevents silent typos in `--block-size` or GPU memory utilization when deploying onto inference nodes.",
          code: [
            {
              lang: "python",
              file: "deploy/vllm_args.py",
              source: `from typing import Literal

from pydantic import BaseModel, Field


class VllmServingConfig(BaseModel):
    model: str = "Qwen/Qwen2.5-7B-Instruct"
    block_size: Literal[8, 16, 32] = 16
    enable_prefix_caching: bool = True
    gpu_memory_utilization: float = Field(default=0.90, ge=0.1, le=0.98)
    max_model_len: int = Field(default=16384, ge=512)


def build_vllm_cli_args(cfg: VllmServingConfig) -> list[str]:
    args = [
        "vllm",
        "serve",
        cfg.model,
        "--block-size",
        str(cfg.block_size),
        "--gpu-memory-utilization",
        str(cfg.gpu_memory_utilization),
        "--max-model-len",
        str(cfg.max_model_len),
    ]
    if cfg.enable_prefix_caching:
        args.append("--enable-prefix-caching")
    return args`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test KV prefix sharing, copy-on-write, and vLLM CLI builder",
          instruction:
            "Create `tests/test_kv_blocks.py` verifying shared prefix blocks, copy-on-write fork behavior, contiguous vs paged memory savings, and `build_vllm_cli_args` flags.",
          why: "Proving that shared prefix blocks stay untouched during copy-on-write guarantees one tenant's generation never corrupts another request's cached prefix.",
          code: [
            {
              lang: "python",
              file: "tests/test_kv_blocks.py",
              source: `from deploy.vllm_args import VllmServingConfig, build_vllm_cli_args
from modelgate.kv_blocks import PagedKVAllocator


def test_prefix_sharing_and_copy_on_write():
    alloc = PagedKVAllocator(total_blocks=64, block_size=4)
    shared_prefix = [10, 20, 30, 40]

    t1 = alloc.allocate_sequence("s1", shared_prefix + [50])
    t2 = alloc.allocate_sequence("s2", shared_prefix + [60])

    # First block is shared (ref_count == 2); only 3 blocks total are used instead of 4.
    assert t1[0] == t2[0]
    assert alloc.blocks[t1[0]].ref_count == 2
    stats = alloc.utilization_stats(max_seq_len=128)
    assert stats["used_blocks"] == 3
    assert stats["slots_saved"] > 200

    # Appending past a full shared block allocates a brand-new tail block on s3.
    t3 = alloc.allocate_sequence("s3", shared_prefix)
    t4 = alloc.allocate_sequence("s4", shared_prefix)
    assert t3[0] == t4[0]
    alloc.append_token_slot("s3", 99)
    assert alloc.block_tables["s3"][0] == t4[0]
    assert len(alloc.block_tables["s3"]) == 2

    # Sharing a partial block triggers copy-on-write when one sequence appends.
    p1 = alloc.allocate_sequence("s5", [7, 8])
    alloc.block_tables["s6"] = list(p1)
    alloc.seq_lengths["s6"] = 2
    alloc.blocks[p1[0]].ref_count += 1
    forked_id = alloc.append_token_slot("s5", 9)
    assert forked_id != alloc.block_tables["s6"][0]
    assert alloc.blocks[alloc.block_tables["s6"][0]].ref_count == 1

    alloc.free_sequence("s1")
    alloc.free_sequence("s2")
    alloc.free_sequence("s3")
    alloc.free_sequence("s4")
    alloc.free_sequence("s5")
    alloc.free_sequence("s6")
    assert len(alloc.free_list) == 64


def test_vllm_cli_args_defaults():
    args = build_vllm_cli_args(VllmServingConfig())
    assert "--block-size" in args and "16" in args
    assert "--enable-prefix-caching" in args`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`2 passed`",
        },
      ],
      commit: "feat(system-design-11): paged KV-block allocator and vLLM serving config",
    },
    12: {
      goal: "Build a lossless draft-then-verify speculative decoding engine, an acceptance-rate speedup model, and vLLM `speculative_config` wiring.",
      steps: [
        {
          title: "Implement lossless rejection-sampling verification",
          instruction:
            "Create `src/modelgate/speculative.py` with `SpeculativeStepResult`, `_sample_from_dist`, and `verify_draft_tokens`.",
          why: "Naive greedy draft checking alters the target model's probability distribution; rejection sampling plus normalized residual fallback keeps outputs mathematically lossless while multiplying tokens per forward pass.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/speculative.py",
              source: `import random
from typing import Any

from pydantic import BaseModel


class SpeculativeStepResult(BaseModel):
    accepted_tokens: list[int]
    bonus_token: int
    accepted_count: int
    draft_count: int


def _sample_from_dist(probs: dict[int, float], rng: random.Random) -> int:
    total = sum(max(0.0, v) for v in probs.values())
    if total <= 0.0:
        return next(iter(probs))
    pick = rng.random() * total
    running = 0.0
    for token_id, prob in probs.items():
        running += max(0.0, prob)
        if pick <= running:
            return token_id
    return next(reversed(probs))


def verify_draft_tokens(
    draft_tokens: list[int],
    draft_probs: list[dict[int, float]],
    target_probs: list[dict[int, float]],
    rng: random.Random | None = None,
) -> SpeculativeStepResult:
    """Lossless speculative verification via Leviathan et al. rejection sampling."""
    if len(draft_tokens) != len(draft_probs) or len(target_probs) != len(draft_tokens) + 1:
        raise ValueError("target_probs must have len(draft_tokens) + 1 entries.")

    rng = rng or random.Random(0)
    accepted: list[int] = []

    for idx, tok in enumerate(draft_tokens):
        p_draft = draft_probs[idx].get(tok, 0.0)
        p_target = target_probs[idx].get(tok, 0.0)

        if p_draft <= 0.0 or p_target >= p_draft or rng.random() < (p_target / p_draft):
            if p_target == 0.0 and p_draft > 0.0:
                # Reject immediately when target assigns zero probability.
                pass
            else:
                accepted.append(tok)
                continue

        # Mismatch: sample correction token from normalized max(0, p_target - p_draft).
        residual = {
            t: max(0.0, p_t - draft_probs[idx].get(t, 0.0))
            for t, p_t in target_probs[idx].items()
        }
        bonus = _sample_from_dist(residual if sum(residual.values()) > 0 else target_probs[idx], rng)
        return SpeculativeStepResult(
            accepted_tokens=accepted,
            bonus_token=bonus,
            accepted_count=len(accepted),
            draft_count=len(draft_tokens),
        )

    # All draft tokens accepted: sample bonus token from the final target distribution.
    bonus = _sample_from_dist(target_probs[-1], rng)
    return SpeculativeStepResult(
        accepted_tokens=accepted,
        bonus_token=bonus,
        accepted_count=len(accepted),
        draft_count=len(draft_tokens),
    )`,
            },
          ],
        },
        {
          title: "Add acceptance-rate speedup model and vLLM config dict",
          instruction:
            "Append `estimate_speedup` and `vllm_speculative_config` to `src/modelgate/speculative.py`.",
          why: "Modeling expected speedup from draft cost ratio and acceptance rate tells you before provisioning GPUs whether a draft model helps or actually slows down your workload.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/speculative.py (append functions)",
              source: `def estimate_speedup(gamma: int, alpha: float, draft_cost_ratio: float) -> float:
    """Expected wall-clock speedup for gamma draft tokens, acceptance alpha, and draft cost c."""
    if gamma <= 0:
        raise ValueError("gamma must be positive.")
    if not 0.0 <= alpha <= 1.0:
        raise ValueError("alpha must be between 0 and 1.")
    expected_tokens = float(gamma + 1) if abs(1.0 - alpha) < 1e-9 else (1.0 - alpha ** (gamma + 1)) / (1.0 - alpha)
    step_cost = 1.0 + gamma * draft_cost_ratio
    return round(expected_tokens / step_cost, 3)


def vllm_speculative_config(draft_model: str, num_speculative_tokens: int = 5) -> dict[str, Any]:
    return {
        "model": draft_model,
        "num_speculative_tokens": num_speculative_tokens,
    }`,
            },
          ],
        },
        {
          title: "Wire optional speculative decoding into deploy/vllm_args.py",
          instruction:
            "Update `deploy/vllm_args.py` so `VllmServingConfig` accepts an optional `draft_model` and `num_speculative_tokens`, emitting `--speculative-config` JSON in `build_vllm_cli_args`.",
          why: "Exposing speculative flags alongside PagedAttention keeps your vLLM deployment manifest as one declarative config object.",
          code: [
            {
              lang: "python",
              file: "deploy/vllm_args.py",
              source: `import json
from typing import Literal

from pydantic import BaseModel, Field


class VllmServingConfig(BaseModel):
    model: str = "Qwen/Qwen2.5-7B-Instruct"
    block_size: Literal[8, 16, 32] = 16
    enable_prefix_caching: bool = True
    gpu_memory_utilization: float = Field(default=0.90, ge=0.1, le=0.98)
    max_model_len: int = Field(default=16384, ge=512)
    draft_model: str | None = None
    num_speculative_tokens: int = 5


def build_vllm_cli_args(cfg: VllmServingConfig) -> list[str]:
    args = [
        "vllm",
        "serve",
        cfg.model,
        "--block-size",
        str(cfg.block_size),
        "--gpu-memory-utilization",
        str(cfg.gpu_memory_utilization),
        "--max-model-len",
        str(cfg.max_model_len),
    ]
    if cfg.enable_prefix_caching:
        args.append("--enable-prefix-caching")
    if cfg.draft_model:
        spec = json.dumps(
            {"model": cfg.draft_model, "num_speculative_tokens": cfg.num_speculative_tokens}
        )
        args.extend(["--speculative-config", spec])
    return args`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test lossless rejection fallback and speedup math",
          instruction:
            "Create `tests/test_speculative.py` verifying full acceptance, exact residual fallback token on target mismatch, and `estimate_speedup` curves.",
          why: "Confirming zero-probability draft tokens are always rejected and replaced by the target residual guarantees speculative decoding never corrupts output quality.",
          code: [
            {
              lang: "python",
              file: "tests/test_speculative.py",
              source: `import random

from deploy.vllm_args import VllmServingConfig, build_vllm_cli_args
from modelgate.speculative import estimate_speedup, verify_draft_tokens, vllm_speculative_config


def test_full_acceptance_returns_all_draft_plus_bonus():
    res = verify_draft_tokens(
        draft_tokens=[1, 2],
        draft_probs=[{1: 0.9, 3: 0.1}, {2: 0.8, 4: 0.2}],
        target_probs=[{1: 0.95, 3: 0.05}, {2: 0.85, 4: 0.15}, {9: 1.0}],
        rng=random.Random(1),
    )
    assert res.accepted_tokens == [1, 2]
    assert res.bonus_token == 9
    assert res.accepted_count == 2


def test_mismatch_samples_residual_fallback_token():
    # Draft proposed token 1 with p=0.9, but target assigns 0.0 to 1 and 1.0 to 7.
    res = verify_draft_tokens(
        draft_tokens=[1, 2],
        draft_probs=[{1: 0.9, 7: 0.1}, {2: 1.0}],
        target_probs=[{1: 0.0, 7: 1.0}, {2: 1.0}, {9: 1.0}],
        rng=random.Random(1),
    )
    assert res.accepted_tokens == []
    assert res.bonus_token == 7


def test_speedup_and_vllm_speculative_config():
    assert estimate_speedup(gamma=5, alpha=0.85, draft_cost_ratio=0.05) > 2.5
    assert vllm_speculative_config("Qwen/Qwen2.5-0.5B-Instruct", 4)["num_speculative_tokens"] == 4
    args = build_vllm_cli_args(VllmServingConfig(draft_model="Qwen/Qwen2.5-0.5B-Instruct"))
    assert "--speculative-config" in args`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`5 passed`",
        },
      ],
      commit: "feat(system-design-12): speculative decoding verifier and speedup model",
    },
    13: {
      goal: "Build a GPU vs managed API TCO and break-even calculator accounting for utilization, batch concurrency, idle valleys, and ops overhead, exposed via `modelgate cost-sim`.",
      steps: [
        {
          title: "Define workload, pricing, and GPU cluster schemas",
          instruction:
            "Create `src/modelgate/economics.py` with `WorkloadProfile`, `ApiPricing`, `GpuClusterSpec`, and `CostComparison`.",
          why: "Separating traffic shape (`peak_to_avg_ratio`) from hardware specs (`batch_concurrency_factor`, `ops_monthly_usd`) makes every cost assumption explicit and reviewable.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/economics.py",
              source: `from typing import Literal

from pydantic import BaseModel


class WorkloadProfile(BaseModel):
    daily_input_tokens: float
    daily_output_tokens: float
    peak_to_avg_ratio: float = 2.0


class ApiPricing(BaseModel):
    input_per_1m_usd: float
    output_per_1m_usd: float


class GpuClusterSpec(BaseModel):
    gpu_hourly_usd: float
    gpu_count: int
    tokens_per_sec_per_gpu: float
    batch_concurrency_factor: float = 1.0
    ops_monthly_usd: float = 4000.0


class CostComparison(BaseModel):
    api_monthly_usd: float
    gpu_monthly_usd: float
    effective_utilization: float
    break_even_daily_tokens: float
    recommendation: Literal["api", "self_host"]`,
            },
          ],
        },
        {
          title: "Implement the GPU vs API break-even calculator",
          instruction:
            "Append `compare_gpu_vs_api` to `src/modelgate/economics.py`.",
          why: "Comparing raw token prices to 100%-utilized GPU hours always underestimates self-hosting cost; modeling peak-to-average valleys, batch concurrency, and engineering overhead yields an honest build-vs-buy decision.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/economics.py (append function)",
              source: `def compare_gpu_vs_api(
    workload: WorkloadProfile,
    api: ApiPricing,
    gpu: GpuClusterSpec,
) -> CostComparison:
    days_per_month = 30.0
    api_daily = (
        (workload.daily_input_tokens / 1_000_000.0) * api.input_per_1m_usd
        + (workload.daily_output_tokens / 1_000_000.0) * api.output_per_1m_usd
    )
    api_monthly = api_daily * days_per_month

    gpu_monthly = (gpu.gpu_hourly_usd * gpu.gpu_count * 24.0 * days_per_month) + gpu.ops_monthly_usd

    total_daily_tokens = workload.daily_input_tokens + workload.daily_output_tokens
    avg_tps_needed = total_daily_tokens / 86_400.0
    peak_tps_needed = avg_tps_needed * workload.peak_to_avg_ratio
    cluster_capacity_tps = (
        gpu.gpu_count * gpu.tokens_per_sec_per_gpu * gpu.batch_concurrency_factor
    )
    effective_util = min(1.0, avg_tps_needed / max(cluster_capacity_tps, 1e-6))

    blended_per_1m = (
        (api_daily / (total_daily_tokens / 1_000_000.0))
        if total_daily_tokens > 0
        else api.input_per_1m_usd
    )
    break_even_daily = ((gpu_monthly / days_per_month) / max(blended_per_1m, 1e-6)) * 1_000_000.0

    # Recommend self-hosting only when cheaper AND peak load fits within cluster capacity.
    fits_capacity = peak_tps_needed <= cluster_capacity_tps
    recommendation: Literal["api", "self_host"] = (
        "self_host" if (gpu_monthly < api_monthly and fits_capacity) else "api"
    )

    return CostComparison(
        api_monthly_usd=round(api_monthly, 2),
        gpu_monthly_usd=round(gpu_monthly, 2),
        effective_utilization=round(effective_util, 4),
        break_even_daily_tokens=round(break_even_daily, 0),
        recommendation=recommendation,
    )`,
            },
          ],
        },
        {
          title: "Expose the `modelgate cost-sim` CLI command",
          instruction:
            "Append the `cost-sim` command to `src/modelgate/cli.py` calling `compare_gpu_vs_api` and printing monthly TCO and break-even volume.",
          why: "Letting architects run quick sensitivity sweeps from the terminal avoids stale spreadsheet guesses.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/cli.py (append command)",
              source: `@app.command("cost-sim")
def cost_sim_cmd(
    daily_in_m: float = 50.0,
    daily_out_m: float = 10.0,
    gpu_hourly: float = 2.50,
    gpu_count: int = 2,
) -> None:
    """Compare managed API monthly cost vs self-hosted GPU TCO."""
    from .economics import ApiPricing, GpuClusterSpec, WorkloadProfile, compare_gpu_vs_api

    result = compare_gpu_vs_api(
        workload=WorkloadProfile(
            daily_input_tokens=daily_in_m * 1_000_000,
            daily_output_tokens=daily_out_m * 1_000_000,
        ),
        api=ApiPricing(input_per_1m_usd=0.80, output_per_1m_usd=3.20),
        gpu=GpuClusterSpec(
            gpu_hourly_usd=gpu_hourly,
            gpu_count=gpu_count,
            tokens_per_sec_per_gpu=1800.0,
            batch_concurrency_factor=2.5,
        ),
    )
    print(
        f"API=\${result.api_monthly_usd:,.2f}/mo | GPU=\${result.gpu_monthly_usd:,.2f}/mo | "
        f"Util={result.effective_utilization:.1%} | Rec=[bold]{result.recommendation}[/bold]"
    )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test low-volume API vs high-volume self-host break-even math",
          instruction:
            "Create `tests/test_economics.py` verifying low traffic favors `api`, high steady traffic favors `self_host`, and `break_even_daily_tokens` is accurate.",
          why: "Testing both sides of the break-even curve ensures idle valleys and ops overhead flip the recommendation at the right scale.",
          code: [
            {
              lang: "python",
              file: "tests/test_economics.py",
              source: `from modelgate.economics import (
    ApiPricing,
    GpuClusterSpec,
    WorkloadProfile,
    compare_gpu_vs_api,
)


def test_low_volume_recommends_api_and_high_volume_recommends_self_host():
    api = ApiPricing(input_per_1m_usd=1.00, output_per_1m_usd=4.00)
    gpu = GpuClusterSpec(
        gpu_hourly_usd=2.50,
        gpu_count=2,
        tokens_per_sec_per_gpu=3000.0,
        batch_concurrency_factor=2.0,
        ops_monthly_usd=4000.0,
    )

    small = compare_gpu_vs_api(
        WorkloadProfile(daily_input_tokens=5_000_000, daily_output_tokens=1_000_000),
        api=api,
        gpu=gpu,
    )
    assert small.recommendation == "api"
    assert small.api_monthly_usd < small.gpu_monthly_usd

    large = compare_gpu_vs_api(
        WorkloadProfile(daily_input_tokens=400_000_000, daily_output_tokens=60_000_000),
        api=api,
        gpu=gpu,
    )
    assert large.recommendation == "self_host"
    assert large.gpu_monthly_usd < large.api_monthly_usd
    assert large.effective_utilization > 0.4
    assert large.break_even_daily_tokens > 0`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`6 passed`",
        },
      ],
      commit: "feat(system-design-13): GPU vs managed API break-even calculator",
    },
    14: {
      goal: "Build a JSONL batch inference builder (`custom_id`, `method`, `/v1/responses` body), submission/polling client, and partial-failure result reconciler for 50%-cheaper offline jobs.",
      steps: [
        {
          title: "Create BatchItem, BatchRecord, and build_batch_jsonl",
          instruction:
            "Create `src/modelgate/batch.py` with `BatchItem`, `BatchRecord`, `BatchTransport`, and `build_batch_jsonl`.",
          why: "Batch APIs expect each line to carry a unique `custom_id` alongside `/v1/responses` request parameters so outputs can be joined back out of order.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/batch.py",
              source: `import json
import time
from pathlib import Path
from typing import Literal, Protocol

from pydantic import BaseModel


class BatchItem(BaseModel):
    custom_id: str
    prompt: str
    model: str = "gpt-4.1-mini"
    max_output_tokens: int = 256


class BatchRecord(BaseModel):
    custom_id: str
    status: Literal["succeeded", "failed", "expired"]
    output_text: str | None = None
    error: str | None = None


class BatchTransport(Protocol):
    def create_batch(self, jsonl_path: Path) -> str: ...
    def get_status(self, batch_id: str) -> str: ...
    def fetch_results(self, batch_id: str) -> list[BatchRecord]: ...


def build_batch_jsonl(items: list[BatchItem], out_path: Path) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    lines: list[str] = []
    for item in items:
        row = {
            "custom_id": item.custom_id,
            "method": "POST",
            "url": "/v1/responses",
            "body": {
                "model": item.model,
                "input": item.prompt,
                "max_output_tokens": item.max_output_tokens,
            },
        }
        lines.append(json.dumps(row))
    out_path.write_text("\\n".join(lines) + "\\n", encoding="utf-8")
    return out_path`,
            },
          ],
        },
        {
          title: "Implement BatchClient polling and reconcile_results",
          instruction:
            "Append `BatchClient` (`submit`, `poll_until_done`, `download_results`) and `reconcile_results` to `src/modelgate/batch.py`.",
          why: "Offline classification and enrichment jobs cut token bills in half as long as `reconcile_results` separates completed items from expired or failed `custom_id` entries for safe retries.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/batch.py (append client and reconciler)",
              source: `class BatchClient:
    def __init__(self, transport: BatchTransport) -> None:
        self.transport = transport

    def submit(self, jsonl_path: Path) -> str:
        return self.transport.create_batch(jsonl_path)

    def poll_until_done(
        self,
        batch_id: str,
        poll_interval_s: float = 0.0,
        max_polls: int = 50,
    ) -> str:
        terminal = {"completed", "failed", "expired", "cancelled"}
        for _ in range(max_polls):
            status = self.transport.get_status(batch_id)
            if status in terminal:
                return status
            if poll_interval_s > 0:
                time.sleep(poll_interval_s)
        raise TimeoutError(f"Batch '{batch_id}' did not finish within {max_polls} polls.")

    def download_results(self, batch_id: str) -> list[BatchRecord]:
        return self.transport.fetch_results(batch_id)


def reconcile_results(
    items: list[BatchItem],
    records: list[BatchRecord],
) -> tuple[dict[str, str], list[BatchItem]]:
    by_id = {r.custom_id: r for r in records}
    succeeded: dict[str, str] = {}
    retry_items: list[BatchItem] = []

    for item in items:
        rec = by_id.get(item.custom_id)
        if rec is not None and rec.status == "succeeded" and rec.output_text is not None:
            succeeded[item.custom_id] = rec.output_text
        else:
            retry_items.append(item)
    return succeeded, retry_items`,
            },
          ],
        },
        {
          title: "Add an OpenAI BatchTransport adapter",
          instruction:
            "Append `OpenAIBatchTransport` to `src/modelgate/batch.py` implementing `create_batch`, `get_status`, and `fetch_results` against the OpenAI Files and Batches APIs.",
          why: "Isolating SDK calls behind `BatchTransport` keeps live OpenAI batch execution ready while unit tests exercise the full JSONL and reconciliation flow offline.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/batch.py (append adapter)",
              source: `class OpenAIBatchTransport:
    def __init__(self) -> None:
        from openai import OpenAI

        self.client = OpenAI()

    def create_batch(self, jsonl_path: Path) -> str:
        with jsonl_path.open("rb") as fh:
            uploaded = self.client.files.create(file=fh, purpose="batch")
        batch = self.client.batches.create(
            input_file_id=uploaded.id,
            endpoint="/v1/responses",
            completion_window="24h",
        )
        return batch.id

    def get_status(self, batch_id: str) -> str:
        return self.client.batches.retrieve(batch_id).status

    def fetch_results(self, batch_id: str) -> list[BatchRecord]:
        batch = self.client.batches.retrieve(batch_id)
        if not batch.output_file_id:
            return []
        raw = self.client.files.content(batch.output_file_id).text
        records: list[BatchRecord] = []
        for line in raw.splitlines():
            if not line.strip():
                continue
            row = json.loads(line)
            err = row.get("error")
            if err:
                records.append(BatchRecord(custom_id=row["custom_id"], status="failed", error=str(err)))
            else:
                body = row.get("response", {}).get("body", {})
                text = body.get("output_text", "")
                records.append(BatchRecord(custom_id=row["custom_id"], status="succeeded", output_text=text))
        return records`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test JSONL formatting, polling, and partial-failure reconciliation",
          instruction:
            "Create `tests/test_batch.py` verifying `/v1/responses` JSONL payloads, polling completion, and `reconcile_results` separating succeeded outputs from failed/missing retry items.",
          why: "Verifying missing and failed `custom_id` items return cleanly to the retry queue prevents silent data loss in 24-hour batch pipelines.",
          code: [
            {
              lang: "python",
              file: "tests/test_batch.py",
              source: `import json
from pathlib import Path

from modelgate.batch import (
    BatchClient,
    BatchItem,
    BatchRecord,
    build_batch_jsonl,
    reconcile_results,
)


class FakeBatchTransport:
    def __init__(self) -> None:
        self.polls = 0

    def create_batch(self, jsonl_path: Path) -> str:
        assert jsonl_path.exists()
        return "batch-123"

    def get_status(self, batch_id: str) -> str:
        assert batch_id == "batch-123"
        self.polls += 1
        return "in_progress" if self.polls < 2 else "completed"

    def fetch_results(self, _batch_id: str) -> list[BatchRecord]:
        return [
            BatchRecord(custom_id="t-1", status="succeeded", output_text="billing"),
            BatchRecord(custom_id="t-2", status="failed", error="rate_limit"),
        ]


def test_build_poll_and_reconcile_batch(tmp_path):
    items = [
        BatchItem(custom_id="t-1", prompt="Invoice issue"),
        BatchItem(custom_id="t-2", prompt="App crashed"),
        BatchItem(custom_id="t-3", prompt="Missing record"),
    ]
    jsonl_path = build_batch_jsonl(items, tmp_path / "jobs.jsonl")
    lines = [json.loads(line) for line in jsonl_path.read_text(encoding="utf-8").splitlines()]
    assert len(lines) == 3
    assert lines[0]["url"] == "/v1/responses"
    assert lines[0]["custom_id"] == "t-1"

    client = BatchClient(FakeBatchTransport())
    batch_id = client.submit(jsonl_path)
    assert client.poll_until_done(batch_id) == "completed"
    records = client.download_results(batch_id)

    succeeded, retry_items = reconcile_results(items, records)
    assert succeeded == {"t-1": "billing"}
    assert [item.custom_id for item in retry_items] == ["t-2", "t-3"]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`7 passed`",
        },
      ],
      commit: "feat(system-design-14): JSONL batch inference builder and result reconciler",
    },
    15: {
      goal: "Decouple slow LLM jobs from HTTP request timeouts using `POST /v1/jobs` (`202 Accepted`), an `asyncio.Queue` background worker pool, and `GET /v1/jobs/{job_id}` polling.",
      steps: [
        {
          title: "Define JobRecord and queue enqueue/lookup",
          instruction:
            "Create `src/modelgate/jobs.py` with `JobStatus`, `JobRecord`, and `JobQueueManager` (`enqueue` and `get`).",
          why: "Holding an HTTP connection open for 60-second report generations trips proxy timeouts; issuing a `JobRecord` immediately lets clients poll asynchronously.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/jobs.py",
              source: `import asyncio
import uuid
from collections.abc import Awaitable, Callable
from typing import Literal

from pydantic import BaseModel

JobStatus = Literal["queued", "running", "completed", "failed"]


class JobRecord(BaseModel):
    job_id: str
    prompt: str
    status: JobStatus = "queued"
    result: str | None = None
    error: str | None = None


class JobQueueManager:
    def __init__(
        self,
        worker_fn: Callable[[str], Awaitable[str]] | None = None,
    ) -> None:
        self.queue: asyncio.Queue[str] = asyncio.Queue()
        self.jobs: dict[str, JobRecord] = {}
        self.worker_fn = worker_fn or self._default_worker
        self._tasks: list[asyncio.Task[None]] = []

    @staticmethod
    async def _default_worker(prompt: str) -> str:
        return f"Processed: {prompt}"

    def enqueue(self, prompt: str) -> JobRecord:
        job_id = uuid.uuid4().hex[:12]
        record = JobRecord(job_id=job_id, prompt=prompt, status="queued")
        self.jobs[job_id] = record
        self.queue.put_nowait(job_id)
        return record

    def get(self, job_id: str) -> JobRecord | None:
        return self.jobs.get(job_id)`,
            },
          ],
        },
        {
          title: "Add asyncio.Queue background worker loop and lifecycle methods",
          instruction:
            "Append `_worker_loop`, `start_workers`, and `stop_workers` to `JobQueueManager` in `src/modelgate/jobs.py`.",
          why: "Isolating worker execution with `task_done()` and graceful cancellation ensures slow or failing LLM jobs never crash the worker pool.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/jobs.py (append methods on JobQueueManager)",
              source: `    async def _worker_loop(self) -> None:
        while True:
            job_id = await self.queue.get()
            record = self.jobs[job_id]
            record.status = "running"
            try:
                record.result = await self.worker_fn(record.prompt)
                record.status = "completed"
            except Exception as exc:
                record.error = str(exc)
                record.status = "failed"
            finally:
                self.queue.task_done()

    async def start_workers(self, count: int = 2) -> None:
        if self._tasks:
            return
        self._tasks = [asyncio.create_task(self._worker_loop()) for _ in range(count)]

    async def stop_workers(self) -> None:
        for task in self._tasks:
            task.cancel()
        if self._tasks:
            await asyncio.gather(*self._tasks, return_exceptions=True)
        self._tasks = []`,
            },
          ],
        },
        {
          title: "Mount /v1/jobs endpoints with FastAPI lifespan",
          instruction:
            "Update `src/modelgate/app.py` to add `JobCreateRequest`, manage `JobQueueManager` in a FastAPI `lifespan` context, and expose `POST /v1/jobs` (`202`) and `GET /v1/jobs/{job_id}`.",
          why: "Starting and cancelling background worker tasks in FastAPI's `lifespan` ensures workers run during `TestClient` context blocks and shut down cleanly without leaked tasks.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/app.py",
              source: `from collections.abc import Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from openai import OpenAI
from pydantic import BaseModel

from .config import settings
from .jobs import JobQueueManager, JobRecord


class GenerateRequest(BaseModel):
    prompt: str
    model: str | None = None
    max_output_tokens: int = 256


class GenerateResponse(BaseModel):
    text: str
    model: str
    cached: bool = False


class JobCreateRequest(BaseModel):
    prompt: str


def default_generate(prompt: str, model: str) -> str:
    client = OpenAI()
    resp = client.responses.create(model=model, input=prompt)
    return resp.output_text


def create_app(
    generate_fn: Callable[[str, str], str] | None = None,
    job_manager: JobQueueManager | None = None,
) -> FastAPI:
    gen = generate_fn or default_generate
    jobs = job_manager or JobQueueManager()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        await jobs.start_workers(count=2)
        try:
            yield
        finally:
            await jobs.stop_workers()

    app = FastAPI(title="ModelGate", version="0.1.0", lifespan=lifespan)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/generate", response_model=GenerateResponse)
    def generate(req: GenerateRequest) -> GenerateResponse:
        model = req.model or settings.default_model
        return GenerateResponse(text=gen(req.prompt, model), model=model)

    @app.post("/v1/jobs", response_model=JobRecord, status_code=202)
    async def create_job(req: JobCreateRequest) -> JobRecord:
        # async def: runs on the event loop, where asyncio.Queue.put_nowait is safe.
        return jobs.enqueue(req.prompt)

    @app.get("/v1/jobs/{job_id}", response_model=JobRecord)
    def get_job(job_id: str) -> JobRecord:
        record = jobs.get(job_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Job not found")
        return record

    return app


app = create_app()`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test 202 submission and background job completion with TestClient",
          instruction:
            "Create `tests/test_jobs.py` using `with TestClient(app) as client:` to submit `POST /v1/jobs` (asserting HTTP `202`), poll `GET /v1/jobs/{job_id}` to completion, and check `404` for unknown IDs.",
          why: "Exercising FastAPI lifespan and `asyncio.Queue` workers in `TestClient` validates the async contract without running a live Uvicorn process.",
          code: [
            {
              lang: "python",
              file: "tests/test_jobs.py",
              source: `import asyncio
import time
from fastapi.testclient import TestClient

from modelgate.app import create_app
from modelgate.jobs import JobQueueManager


def test_async_job_submit_and_poll():
    async def slow_worker(prompt: str) -> str:
        await asyncio.sleep(0.01)
        return f"done:{prompt}"

    app = create_app(job_manager=JobQueueManager(worker_fn=slow_worker))
    with TestClient(app) as client:
        res = client.post("/v1/jobs", json={"prompt": "summarize Q4"})
        assert res.status_code == 202
        job_id = res.json()["job_id"]

        final = None
        for _ in range(30):
            poll = client.get(f"/v1/jobs/{job_id}")
            assert poll.status_code == 200
            data = poll.json()
            if data["status"] == "completed":
                final = data
                break
            time.sleep(0.01)

        assert final is not None
        assert final["result"] == "done:summarize Q4"
        assert client.get("/v1/jobs/missing").status_code == 404`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`8 passed`",
        },
      ],
      commit: "feat(system-design-15): async job queue and polling endpoints",
    },
    16: {
      goal: "Build a dual RPM + TPM token-bucket rate governor that syncs with upstream `x-ratelimit-remaining-*` headers, paces bursts proactively, and retries 429s with exponential backoff.",
      steps: [
        {
          title: "Create RateLimitError and TokenBucket",
          instruction:
            "Create `src/modelgate/rate_governor.py` with `RateLimitError` and `TokenBucket` (`clamp` and `try_consume`).",
          why: "A monotonic-clock `TokenBucket` lets the gateway pace bursts smoothly and clamp remaining capacity directly to upstream provider headers.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/rate_governor.py",
              source: `import asyncio
import time
from collections.abc import Awaitable, Callable, Mapping


class RateLimitError(RuntimeError):
    def __init__(self, message: str = "429 Too Many Requests", retry_after: float | None = None) -> None:
        super().__init__(message)
        self.retry_after = retry_after


class TokenBucket:
    def __init__(
        self,
        capacity: float,
        refill_per_sec: float,
        clock: Callable[[], float] | None = None,
    ) -> None:
        self.capacity = float(capacity)
        self.tokens = float(capacity)
        self.refill_per_sec = float(refill_per_sec)
        self.clock = clock or time.monotonic
        self.last_refill = self.clock()

    def _refill(self) -> None:
        now = self.clock()
        elapsed = max(0.0, now - self.last_refill)
        self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_sec)
        self.last_refill = now

    def clamp(self, remaining: float) -> None:
        self._refill()
        self.tokens = min(self.tokens, max(0.0, remaining))

    def try_consume(self, amount: float) -> float:
        """Consume amount if available; otherwise return seconds to wait."""
        self._refill()
        if self.tokens >= amount:
            self.tokens -= amount
            return 0.0
        deficit = amount - self.tokens
        return deficit / max(self.refill_per_sec, 1e-6)`,
            },
          ],
        },
        {
          title: "Implement dual RPM/TPM RateGovernor with 429 backoff",
          instruction:
            "Append `RateGovernor` (`sync_from_headers`, `acquire`, and `execute_with_backoff`) to `src/modelgate/rate_governor.py`.",
          why: "Most LLM providers enforce both requests-per-minute and tokens-per-minute simultaneously; reading response headers lets your gateway throttle before hitting cascading 429 failures.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/rate_governor.py (append RateGovernor)",
              source: `class RateGovernor:
    """Dual RPM and TPM token-bucket rate governor with header sync and 429 backoff."""

    def __init__(
        self,
        rpm_limit: int,
        tpm_limit: int,
        clock: Callable[[], float] | None = None,
        sleep_fn: Callable[[float], Awaitable[None]] | None = None,
    ) -> None:
        self.rpm = TokenBucket(capacity=rpm_limit, refill_per_sec=rpm_limit / 60.0, clock=clock)
        self.tpm = TokenBucket(capacity=tpm_limit, refill_per_sec=tpm_limit / 60.0, clock=clock)
        self.sleep_fn = sleep_fn or asyncio.sleep

    def sync_from_headers(self, headers: Mapping[str, str]) -> None:
        lower = {k.lower(): v for k, v in headers.items()}
        if "x-ratelimit-remaining-requests" in lower:
            self.rpm.clamp(float(lower["x-ratelimit-remaining-requests"]))
        if "x-ratelimit-remaining-tokens" in lower:
            self.tpm.clamp(float(lower["x-ratelimit-remaining-tokens"]))

    async def acquire(self, estimated_tokens: int) -> float:
        total_waited = 0.0
        while True:
            wait_rpm = self.rpm.try_consume(1.0)
            if wait_rpm > 0.0:
                await self.sleep_fn(wait_rpm)
                total_waited += wait_rpm
                continue

            wait_tpm = self.tpm.try_consume(float(estimated_tokens))
            if wait_tpm > 0.0:
                # Refund the 1 RPM slot we reserved before waiting on TPM.
                self.rpm.tokens = min(self.rpm.capacity, self.rpm.tokens + 1.0)
                await self.sleep_fn(wait_tpm)
                total_waited += wait_tpm
                continue

            return total_waited

    async def execute_with_backoff(
        self,
        fn: Callable[[], Awaitable[tuple[str, Mapping[str, str]]]],
        estimated_tokens: int,
        max_retries: int = 3,
        base_delay_s: float = 0.25,
    ) -> str:
        for attempt in range(max_retries + 1):
            await self.acquire(estimated_tokens)
            try:
                body, headers = await fn()
                self.sync_from_headers(headers)
                return body
            except RateLimitError as exc:
                if attempt == max_retries:
                    raise
                delay = exc.retry_after if exc.retry_after is not None else base_delay_s * (2 ** attempt)
                await self.sleep_fn(delay)
        raise RuntimeError("Unreachable")`,
            },
          ],
        },
        {
          title: "Add a provider capacity inspection helper",
          instruction:
            "Append `inspect_capacity` to `RateGovernor` in `src/modelgate/rate_governor.py` returning current available RPM and TPM bucket tokens.",
          why: "Exposing remaining RPM/TPM headroom lets operators spot approaching tier limits before interactive traffic queues up.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/rate_governor.py (append method on RateGovernor)",
              source: `    def inspect_capacity(self) -> dict[str, float]:
        self.rpm._refill()
        self.tpm._refill()
        return {
            "rpm_available": round(self.rpm.tokens, 2),
            "tpm_available": round(self.tpm.tokens, 2),
        }`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test dual-bucket pacing, header clamping, and 429 backoff",
          instruction:
            "Create `tests/test_rate_governor.py` using a fake clock and fake `sleep_fn` to test TPM pacing, `x-ratelimit-remaining-*` clamping, and 429 retry backoff.",
          why: "Deterministic fake clocks let you verify exact rate-limit refill and backoff timing in milliseconds without flaky real-time sleeps.",
          code: [
            {
              lang: "python",
              file: "tests/test_rate_governor.py",
              source: `import asyncio

from modelgate.rate_governor import RateGovernor, RateLimitError


def test_rate_governor_paces_and_syncs_headers():
    now = [0.0]
    sleeps: list[float] = []

    async def fake_sleep(dt: float) -> None:
        sleeps.append(dt)
        now[0] += dt

    gov = RateGovernor(rpm_limit=60, tpm_limit=600, clock=lambda: now[0], sleep_fn=fake_sleep)
    # Sync down to 100 remaining tokens from provider headers
    gov.sync_from_headers({"x-ratelimit-remaining-requests": "10", "x-ratelimit-remaining-tokens": "100"})
    assert gov.inspect_capacity()["tpm_available"] == 100.0

    # Requesting 150 tokens must wait for 50 tokens at 10 tokens/sec => 5.0 seconds.
    waited = asyncio.run(gov.acquire(150))
    assert waited == 5.0
    assert sleeps == [5.0]


def test_execute_with_backoff_recovers_from_429():
    now = [0.0]
    sleeps: list[float] = []
    attempts = [0]

    async def fake_sleep(dt: float) -> None:
        sleeps.append(dt)
        now[0] += dt

    async def flaky_upstream():
        attempts[0] += 1
        if attempts[0] < 2:
            raise RateLimitError(retry_after=0.5)
        return "ok", {"x-ratelimit-remaining-tokens": "500"}

    gov = RateGovernor(rpm_limit=60, tpm_limit=6000, clock=lambda: now[0], sleep_fn=fake_sleep)
    out = asyncio.run(gov.execute_with_backoff(flaky_upstream, estimated_tokens=100))
    assert out == "ok"
    assert sleeps == [0.5]
    assert gov.inspect_capacity()["tpm_available"] == 500.0`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`10 passed`",
        },
      ],
      commit: "feat(system-design-16): RPM and TPM provider rate-limit governor",
    },
    17: {
      goal: "Enforce `X-Tenant-ID` isolation across monthly token quotas, tenant-scoped cache namespaces (`tenant:{id}:...`), and weighted fair queuing across tenants.",
      steps: [
        {
          title: "Create TenantPolicy and TenantStore with isolated cache namespaces",
          instruction:
            "Create `src/modelgate/tenancy.py` with `QuotaExceededError`, `TenantPolicy`, and `TenantStore` (`cache_key`, `get_cached`, `set_cached`, `check_and_charge`).",
          why: "Shared caches without a tenant namespace prefix leak private answers across customers, and unbudgeted endpoints let one tenant consume your entire monthly provider spend.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/tenancy.py",
              source: `from collections import deque

from pydantic import BaseModel


class QuotaExceededError(RuntimeError):
    """Raised when a tenant exceeds its monthly token allocation."""


class TenantPolicy(BaseModel):
    tenant_id: str
    monthly_token_quota: int
    weight: int = 1


class TenantStore:
    def __init__(self, policies: list[TenantPolicy]) -> None:
        self.policies: dict[str, TenantPolicy] = {p.tenant_id: p for p in policies}
        self.usage: dict[str, int] = {p.tenant_id: 0 for p in policies}
        self.cache: dict[str, str] = {}

    def has_tenant(self, tenant_id: str) -> bool:
        return tenant_id in self.policies

    def cache_key(self, tenant_id: str, prompt: str) -> str:
        return f"tenant:{tenant_id}:{prompt.strip().lower()}"

    def get_cached(self, tenant_id: str, prompt: str) -> str | None:
        return self.cache.get(self.cache_key(tenant_id, prompt))

    def set_cached(self, tenant_id: str, prompt: str, response: str) -> None:
        self.cache[self.cache_key(tenant_id, prompt)] = response

    def check_and_charge(self, tenant_id: str, tokens: int) -> int:
        policy = self.policies[tenant_id]
        used = self.usage[tenant_id]
        if used + tokens > policy.monthly_token_quota:
            raise QuotaExceededError(
                f"Tenant '{tenant_id}' exceeded monthly quota ({used}/{policy.monthly_token_quota})."
            )
        self.usage[tenant_id] = used + tokens
        return self.usage[tenant_id]`,
            },
          ],
        },
        {
          title: "Implement WeightedFairQueue for noisy-neighbor protection",
          instruction:
            "Append `WeightedFairQueue` (`push` and `pop_next`) to `src/modelgate/tenancy.py`.",
          why: "Weighted round-robin scheduling stops one customer's burst from starving higher-priority or smaller tenants sharing the same worker pool.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/tenancy.py (append class)",
              source: `class WeightedFairQueue:
    """Weighted round-robin scheduler preventing noisy tenants from starving peers."""

    def __init__(self, weights: dict[str, int]) -> None:
        self.weights = {tid: max(1, w) for tid, w in weights.items()}
        self.queues: dict[str, deque[str]] = {tid: deque() for tid in self.weights}
        self._schedule: list[str] = []
        for tid, weight in self.weights.items():
            self._schedule.extend([tid] * weight)
        self._cursor = 0

    def push(self, tenant_id: str, item: str) -> None:
        if tenant_id not in self.queues:
            raise KeyError(f"Unknown tenant '{tenant_id}'")
        self.queues[tenant_id].append(item)

    def pop_next(self) -> tuple[str, str] | None:
        if not self._schedule:
            return None
        for _ in range(len(self._schedule)):
            tid = self._schedule[self._cursor]
            self._cursor = (self._cursor + 1) % len(self._schedule)
            if self.queues[tid]:
                return tid, self.queues[tid].popleft()
        return None`,
            },
          ],
        },
        {
          title: "Wire X-Tenant-ID enforcement into FastAPI /v1/generate",
          instruction:
            "Update `src/modelgate/app.py` to accept `tenant_store: TenantStore | None = None`, validate `X-Tenant-ID`, enforce quotas (HTTP `429`), and read/write tenant-isolated cache keys.",
          why: "Enforcing tenant headers at the gateway boundary guarantees downstream caches and usage ledgers can never drop or mix tenant IDs.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/app.py",
              source: `from collections.abc import Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException
from openai import OpenAI
from pydantic import BaseModel

from .config import settings
from .jobs import JobQueueManager, JobRecord
from .tenancy import QuotaExceededError, TenantStore


class GenerateRequest(BaseModel):
    prompt: str
    model: str | None = None
    max_output_tokens: int = 256


class GenerateResponse(BaseModel):
    text: str
    model: str
    cached: bool = False


class JobCreateRequest(BaseModel):
    prompt: str


def default_generate(prompt: str, model: str) -> str:
    client = OpenAI()
    resp = client.responses.create(model=model, input=prompt)
    return resp.output_text


def create_app(
    generate_fn: Callable[[str, str], str] | None = None,
    job_manager: JobQueueManager | None = None,
    tenant_store: TenantStore | None = None,
) -> FastAPI:
    gen = generate_fn or default_generate
    jobs = job_manager or JobQueueManager()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        await jobs.start_workers(count=2)
        try:
            yield
        finally:
            await jobs.stop_workers()

    app = FastAPI(title="ModelGate", version="0.1.0", lifespan=lifespan)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/generate", response_model=GenerateResponse)
    def generate(
        req: GenerateRequest,
        x_tenant_id: str | None = Header(default=None),
    ) -> GenerateResponse:
        model = req.model or settings.default_model
        if tenant_store is not None:
            if not x_tenant_id:
                raise HTTPException(status_code=400, detail="Missing X-Tenant-ID header")
            if not tenant_store.has_tenant(x_tenant_id):
                raise HTTPException(status_code=403, detail="Unknown tenant")

            cached = tenant_store.get_cached(x_tenant_id, req.prompt)
            if cached is not None:
                return GenerateResponse(text=cached, model=model, cached=True)

            est_tokens = max(1, len(req.prompt.split()) + req.max_output_tokens)
            try:
                tenant_store.check_and_charge(x_tenant_id, est_tokens)
            except QuotaExceededError as exc:
                raise HTTPException(status_code=429, detail=str(exc))

            text = gen(req.prompt, model)
            tenant_store.set_cached(x_tenant_id, req.prompt, text)
            return GenerateResponse(text=text, model=model, cached=False)

        return GenerateResponse(text=gen(req.prompt, model), model=model)

    @app.post("/v1/jobs", response_model=JobRecord, status_code=202)
    async def create_job(req: JobCreateRequest) -> JobRecord:
        # async def: runs on the event loop, where asyncio.Queue.put_nowait is safe.
        return jobs.enqueue(req.prompt)

    @app.get("/v1/jobs/{job_id}", response_model=JobRecord)
    def get_job(job_id: str) -> JobRecord:
        record = jobs.get(job_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Job not found")
        return record

    return app


app = create_app()`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test tenant cache isolation, quotas, and fair queuing",
          instruction:
            "Create `tests/test_tenancy.py` using `TestClient` to prove tenant A never reads tenant B's cached response, quotas return `429` per tenant, and `WeightedFairQueue` preserves weighted order.",
          why: "Explicitly testing cross-tenant cache misses on identical prompts guards against the most common multi-tenant SaaS data leak.",
          code: [
            {
              lang: "python",
              file: "tests/test_tenancy.py",
              source: `from fastapi.testclient import TestClient

from modelgate.app import create_app
from modelgate.tenancy import TenantPolicy, TenantStore, WeightedFairQueue


def test_tenant_isolation_and_quota():
    calls = {"n": 0}

    def fake_gen(prompt: str, _model: str) -> str:
        calls["n"] += 1
        return f"ans-{calls['n']}:{prompt}"

    store = TenantStore(
        [
            TenantPolicy(tenant_id="acme", monthly_token_quota=50, weight=2),
            TenantPolicy(tenant_id="beta", monthly_token_quota=500, weight=1),
        ]
    )
    client = TestClient(create_app(generate_fn=fake_gen, tenant_store=store))

    assert client.post("/v1/generate", json={"prompt": "hi"}).status_code == 400
    assert client.post("/v1/generate", headers={"X-Tenant-ID": "evil"}, json={"prompt": "hi"}).status_code == 403

    r1 = client.post(
        "/v1/generate",
        headers={"X-Tenant-ID": "acme"},
        json={"prompt": "reset password", "max_output_tokens": 20},
    )
    assert r1.status_code == 200
    assert r1.json()["cached"] is False

    # Same prompt for tenant beta MUST NOT hit acme's cache.
    r2 = client.post(
        "/v1/generate",
        headers={"X-Tenant-ID": "beta"},
        json={"prompt": "reset password", "max_output_tokens": 20},
    )
    assert r2.status_code == 200
    assert r2.json()["cached"] is False
    assert r2.json()["text"] != r1.json()["text"]

    # Repeat prompt for acme hits acme's own cache without spending extra quota.
    r1_cached = client.post(
        "/v1/generate",
        headers={"X-Tenant-ID": "acme"},
        json={"prompt": "reset password", "max_output_tokens": 20},
    )
    assert r1_cached.json()["cached"] is True

    # New prompt pushes acme over its 50-token monthly quota (429), while beta stays healthy.
    over = client.post(
        "/v1/generate",
        headers={"X-Tenant-ID": "acme"},
        json={"prompt": "billing policy", "max_output_tokens": 40},
    )
    assert over.status_code == 429
    assert client.post(
        "/v1/generate",
        headers={"X-Tenant-ID": "beta"},
        json={"prompt": "billing policy", "max_output_tokens": 40},
    ).status_code == 200


def test_weighted_fair_queue():
    wfq = WeightedFairQueue({"gold": 2, "free": 1})
    for i in range(4):
        wfq.push("gold", f"g{i}")
        wfq.push("free", f"f{i}")

    order = [wfq.pop_next()[0] for _ in range(6)]
    assert order == ["gold", "gold", "free", "gold", "gold", "free"]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`12 passed`",
        },
      ],
      commit: "feat(system-design-17): tenant isolation, namespaces, and per-tenant quotas",
    },
    18: {
      goal: "Build `CapabilitiesRouter` in `src/modelgate/strategy.py` to classify workloads and dispatch volatile-knowledge queries to tenant RAG retrieval and fixed-schema/tone tasks to a fine-tuned adapter.",
      steps: [
        {
          title: "Define WorkloadSignals and RouteDecision schemas",
          instruction:
            "Create `src/modelgate/strategy.py` with `WorkloadSignals` and `RouteDecision`.",
          why: "Capturing knowledge volatility, tenant privacy, and format strictness as explicit booleans turns an informal architecture debate into deterministic routing.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/strategy.py",
              source: `from collections.abc import Callable
from typing import Any, Literal

from pydantic import BaseModel


class WorkloadSignals(BaseModel):
    needs_fresh_facts: bool = False
    private_tenant_data: bool = False
    requires_citations: bool = False
    strict_output_schema: bool = False
    consistent_house_tone: bool = False
    high_volume_narrow_task: bool = False


class RouteDecision(BaseModel):
    strategy: Literal["rag", "fine_tuned", "hybrid"]
    target_model: str
    use_retrieval: bool
    reason: str`,
            },
          ],
        },
        {
          title: "Implement CapabilitiesRouter classification and dispatch",
          instruction:
            "Append `CapabilitiesRouter` (`classify` and `dispatch`) to `src/modelgate/strategy.py`.",
          why: "Fine-tuning cannot keep up with changing private facts, while long-prompt RAG wastes tokens teaching rigid output schemas; routing each workload to the right capability maximizes accuracy and lowers cost.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/strategy.py (append class)",
              source: `class CapabilitiesRouter:
    """Routes requests between tenant RAG, fine-tuned small models, or hybrid."""

    def __init__(
        self,
        rag_model: str = "gpt-4.1-mini",
        fine_tuned_model: str = "ft:gpt-4.1-mini:modelgate-support-v1",
    ) -> None:
        self.rag_model = rag_model
        self.fine_tuned_model = fine_tuned_model

    def classify(self, signals: WorkloadSignals) -> RouteDecision:
        wants_rag = (
            signals.needs_fresh_facts
            or signals.private_tenant_data
            or signals.requires_citations
        )
        wants_ft = (
            signals.strict_output_schema
            or signals.consistent_house_tone
            or signals.high_volume_narrow_task
        )

        if wants_rag and wants_ft:
            return RouteDecision(
                strategy="hybrid",
                target_model=self.fine_tuned_model,
                use_retrieval=True,
                reason="Needs tenant/fresh facts plus fine-tuned schema or tone.",
            )
        if wants_ft:
            return RouteDecision(
                strategy="fine_tuned",
                target_model=self.fine_tuned_model,
                use_retrieval=False,
                reason="Fixed schema, tone, or high-volume narrow skill without fresh retrieval.",
            )
        return RouteDecision(
            strategy="rag",
            target_model=self.rag_model,
            use_retrieval=True,
            reason="Volatile or private knowledge served via tenant-scoped retrieval.",
        )

    def dispatch(
        self,
        tenant_id: str,
        prompt: str,
        signals: WorkloadSignals,
        retriever: Callable[[str, str], list[str]],
        generate_fn: Callable[[str, str], str],
    ) -> dict[str, Any]:
        decision = self.classify(signals)
        chunks = retriever(tenant_id, prompt) if decision.use_retrieval else []
        final_prompt = (
            f"Tenant Context:\\n" + "\\n".join(chunks) + f"\\n\\nRequest: {prompt}"
            if chunks
            else prompt
        )
        output = generate_fn(final_prompt, decision.target_model)
        return {
            "strategy": decision.strategy,
            "model": decision.target_model,
            "retrieved_count": len(chunks),
            "output": output,
        }`,
            },
          ],
        },
        {
          title: "Add a convenience helper for gateway signal routing",
          instruction:
            "Append `infer_signals_from_tags` to `src/modelgate/strategy.py` so callers can map request tags (`fresh_facts`, `private_docs`, `strict_json`, `house_tone`) to `WorkloadSignals`.",
          why: "Expressing routing rules as explicit boolean signals keeps gateway routing auditable and easy to evolve.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/strategy.py (append helper)",
              source: `def infer_signals_from_tags(tags: set[str]) -> WorkloadSignals:
    return WorkloadSignals(
        needs_fresh_facts="fresh_facts" in tags,
        private_tenant_data="private_docs" in tags,
        requires_citations="citations" in tags,
        strict_output_schema="strict_json" in tags,
        consistent_house_tone="house_tone" in tags,
        high_volume_narrow_task="narrow_task" in tags,
    )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test RAG, fine-tuned, and hybrid dispatch paths",
          instruction:
            "Create `tests/test_strategy.py` verifying `CapabilitiesRouter` dispatches volatile queries through tenant retrieval, skips retrieval on fixed-schema fine-tuned calls, and handles `hybrid` mode.",
          why: "Confirming the retriever is never even invoked for pure fine-tuned tasks guarantees zero unnecessary vector-DB latency on narrow classification jobs.",
          code: [
            {
              lang: "python",
              file: "tests/test_strategy.py",
              source: `from modelgate.strategy import CapabilitiesRouter, infer_signals_from_tags


def test_capabilities_router_splits_rag_ft_and_hybrid():
    router = CapabilitiesRouter(
        rag_model="gpt-4.1-mini",
        fine_tuned_model="ft:gpt-4.1-mini:custom",
    )
    retriever_calls = []

    def fake_retrieve(tenant_id: str, query: str) -> list[str]:
        retriever_calls.append((tenant_id, query))
        return [f"[{tenant_id}] policy v2"]

    def fake_gen(prompt: str, model: str) -> str:
        return f"{model} :: {prompt}"

    rag_res = router.dispatch(
        "acme",
        "Latest refund rule?",
        infer_signals_from_tags({"private_docs", "citations"}),
        retriever=fake_retrieve,
        generate_fn=fake_gen,
    )
    assert rag_res["strategy"] == "rag"
    assert rag_res["model"] == "gpt-4.1-mini"
    assert rag_res["retrieved_count"] == 1

    ft_res = router.dispatch(
        "acme",
        "Extract invoice JSON",
        infer_signals_from_tags({"strict_json", "narrow_task"}),
        retriever=fake_retrieve,
        generate_fn=fake_gen,
    )
    assert ft_res["strategy"] == "fine_tuned"
    assert ft_res["model"] == "ft:gpt-4.1-mini:custom"
    assert ft_res["retrieved_count"] == 0
    assert len(retriever_calls) == 1  # retriever was skipped for fine-tuned path

    hybrid_res = router.dispatch(
        "acme",
        "Summarize today's memo in house tone",
        infer_signals_from_tags({"fresh_facts", "house_tone"}),
        retriever=fake_retrieve,
        generate_fn=fake_gen,
    )
    assert hybrid_res["strategy"] == "hybrid"
    assert hybrid_res["model"] == "ft:gpt-4.1-mini:custom"
    assert hybrid_res["retrieved_count"] == 1`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`13 passed`",
        },
      ],
      commit: "feat(system-design-18): workload router splitting RAG and fine-tuned paths",
    },
    19: {
      goal: "Build a token-counting context window manager that reserves `max_output_tokens`, preserves system prompts and pinned messages, and trims or summarizes oldest middle turns to stay strictly within budget.",
      steps: [
        {
          title: "Create ChatMessage and tiktoken token counting helpers",
          instruction:
            "Create `src/modelgate/context_window.py` with `ChatMessage`, `ContextBudgetResult`, `default_token_counter`, and `count_message_tokens`.",
          why: "Counting tokens accurately with `tiktoken` (including per-message framing overhead) ensures prompt trimming never miscalculates and triggers an upstream context-length error.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/context_window.py",
              source: `from collections.abc import Callable
from typing import Literal

import tiktoken
from pydantic import BaseModel


class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str
    pinned: bool = False


class ContextBudgetResult(BaseModel):
    messages: list[ChatMessage]
    input_tokens: int
    reserved_output_tokens: int
    dropped_count: int
    summarized: bool


def default_token_counter(text: str) -> int:
    try:
        enc = tiktoken.get_encoding("o200k_base")
        return len(enc.encode(text))
    except Exception:
        # Offline fallback if encoding cache is unavailable in an airgapped sandbox.
        return max(1, len(text.split()))


def count_message_tokens(
    messages: list[ChatMessage],
    counter: Callable[[str], int] | None = None,
) -> int:
    fn = counter or default_token_counter
    return sum(fn(msg.content) + 4 for msg in messages) + 2`,
            },
          ],
        },
        {
          title: "Implement fit_context_window trimming and summarization",
          instruction:
            "Append `fit_context_window` to `src/modelgate/context_window.py`.",
          why: "Dropping messages blindly from the front wipes out the system prompt and pinned user constraints; reserving output headroom and pruning only unpinned middle history keeps conversations coherent and within limits.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/context_window.py (append function)",
              source: `def fit_context_window(
    messages: list[ChatMessage],
    max_window_tokens: int,
    max_output_tokens: int,
    summarizer: Callable[[list[ChatMessage]], str] | None = None,
    counter: Callable[[str], int] | None = None,
) -> ContextBudgetResult:
    input_budget = max_window_tokens - max_output_tokens
    if input_budget <= 0:
        raise ValueError("max_window_tokens must exceed max_output_tokens.")
    if not messages:
        return ContextBudgetResult(
            messages=[],
            input_tokens=0,
            reserved_output_tokens=max_output_tokens,
            dropped_count=0,
            summarized=False,
        )

    # Protect system messages, explicitly pinned messages, and the newest message.
    last_idx = len(messages) - 1
    protected = {
        idx
        for idx, m in enumerate(messages)
        if m.role == "system" or m.pinned or idx == last_idx
    }

    current = list(messages)
    dropped: list[ChatMessage] = []

    while count_message_tokens(current, counter=counter) > input_budget:
        drop_pos = next(
            (i for i, m in enumerate(current) if not (m.role == "system" or m.pinned) and i < len(current) - 1),
            None,
        )
        if drop_pos is None:
            break
        dropped.append(current.pop(drop_pos))

    summarized = False
    if dropped and summarizer is not None:
        summary_msg = ChatMessage(
            role="system",
            content=f"Earlier context summary: {summarizer(dropped)}",
            pinned=True,
        )
        insert_at = 1 if current and current[0].role == "system" else 0
        candidate = current[:insert_at] + [summary_msg] + current[insert_at:]
        if count_message_tokens(candidate, counter=counter) <= input_budget:
            current = candidate
            summarized = True

    used_tokens = count_message_tokens(current, counter=counter)
    if used_tokens > input_budget and len(protected) == len(messages):
        raise ValueError("Protected messages alone exceed available input token budget.")

    return ContextBudgetResult(
        messages=current,
        input_tokens=used_tokens,
        reserved_output_tokens=max_output_tokens,
        dropped_count=len(dropped),
        summarized=summarized,
    )`,
            },
          ],
        },
        {
          title: "Add a context budget inspection helper",
          instruction:
            "Append `remaining_headroom` to `src/modelgate/context_window.py` computing unused input tokens before hitting `max_window_tokens - max_output_tokens`.",
          why: "Knowing exact remaining token headroom lets RAG retrieval decide how many chunks fit safely without overflowing the prompt.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/context_window.py (append helper)",
              source: `def remaining_headroom(result: ContextBudgetResult, max_window_tokens: int) -> int:
    return max(0, max_window_tokens - result.reserved_output_tokens - result.input_tokens)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test pinned retention, oldest-middle pruning, and summarization",
          instruction:
            "Create `tests/test_context_window.py` verifying system and pinned messages stay intact, oldest middle turns drop or summarize, and `input_tokens + max_output_tokens <= max_window_tokens`.",
          why: "Verifying exact token budgets with a deterministic counter ensures long conversations never trigger provider context-length errors.",
          code: [
            {
              lang: "python",
              file: "tests/test_context_window.py",
              source: `from modelgate.context_window import ChatMessage, fit_context_window, remaining_headroom


def _word_counter(text: str) -> int:
    return len(text.split())


def test_preserves_system_pinned_and_latest_within_budget():
    msgs = [
        ChatMessage(role="system", content="You are ModelGate."),
        ChatMessage(role="user", content="Allergy: peanuts.", pinned=True),
        ChatMessage(role="user", content="old turn one with many extra filler words here"),
        ChatMessage(role="assistant", content="old reply one with many extra filler words here"),
        ChatMessage(role="user", content="What can I eat?"),
    ]

    res = fit_context_window(
        msgs,
        max_window_tokens=60,
        max_output_tokens=20,
        counter=_word_counter,
    )
    assert res.input_tokens + res.reserved_output_tokens <= 60
    contents = [m.content for m in res.messages]
    assert "You are ModelGate." in contents
    assert "Allergy: peanuts." in contents
    assert "What can I eat?" in contents
    assert res.dropped_count >= 1
    assert remaining_headroom(res, max_window_tokens=60) >= 0


def test_summarizes_dropped_turns_when_summarizer_fits():
    msgs = [
        ChatMessage(role="system", content="Sys"),
        ChatMessage(role="user", content="turn one " * 10),
        ChatMessage(role="assistant", content="reply one " * 10),
        ChatMessage(role="user", content="final question"),
    ]
    res = fit_context_window(
        msgs,
        max_window_tokens=70,
        max_output_tokens=20,
        summarizer=lambda dropped: f"{len(dropped)} turns compressed",
        counter=_word_counter,
    )
    assert res.summarized is True
    assert any("Earlier context summary:" in m.content for m in res.messages)`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`15 passed`",
        },
      ],
      commit: "feat(system-design-19): token-counted context window budget manager",
    },
    20: {
      goal: "Unify exact normalized caching, complexity-based cheap-to-strong routing, and a live savings ledger exposed at `GET /v1/metrics` (`saved_usd`, `cache_hit_rate`, `routed_small_pct`).",
      steps: [
        {
          title: "Define ModelTier and OptimizationLedger schemas",
          instruction:
            "Create `src/modelgate/optimizer.py` with `ModelTier` and `OptimizationLedger`.",
          why: "Tracking actual USD spend alongside an uncached strong-model baseline inside `OptimizationLedger` gives clear, auditable FinOps telemetry.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/optimizer.py",
              source: `from collections.abc import Callable
from typing import Any

from pydantic import BaseModel


class ModelTier(BaseModel):
    name: str
    input_per_1m: float
    output_per_1m: float

    def cost_usd(self, input_tokens: int, output_tokens: int) -> float:
        return (input_tokens * self.input_per_1m + output_tokens * self.output_per_1m) / 1_000_000.0


class OptimizationLedger(BaseModel):
    total_requests: int
    cache_hits: int
    routed_small: int
    routed_strong: int
    actual_usd: float
    baseline_usd: float
    saved_usd: float
    cache_hit_rate: float
    routed_small_pct: float`,
            },
          ],
        },
        {
          title: "Implement CostOptimizer caching and complexity routing",
          instruction:
            "Append `CostOptimizer` (`is_simple`, `handle`, and `metrics`) to `src/modelgate/optimizer.py`.",
          why: "Caching and model routing multiply each other's savings, and normalizing tenant-scoped cache keys captures harmless casing/whitespace variations.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/optimizer.py (append class)",
              source: `class CostOptimizer:
    """Combines normalized tenant-scoped caching, complexity routing, and live USD savings tracking."""

    def __init__(
        self,
        small_tier: ModelTier | None = None,
        strong_tier: ModelTier | None = None,
        complexity_threshold_words: int = 20,
    ) -> None:
        self.small_tier = small_tier or ModelTier(
            name="gpt-4.1-mini", input_per_1m=0.40, output_per_1m=1.60
        )
        self.strong_tier = strong_tier or ModelTier(
            name="gpt-4.1", input_per_1m=2.00, output_per_1m=8.00
        )
        self.complexity_threshold_words = complexity_threshold_words
        self._cache: dict[str, tuple[str, str, int, int]] = {}
        self.total_requests = 0
        self.cache_hits = 0
        self.routed_small = 0
        self.routed_strong = 0
        self.actual_usd = 0.0
        self.baseline_usd = 0.0

    def _cache_key(self, tenant_id: str, prompt: str) -> str:
        normalized = " ".join(prompt.lower().split())
        return f"tenant:{tenant_id}:{normalized}"

    def is_simple(self, prompt: str) -> bool:
        words = prompt.split()
        complex_cues = ("analyze", "compare", "architect", "proof", "multi-step")
        lowered = prompt.lower()
        if any(cue in lowered for cue in complex_cues):
            return False
        return len(words) <= self.complexity_threshold_words

    def handle(
        self,
        tenant_id: str,
        prompt: str,
        generator: Callable[[str, str], tuple[str, int, int]],
    ) -> dict[str, Any]:
        self.total_requests += 1
        key = self._cache_key(tenant_id, prompt)

        if key in self._cache:
            text, model_name, in_tok, out_tok = self._cache[key]
            self.cache_hits += 1
            self.baseline_usd += self.strong_tier.cost_usd(in_tok, out_tok)
            return {"text": text, "model": model_name, "cached": True}

        tier = self.small_tier if self.is_simple(prompt) else self.strong_tier
        if tier is self.small_tier:
            self.routed_small += 1
        else:
            self.routed_strong += 1

        text, in_tok, out_tok = generator(prompt, tier.name)
        self.actual_usd += tier.cost_usd(in_tok, out_tok)
        self.baseline_usd += self.strong_tier.cost_usd(in_tok, out_tok)
        self._cache[key] = (text, tier.name, in_tok, out_tok)
        return {"text": text, "model": tier.name, "cached": False}

    def metrics(self) -> OptimizationLedger:
        total = self.total_requests
        routed_total = self.routed_small + self.routed_strong
        saved = max(0.0, self.baseline_usd - self.actual_usd)
        return OptimizationLedger(
            total_requests=total,
            cache_hits=self.cache_hits,
            routed_small=self.routed_small,
            routed_strong=self.routed_strong,
            actual_usd=round(self.actual_usd, 6),
            baseline_usd=round(self.baseline_usd, 6),
            saved_usd=round(saved, 6),
            cache_hit_rate=round(self.cache_hits / total, 4) if total else 0.0,
            routed_small_pct=round((self.routed_small / routed_total) * 100.0, 2) if routed_total else 0.0,
        )`,
            },
          ],
        },
        {
          title: "Wire CostOptimizer and GET /v1/metrics into FastAPI",
          instruction:
            "Update `src/modelgate/app.py` to accept `optimizer: CostOptimizer | None = None`, route `/v1/generate` through `optimizer.handle(...)`, and expose `GET /v1/metrics` returning `OptimizationLedger`.",
          why: "Putting caching, complexity routing, and real-time savings telemetry behind one gateway endpoint makes cost optimization automatic for every caller.",
          code: [
            {
              lang: "python",
              file: "src/modelgate/app.py",
              source: `from collections.abc import Callable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException
from openai import OpenAI
from pydantic import BaseModel

from .config import settings
from .jobs import JobQueueManager, JobRecord
from .optimizer import CostOptimizer, OptimizationLedger
from .tenancy import QuotaExceededError, TenantStore


class GenerateRequest(BaseModel):
    prompt: str
    model: str | None = None
    max_output_tokens: int = 256


class GenerateResponse(BaseModel):
    text: str
    model: str
    cached: bool = False


class JobCreateRequest(BaseModel):
    prompt: str


def default_generate(prompt: str, model: str) -> str:
    client = OpenAI()
    resp = client.responses.create(model=model, input=prompt)
    return resp.output_text


def create_app(
    generate_fn: Callable[[str, str], str] | None = None,
    job_manager: JobQueueManager | None = None,
    tenant_store: TenantStore | None = None,
    optimizer: CostOptimizer | None = None,
) -> FastAPI:
    gen = generate_fn or default_generate
    jobs = job_manager or JobQueueManager()
    opt = optimizer or CostOptimizer()

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        await jobs.start_workers(count=2)
        try:
            yield
        finally:
            await jobs.stop_workers()

    app = FastAPI(title="ModelGate", version="0.1.0", lifespan=lifespan)

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/generate", response_model=GenerateResponse)
    def generate(
        req: GenerateRequest,
        x_tenant_id: str | None = Header(default=None),
    ) -> GenerateResponse:
        tenant_id = x_tenant_id or "default"
        if tenant_store is not None:
            if not x_tenant_id:
                raise HTTPException(status_code=400, detail="Missing X-Tenant-ID header")
            if not tenant_store.has_tenant(x_tenant_id):
                raise HTTPException(status_code=403, detail="Unknown tenant")

            cached = tenant_store.get_cached(x_tenant_id, req.prompt)
            if cached is None:
                est_tokens = max(1, len(req.prompt.split()) + req.max_output_tokens)
                try:
                    tenant_store.check_and_charge(x_tenant_id, est_tokens)
                except QuotaExceededError as exc:
                    raise HTTPException(status_code=429, detail=str(exc))

        def run_with_tokens(prompt_text: str, chosen_model: str) -> tuple[str, int, int]:
            chosen = req.model or chosen_model or settings.default_model
            if tenant_store is not None:
                hit = tenant_store.get_cached(tenant_id, prompt_text)
                if hit is not None:
                    return hit, max(1, len(prompt_text.split())), max(1, len(hit.split()))
            text = gen(prompt_text, chosen)
            if tenant_store is not None:
                tenant_store.set_cached(tenant_id, prompt_text, text)
            return text, max(10, len(prompt_text.split()) * 2), max(10, len(text.split()) * 2)

        outcome = opt.handle(tenant_id, req.prompt, run_with_tokens)
        return GenerateResponse(
            text=outcome["text"],
            model=outcome["model"],
            cached=outcome["cached"],
        )

    @app.post("/v1/jobs", response_model=JobRecord, status_code=202)
    async def create_job(req: JobCreateRequest) -> JobRecord:
        # async def: runs on the event loop, where asyncio.Queue.put_nowait is safe.
        return jobs.enqueue(req.prompt)

    @app.get("/v1/jobs/{job_id}", response_model=JobRecord)
    def get_job(job_id: str) -> JobRecord:
        record = jobs.get(job_id)
        if record is None:
            raise HTTPException(status_code=404, detail="Job not found")
        return record

    @app.get("/v1/metrics", response_model=OptimizationLedger)
    def metrics() -> OptimizationLedger:
        return opt.metrics()

    return app


app = create_app()`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test tiered routing, normalized cache hits, and GET /v1/metrics",
          instruction:
            "Create `tests/test_optimizer.py` using `TestClient` to exercise small-model routing, complex-prompt strong routing, normalized cache hits, and `GET /v1/metrics` ledger values.",
          why: "Testing the full gateway loop verifies caching and routing work harmoniously with tenant headers and report accurate `saved_usd` metrics.",
          code: [
            {
              lang: "python",
              file: "tests/test_optimizer.py",
              source: `from fastapi.testclient import TestClient

from modelgate.app import create_app


def test_optimizer_routing_caching_and_metrics_endpoint():
    client = TestClient(create_app(generate_fn=lambda p, m: f"[{m}] {p}"))

    r1 = client.post("/v1/generate", json={"prompt": "What is RAG?"})
    assert r1.status_code == 200
    assert r1.json()["model"] == "gpt-4.1-mini"
    assert r1.json()["cached"] is False

    # Whitespace/case-normalized repeat hits the cache.
    r2 = client.post("/v1/generate", json={"prompt": "  what is   rag? "})
    assert r2.status_code == 200
    assert r2.json()["cached"] is True

    # Complex cue routes to strong tier.
    r3 = client.post("/v1/generate", json={"prompt": "Architect a multi-step failover gateway"})
    assert r3.status_code == 200
    assert r3.json()["model"] == "gpt-4.1"

    m = client.get("/v1/metrics")
    assert m.status_code == 200
    data = m.json()
    assert data["total_requests"] == 3
    assert data["cache_hits"] == 1
    assert data["routed_small"] == 1
    assert data["routed_strong"] == 1
    assert data["cache_hit_rate"] > 0.3
    assert data["routed_small_pct"] == 50.0
    assert data["saved_usd"] > 0.0`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`16 passed`",
        },
        {
          title: "Smoke-check the live FastAPI gateway and metrics endpoint",
          instruction:
            "Start the gateway with `uv run modelgate serve` and verify `/health` and `/v1/metrics` in a second terminal.",
          why: "Confirming Uvicorn boots and serves the metrics dashboard proves the complete ModelGate package runs cleanly end to end.",
          code: [
            {
              lang: "bash",
              source: `uv run modelgate serve\n# In another terminal:\ncurl http://127.0.0.1:8000/health\ncurl http://127.0.0.1:8000/v1/metrics`,
            },
          ],
          expected: "`{\"status\":\"ok\"}` and JSON `OptimizationLedger` metrics.",
        },
      ],
      commit: "feat(system-design-20): tiered routing, caching, and gateway cost dashboard",
    },
  },
  finale: {
    summary:
      "ModelGate is finished: a tested FastAPI AI gateway and inference engineering suite featuring PagedAttention KV-block simulation and vLLM config, lossless speculative decoding verification, GPU vs API TCO break-even modeling, JSONL batch inference reconciliation, async job queues, RPM/TPM rate governing, strict multi-tenant quotas and cache namespaces, RAG vs fine-tuning routing, token-counted context window management, and unified cost optimization telemetry.",
    checklist: [
      "PagedAttention fixed-size KV-block allocator with copy-on-write prefix sharing and vLLM args (11)",
      "Lossless speculative decoding verifier, speedup estimator, and vLLM speculative config (12)",
      "GPU vs managed API TCO break-even calculator exposed at modelgate cost-sim (13)",
      "JSONL /v1/responses batch builder, polling client, and partial-failure reconciler (14)",
      "Async job pipeline with POST /v1/jobs (202), asyncio.Queue workers, and GET /v1/jobs/{id} (15)",
      "Dual RPM + TPM token-bucket rate governor with header sync and 429 backoff (16)",
      "X-Tenant-ID isolation middleware, monthly quotas, cache namespaces, and WeightedFairQueue (17)",
      "CapabilitiesRouter splitting tenant RAG vs fine-tuned small-model workloads (18)",
      "Token-counted context window manager reserving output tokens and pruning/summarizing turns (19)",
      "CostOptimizer combining normalized caching, complexity routing, and GET /v1/metrics (20)",
    ],
    nextIdeas: [
      "Back `TenantStore` and `CostOptimizer` caches with Redis for horizontal scaling across gateway replicas.",
      "Replace simulated `default_generate` calls with a live vLLM endpoint built from `deploy/vllm_args.py`.",
      "Export ModelGate request latency and token metrics directly to EvalHarness's OpenTelemetry pipeline.",
    ],
  },
};

export default systemDesign;
