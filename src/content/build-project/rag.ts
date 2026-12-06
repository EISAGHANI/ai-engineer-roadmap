import type { AreaBuildProject } from "./types";
import { pytestConfigCode, pytestConfigInstruction } from "./shared";

/**
 * RAG, concepts 11-20: "DocuAsk", a local-first hybrid BM25 + vector RAG engine
 * with query rewriting, HyDE, contextual headers, parent-child chunking, structure-aware
 * parsing, verified citations, GraphRAG, agentic retrieval, and a full Recall@k / MRR / nDCG
 * benchmark suite.
 */
const rag: AreaBuildProject = {
  area: "rag",
  name: "DocuAsk",
  repo: "docuask",
  pitch:
    "A Python RAG engine and CLI over your own Markdown and PDF documents, running an in-memory hybrid BM25 + cosine vector store with zero external database setup. By concept 20 it rewrites conversational queries, embeds hypothetical answers with HyDE, situates chunks with contextual headers, searches child chunks to return full parents, verifies inline citations, walks a NetworkX entity graph, loops agentically until evidence is sufficient, and scores every pipeline change with Recall@k, MRR, and graded nDCG.",
  stack: [
    "Python 3.11+",
    "uv",
    "OpenAI Python SDK",
    "Pydantic v2",
    "rank-bm25 + NumPy",
    "pypdf",
    "NetworkX",
    "Typer + Rich",
    "pytest",
  ],
  prerequisites: [
    "Python 3.11 or newer (`python --version`)",
    "Git (`git --version`)",
    "An OpenAI API key for embeddings and generation (every unit test runs offline with fakes)",
    "A code editor (VS Code recommended)",
    "Optional: a free GitHub account to host your repository",
  ],
  setup: [
    {
      title: "Install uv, the Python project manager",
      instruction:
        "Install `uv` for your operating system, open a new terminal, and verify `uv --version` prints a version number.",
      why: "uv manages Python versions, virtual environments, and locked dependencies in a single fast tool. A committed `uv.lock` file ensures every contributor and CI job runs the exact same library versions.",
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
      expected: "A version line such as `uv 0.9.x`.",
    },
    {
      title: "Create the packaged project skeleton",
      instruction:
        "Create a new packaged project named `docuask` with `uv init --package docuask`, enter the directory, and open it in your editor.",
      why: "Using `--package` creates a `src/docuask/` layout where imports only work through the installed package. That prevents tests from accidentally importing loose root files instead of the real package interface.",
      code: [
        {
          lang: "bash",
          source: `uv init --package docuask\ncd docuask\ncode .`,
        },
      ],
      expected: "A folder containing `pyproject.toml`, `README.md`, `.python-version`, and `src/docuask/__init__.py`.",
    },
    {
      title: "Add runtime and test dependencies",
      instruction:
        "Install the retrieval, parsing, graph, and CLI dependencies, plus `pytest` as a dev dependency." + pytestConfigInstruction,
      why: "`rank-bm25` and `numpy` give us a fast, inspectable hybrid index right inside Python—no Docker or external vector database needed to learn the retrieval mechanics. `pypdf` and `networkx` power document parsing and GraphRAG later, while `pytest` stays isolated in dev dependencies.",
      code: [
        {
          lang: "bash",
          source: `uv add openai pydantic rank-bm25 numpy pypdf networkx typer rich python-dotenv\nuv add --dev pytest`,
        },
        pytestConfigCode,
      ],
    },
    {
      title: "Configure environment variables and .gitignore",
      instruction:
        "Create `.env` with your real API key, `.env.example` with placeholders, and append `.env` to `.gitignore` so secrets are never committed.",
      why: "Credentials committed to Git history remain exposed even after later deletion. Keeping `.env` ignored while committing `.env.example` documents required configuration safely.",
      code: [
        {
          lang: "bash",
          file: ".env",
          source: `OPENAI_API_KEY=sk-your-real-key\nDOCUASK_CHAT_MODEL=gpt-4.1-mini\nDOCUASK_EMBED_MODEL=text-embedding-3-small`,
        },
        {
          lang: "bash",
          file: ".env.example",
          source: `OPENAI_API_KEY=sk-...\nDOCUASK_CHAT_MODEL=gpt-4.1-mini\nDOCUASK_EMBED_MODEL=text-embedding-3-small`,
        },
        {
          lang: "bash",
          source: `echo ".env" >> .gitignore`,
        },
      ],
    },
    {
      title: "Add central configuration and baseline hybrid store",
      instruction:
        "Create `src/docuask/config.py` for settings and `src/docuask/store.py` implementing an in-memory hybrid BM25 + cosine vector index merged via Reciprocal Rank Fusion (RRF).",
      why: "Every production RAG technique from concept 11 onward sits on top of a hybrid retriever. Building a clean in-memory `HybridStore` with pluggable `embed_fn` lets every concept run locally in milliseconds and keeps unit tests deterministic.",
      code: [
        {
          lang: "python",
          file: "src/docuask/config.py",
          source: `import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    chat_model: str = os.getenv("DOCUASK_CHAT_MODEL", "gpt-4.1-mini")
    embed_model: str = os.getenv("DOCUASK_EMBED_MODEL", "text-embedding-3-small")


settings = Settings()`,
        },
        {
          lang: "python",
          file: "src/docuask/store.py",
          source: `import re
from collections.abc import Callable
from dataclasses import dataclass, field

import numpy as np
from rank_bm25 import BM25Okapi


def tokenize(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def rrf_fuse(rankings: list[list[str]], k: int = 60) -> list[tuple[str, float]]:
    scores: dict[str, float] = {}
    for ranking in rankings:
        for rank, item_id in enumerate(ranking, start=1):
            scores[item_id] = scores.get(item_id, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda pair: pair[1], reverse=True)


@dataclass
class ChunkRecord:
    chunk_id: str
    text: str
    index_text: str | None = None
    doc_id: str = "default"
    parent_id: str | None = None
    metadata: dict[str, str | int] = field(default_factory=dict)

    @property
    def searchable_text(self) -> str:
        return self.index_text if self.index_text is not None else self.text


class HybridStore:
    """In-memory hybrid BM25 + cosine vector store fused with RRF."""

    def __init__(self, embed_fn: Callable[[list[str]], list[list[float]]]) -> None:
        self.embed_fn = embed_fn
        self._records: dict[str, ChunkRecord] = {}
        self._ordered_ids: list[str] = []
        self._bm25: BM25Okapi | None = None
        self._matrix: np.ndarray | None = None

    def add_chunks(self, chunks: list[ChunkRecord]) -> None:
        for chunk in chunks:
            self._records[chunk.chunk_id] = chunk
        self._rebuild()

    def get(self, chunk_id: str) -> ChunkRecord | None:
        return self._records.get(chunk_id)

    def _rebuild(self) -> None:
        self._ordered_ids = list(self._records.keys())
        if not self._ordered_ids:
            self._bm25 = None
            self._matrix = None
            return
        corpus_texts = [self._records[cid].searchable_text for cid in self._ordered_ids]
        self._bm25 = BM25Okapi([tokenize(t) for t in corpus_texts])
        vectors = np.array(self.embed_fn(corpus_texts), dtype=np.float32)
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        self._matrix = np.divide(vectors, np.where(norms == 0, 1.0, norms))

    def search_dense(self, query_vector: list[float], top_k: int = 10) -> list[str]:
        if self._matrix is None or not self._ordered_ids:
            return []
        q = np.array(query_vector, dtype=np.float32)
        q_norm = np.linalg.norm(q)
        if q_norm > 0:
            q = q / q_norm
        sims = self._matrix @ q
        order = np.argsort(-sims)[:top_k]
        return [self._ordered_ids[int(i)] for i in order if sims[int(i)] > 0]

    def search_bm25(self, query: str, top_k: int = 10) -> list[str]:
        if self._bm25 is None or not self._ordered_ids:
            return []
        scores = self._bm25.get_scores(tokenize(query))
        order = np.argsort(-scores)[:top_k]
        return [self._ordered_ids[int(i)] for i in order if scores[int(i)] > 0]

    def search(
        self,
        query: str,
        top_k: int = 5,
        dense_query_vector: list[float] | None = None,
    ) -> list[ChunkRecord]:
        if not self._ordered_ids:
            return []
        q_vec = dense_query_vector or self.embed_fn([query])[0]
        dense_ids = self.search_dense(q_vec, top_k=max(top_k * 3, 10))
        bm25_ids = self.search_bm25(query, top_k=max(top_k * 3, 10))
        fused = rrf_fuse([bm25_ids, dense_ids])
        return [self._records[cid] for cid, _ in fused[:top_k]]`,
        },
      ],
    },
    {
      title: "Add the CLI entrypoint and verify the smoke check",
      instruction:
        "Create `src/docuask/cli.py` with a `hello` command and register `docuask` in `pyproject.toml`, then run `uv sync` and `uv run docuask hello`.",
      why: "Verifying package installation, `.env` loading, and store wiring upfront separates setup problems from retrieval bugs later.",
      code: [
        {
          lang: "python",
          file: "src/docuask/cli.py",
          source: `import typer
from openai import OpenAI
from rich import print

from .config import settings
from .store import ChunkRecord, HybridStore

app = typer.Typer(help="DocuAsk: hybrid RAG engine and evaluation CLI.", no_args_is_help=True)


def openai_embed(texts: list[str], client: OpenAI | None = None) -> list[list[float]]:
    client = client or OpenAI()
    resp = client.embeddings.create(model=settings.embed_model, input=texts)
    return [item.embedding for item in resp.data]


@app.command()
def hello() -> None:
    """Verify configuration and local hybrid index readiness."""
    store = HybridStore(embed_fn=lambda texts: [[1.0, 0.0] for _ in texts])
    store.add_chunks([ChunkRecord(chunk_id="c1", text="DocuAsk local hybrid index ready.")])
    hits = store.search("hybrid index", top_k=1)
    print(f"[green]DocuAsk ready[/green] (model={settings.chat_model}, smoke={hits[0].chunk_id})")`,
        },
        {
          lang: "toml",
          file: "pyproject.toml (add or replace [project.scripts])",
          source: `[project.scripts]\ndocuask = "docuask.cli:app"`,
        },
        {
          lang: "bash",
          source: `uv sync\nuv run docuask hello`,
        },
      ],
      expected: "`DocuAsk ready (model=gpt-4.1-mini, smoke=c1)`",
    },
    {
      title: "Initialize Git and make the first commit",
      instruction: "Initialize a Git repository and commit the clean project skeleton.",
      why: "A clean baseline commit lets you track each RAG technique as an isolated, reviewable commit from concept 11 to concept 20.",
      code: [
        {
          lang: "bash",
          source: `git init\ngit add .\ngit commit -m "chore: project setup"`,
        },
      ],
      expected: "`git log --oneline` shows one commit and `git status` does not list `.env`.",
    },
    {
      title: "Connect the repository to GitHub",
      optional: true,
      instruction:
        "Create an empty `docuask` repository on GitHub (without README or .gitignore) and push `main`, or use the GitHub CLI in one step.",
      why: "Pushing your incremental concept commits turns the repo into a verifiable portfolio of retrieval engineering work and lets GitHub Actions run pytest automatically.",
      code: [
        {
          lang: "bash",
          source: `# Option A: repository created on github.com\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/docuask.git\ngit push -u origin main`,
        },
        {
          lang: "bash",
          source: `# Option B: GitHub CLI\ngh repo create docuask --private --source=. --remote=origin --push`,
        },
      ],
      expected: "Your `docuask` repository on GitHub displays the `chore: project setup` commit.",
    },
  ],
  stages: {
    11: {
      goal: "Rewrite vague or conversational follow-up questions into standalone search queries before hitting the hybrid store, so pronouns like 'it' or 'they' stop ruining retrieval.",
      steps: [
        {
          title: "Create the query rewriter module",
          instruction:
            "Create `src/docuask/rewriter.py` with `rewrite_query(question, history, client=None)` returning 1–3 standalone search queries, keeping the original question as a fallback if exact codes appear.",
          why: "Follow-up questions depend on chat history ('what is its refund window?'). A small LLM call resolves pronouns and expands shorthand into self-contained search queries while keeping the original phrasing for exact keyword matches.",
          code: [
            {
              lang: "python",
              file: "src/docuask/rewriter.py",
              source: `from openai import OpenAI

from .config import settings
from .store import ChunkRecord, HybridStore, rrf_fuse

REWRITE_SYSTEM = (
    "Rewrite the user's latest message into 1 to 3 standalone search queries. "
    "Resolve pronouns using the conversation history. Output one query per line, no numbering."
)


def rewrite_query(
    question: str,
    history: list[str] | None = None,
    client: OpenAI | None = None,
    model: str | None = None,
) -> list[str]:
    client = client or OpenAI()
    recent = "\\n".join((history or [])[-6:])
    prompt = f"History:\\n{recent or '(none)'}\\n\\nQuestion: {question}"
    resp = client.responses.create(
        model=model or settings.chat_model,
        input=[
            {"role": "system", "content": REWRITE_SYSTEM},
            {"role": "user", "content": prompt},
        ],
    )
    lines = [line.strip("- ").strip() for line in resp.output_text.splitlines() if line.strip()]
    queries = list(dict.fromkeys([*lines[:3], question.strip()]))
    return [q for q in queries if q]


def search_with_rewrites(
    store: HybridStore,
    question: str,
    history: list[str] | None = None,
    client: OpenAI | None = None,
    top_k: int = 5,
) -> tuple[list[str], list[ChunkRecord]]:
    queries = rewrite_query(question, history=history, client=client)
    rankings = [[c.chunk_id for c in store.search(q, top_k=top_k * 2)] for q in queries]
    fused = rrf_fuse(rankings)
    chunks = [chunk for cid, _ in fused[:top_k] if (chunk := store.get(cid)) is not None]
    return queries, chunks`,
            },
          ],
        },
        {
          title: "Wire query rewriting into the CLI ask command",
          instruction:
            "Add an `ask` command to `src/docuask/cli.py` that indexes sample passages, accepts optional `--history` turns, prints the rewritten queries, and displays top retrieved chunks.",
          why: "Inspecting the rewritten queries alongside retrieved chunks makes retrieval debugging transparent—you can immediately tell whether a miss came from a bad rewrite or a weak index.",
          code: [
            {
              lang: "python",
              file: "src/docuask/cli.py (append below hello)",
              source: `from typing import Optional
from .rewriter import search_with_rewrites


@app.command()
def ask(
    question: str,
    history: Optional[list[str]] = typer.Option(None, "--history", help="Prior chat turns"),
) -> None:
    """Search sample docs with standalone query rewriting."""
    store = HybridStore(embed_fn=lambda texts: openai_embed(texts))
    store.add_chunks([
        ChunkRecord(chunk_id="c1", text="Acme Cloud Pro plan includes a 30-day refund window for annual billing."),
        ChunkRecord(chunk_id="c2", text="Enterprise SLA guarantees 99.95% monthly uptime."),
    ])
    queries, hits = search_with_rewrites(store, question, history=history)
    print(f"[cyan]Rewritten queries:[/cyan] {queries}")
    for hit in hits:
        print(f"- [{hit.chunk_id}] {hit.text}")`,
            },
          ],
        },
        {
          title: "Verify shared fake fixtures for offline tests",
          instruction:
            "Create `tests/conftest.py` with a deterministic `FakeClient` (supporting both `responses.create` and `embeddings.create`) and a bag-of-words fake embedder.",
          why: "Putting fake OpenAI clients and deterministic embeddings in `conftest.py` keeps the entire 10-stage test suite fast, free, and 100% offline.",
          code: [
            {
              lang: "python",
              file: "tests/conftest.py",
              source: `from types import SimpleNamespace

import pytest


class FakeResponses:
    def __init__(self, reply_text: str = "", parsed=None) -> None:
        self.reply_text = reply_text
        self.parsed = parsed
        self.calls: list[dict] = []

    def create(self, **kwargs):
        self.calls.append(kwargs)
        text = self.reply_text
        if callable(self.reply_text):
            text = self.reply_text(kwargs)
        return SimpleNamespace(output_text=text)

    def parse(self, **kwargs):
        self.calls.append(kwargs)
        parsed = self.parsed(kwargs) if callable(self.parsed) else self.parsed
        return SimpleNamespace(output_parsed=parsed)


class FakeClient:
    def __init__(self, reply_text="", parsed=None) -> None:
        self.responses = FakeResponses(reply_text=reply_text, parsed=parsed)


def keyword_embed(vocab: list[str]):
    def _embed(texts: list[str]) -> list[list[float]]:
        vectors = []
        for text in texts:
            lower = text.lower()
            vectors.append([float(lower.count(word)) for word in vocab])
        return vectors
    return _embed


@pytest.fixture
def fake_embed():
    return keyword_embed(["acme", "refund", "uptime", "sla", "solar", "battery", "graph", "python"])`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test standalone query rewriting offline",
          instruction:
            "Create `tests/test_rewriter.py` verifying pronoun resolution from history, deduplication with the original query, and improved hybrid search hits.",
          why: "Asserting both the generated rewrite prompt (includes history) and the fused search result proves rewrites recover chunks that an ambiguous follow-up alone misses.",
          code: [
            {
              lang: "python",
              file: "tests/test_rewriter.py",
              source: `from docuask.rewriter import rewrite_query, search_with_rewrites
from docuask.store import ChunkRecord, HybridStore
from tests.conftest import FakeClient


def test_rewrite_resolves_pronoun_and_retrieves_chunk(fake_embed):
    store = HybridStore(embed_fn=fake_embed)
    store.add_chunks([
        ChunkRecord(chunk_id="refund", text="Acme Cloud offers a 30-day refund window."),
        ChunkRecord(chunk_id="sla", text="Enterprise SLA covers 99.95% uptime."),
    ])
    client = FakeClient(reply_text="What is the Acme Cloud refund policy?")
    queries, hits = search_with_rewrites(
        store,
        "What is its refund window?",
        history=["Tell me about Acme Cloud."],
        client=client,
        top_k=1,
    )
    assert "What is the Acme Cloud refund policy?" in queries
    assert hits[0].chunk_id == "refund"
    sent = client.responses.calls[0]["input"][-1]["content"]
    assert "Tell me about Acme Cloud." in sent


def test_rewrite_deduplicates_identical_query():
    client = FakeClient(reply_text="Acme SLA")
    queries = rewrite_query("Acme SLA", client=client)
    assert queries == ["Acme SLA"]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`2 passed`",
        },
      ],
      commit: "feat(rag-11): standalone query rewriting before retrieval",
    },
    12: {
      goal: "Add Hypothetical Document Embeddings (HyDE) so short or abstract user questions are embedded via a generated hypothetical passage while BM25 still searches the exact original query terms.",
      steps: [
        {
          title: "Implement HyDE dense query generation",
          instruction:
            "Create `src/docuask/hyde.py` with `generate_hypothetical_doc` and `hyde_search`, which embeds the hypothetical answer for dense retrieval while passing the raw question to BM25.",
          why: "Short questions sit far from detailed document paragraphs in embedding space, whereas a hypothetical answer shares document vocabulary and structure. Keeping the original query for BM25 protects exact identifiers if the model's hypothetical guess hallucinates.",
          code: [
            {
              lang: "python",
              file: "src/docuask/hyde.py",
              source: `from openai import OpenAI

from .config import settings
from .store import ChunkRecord, HybridStore

HYDE_SYSTEM = (
    "Write a concise, factual-sounding 3-sentence passage that directly answers the question. "
    "Use realistic technical terminology. It will only be used for semantic search."
)


def generate_hypothetical_doc(
    question: str,
    client: OpenAI | None = None,
    model: str | None = None,
) -> str:
    client = client or OpenAI()
    resp = client.responses.create(
        model=model or settings.chat_model,
        input=[
            {"role": "system", "content": HYDE_SYSTEM},
            {"role": "user", "content": question},
        ],
    )
    return resp.output_text.strip()


def hyde_search(
    store: HybridStore,
    question: str,
    client: OpenAI | None = None,
    top_k: int = 5,
) -> tuple[str, list[ChunkRecord]]:
    hypothetical = generate_hypothetical_doc(question, client=client)
    dense_vec = store.embed_fn([hypothetical])[0]
    hits = store.search(question, top_k=top_k, dense_query_vector=dense_vec)
    return hypothetical, hits`,
            },
          ],
        },
        {
          title: "Expose --hyde in the CLI ask command",
          instruction:
            "Update `ask` in `src/docuask/cli.py` to accept a `--hyde` boolean flag that switches retrieval to `hyde_search` and prints the hypothetical snippet used for embedding.",
          why: "Making HyDE an explicit toggle lets you compare standard hybrid search against HyDE side by side on vague queries.",
          code: [
            {
              lang: "python",
              file: "src/docuask/cli.py (update ask command)",
              source: `from .hyde import hyde_search


@app.command()
def ask(
    question: str,
    history: Optional[list[str]] = typer.Option(None, "--history", help="Prior chat turns"),
    hyde: bool = typer.Option(False, "--hyde", help="Use Hypothetical Document Embeddings"),
) -> None:
    """Search sample docs with optional query rewriting or HyDE."""
    store = HybridStore(embed_fn=lambda texts: openai_embed(texts))
    store.add_chunks([
        ChunkRecord(chunk_id="c1", text="Acme Cloud Pro plan includes a 30-day refund window for annual billing."),
        ChunkRecord(chunk_id="c2", text="Enterprise SLA guarantees 99.95% monthly uptime."),
    ])
    if hyde:
        hypothetical, hits = hyde_search(store, question)
        print(f"[magenta]HyDE passage:[/magenta] {hypothetical}")
    else:
        queries, hits = search_with_rewrites(store, question, history=history)
        print(f"[cyan]Rewritten queries:[/cyan] {queries}")
    for hit in hits:
        print(f"- [{hit.chunk_id}] {hit.text}")`,
            },
          ],
        },
        {
          title: "Guard against empty hypothetical output",
          instruction:
            "Update `hyde_search` in `src/docuask/hyde.py` to fall back to embedding the raw question if the LLM returns an empty string.",
          why: "A zero-vector or empty embedding from a blank response would degrade dense search silently; falling back keeps retrieval functional.",
          code: [
            {
              lang: "python",
              file: "src/docuask/hyde.py (update hyde_search)",
              source: `def hyde_search(
    store: HybridStore,
    question: str,
    client: OpenAI | None = None,
    top_k: int = 5,
) -> tuple[str, list[ChunkRecord]]:
    hypothetical = generate_hypothetical_doc(question, client=client)
    dense_text = hypothetical if hypothetical else question
    dense_vec = store.embed_fn([dense_text])[0]
    hits = store.search(question, top_k=top_k, dense_query_vector=dense_vec)
    return hypothetical, hits`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test HyDE embedding routing and fallback",
          instruction:
            "Create `tests/test_hyde.py` verifying that dense search embeds the hypothetical passage while BM25 still receives the original question, plus empty-output fallback.",
          why: "Proving that the hypothetical text bridges vocabulary gaps (e.g. 'can I get my money back?' -> 'refund') without dropping exact-keyword BM25 guarantees HyDE behaves as intended.",
          code: [
            {
              lang: "python",
              file: "tests/test_hyde.py",
              source: `from docuask.hyde import hyde_search
from docuask.store import ChunkRecord, HybridStore
from tests.conftest import FakeClient, keyword_embed


def test_hyde_uses_hypothetical_passage_for_dense_search():
    embed_fn = keyword_embed(["refund", "uptime", "battery"])
    store = HybridStore(embed_fn=embed_fn)
    store.add_chunks([
        ChunkRecord(chunk_id="refund-doc", text="Annual subscriptions include a full refund within 30 days."),
        ChunkRecord(chunk_id="sla-doc", text="Guaranteed uptime is 99.95 percent."),
    ])
    # Question lacks the word "refund", hypothetical passage supplies it
    client = FakeClient(reply_text="Customers qualify for a full refund within 30 days of purchase.")
    hypo, hits = hyde_search(store, "Can I get my money back?", client=client, top_k=1)
    assert "refund" in hypo
    assert hits[0].chunk_id == "refund-doc"


def test_hyde_falls_back_to_question_when_empty():
    embed_fn = keyword_embed(["uptime", "refund"])
    store = HybridStore(embed_fn=embed_fn)
    store.add_chunks([
        ChunkRecord(chunk_id="sla-doc", text="Guaranteed uptime is 99.95 percent."),
        ChunkRecord(chunk_id="refund-doc", text="Full refund within 30 days."),
    ])
    client = FakeClient(reply_text="   ")
    hypo, hits = hyde_search(store, "uptime guarantee", client=client, top_k=1)
    assert hypo == ""
    assert hits[0].chunk_id == "sla-doc"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`4 passed`",
        },
      ],
      commit: "feat(rag-12): hypothetical document embeddings for dense search",
    },
    13: {
      goal: "Prepend short document-situating context headers to every chunk before BM25 and vector indexing, while preserving the clean raw chunk text for display and citations.",
      steps: [
        {
          title: "Create the contextual retrieval enricher",
          instruction:
            "Create `src/docuask/contextualize.py` to generate `[Doc: <title> | Section: <heading>] <summary>` prefixes and attach them to `ChunkRecord.index_text`.",
          why: "Isolated chunks like 'Revenue rose 14% year over year' lose which company, quarter, or product they describe. Prepending a concise situated header repairs both BM25 lexical matching and dense embeddings without polluting the original quote shown to users.",
          code: [
            {
              lang: "python",
              file: "src/docuask/contextualize.py",
              source: `from openai import OpenAI

from .config import settings
from .store import ChunkRecord

CONTEXT_PROMPT = (
    "<document>\\n{doc_text}\\n</document>\\n"
    "Here is a chunk from that document:\\n<chunk>\\n{chunk_text}\\n</chunk>\\n"
    "Write 1 concise sentence situating this chunk within the document for search. "
    "Return only that sentence."
)


def situate_chunk(
    doc_text: str,
    chunk_text: str,
    client: OpenAI | None = None,
    model: str | None = None,
) -> str:
    client = client or OpenAI()
    resp = client.responses.create(
        model=model or settings.chat_model,
        input=[
            {
                "role": "user",
                "content": CONTEXT_PROMPT.format(doc_text=doc_text[:8000], chunk_text=chunk_text),
            }
        ],
    )
    return resp.output_text.strip()


def contextualize_chunks(
    chunks: list[ChunkRecord],
    doc_title: str,
    doc_text: str,
    client: OpenAI | None = None,
) -> list[ChunkRecord]:
    enriched: list[ChunkRecord] = []
    for chunk in chunks:
        heading = str(chunk.metadata.get("section", "General"))
        summary = situate_chunk(doc_text, chunk.text, client=client)
        header = f"[Doc: {doc_title} | Section: {heading}] {summary}"
        enriched.append(
            ChunkRecord(
                chunk_id=chunk.chunk_id,
                text=chunk.text,
                index_text=f"{header}\\n\\n{chunk.text}",
                doc_id=chunk.doc_id,
                parent_id=chunk.parent_id,
                metadata=dict(chunk.metadata),
            )
        )
    return enriched`,
            },
          ],
        },
        {
          title: "Verify HybridStore indexes index_text while preserving text",
          instruction:
            "Confirm `HybridStore` uses `chunk.searchable_text` (which prefers `index_text`) when building BM25 and embeddings, while returning `ChunkRecord.text` intact.",
          why: "Separating `index_text` from display `text` guarantees that synthetic context headers improve retrieval without tricking downstream citation verifiers into thinking those headers appeared verbatim in the source file.",
          code: [
            {
              lang: "python",
              file: "src/docuask/contextualize.py (add batch helper)",
              source: `from .store import HybridStore


def index_with_context(
    store: HybridStore,
    chunks: list[ChunkRecord],
    doc_title: str,
    doc_text: str,
    client: OpenAI | None = None,
) -> list[ChunkRecord]:
    enriched = contextualize_chunks(chunks, doc_title=doc_title, doc_text=doc_text, client=client)
    store.add_chunks(enriched)
    return enriched`,
            },
          ],
        },
        {
          title: "Add a CLI contextualize demo command",
          instruction:
            "Add a `demo-context` subcommand to `src/docuask/cli.py` showing how two ambiguous 'Revenue grew 12%' chunks from different companies get disambiguated.",
          why: "Seeing ambiguous financial snippets resolve cleanly to the right company makes the value of contextual headers concrete.",
          code: [
            {
              lang: "python",
              file: "src/docuask/cli.py (append command)",
              source: `@app.command("demo-context")
def demo_context() -> None:
    """Show how contextual headers disambiguate identical-looking chunks."""
    c_acme = ChunkRecord(chunk_id="a1", text="Revenue grew 12% YoY.", metadata={"section": "Q2 Results"})
    c_beta = ChunkRecord(chunk_id="b1", text="Revenue grew 12% YoY.", metadata={"section": "Q2 Results"})
    print("Before context:", c_acme.searchable_text)
    c_acme.index_text = "[Doc: Acme 2026 Q2 | Section: Q2 Results] Acme cloud revenue growth.\\n\\n" + c_acme.text
    c_beta.index_text = "[Doc: Beta 2026 Q2 | Section: Q2 Results] Beta hardware revenue growth.\\n\\n" + c_beta.text
    print("After context (Acme):", c_acme.searchable_text)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test disambiguated retrieval on ambiguous chunks",
          instruction:
            "Create `tests/test_contextualize.py` with two chunks sharing identical raw text ('Margin improved by 3%.') from different documents and verify contextual headers rank the matching document first while preserving raw `text`.",
          why: "If raw chunks are identical, neither BM25 nor embeddings can distinguish them. Only the contextual header breaks the tie—proving `index_text` drives search while `text` stays untouched.",
          code: [
            {
              lang: "python",
              file: "tests/test_contextualize.py",
              source: `from docuask.contextualize import contextualize_chunks
from docuask.store import ChunkRecord, HybridStore
from tests.conftest import FakeClient, keyword_embed


def test_contextual_headers_disambiguate_identical_chunks():
    embed_fn = keyword_embed(["acme", "solar", "python", "battery", "margin"])
    store = HybridStore(embed_fn=embed_fn)

    c_acme = [ChunkRecord(chunk_id="acme-1", text="Margin improved by 3%.", metadata={"section": "Hardware"})]
    c_solar = [ChunkRecord(chunk_id="solar-1", text="Margin improved by 3%.", metadata={"section": "Energy"})]

    acme_client = FakeClient(reply_text="Acme laptop battery division margin update.")
    solar_client = FakeClient(reply_text="Helios solar panel manufacturing margin update.")

    enriched_acme = contextualize_chunks(c_acme, "Acme Report", "Acme builds laptops and batteries.", acme_client)
    enriched_solar = contextualize_chunks(c_solar, "Helios Report", "Helios builds solar panels.", solar_client)

    store.add_chunks(enriched_acme + enriched_solar)
    hits = store.search("Helios solar margin", top_k=1)

    assert hits[0].chunk_id == "solar-1"
    assert hits[0].text == "Margin improved by 3%."
    assert "[Doc: Helios Report | Section: Energy]" in (hits[0].index_text or "")`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`5 passed`",
        },
      ],
      commit: "feat(rag-13): contextual chunk headers prior to indexing",
    },
    14: {
      goal: "Separate retrieval granularity from generation context: split documents into ~1200-character `ParentChunk`s and ~250-character `ChildChunk`s, search on children for sharp precision, and deduplicate back to parent text for the answer.",
      steps: [
        {
          title: "Implement ParentChunk, ChildChunk, and splitter",
          instruction:
            "Create `src/docuask/chunking.py` with `ParentChunk`, `ChildChunk`, and `split_parent_child(doc_id, text, parent_size=1200, child_size=250, overlap=40)`.",
          why: "Small chunks embed cleanly around a single fact, avoiding topic dilution. Large chunks give the generator surrounding definitions, caveats, and conditions. Linking children to `parent_id` delivers both simultaneously.",
          code: [
            {
              lang: "python",
              file: "src/docuask/chunking.py",
              source: `from dataclasses import dataclass, field

from .store import ChunkRecord, HybridStore


@dataclass(frozen=True)
class ParentChunk:
    parent_id: str
    doc_id: str
    text: str
    metadata: dict[str, str | int] = field(default_factory=dict)


@dataclass(frozen=True)
class ChildChunk:
    chunk_id: str
    parent_id: str
    doc_id: str
    text: str
    metadata: dict[str, str | int] = field(default_factory=dict)


def _window_split(text: str, size: int, overlap: int) -> list[str]:
    cleaned = text.strip()
    if not cleaned:
        return []
    if len(cleaned) <= size:
        return [cleaned]
    step = max(1, size - overlap)
    slices: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + size)
        slices.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start += step
    return [s for s in slices if s]


def split_parent_child(
    doc_id: str,
    text: str,
    parent_size: int = 1200,
    child_size: int = 250,
    overlap: int = 40,
    metadata: dict[str, str | int] | None = None,
) -> tuple[list[ParentChunk], list[ChildChunk]]:
    meta = dict(metadata or {})
    parents: list[ParentChunk] = []
    children: list[ChildChunk] = []
    for p_idx, p_text in enumerate(_window_split(text, parent_size, overlap * 2)):
        parent_id = f"{doc_id}:p{p_idx}"
        parents.append(ParentChunk(parent_id=parent_id, doc_id=doc_id, text=p_text, metadata=dict(meta)))
        for c_idx, c_text in enumerate(_window_split(p_text, child_size, overlap)):
            children.append(
                ChildChunk(
                    chunk_id=f"{parent_id}:c{c_idx}",
                    parent_id=parent_id,
                    doc_id=doc_id,
                    text=c_text,
                    metadata=dict(meta),
                )
            )
    return parents, children`,
            },
          ],
        },
        {
          title: "Build the ParentChildRetriever",
          instruction:
            "Add `ParentChildRetriever` to `src/docuask/chunking.py` so indexing registers parents and embeds children, while retrieval maps matched children back to unique ordered `ParentChunk`s.",
          why: "If three adjacent child chunks from the same section match, sending the parent three times wastes tokens and crowds out other relevant sections. Ordered deduplication (`dict.fromkeys`) preserves ranking while keeping each parent once.",
          code: [
            {
              lang: "python",
              file: "src/docuask/chunking.py (append ParentChildRetriever)",
              source: `class ParentChildRetriever:
    """Indexes small ChildChunks and returns deduplicated ParentChunks."""

    def __init__(self, store: HybridStore) -> None:
        self.store = store
        self.parents: dict[str, ParentChunk] = {}

    def ingest_text(
        self,
        doc_id: str,
        text: str,
        parent_size: int = 1200,
        child_size: int = 250,
        metadata: dict[str, str | int] | None = None,
    ) -> int:
        parents, children = split_parent_child(
            doc_id=doc_id,
            text=text,
            parent_size=parent_size,
            child_size=child_size,
            metadata=metadata,
        )
        for p in parents:
            self.parents[p.parent_id] = p
        records = [
            ChunkRecord(
                chunk_id=c.chunk_id,
                text=c.text,
                doc_id=c.doc_id,
                parent_id=c.parent_id,
                metadata=dict(c.metadata),
            )
            for c in children
        ]
        self.store.add_chunks(records)
        return len(records)

    def retrieve_parents(self, query: str, top_k_parents: int = 3, child_k: int = 12) -> list[ParentChunk]:
        child_hits = self.store.search(query, top_k=child_k)
        seen_parent_ids = list(
            dict.fromkeys(c.parent_id for c in child_hits if c.parent_id is not None)
        )
        return [self.parents[pid] for pid in seen_parent_ids[:top_k_parents] if pid in self.parents]`,
            },
          ],
        },
        {
          title: "Check child-to-parent metadata integrity",
          instruction:
            "Add a helper `child_to_parent_ratio` in `src/docuask/chunking.py` to inspect how many children map to each parent during ingestion.",
          why: "Inspecting chunk ratios catches misconfigured sizes (such as parents smaller than children) before indexing thousands of documents.",
          code: [
            {
              lang: "python",
              file: "src/docuask/chunking.py (append helper)",
              source: `def child_to_parent_ratio(parents: list[ParentChunk], children: list[ChildChunk]) -> float:
    if not parents:
        return 0.0
    return len(children) / len(parents)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test parent-child splitting and parent deduplication",
          instruction:
            "Create `tests/test_chunking.py` verifying parent/child link invariants, bounded chunk lengths, and that multiple matching children collapse to a single parent in ranking order.",
          why: "Testing deduplication explicitly prevents duplicate parent injection from slipping into prompts when multiple sentences inside one paragraph match the query.",
          code: [
            {
              lang: "python",
              file: "tests/test_chunking.py",
              source: `from docuask.chunking import ParentChildRetriever, split_parent_child
from docuask.store import HybridStore
from tests.conftest import keyword_embed


def test_split_parent_child_sizes_and_links():
    long_text = ("Acme battery uptime and solar charging details. " * 40).strip()
    parents, children = split_parent_child("manual", long_text, parent_size=1200, child_size=250)
    assert len(parents) >= 2
    assert len(children) > len(parents)
    parent_ids = {p.parent_id for p in parents}
    assert all(c.parent_id in parent_ids for c in children)
    assert all(len(c.text) <= 250 for c in children)
    assert all(len(p.text) <= 1200 for p in parents)


def test_retrieve_parents_deduplicates_matching_children():
    embed_fn = keyword_embed(["battery", "refund", "uptime"])
    store = HybridStore(embed_fn=embed_fn)
    retriever = ParentChildRetriever(store)

    doc1 = ("Battery safety note: never puncture the battery pack. " * 8).strip()
    doc2 = ("Refund policy: annual customers receive a 30-day refund. " * 8).strip()
    retriever.ingest_text("d1", doc1, parent_size=1200, child_size=120)
    retriever.ingest_text("d2", doc2, parent_size=1200, child_size=120)

    parents = retriever.retrieve_parents("battery", top_k_parents=3, child_k=10)
    assert len(parents) == 1
    assert parents[0].doc_id == "d1"
    assert "Battery safety note" in parents[0].text`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`7 passed`",
        },
      ],
      commit: "feat(rag-14): parent-child chunking and parent deduplication",
    },
    15: {
      goal: "Parse Markdown and PDF documents while preserving section headings, page numbers, and Markdown tables intact inside chunk metadata instead of scrambling layout into flat strings.",
      steps: [
        {
          title: "Create the structure-aware document parser",
          instruction:
            "Create `src/docuask/parser.py` defining `ParsedSection(doc_id, section, page, text, has_table)` plus `parse_markdown` and `parse_pdf`.",
          why: "Most RAG errors trace back to broken parsing—splitting a table row across chunks or losing which heading and page a paragraph belongs to. Keeping headings, page numbers, and intact Markdown tables fixes both retrieval and downstream citations.",
          code: [
            {
              lang: "python",
              file: "src/docuask/parser.py",
              source: `import re
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader

from .store import ChunkRecord


@dataclass(frozen=True)
class ParsedSection:
    doc_id: str
    section: str
    page: int
    text: str
    has_table: bool = False


def _contains_markdown_table(text: str) -> bool:
    lines = [line.strip() for line in text.splitlines()]
    return any(line.startswith("|") and "|" in line[1:] for line in lines)


def parse_markdown(doc_id: str, markdown_text: str, page: int = 1) -> list[ParsedSection]:
    heading = "Introduction"
    buffer: list[str] = []
    sections: list[ParsedSection] = []

    def flush() -> None:
        body = "\\n".join(buffer).strip()
        if body:
            sections.append(
                ParsedSection(
                    doc_id=doc_id,
                    section=heading,
                    page=page,
                    text=body,
                    has_table=_contains_markdown_table(body),
                )
            )

    for line in markdown_text.splitlines():
        match = re.match(r"^(#{1,4})\\s+(.+)$", line.strip())
        if match:
            flush()
            buffer.clear()
            heading = match.group(2).strip()
        else:
            buffer.append(line)
    flush()
    return sections


def parse_pdf(path: Path, doc_id: str | None = None) -> list[ParsedSection]:
    reader = PdfReader(str(path))
    resolved_id = doc_id or path.stem
    sections: list[ParsedSection] = []
    for page_num, page in enumerate(reader.pages, start=1):
        extracted = (page.extract_text() or "").strip()
        if not extracted:
            continue
        sections.extend(parse_markdown(resolved_id, extracted, page=page_num))
    return sections`,
            },
          ],
        },
        {
          title: "Convert parsed sections to ChunkRecords without breaking tables",
          instruction:
            "Add `sections_to_chunks` to `src/docuask/parser.py` attaching `section`, `page`, and `has_table` metadata to every chunk and keeping Markdown tables whole.",
          why: "Splitting mid-table separates column headers from numeric cells, making rows unanswerable. Keeping table blocks atomic preserves the row-to-header mapping.",
          code: [
            {
              lang: "python",
              file: "src/docuask/parser.py (append sections_to_chunks)",
              source: `def sections_to_chunks(sections: list[ParsedSection]) -> list[ChunkRecord]:
    chunks: list[ChunkRecord] = []
    for idx, sec in enumerate(sections):
        chunks.append(
            ChunkRecord(
                chunk_id=f"{sec.doc_id}:p{sec.page}:s{idx}",
                text=sec.text,
                doc_id=sec.doc_id,
                metadata={
                    "section": sec.section,
                    "page": sec.page,
                    "has_table": int(sec.has_table),
                },
            )
        )
    return chunks`,
            },
          ],
        },
        {
          title: "Add a sample structured Markdown document",
          instruction:
            "Create `samples/acme_handbook.md` with multiple headings and a pricing Markdown table so you can test parsing and retrieval end to end.",
          why: "Having a fixed multi-section fixture with a real table lets you inspect parsed metadata and run later citation and benchmark stages consistently.",
          code: [
            {
              lang: "markdown",
              file: "samples/acme_handbook.md",
              source: `# Acme Cloud Handbook

## Pricing Tiers
| Tier | Monthly Price | Uptime SLA |
| --- | --- | --- |
| Starter | $29 | 99.5% |
| Pro | $99 | 99.9% |
| Enterprise | $499 | 99.95% |

## Refund Policy
Annual subscriptions qualify for a full refund within 30 calendar days of initial purchase.

## Security Controls
All customer blobs are encrypted at rest with AES-256 and in transit via TLS 1.3.`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test Markdown and PDF structure parsing",
          instruction:
            "Create `tests/test_parser.py` checking section splitting, intact table detection, metadata fields (`section`, `page`, `has_table`), and PDF page numbering with a monkeypatched reader.",
          why: "Testing both Markdown headings/tables and multi-page PDF numbering guarantees metadata survives parsing before chunks enter the store.",
          code: [
            {
              lang: "python",
              file: "tests/test_parser.py",
              source: `from pathlib import Path
from types import SimpleNamespace

from docuask import parser


SAMPLE_MD = \"\"\"# Product Spec

## Pricing
| Plan | Cost |
| --- | --- |
| Pro | $99 |

## SLA
Enterprise uptime is 99.95%.
\"\"\"


def test_parse_markdown_preserves_headings_and_tables():
    sections = parser.parse_markdown("spec", SAMPLE_MD)
    assert [s.section for s in sections] == ["Pricing", "SLA"]
    assert sections[0].has_table is True
    assert "| Pro | $99 |" in sections[0].text
    assert sections[1].has_table is False

    chunks = parser.sections_to_chunks(sections)
    assert chunks[0].metadata["section"] == "Pricing"
    assert chunks[0].metadata["has_table"] == 1
    assert chunks[1].metadata["page"] == 1


def test_parse_pdf_tracks_page_numbers(monkeypatch, tmp_path: Path):
    fake_pages = [
        SimpleNamespace(extract_text=lambda: "## Overview\\nFirst page text."),
        SimpleNamespace(extract_text=lambda: "## Limits\\nMax 100 req/s."),
    ]
    monkeypatch.setattr(parser, "PdfReader", lambda _p: SimpleNamespace(pages=fake_pages))
    sections = parser.parse_pdf(tmp_path / "report.pdf")
    assert [(s.page, s.section) for s in sections] == [(1, "Overview"), (2, "Limits")]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`9 passed`",
        },
      ],
      commit: "feat(rag-15): structure-aware document and table parsing",
    },
    16: {
      goal: "Force the generator to output structured answers with explicit chunk citations and verify programmatically that every cited `chunk_id` was actually retrieved and every quoted snippet exists in that chunk.",
      steps: [
        {
          title: "Define CitedAnswer and citation validator",
          instruction:
            "Create `src/docuask/answer.py` with Pydantic models `Citation` and `CitedAnswer`, plus `validate_citations(cited, retrieved_chunks)` that catches invented chunk IDs or misquoted spans.",
          why: "Models frequently hallucinate `[c99]` or cite a real chunk for a quote it does not contain. Verifying both the `chunk_id` set and substring grounding turns uncheckable prose into auditable claims.",
          code: [
            {
              lang: "python",
              file: "src/docuask/answer.py",
              source: `import re

from openai import OpenAI
from pydantic import BaseModel, Field

from .config import settings
from .store import ChunkRecord


class Citation(BaseModel):
    chunk_id: str = Field(description="Exact chunk_id from the provided sources")
    quote: str = Field(description="Verbatim short quote copied from that chunk")


class CitedAnswer(BaseModel):
    answer: str = Field(description="Answer grounded strictly in the provided sources")
    citations: list[Citation] = Field(default_factory=list)


class CitationError(ValueError):
    """Raised when a cited chunk_id or quote fails verification."""


def _normalize(text: str) -> str:
    return re.sub(r"\\s+", " ", text).strip().lower()


def validate_citations(cited: CitedAnswer, retrieved_chunks: list[ChunkRecord]) -> list[str]:
    by_id = {c.chunk_id: c for c in retrieved_chunks}
    errors: list[str] = []
    if not cited.citations:
        errors.append("Answer must include at least one citation.")
    for item in cited.citations:
        chunk = by_id.get(item.chunk_id)
        if chunk is None:
            errors.append(f"Fabricated chunk_id: {item.chunk_id}")
            continue
        if _normalize(item.quote) not in _normalize(chunk.text):
            errors.append(f"Quote not found in {item.chunk_id}: {item.quote!r}")
    return errors`,
            },
          ],
        },
        {
          title: "Add answer_with_citations generator",
          instruction:
            "Append `answer_with_citations` to `src/docuask/answer.py` formatting retrieved chunks with IDs and metadata, calling `client.responses.parse(..., text_format=CitedAnswer)`, and raising `CitationError` if validation fails.",
          why: "Raising a structured error on invalid citations ensures fabricated references never silently reach end users without triggering a retry or abstain path.",
          code: [
            {
              lang: "python",
              file: "src/docuask/answer.py (append answer_with_citations)",
              source: `ANSWER_SYSTEM = (
    "Answer the question using ONLY the numbered sources below. "
    "Cite every factual claim with the exact chunk_id and a verbatim quote from that chunk."
)


def format_sources(chunks: list[ChunkRecord]) -> str:
    lines = []
    for c in chunks:
        sec = c.metadata.get("section", "General")
        page = c.metadata.get("page", 1)
        lines.append(f'<source chunk_id="{c.chunk_id}" section="{sec}" page="{page}">{c.text}</source>')
    return "\\n".join(lines)


def answer_with_citations(
    question: str,
    retrieved_chunks: list[ChunkRecord],
    client: OpenAI | None = None,
    model: str | None = None,
) -> CitedAnswer:
    client = client or OpenAI()
    prompt = f"{format_sources(retrieved_chunks)}\\n\\nQuestion: {question}"
    resp = client.responses.parse(
        model=model or settings.chat_model,
        input=[
            {"role": "system", "content": ANSWER_SYSTEM},
            {"role": "user", "content": prompt},
        ],
        text_format=CitedAnswer,
    )
    cited = resp.output_parsed
    if cited is None:
        raise CitationError("Model refused or returned empty CitedAnswer.")
    errors = validate_citations(cited, retrieved_chunks)
    if errors:
        raise CitationError("; ".join(errors))
    return cited`,
            },
          ],
        },
        {
          title: "Render verified citations in CLI",
          instruction:
            "Add a `--cite` option to `ask` in `src/docuask/cli.py` (or a small helper) that prints the grounded answer followed by `[chunk_id] quote` lines.",
          why: "Showing exact verified quotes directly below the answer builds user trust and makes manual spot-checks effortless.",
          code: [
            {
              lang: "python",
              file: "src/docuask/answer.py (append render_cited_answer)",
              source: `def render_cited_answer(cited: CitedAnswer) -> str:
    refs = "\\n".join(f"  [{c.chunk_id}] \\"{c.quote}\\"" for c in cited.citations)
    return f"{cited.answer}\\n\\nSources:\\n{refs}"`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test citation verification and fabricated-citation rejection",
          instruction:
            "Create `tests/test_answer.py` testing valid citations, fabricated `chunk_id` detection, and misquoted text detection.",
          why: "Explicitly testing negative cases (unknown IDs and altered numbers inside quotes) proves the validator catches subtle hallucinations.",
          code: [
            {
              lang: "python",
              file: "tests/test_answer.py",
              source: `import pytest

from docuask.answer import Citation, CitationError, CitedAnswer, answer_with_citations, validate_citations
from docuask.store import ChunkRecord
from tests.conftest import FakeClient


def test_valid_citations_pass():
    chunks = [ChunkRecord(chunk_id="c1", text="Enterprise SLA guarantees 99.95% monthly uptime.")]
    good = CitedAnswer(
        answer="Enterprise offers 99.95% uptime.",
        citations=[Citation(chunk_id="c1", quote="99.95% monthly uptime")],
    )
    client = FakeClient(parsed=good)
    result = answer_with_citations("What is the SLA?", chunks, client=client)
    assert result.citations[0].chunk_id == "c1"


def test_validate_citations_catches_fabricated_id_and_quote():
    chunks = [ChunkRecord(chunk_id="c1", text="Refund window is 30 days.")]
    bad_id = CitedAnswer(
        answer="Refund is 30 days.",
        citations=[Citation(chunk_id="c999", quote="30 days")],
    )
    assert any("Fabricated chunk_id" in e for e in validate_citations(bad_id, chunks))

    bad_quote = CitedAnswer(
        answer="Refund is 60 days.",
        citations=[Citation(chunk_id="c1", quote="60 days")],
    )
    with pytest.raises(CitationError, match="Quote not found"):
        answer_with_citations("Refund?", chunks, client=FakeClient(parsed=bad_quote))`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`11 passed`",
        },
      ],
      commit: "feat(rag-16): structured answers with verified chunk citations",
    },
    17: {
      goal: "Build a NetworkX entity knowledge graph linking `(subject, relation, object)` triples to `chunk_id`s so multi-hop 'connect-the-dots' questions can expand retrieval along 1-hop graph neighbors.",
      steps: [
        {
          title: "Create the KnowledgeGraph store with NetworkX",
          instruction:
            "Create `src/docuask/graph.py` with `EntityTriple` and `KnowledgeGraph` backed by `networkx.MultiDiGraph`, tracking which `chunk_id`s mention each entity.",
          why: "When one chunk says 'Ana leads Project Helios' and another says 'Project Helios uses Sodium-Ion cells', vector similarity on 'What battery tech does Ana's project use?' often misses the second chunk. Traversing 1-hop entity edges bridges both chunks deterministically.",
          code: [
            {
              lang: "python",
              file: "src/docuask/graph.py",
              source: `import networkx as nx
from pydantic import BaseModel

from .store import ChunkRecord, HybridStore


class EntityTriple(BaseModel):
    subject: str
    relation: str
    object: str


class TripleList(BaseModel):
    triples: list[EntityTriple]


class KnowledgeGraph:
    """In-memory entity graph linking normalized entities to supporting chunk IDs."""

    def __init__(self) -> None:
        self.graph: nx.MultiDiGraph = nx.MultiDiGraph()
        self.entity_chunks: dict[str, set[str]] = {}

    @staticmethod
    def norm(name: str) -> str:
        return " ".join(name.strip().lower().split())

    def add_triples(self, chunk_id: str, triples: list[EntityTriple]) -> None:
        for t in triples:
            s, o = self.norm(t.subject), self.norm(t.object)
            if not s or not o:
                continue
            self.graph.add_edge(s, o, relation=t.relation.strip(), chunk_id=chunk_id)
            self.entity_chunks.setdefault(s, set()).add(chunk_id)
            self.entity_chunks.setdefault(o, set()).add(chunk_id)

    def one_hop_chunk_ids(self, seed_entities: list[str]) -> list[str]:
        found: list[str] = []
        seen: set[str] = set()
        for raw in seed_entities:
            node = self.norm(raw)
            if node not in self.graph:
                continue
            neighbors = list(self.graph.successors(node)) + list(self.graph.predecessors(node))
            for entity in [node, *neighbors]:
                for cid in sorted(self.entity_chunks.get(entity, ())):
                    if cid not in seen:
                        seen.add(cid)
                        found.append(cid)
        return found`,
            },
          ],
        },
        {
          title: "Add triple extraction and graph-expanded retrieval",
          instruction:
            "Add `extract_triples(text, client=None)` and `graph_augmented_search(store, kg, query, seed_entities, top_k=5)` in `src/docuask/graph.py`.",
          why: "Combining hybrid vector/BM25 hits with 1-hop graph neighbors gives you exact single-hop fact retrieval plus connected multi-hop context without needing a separate graph database server.",
          code: [
            {
              lang: "python",
              file: "src/docuask/graph.py (append extraction and search)",
              source: `from openai import OpenAI

from .config import settings


def extract_triples(
    text: str,
    client: OpenAI | None = None,
    model: str | None = None,
) -> list[EntityTriple]:
    client = client or OpenAI()
    resp = client.responses.parse(
        model=model or settings.chat_model,
        input=[
            {
                "role": "system",
                "content": "Extract factual (subject, relation, object) entity triples from the text.",
            },
            {"role": "user", "content": text},
        ],
        text_format=TripleList,
    )
    parsed = resp.output_parsed
    return parsed.triples if parsed is not None else []


def graph_augmented_search(
    store: HybridStore,
    kg: KnowledgeGraph,
    query: str,
    seed_entities: list[str],
    top_k: int = 5,
) -> list[ChunkRecord]:
    base_hits = store.search(query, top_k=top_k)
    seen_ids = {c.chunk_id for c in base_hits}
    combined = list(base_hits)
    for cid in kg.one_hop_chunk_ids(seed_entities):
        if cid not in seen_ids and (rec := store.get(cid)) is not None:
            seen_ids.add(cid)
            combined.append(rec)
    return combined[:top_k]`,
            },
          ],
        },
        {
          title: "Index a multi-hop chunk batch helper",
          instruction:
            "Add `index_triples_for_chunks` to `src/docuask/graph.py` so ingestion extracts and registers triples across a list of `ChunkRecord`s.",
          why: "Batching triple ingestion over parsed chunks keeps graph construction aligned with the exact `chunk_id`s stored in `HybridStore`.",
          code: [
            {
              lang: "python",
              file: "src/docuask/graph.py (append batch helper)",
              source: `def index_triples_for_chunks(
    kg: KnowledgeGraph,
    chunks: list[ChunkRecord],
    client: OpenAI | None = None,
) -> None:
    for chunk in chunks:
        triples = extract_triples(chunk.text, client=client)
        kg.add_triples(chunk.chunk_id, triples)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test 1-hop graph expansion for multi-hop queries",
          instruction:
            "Create `tests/test_graph.py` verifying triple normalization, 1-hop neighbor chunk discovery, and `graph_augmented_search` surfacing a bridge chunk missed by keyword/vector search.",
          why: "Confirming that querying 'Ana' surfaces the 'Helios' chunk via the shared graph edge proves multi-hop recall works offline.",
          code: [
            {
              lang: "python",
              file: "tests/test_graph.py",
              source: `from docuask.graph import (
    EntityTriple,
    KnowledgeGraph,
    TripleList,
    extract_triples,
    graph_augmented_search,
)
from docuask.store import ChunkRecord, HybridStore
from tests.conftest import FakeClient, keyword_embed


def test_one_hop_graph_expansion_recovers_bridge_chunk():
    embed_fn = keyword_embed(["ana", "uptime", "battery"])
    store = HybridStore(embed_fn=embed_fn)
    c1 = ChunkRecord(chunk_id="c1", text="Ana leads Project Helios.")
    c2 = ChunkRecord(chunk_id="c2", text="Project Helios ships sodium-ion storage.")
    store.add_chunks([c1, c2])

    kg = KnowledgeGraph()
    kg.add_triples("c1", [EntityTriple(subject="Ana", relation="leads", object="Project Helios")])
    kg.add_triples("c2", [EntityTriple(subject="Project Helios", relation="ships", object="Sodium-Ion Storage")])

    hits = graph_augmented_search(store, kg, "What does Ana lead?", seed_entities=["Ana"], top_k=3)
    hit_ids = [h.chunk_id for h in hits]
    assert "c1" in hit_ids
    assert "c2" in hit_ids


def test_extract_triples_uses_structured_schema():
    expected = TripleList(triples=[EntityTriple(subject="Acme", relation="acquired", object="Beta")])
    triples = extract_triples("Acme acquired Beta.", client=FakeClient(parsed=expected))
    assert triples[0].object == "Beta"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`13 passed`",
        },
      ],
      commit: "feat(rag-17): entity knowledge graph expansion for multi-hop queries",
    },
    18: {
      goal: "Build a bounded Agentic RAG controller that evaluates retrieved context sufficiency, decides between `search_index`, `expand_entity`, or `final_answer`, and enforces `max_iterations=4` so multi-hop loops never run forever.",
      steps: [
        {
          title: "Define Agentic RAG actions and controller loop",
          instruction:
            "Create `src/docuask/agentic.py` with a Pydantic `AgentStep` (`action`: `search_index` | `expand_entity` | `final_answer`, `argument`, `reason`) and `run_agentic_rag` bounded by `max_iterations=4`.",
          why: "Hard multi-hop or comparison questions often need a second search after seeing what the first search found. Using a typed `AgentStep` contract makes every tool choice inspectable and guarantees a clean exit when `max_iterations` is reached.",
          code: [
            {
              lang: "python",
              file: "src/docuask/agentic.py",
              source: `from dataclasses import dataclass
from typing import Literal

from openai import OpenAI
from pydantic import BaseModel, Field

from .config import settings
from .graph import KnowledgeGraph
from .store import ChunkRecord, HybridStore


class AgentStep(BaseModel):
    action: Literal["search_index", "expand_entity", "final_answer"]
    argument: str = Field(description="Search query, entity name, or final answer text")
    reason: str = Field(description="Brief justification for this action")


@dataclass
class AgenticResult:
    answer: str
    trace: list[AgentStep]
    collected_chunks: list[ChunkRecord]
    stopped_by_limit: bool


AGENTIC_SYSTEM = (
    "You are a careful research retriever. Inspect the collected evidence. "
    "Choose 'search_index' with a targeted query if facts are missing, "
    "'expand_entity' with an entity name to follow knowledge-graph neighbors, "
    "or 'final_answer' once the evidence is sufficient."
)


def run_agentic_rag(
    question: str,
    store: HybridStore,
    kg: KnowledgeGraph | None = None,
    client: OpenAI | None = None,
    max_iterations: int = 4,
    model: str | None = None,
) -> AgenticResult:
    client = client or OpenAI()
    collected: dict[str, ChunkRecord] = {}
    trace: list[AgentStep] = []

    for _ in range(max_iterations):
        evidence = "\\n".join(f"[{cid}] {c.text}" for cid, c in collected.items()) or "(none yet)"
        resp = client.responses.parse(
            model=model or settings.chat_model,
            input=[
                {"role": "system", "content": AGENTIC_SYSTEM},
                {"role": "user", "content": f"Question: {question}\\n\\nEvidence:\\n{evidence}"},
            ],
            text_format=AgentStep,
        )
        step = resp.output_parsed
        if step is None:
            break
        trace.append(step)

        if step.action == "final_answer":
            return AgenticResult(
                answer=step.argument,
                trace=trace,
                collected_chunks=list(collected.values()),
                stopped_by_limit=False,
            )
        if step.action == "search_index":
            for chunk in store.search(step.argument, top_k=3):
                collected[chunk.chunk_id] = chunk
        elif step.action == "expand_entity" and kg is not None:
            for cid in kg.one_hop_chunk_ids([step.argument]):
                if (rec := store.get(cid)) is not None:
                    collected[cid] = rec

    fallback = "Insufficient evidence within iteration budget."
    if collected:
        fallback = "Partial evidence collected: " + " ".join(c.text for c in collected.values())
    return AgenticResult(
        answer=fallback,
        trace=trace,
        collected_chunks=list(collected.values()),
        stopped_by_limit=True,
    )`,
            },
          ],
        },
        {
          title: "Add an agentic CLI command",
          instruction:
            "Expose an `agentic` command in `src/docuask/cli.py` that prints each step (`action`, `argument`) and whether the loop stopped cleanly or hit the iteration cap.",
          why: "Printing the step trace lets you audit the agent's search trajectory, not just its final sentence.",
          code: [
            {
              lang: "python",
              file: "src/docuask/cli.py (append agentic command)",
              source: `from .agentic import run_agentic_rag
from .graph import KnowledgeGraph


@app.command()
def agentic(question: str, max_iterations: int = 4) -> None:
    """Run iterative agentic retrieval with a hard step budget."""
    store = HybridStore(embed_fn=lambda texts: openai_embed(texts))
    store.add_chunks([
        ChunkRecord(chunk_id="c1", text="Ana leads Project Helios."),
        ChunkRecord(chunk_id="c2", text="Project Helios launched in 2026."),
    ])
    result = run_agentic_rag(question, store, kg=KnowledgeGraph(), max_iterations=max_iterations)
    for idx, step in enumerate(result.trace, start=1):
        print(f"[cyan]Step {idx}:[/cyan] {step.action}({step.argument})")
    print(f"[green]Answer:[/green] {result.answer}")`,
            },
          ],
        },
        {
          title: "Avoid duplicate redundant search steps",
          instruction:
            "Keep `max_iterations` strict and verify `trace` records every decision so repeated queries can be spotted during evaluation.",
          why: "Recording every `AgentStep` in `AgenticResult.trace` gives eval suites visibility into wasted or looping searches.",
          code: [
            {
              lang: "python",
              file: "src/docuask/agentic.py (add helper)",
              source: `def summarize_trace(result: AgenticResult) -> list[str]:
    return [f"{s.action}:{s.argument}" for s in result.trace]`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test iterative search + graph expansion and max_iterations guard",
          instruction:
            "Create `tests/test_agentic.py` simulating a multi-step sequence (`search_index` -> `expand_entity` -> `final_answer`) and a looping sequence hitting `max_iterations=4`.",
          why: "Testing both successful multi-hop convergence and budget exhaustion verifies the loop never runs past its hard cap.",
          code: [
            {
              lang: "python",
              file: "tests/test_agentic.py",
              source: `from docuask.agentic import AgentStep, run_agentic_rag
from docuask.graph import EntityTriple, KnowledgeGraph
from docuask.store import ChunkRecord, HybridStore
from tests.conftest import FakeClient, keyword_embed


def test_agentic_loop_searches_expands_and_finishes():
    embed_fn = keyword_embed(["ana", "battery", "uptime"])
    store = HybridStore(embed_fn=embed_fn)
    store.add_chunks([
        ChunkRecord(chunk_id="c1", text="Ana manages the battery team."),
        ChunkRecord(chunk_id="c2", text="Battery team owns the 99.95% uptime monitor."),
    ])
    kg = KnowledgeGraph()
    kg.add_triples("c1", [EntityTriple(subject="Ana", relation="manages", object="Battery Team")])
    kg.add_triples("c2", [EntityTriple(subject="Battery Team", relation="owns", object="Uptime Monitor")])

    scripted = iter([
        AgentStep(action="search_index", argument="Ana", reason="Find Ana's team"),
        AgentStep(action="expand_entity", argument="Ana", reason="Follow team graph"),
        AgentStep(action="final_answer", argument="Ana's team owns the uptime monitor.", reason="Sufficient"),
    ])
    client = FakeClient(parsed=lambda _kw: next(scripted))
    result = run_agentic_rag("What does Ana's team own?", store, kg=kg, client=client, max_iterations=4)

    assert result.stopped_by_limit is False
    assert len(result.trace) == 3
    assert {c.chunk_id for c in result.collected_chunks} == {"c1", "c2"}


def test_agentic_loop_enforces_max_iterations():
    store = HybridStore(embed_fn=keyword_embed(["ana"]))
    store.add_chunks([ChunkRecord(chunk_id="c1", text="Ana note.")])
    forever = AgentStep(action="search_index", argument="Ana", reason="Keep searching")
    client = FakeClient(parsed=forever)

    result = run_agentic_rag("Loop?", store, client=client, max_iterations=4)
    assert result.stopped_by_limit is True
    assert len(result.trace) == 4`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`15 passed`",
        },
      ],
      commit: "feat(rag-18): bounded agentic retrieval loop with sufficiency check",
    },
    19: {
      goal: "Create a golden retrieval evaluation dataset (`benchmarks/golden.json`) and implement `recall_at_k` to measure what fraction of truly relevant chunks appear in the top `k` results.",
      steps: [
        {
          title: "Implement recall_at_k and dataset loader",
          instruction:
            "Create `src/docuask/metrics.py` with `recall_at_k(retrieved_ids, relevant_ids, k)` and a `GoldenQuestion` Pydantic schema to load evaluation suites.",
          why: "If the right chunk never enters the top `k`, the generator has zero chance of answering accurately. `Recall@k` puts a hard numeric ceiling on retrieval quality before you ever tune prompts.",
          code: [
            {
              lang: "python",
              file: "src/docuask/metrics.py",
              source: `import json
from collections.abc import Callable
from pathlib import Path

from pydantic import BaseModel


class GoldenQuestion(BaseModel):
    id: str
    question: str
    relevant: dict[str, int]  # chunk_id -> graded relevance (1=related, 2=direct, 3=exact)


def recall_at_k(retrieved_ids: list[str], relevant_ids: set[str], k: int) -> float:
    if k <= 0 or not relevant_ids:
        return 0.0
    top_k = set(retrieved_ids[:k])
    return len(top_k & relevant_ids) / len(relevant_ids)


def load_golden(path: Path) -> list[GoldenQuestion]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    return [GoldenQuestion.model_validate(item) for item in raw]


def evaluate_recall(
    questions: list[GoldenQuestion],
    search_fn: Callable[[str, int], list[str]],
    k: int = 5,
) -> float:
    if not questions:
        return 0.0
    scores = [
        recall_at_k(search_fn(q.question, k), {cid for cid, g in q.relevant.items() if g > 0}, k)
        for q in questions
    ]
    return sum(scores) / len(scores)`,
            },
          ],
        },
        {
          title: "Create a starter golden evaluation file",
          instruction:
            "Create `benchmarks/golden.json` containing labelled questions with expected `chunk_id`s and graded relevance levels (`1`–`3`) ready for both Recall@k and graded nDCG.",
          why: "Labeling graded relevance once lets the same golden file power binary `Recall@k` today and ranked `MRR`/`nDCG` in concept 20.",
          code: [
            {
              lang: "json",
              file: "benchmarks/golden.json",
              source: `[
  {
    "id": "q1",
    "question": "How long is the annual refund window?",
    "relevant": { "refund-1": 3, "pricing-1": 1 }
  },
  {
    "id": "q2",
    "question": "What uptime does Enterprise SLA guarantee?",
    "relevant": { "sla-1": 3 }
  },
  {
    "id": "q3",
    "question": "How are stored customer blobs encrypted?",
    "relevant": { "sec-1": 3 }
  }
]`,
            },
          ],
        },
        {
          title: "Verify evaluation works cleanly over a real store",
          instruction:
            "Add a quick `eval-recall` command in `src/docuask/cli.py` or helper script to print mean `Recall@k` on `benchmarks/golden.json`.",
          why: "Turning `Recall@k` into a one-command check encourages measuring every chunking or embedding tweak before merging.",
          code: [
            {
              lang: "python",
              file: "src/docuask/metrics.py (append CorpusDoc helper)",
              source: `from .store import ChunkRecord, HybridStore


def run_recall_check(store: HybridStore, golden_path: Path, k: int = 3) -> float:
    questions = load_golden(golden_path)
    return evaluate_recall(
        questions,
        search_fn=lambda q, limit: [c.chunk_id for c in store.search(q, top_k=limit)],
        k=k,
    )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test Recall@k math and edge cases",
          instruction:
            "Create `tests/test_metrics.py` testing partial hits, truncation at `k`, duplicate IDs in `retrieved_ids`, empty `relevant_ids`, and `evaluate_recall`.",
          why: "If `retrieved_ids` contains duplicates, naive counting could produce recall > 1.0. Set intersection inside `recall_at_k` prevents inflated scores.",
          code: [
            {
              lang: "python",
              file: "tests/test_metrics.py",
              source: `from pathlib import Path

from docuask.metrics import GoldenQuestion, evaluate_recall, load_golden, recall_at_k


def test_recall_at_k_math_and_edge_cases():
    relevant = {"c1", "c2", "c3"}
    assert recall_at_k(["c1", "x", "c2", "c3"], relevant, k=3) == 2 / 3
    assert recall_at_k(["c1", "c1", "c1"], {"c1", "c2"}, k=3) == 0.5
    assert recall_at_k(["c1"], set(), k=3) == 0.0
    assert recall_at_k(["c1"], relevant, k=0) == 0.0


def test_evaluate_recall_and_golden_loader(tmp_path: Path):
    golden_file = tmp_path / "golden.json"
    golden_file.write_text(
        '[{"id": "q1", "question": "SLA?", "relevant": {"sla-1": 3, "sla-2": 1}}]',
        encoding="utf-8",
    )
    questions = load_golden(golden_file)
    assert len(questions) == 1
    score = evaluate_recall(questions, search_fn=lambda _q, _k: ["sla-1", "other"], k=2)
    assert score == 0.5`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`17 passed`",
        },
      ],
      commit: "feat(rag-19): golden evaluation set and Recall@k metric",
    },
    20: {
      goal: "Add `reciprocal_rank`, `mrr`, and graded `ndcg_at_k` ranking metrics plus a `docuask benchmark` CLI suite that compares baseline hybrid search against rewritten, contextual, and parent-child retrieval.",
      steps: [
        {
          title: "Implement reciprocal_rank, mrr, and graded ndcg_at_k",
          instruction:
            "Extend `src/docuask/metrics.py` with `reciprocal_rank`, `mrr`, and `ndcg_at_k(retrieved_ids, graded_relevance, k)` using `gain / log2(rank + 1)` (where `rank` is 1-indexed, i.e., `log2(idx + 2)`).",
          why: "`Recall@k` treats rank 1 and rank 5 identically, even though LLMs pay far more attention to top-ranked context. MRR rewards putting the first good hit at rank 1, while graded nDCG rewards placing the highest-relevance chunks near the very top.",
          code: [
            {
              lang: "python",
              file: "src/docuask/metrics.py (append ranking metrics)",
              source: `import math


def reciprocal_rank(retrieved_ids: list[str], relevant_ids: set[str]) -> float:
    for rank, cid in enumerate(retrieved_ids, start=1):
        if cid in relevant_ids:
            return 1.0 / rank
    return 0.0


def mrr(runs: list[tuple[list[str], set[str]]]) -> float:
    if not runs:
        return 0.0
    return sum(reciprocal_rank(ret, rel) for ret, rel in runs) / len(runs)


def ndcg_at_k(retrieved_ids: list[str], graded_relevance: dict[str, int], k: int) -> float:
    if k <= 0 or not graded_relevance:
        return 0.0
    dcg = 0.0
    seen: set[str] = set()
    for idx, cid in enumerate(retrieved_ids[:k]):
        if cid in seen:
            continue
        seen.add(cid)
        rel = graded_relevance.get(cid, 0)
        if rel > 0:
            dcg += rel / math.log2(idx + 2)
    ideal_rels = sorted((g for g in graded_relevance.values() if g > 0), reverse=True)[:k]
    idcg = sum(rel / math.log2(idx + 2) for idx, rel in enumerate(ideal_rels))
    return dcg / idcg if idcg > 0 else 0.0`,
            },
          ],
        },
        {
          title: "Add pipeline comparison evaluator",
          instruction:
            "Add `BenchmarkRow` and `evaluate_pipeline` to `src/docuask/metrics.py` to compute mean `Recall@k`, `MRR`, and `nDCG@k` across a golden set for any retrieval strategy.",
          why: "Evaluating every pipeline variant through one function guarantees an apples-to-apples comparison across baseline, query rewriting, contextual headers, and parent-child retrieval.",
          code: [
            {
              lang: "python",
              file: "src/docuask/metrics.py (append evaluate_pipeline)",
              source: `from dataclasses import dataclass


@dataclass(frozen=True)
class BenchmarkRow:
    name: str
    recall_at_k: float
    mrr: float
    ndcg_at_k: float


def evaluate_pipeline(
    name: str,
    questions: list[GoldenQuestion],
    search_fn: Callable[[str, int], list[str]],
    k: int = 5,
) -> BenchmarkRow:
    if not questions:
        return BenchmarkRow(name=name, recall_at_k=0.0, mrr=0.0, ndcg_at_k=0.0)
    recalls: list[float] = []
    mrr_runs: list[tuple[list[str], set[str]]] = []
    ndcgs: list[float] = []
    for q in questions:
        ret = search_fn(q.question, k)
        rel_set = {cid for cid, g in q.relevant.items() if g > 0}
        recalls.append(recall_at_k(ret, rel_set, k))
        mrr_runs.append((ret, rel_set))
        ndcgs.append(ndcg_at_k(ret, q.relevant, k))
    return BenchmarkRow(
        name=name,
        recall_at_k=sum(recalls) / len(recalls),
        mrr=mrr(mrr_runs),
        ndcg_at_k=sum(ndcgs) / len(ndcgs),
    )`,
            },
          ],
        },
        {
          title: "Add the docuask benchmark CLI command",
          instruction:
            "Add a `benchmark` command to `src/docuask/cli.py` rendering a Rich comparison table across baseline, rewritten, contextual, and parent-child retrieval on `benchmarks/golden.json`.",
          why: "A crisp Rich table makes regressions and improvements immediately legible and provides concrete evidence for your project README.",
          code: [
            {
              lang: "python",
              file: "src/docuask/cli.py (append benchmark command)",
              source: `from pathlib import Path
from rich.table import Table

from .chunking import ParentChildRetriever
from .metrics import evaluate_pipeline, load_golden


@app.command()
def benchmark(
    golden: Path = typer.Option(Path("benchmarks/golden.json"), help="Path to golden JSON"),
    k: int = typer.Option(3, help="Cutoff k for Recall@k and nDCG@k"),
) -> None:
    """Compare retrieval pipelines on Recall@k, MRR, and nDCG@k."""
    questions = load_golden(golden)
    base_chunks = [
        ChunkRecord(chunk_id="refund-1", text="Annual subscriptions qualify for a 30-day refund window."),
        ChunkRecord(chunk_id="pricing-1", text="Starter $29, Pro $99, Enterprise $499."),
        ChunkRecord(chunk_id="sla-1", text="Enterprise SLA guarantees 99.95% monthly uptime."),
        ChunkRecord(chunk_id="sec-1", text="All stored customer blobs are encrypted with AES-256."),
    ]
    ctx_chunks = [
        ChunkRecord(
            chunk_id=c.chunk_id,
            text=c.text,
            index_text=f"[Doc: Acme Handbook | ID: {c.chunk_id}] {c.text}",
        )
        for c in base_chunks
    ]

    base_store = HybridStore(embed_fn=openai_embed)
    base_store.add_chunks(base_chunks)

    ctx_store = HybridStore(embed_fn=openai_embed)
    ctx_store.add_chunks(ctx_chunks)

    pc_store = HybridStore(embed_fn=openai_embed)
    pc = ParentChildRetriever(pc_store)
    for c in base_chunks:
        pc.ingest_text(c.chunk_id, c.text, parent_size=1200, child_size=250)

    rows = [
        evaluate_pipeline("Baseline Hybrid", questions, lambda q, lim: [c.chunk_id for c in base_store.search(q, top_k=lim)], k=k),
        evaluate_pipeline("Rewritten Hybrid", questions, lambda q, lim: [c.chunk_id for c in search_with_rewrites(base_store, q, top_k=lim)[1]], k=k),
        evaluate_pipeline("Contextual Hybrid", questions, lambda q, lim: [c.chunk_id for c in ctx_store.search(q, top_k=lim)], k=k),
        evaluate_pipeline("Parent-Child Hybrid", questions, lambda q, lim: [p.doc_id for p in pc.retrieve_parents(q, top_k_parents=lim)], k=k),
    ]

    table = Table(title=f"DocuAsk Retrieval Benchmark (k={k})")
    table.add_column("Pipeline")
    table.add_column(f"Recall@{k}", justify="right")
    table.add_column("MRR", justify="right")
    table.add_column(f"nDCG@{k}", justify="right")
    for row in rows:
        table.add_row(row.name, f"{row.recall_at_k:.3f}", f"{row.mrr:.3f}", f"{row.ndcg_at_k:.3f}")
    print(table)`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test MRR, graded nDCG@k, and pipeline evaluation",
          instruction:
            "Expand `tests/test_metrics.py` with exact checks for `reciprocal_rank`, `mrr`, `ndcg_at_k` (ideal vs degraded orderings), and `evaluate_pipeline`.",
          why: "Verifying exact logarithmic discounting (`1 / log2(rank + 1)`) catches off-by-one rank indexing bugs before you trust benchmark tables.",
          code: [
            {
              lang: "python",
              file: "tests/test_metrics.py (append ranking metric tests)",
              source: `import math

from docuask.metrics import evaluate_pipeline, mrr, ndcg_at_k, reciprocal_rank


def test_reciprocal_rank_and_mrr():
    assert reciprocal_rank(["x", "c1", "c2"], {"c1"}) == 0.5
    assert reciprocal_rank(["x", "y"], {"c1"}) == 0.0
    score = mrr([(["x", "c1"], {"c1"}), (["c2", "x"], {"c2"})])
    assert score == 0.75


def test_ndcg_at_k_rewards_higher_graded_items_first():
    graded = {"best": 3, "ok": 1}
    assert ndcg_at_k(["best", "ok", "miss"], graded, k=3) == 1.0
    suboptimal = ndcg_at_k(["ok", "best", "miss"], graded, k=3)
    expected_dcg = 1 / math.log2(2) + 3 / math.log2(3)
    expected_idcg = 3 / math.log2(2) + 1 / math.log2(3)
    assert abs(suboptimal - (expected_dcg / expected_idcg)) < 1e-9


def test_evaluate_pipeline_aggregates_all_three_metrics():
    questions = [
        GoldenQuestion(id="q1", question="Refund?", relevant={"r1": 3}),
        GoldenQuestion(id="q2", question="SLA?", relevant={"s1": 3}),
    ]
    lookup = {"Refund?": ["other", "r1"], "SLA?": ["s1", "other"]}
    row = evaluate_pipeline("demo", questions, lambda q, k: lookup[q][:k], k=2)
    assert row.recall_at_k == 1.0
    assert row.mrr == 0.75
    assert 0.8 < row.ndcg_at_k < 0.85`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`20 passed`",
        },
        {
          title: "Run the live benchmark table",
          instruction:
            "Execute `uv run docuask benchmark --golden benchmarks/golden.json --k 3` to inspect the live comparison across all four retrieval strategies.",
          why: "Running the full CLI benchmark validates that embeddings, query rewriting, contextual headers, and parent-child retrieval all compose cleanly end to end.",
          code: [
            {
              lang: "bash",
              source: `uv run docuask benchmark --golden benchmarks/golden.json --k 3`,
            },
          ],
          expected: "A Rich table displaying `Recall@3`, `MRR`, and `nDCG@3` for Baseline, Rewritten, Contextual, and Parent-Child pipelines.",
        },
      ],
      commit: "feat(rag-20): MRR and graded nDCG retrieval benchmark suite",
    },
  },
  finale: {
    summary:
      "DocuAsk is complete: a local-first Python RAG package and CLI built on an in-memory hybrid BM25 + cosine vector store that rewrites conversational queries, runs HyDE, enriches chunks with contextual headers, searches child chunks to return full parents, parses structured Markdown/PDFs with tables, verifies inline citations, walks a NetworkX entity graph, loops agentically with bounded steps, and benchmarks every variant with Recall@k, MRR, and graded nDCG.",
    checklist: [
      "Standalone query rewriting for follow-up questions (11)",
      "HyDE hypothetical passage embedding paired with raw BM25 (12)",
      "Contextual chunk headers stored separately from display text (13)",
      "Parent-child chunking with ordered parent deduplication (14)",
      "Structure-aware Markdown and PDF parsing keeping tables intact (15)",
      "Pydantic CitedAnswer with chunk ID and verbatim quote verification (16)",
      "NetworkX entity knowledge graph with 1-hop multi-hop expansion (17)",
      "Bounded Agentic RAG loop with max_iterations=4 guard (18)",
      "Golden evaluation dataset and Recall@k suite (19)",
      "MRR, graded nDCG@k, and CLI benchmark comparison table (20)",
    ],
    nextIdeas: [
      "Swap the in-memory `HybridStore` backend for Qdrant or pgvector while keeping the `search` interface unchanged.",
      "Add a cross-encoder reranker stage after RRF fusion and measure its lift on `MRR` and `nDCG@k`.",
      "Expose DocuAsk's `answer_with_citations` over HTTP with FastAPI (see the Backend area).",
    ],
  },
};

export default rag;
