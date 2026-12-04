import type { AreaBuildProject } from "./types";
import { pytestConfigCode, pytestConfigInstruction } from "./shared";

/**
 * Backend, concepts 11-20: "PulseAPI", an async FastAPI production AI backend
 * covering Redis cache-aside with TTL, Redis message queues & DLQ, async
 * background jobs, sliding-window rate limiting, atomic Idempotency-Key replay,
 * exponential backoff with full jitter, validated S3 presigned uploads, keyset
 * cursor pagination, strict Pydantic v2 validation envelopes, and structured JSON
 * observability with X-Request-ID and /metrics.
 */
const backend: AreaBuildProject = {
  area: "backend",
  name: "PulseAPI",
  repo: "pulseapi",
  pitch:
    "A production async FastAPI backend for AI services: SHA-256 Redis cache-aside with TTL and X-Cache headers, Redis message queues with retry and dead-letter queue, async background summarization jobs with status endpoints, Redis sliding-window rate limiting returning 429 Retry-After, atomic Idempotency-Key locks and response replay, exponential backoff with full jitter, validated S3 presigned upload URLs, keyset cursor pagination immune to concurrent inserts, strict Pydantic v2 validation with 422 envelopes, and structured JSON logging with X-Request-ID correlation and /metrics.",
  stack: [
    "Python 3.11+",
    "uv",
    "FastAPI + Uvicorn",
    "OpenAI Python SDK",
    "Pydantic v2",
    "Redis + fakeredis",
    "boto3",
    "httpx",
    "Typer + Rich",
    "pytest",
  ],
  prerequisites: [
    "Python 3.11 or newer (`python --version`)",
    "Git (`git --version`)",
    "An OpenAI API key for live completions (all unit and TestClient tests run offline with fakeredis and stubs)",
    "Optional: Docker for running a local Redis container in dev",
    "Optional: a free GitHub account to host your repository",
  ],
  setup: [
    {
      title: "Install uv, the Python project manager",
      instruction:
        "Install `uv` for your operating system, open a new terminal, and verify `uv --version`.",
      why: "uv pins FastAPI, Redis, boto3, and fakeredis in `uv.lock` so async backend behavior stays consistent across developer machines and CI.",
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
        "Initialize a packaged Python project named `pulseapi` with `uv init --package pulseapi` and open it in your editor.",
      why: "Keeping backend modules under `src/pulseapi/` keeps routes, Redis stores, and test fixtures cleanly structured.",
      code: [
        {
          lang: "bash",
          source: `uv init --package pulseapi\ncd pulseapi\ncode .`,
        },
      ],
      expected: "A folder containing `pyproject.toml`, `README.md`, `.python-version`, and `src/pulseapi/__init__.py`.",
    },
    {
      title: "Install async FastAPI, Redis, S3, and test dependencies",
      instruction:
        "Add `fastapi`, `uvicorn`, `openai`, `pydantic`, `redis`, `boto3`, `httpx`, `typer`, `rich`, and `python-dotenv`, plus `pytest` and `fakeredis` as dev dependencies." + pytestConfigInstruction,
      why: "Using `fakeredis` in dev dependencies lets every Redis cache, queue, rate-limit, and idempotency test run in milliseconds without an external Redis server.",
      code: [
        {
          lang: "bash",
          source: `uv add fastapi uvicorn openai pydantic redis boto3 httpx typer rich python-dotenv\nuv add --dev pytest fakeredis`,
        },
        pytestConfigCode,
      ],
    },
    {
      title: "Configure environment variables and .gitignore",
      instruction:
        "Create `.env` and `.env.example`, and append `.env` and `*.db` to `.gitignore`.",
      why: "API keys, Redis URLs, and AWS S3 credentials belong in environment variables excluded from Git.",
      code: [
        {
          lang: "bash",
          file: ".env",
          source: `OPENAI_API_KEY=sk-your-real-key\nREDIS_URL=redis://localhost:6379/0\nS3_UPLOAD_BUCKET=pulseapi-uploads-dev\nPULSEAPI_MODEL=gpt-4.1-mini`,
        },
        {
          lang: "bash",
          file: ".env.example",
          source: `OPENAI_API_KEY=sk-...\nREDIS_URL=redis://localhost:6379/0\nS3_UPLOAD_BUCKET=pulseapi-uploads-dev\nPULSEAPI_MODEL=gpt-4.1-mini`,
        },
        {
          lang: "bash",
          source: `echo ".env" >> .gitignore\necho "*.db" >> .gitignore`,
        },
      ],
    },
    {
      title: "Create baseline config and FastAPI /v1/ask app",
      instruction:
        "Create `src/pulseapi/config.py` with `Settings` and `src/pulseapi/app.py` with `AskRequest`, `AskResponse`, and `create_app` exposing `GET /health` and `POST /v1/ask`.",
      why: "An async `create_app(...)` factory accepts injectable model callbacks and Redis clients so tests stay fast and isolated.",
      code: [
        {
          lang: "python",
          file: "src/pulseapi/config.py",
          source: `import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    s3_bucket: str = os.getenv("S3_UPLOAD_BUCKET", "pulseapi-uploads-dev")
    model: str = os.getenv("PULSEAPI_MODEL", "gpt-4.1-mini")


settings = Settings()`,
        },
        {
          lang: "python",
          file: "src/pulseapi/app.py",
          source: `from collections.abc import Awaitable, Callable

from fastapi import FastAPI
from openai import AsyncOpenAI
from pydantic import BaseModel

from .config import settings


class AskRequest(BaseModel):
    query: str
    system_prompt: str = "You are a helpful AI assistant."
    model: str | None = None


class AskResponse(BaseModel):
    answer: str
    model: str
    cached: bool = False


async def default_ask(query: str, system_prompt: str, model: str) -> str:
    client = AsyncOpenAI()
    resp = await client.responses.create(
        model=model,
        instructions=system_prompt,
        input=query,
    )
    return resp.output_text


def create_app(
    ask_fn: Callable[[str, str, str], Awaitable[str]] | None = None,
) -> FastAPI:
    app = FastAPI(title="PulseAPI", version="0.1.0")
    fn = ask_fn or default_ask

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/ask", response_model=AskResponse)
    async def ask(req: AskRequest) -> AskResponse:
        model = req.model or settings.model
        answer = await fn(req.query, req.system_prompt, model)
        return AskResponse(answer=answer, model=model)

    return app


app = create_app()`,
        },
      ],
    },
    {
      title: "Add the CLI entrypoint and verify hello",
      instruction:
        "Create `src/pulseapi/cli.py` with `hello` and `serve`, register `pulseapi` in `pyproject.toml`, and run `uv sync` + `uv run pulseapi hello`.",
      why: "Confirming the packaged CLI and async FastAPI app load cleanly avoids import surprises as new routes and middleware are added.",
      code: [
        {
          lang: "python",
          file: "src/pulseapi/cli.py",
          source: `import typer
import uvicorn
from rich import print

from .config import settings

app = typer.Typer(help="PulseAPI: production async AI backend.", no_args_is_help=True)


@app.command()
def hello() -> None:
    """Verify PulseAPI backend settings."""
    print(f"[green]PulseAPI ready[/green] (model={settings.model}, redis={settings.redis_url})")


@app.command()
def serve(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Run the PulseAPI Uvicorn server."""
    uvicorn.run("pulseapi.app:app", host=host, port=port, reload=False)`,
        },
        {
          lang: "toml",
          file: "pyproject.toml (add or replace [project.scripts])",
          source: `[project.scripts]\npulseapi = "pulseapi.cli:app"`,
        },
        {
          lang: "bash",
          source: `uv sync\nuv run pulseapi hello`,
        },
      ],
      expected: "`PulseAPI ready (model=gpt-4.1-mini, redis=redis://localhost:6379/0)`",
    },
    {
      title: "Initialize Git and make the initial commit",
      instruction: "Initialize Git in the `pulseapi` folder and make the initial setup commit.",
      why: "One commit per backend reliability feature makes every layer—from Redis caching to observability—easy to review.",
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
        "Create an empty `pulseapi` repository on GitHub and push `main`, or run the GitHub CLI command.",
      why: "Pushing to GitHub lets you run your `fakeredis` + `TestClient` suite in CI on every commit.",
      code: [
        {
          lang: "bash",
          source: `# Option A: repository created on github.com\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/pulseapi.git\ngit push -u origin main`,
        },
        {
          lang: "bash",
          source: `# Option B: GitHub CLI\ngh repo create pulseapi --private --source=. --remote=origin --push`,
        },
      ],
      expected: "GitHub shows `pulseapi` with `chore: project setup`.",
    },
  ],
  stages: {
    11: {
      goal: "Add an async Redis cache-aside layer hashing (model, system_prompt, normalized_query) with configurable TTL (EX) and X-Cache: HIT|MISS headers.",
      steps: [
        {
          title: "Implement make_cache_key and async LLMCache",
          instruction:
            "Create `src/pulseapi/cache.py` with `make_cache_key` (normalizing whitespace/case and hashing `(model, system_prompt, normalized_query)`) and `LLMCache` (`get`, `set`, `get_or_compute`).",
          why: "Including `model` and `system_prompt` in the hash prevents stale responses after a prompt or model upgrade, while TTL (`EX`) caps cache staleness.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/cache.py",
              source: `import hashlib
import json
from collections.abc import Awaitable, Callable
from typing import Any


def normalize_query(query: str) -> str:
    return " ".join(query.strip().lower().split())


def make_cache_key(model: str, system_prompt: str, query: str) -> str:
    payload = json.dumps(
        {
            "model": model,
            "system_prompt": system_prompt.strip(),
            "query": normalize_query(query),
        },
        sort_keys=True,
        separators=(",", ":"),
    ).encode("utf-8")
    digest = hashlib.sha256(payload).hexdigest()
    return f"pulse:llm:{digest}"


class LLMCache:
    """Async Redis cache-aside layer with configurable TTL for LLM responses."""

    def __init__(self, redis_client: Any, ttl_seconds: int = 300) -> None:
        self.redis = redis_client
        self.ttl_seconds = ttl_seconds

    async def get(self, key: str) -> str | None:
        val = await self.redis.get(key)
        if isinstance(val, bytes):
            return val.decode("utf-8")
        return val

    async def set(self, key: str, value: str, ttl_seconds: int | None = None) -> None:
        ttl = self.ttl_seconds if ttl_seconds is None else ttl_seconds
        await self.redis.set(key, value, ex=ttl)

    async def get_or_compute(
        self,
        model: str,
        system_prompt: str,
        query: str,
        compute_fn: Callable[[], Awaitable[str]],
    ) -> tuple[str, bool]:
        key = make_cache_key(model, system_prompt, query)
        cached = await self.get(key)
        if cached is not None:
            return cached, True
        value = await compute_fn()
        await self.set(key, value)
        return value, False`,
            },
          ],
        },
        {
          title: "Mount cached /v1/ask route setting X-Cache: HIT|MISS",
          instruction:
            "Append `mount_cached_ask` to `src/pulseapi/cache.py` wiring `LLMCache` into `/v1/ask` and setting the `X-Cache` response header to `HIT` or `MISS`.",
          why: "Exposing `X-Cache: HIT|MISS` lets clients, load tests, and monitoring dashboards observe cache hit ratios directly.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/cache.py (append mount_cached_ask)",
              source: `from fastapi import FastAPI, Response
from pydantic import BaseModel


class CachedAskRequest(BaseModel):
    query: str
    system_prompt: str = "You are a helpful AI assistant."
    model: str = "gpt-4.1-mini"


class CachedAskResponse(BaseModel):
    answer: str
    model: str
    cached: bool


def mount_cached_ask(
    app: FastAPI,
    cache: LLMCache,
    ask_fn: Callable[[str, str, str], Awaitable[str]],
) -> None:
    @app.post("/v1/ask", response_model=CachedAskResponse)
    async def ask_cached(req: CachedAskRequest, response: Response) -> CachedAskResponse:
        answer, hit = await cache.get_or_compute(
            model=req.model,
            system_prompt=req.system_prompt,
            query=req.query,
            compute_fn=lambda: ask_fn(req.query, req.system_prompt, req.model),
        )
        response.headers["X-Cache"] = "HIT" if hit else "MISS"
        return CachedAskResponse(answer=answer, model=req.model, cached=hit)`,
            },
          ],
        },
        {
          title: "Verify cache key isolation across models and prompts",
          instruction:
            "Check `make_cache_key` hashes `model`, `system_prompt`, and `normalize_query(query)` together so changing any single dimension triggers a clean `MISS`.",
          why: "Sharing cache keys across different system prompts would return wrong-persona answers to callers.",
        },
      ],
      test: [
        {
          title: "Test Redis cache-aside HIT/MISS, key isolation, and TTL",
          instruction:
            "Create `tests/test_cache.py` using `fakeredis.aioredis.FakeRedis` to verify `X-Cache: MISS` -> `HIT`, model/prompt key separation, and Redis `EX` TTL assignment.",
          why: "`fakeredis` executes real Redis `GET`/`SET EX`/`TTL` semantics in memory with zero external dependencies.",
          code: [
            {
              lang: "python",
              file: "tests/test_cache.py",
              source: `import asyncio

import fakeredis.aioredis
from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.cache import LLMCache, make_cache_key, mount_cached_ask


def test_cache_aside_returns_miss_then_hit_for_normalized_query() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    cache = LLMCache(redis, ttl_seconds=120)
    calls = 0

    async def fake_llm(q: str, sys_p: str, model: str) -> str:
        nonlocal calls
        calls += 1
        return f"ans:{q}"

    app = FastAPI()
    mount_cached_ask(app, cache, fake_llm)
    client = TestClient(app)

    r1 = client.post("/v1/ask", json={"query": "What is Redis?"})
    assert r1.status_code == 200
    assert r1.headers["X-Cache"] == "MISS"
    assert r1.json()["cached"] is False
    assert calls == 1

    r2 = client.post("/v1/ask", json={"query": "  what is   redis?  "})
    assert r2.status_code == 200
    assert r2.headers["X-Cache"] == "HIT"
    assert r2.json()["cached"] is True
    assert calls == 1


def test_different_model_or_system_prompt_misses() -> None:
    k1 = make_cache_key("gpt-4.1-mini", "Be brief.", "Hello")
    k2 = make_cache_key("gpt-4.1", "Be brief.", "Hello")
    k3 = make_cache_key("gpt-4.1-mini", "Be detailed.", "Hello")
    assert len({k1, k2, k3}) == 3


def test_cache_sets_positive_ttl() -> None:
    async def run() -> int:
        redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
        cache = LLMCache(redis, ttl_seconds=90)
        key = make_cache_key("gpt-4.1-mini", "sys", "ping")
        await cache.set(key, "pong")
        return await redis.ttl(key)

    ttl = asyncio.run(run())
    assert 0 < ttl <= 90`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`3 passed`",
        },
      ],
      commit: "feat(backend-11): Redis cache-aside layer with TTL for LLM responses",
    },
    12: {
      goal: "Build a Redis-backed producer/consumer message queue supporting enqueue, consume, automatic retries, and dead-letter queue routing after max delivery attempts.",
      steps: [
        {
          title: "Define QueueMessage and RedisMessageBroker",
          instruction:
            "Create `src/pulseapi/broker.py` with `QueueMessage` and `RedisMessageBroker` (`enqueue`, `consume_one`, `dlq_items`, `queue_depth`).",
          why: "Decoupling webhook ingestion or embedding events from HTTP handlers absorbs traffic spikes without timing out client requests.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/broker.py",
              source: `import uuid
from collections.abc import Awaitable, Callable
from typing import Any

from pydantic import BaseModel, Field


class QueueMessage(BaseModel):
    message_id: str = Field(default_factory=lambda: uuid.uuid4().hex[:12])
    event_type: str
    payload: dict[str, Any]
    attempts: int = 0
    max_attempts: int = 3
    last_error: str | None = None


class RedisMessageBroker:
    """Async Redis producer/consumer queue with bounded retries and dead-letter queue."""

    def __init__(
        self,
        redis_client: Any,
        queue_key: str = "pulse:queue:events",
        dlq_key: str = "pulse:queue:dlq",
    ) -> None:
        self.redis = redis_client
        self.queue_key = queue_key
        self.dlq_key = dlq_key

    async def enqueue(
        self,
        event_type: str,
        payload: dict[str, Any],
        max_attempts: int = 3,
    ) -> QueueMessage:
        msg = QueueMessage(event_type=event_type, payload=payload, max_attempts=max_attempts)
        await self.redis.rpush(self.queue_key, msg.model_dump_json())
        return msg

    async def queue_depth(self) -> int:
        return int(await self.redis.llen(self.queue_key))

    async def dlq_items(self) -> list[QueueMessage]:
        raw_items = await self.redis.lrange(self.dlq_key, 0, -1)
        return [QueueMessage.model_validate_json(item) for item in raw_items]`,
            },
          ],
        },
        {
          title: "Add consumer retry and DLQ routing logic",
          instruction:
            "Append `consume_one` to `RedisMessageBroker` in `src/pulseapi/broker.py` returning `'acked'`, `'retried'`, `'dlq'`, or `None` when empty.",
          why: "A dead-letter queue isolates poison-pill payloads after `max_attempts` so a single broken event never stalls healthy messages behind it.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/broker.py (append consume_one on RedisMessageBroker)",
              source: `    async def consume_one(
        self,
        handler: Callable[[QueueMessage], Awaitable[None]],
    ) -> str | None:
        raw = await self.redis.lpop(self.queue_key)
        if raw is None:
            return None
        msg = QueueMessage.model_validate_json(raw)
        msg.attempts += 1
        try:
            await handler(msg)
            return "acked"
        except Exception as exc:
            msg.last_error = str(exc)
            if msg.attempts < msg.max_attempts:
                await self.redis.rpush(self.queue_key, msg.model_dump_json())
                return "retried"
            await self.redis.rpush(self.dlq_key, msg.model_dump_json())
            return "dlq"`,
            },
          ],
        },
        {
          title: "Verify poison-pill isolation guarantees",
          instruction:
            "Confirm `consume_one` pops via `LPOP` and pushes retries to the tail (`RPUSH`) before moving exhausted messages to `dlq_key`.",
          why: "Re-queueing to the tail lets other queued items process ahead of a failing message.",
        },
      ],
      test: [
        {
          title: "Test queue ack, transient retry, and dead-letter queue routing",
          instruction:
            "Create `tests/test_broker.py` testing successful delivery, retry-then-ack on transient failure, and DLQ move after exhausting `max_attempts`.",
          why: "Verifying all three delivery outcomes offline guarantees reliable event buffering.",
          code: [
            {
              lang: "python",
              file: "tests/test_broker.py",
              source: `import asyncio

import fakeredis.aioredis

from pulseapi.broker import QueueMessage, RedisMessageBroker


def test_enqueue_and_consume_acks_message() -> None:
    async def run() -> tuple[str | None, int, list[QueueMessage]]:
        redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
        broker = RedisMessageBroker(redis)
        handled: list[str] = []

        await broker.enqueue("doc.ingested", {"doc_id": "d-1"})

        async def ok_handler(msg: QueueMessage) -> None:
            handled.append(msg.payload["doc_id"])

        outcome = await broker.consume_one(ok_handler)
        return outcome, await broker.queue_depth(), await broker.dlq_items()

    outcome, depth, dlq = asyncio.run(run())
    assert outcome == "acked"
    assert depth == 0
    assert dlq == []


def test_transient_failure_retries_and_succeeds() -> None:
    async def run() -> list[str | None]:
        redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
        broker = RedisMessageBroker(redis)
        await broker.enqueue("doc.embed", {"doc_id": "d-2"}, max_attempts=3)

        attempts = 0

        async def flaky_handler(_: QueueMessage) -> None:
            nonlocal attempts
            attempts += 1
            if attempts == 1:
                raise RuntimeError("temporary network glitch")

        first = await broker.consume_one(flaky_handler)
        second = await broker.consume_one(flaky_handler)
        return [first, second]

    assert asyncio.run(run()) == ["retried", "acked"]


def test_exhausted_attempts_route_to_dlq() -> None:
    async def run() -> tuple[list[str | None], list[QueueMessage]]:
        redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
        broker = RedisMessageBroker(redis)
        await broker.enqueue("doc.parse", {"doc_id": "bad"}, max_attempts=2)

        async def always_fail(_: QueueMessage) -> None:
            raise ValueError("corrupt PDF header")

        outcomes = [
            await broker.consume_one(always_fail),
            await broker.consume_one(always_fail),
        ]
        return outcomes, await broker.dlq_items()

    outcomes, dlq = asyncio.run(run())
    assert outcomes == ["retried", "dlq"]
    assert len(dlq) == 1
    assert dlq[0].attempts == 2
    assert dlq[0].last_error == "corrupt PDF header"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`6 passed`",
        },
      ],
      commit: "feat(backend-12): Redis message queue with retries and dead-letter queue",
    },
    13: {
      goal: "Add an async background document-summarization job worker tracking queued -> running -> completed | failed states in Redis behind POST /v1/jobs and GET /v1/jobs/{id}.",
      steps: [
        {
          title: "Implement JobStatus, JobRecord, and JobManager",
          instruction:
            "Create `src/pulseapi/jobs.py` with `JobStatus`, `JobRecord`, and `JobManager` (`submit`, `get`, `process_next`) storing job state in Redis.",
          why: "Long LLM summarization tasks should return `202 Accepted` immediately with a job ID rather than holding open HTTP connections until gateway timeouts fire.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/jobs.py",
              source: `import uuid
from collections.abc import Awaitable, Callable
from datetime import datetime, timezone
from enum import Enum
from typing import Any

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel


class JobStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class JobRecord(BaseModel):
    job_id: str
    document: str
    status: JobStatus
    summary: str | None = None
    error: str | None = None
    created_at: str
    updated_at: str


class JobManager:
    """Async background worker manager persisting document-summarization jobs in Redis."""

    def __init__(
        self,
        redis_client: Any,
        summarize_fn: Callable[[str], Awaitable[str]],
        pending_key: str = "pulse:jobs:pending",
    ) -> None:
        self.redis = redis_client
        self.summarize_fn = summarize_fn
        self.pending_key = pending_key

    @staticmethod
    def _job_key(job_id: str) -> str:
        return f"pulse:job:{job_id}"

    @staticmethod
    def _now() -> str:
        return datetime.now(timezone.utc).isoformat()

    async def _save(self, job: JobRecord) -> None:
        await self.redis.set(self._job_key(job.job_id), job.model_dump_json())

    async def submit(self, document: str) -> JobRecord:
        now = self._now()
        job = JobRecord(
            job_id=uuid.uuid4().hex[:12],
            document=document,
            status=JobStatus.QUEUED,
            created_at=now,
            updated_at=now,
        )
        await self._save(job)
        await self.redis.rpush(self.pending_key, job.job_id)
        return job

    async def get(self, job_id: str) -> JobRecord | None:
        raw = await self.redis.get(self._job_key(job_id))
        if raw is None:
            return None
        return JobRecord.model_validate_json(raw)

    async def process_next(self) -> JobRecord | None:
        job_id = await self.redis.lpop(self.pending_key)
        if job_id is None:
            return None
        if isinstance(job_id, bytes):
            job_id = job_id.decode("utf-8")
        job = await self.get(job_id)
        if job is None:
            return None

        job.status = JobStatus.RUNNING
        job.updated_at = self._now()
        await self._save(job)

        try:
            job.summary = await self.summarize_fn(job.document)
            job.status = JobStatus.COMPLETED
        except Exception as exc:
            job.error = str(exc)
            job.status = JobStatus.FAILED
        job.updated_at = self._now()
        await self._save(job)
        return job`,
            },
          ],
        },
        {
          title: "Expose POST /v1/jobs and GET /v1/jobs/{job_id}",
          instruction:
            "Append `JobCreateRequest` and `create_jobs_router` to `src/pulseapi/jobs.py` returning `202` on job submission and `404` for unknown job IDs.",
          why: "Standard `202 Accepted` + polling status endpoints decouple request admission from worker concurrency.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/jobs.py (append router)",
              source: `class JobCreateRequest(BaseModel):
    document: str


def create_jobs_router(manager: JobManager) -> APIRouter:
    router = APIRouter(prefix="/v1/jobs")

    @router.post("", response_model=JobRecord, status_code=202)
    async def submit_job(req: JobCreateRequest) -> JobRecord:
        return await manager.submit(req.document)

    @router.get("/{job_id}", response_model=JobRecord)
    async def get_job(job_id: str) -> JobRecord:
        job = await manager.get(job_id)
        if job is None:
            raise HTTPException(status_code=404, detail="Job not found")
        return job

    return router`,
            },
          ],
        },
        {
          title: "Verify state persistence before and after execution",
          instruction:
            "Check `process_next` saves `JobStatus.RUNNING` to Redis before awaiting `summarize_fn` so polling clients observe in-progress execution.",
          why: "Persisting intermediate `running` state lets workers detect stuck jobs and surfaces accurate progress in dashboards.",
        },
      ],
      test: [
        {
          title: "Test background job submission, worker transition, and 404 handling",
          instruction:
            "Create `tests/test_jobs.py` using `TestClient` and `fakeredis` to verify `202` submission, `queued -> completed` and `failed` transitions, and `404` on unknown IDs.",
          why: "Testing via `TestClient` verifies both HTTP status codes and Redis state persistence end to end.",
          code: [
            {
              lang: "python",
              file: "tests/test_jobs.py",
              source: `import asyncio

import fakeredis.aioredis
from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.jobs import JobManager, create_jobs_router


def test_submit_and_process_job_lifecycle() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)

    async def summarize(doc: str) -> str:
        return f"Summary({len(doc)} chars)"

    manager = JobManager(redis, summarize_fn=summarize)
    app = FastAPI()
    app.include_router(create_jobs_router(manager))
    client = TestClient(app)

    res = client.post("/v1/jobs", json={"document": "Long enterprise contract text."})
    assert res.status_code == 202
    job_id = res.json()["job_id"]
    assert res.json()["status"] == "queued"

    done = asyncio.run(manager.process_next())
    assert done is not None
    assert done.status == "completed"

    poll = client.get(f"/v1/jobs/{job_id}")
    assert poll.status_code == 200
    assert poll.json()["status"] == "completed"
    assert poll.json()["summary"] == "Summary(30 chars)"


def test_failed_worker_records_error_status() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)

    async def broken(_: str) -> str:
        raise RuntimeError("LLM timeout")

    manager = JobManager(redis, summarize_fn=broken)
    app = FastAPI()
    app.include_router(create_jobs_router(manager))
    client = TestClient(app)

    job_id = client.post("/v1/jobs", json={"document": "doc"}).json()["job_id"]
    asyncio.run(manager.process_next())

    poll = client.get(f"/v1/jobs/{job_id}")
    assert poll.status_code == 200
    assert poll.json()["status"] == "failed"
    assert poll.json()["error"] == "LLM timeout"


def test_unknown_job_returns_404() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    manager = JobManager(redis, summarize_fn=lambda d: asyncio.sleep(0, result=d))
    app = FastAPI()
    app.include_router(create_jobs_router(manager))
    assert TestClient(app).get("/v1/jobs/does-not-exist").status_code == 404`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`9 passed`",
        },
      ],
      commit: "feat(backend-13): background job worker and job status endpoints",
    },
    14: {
      goal: "Enforce per-user request quotas with a Redis sliding-window rate limiter returning HTTP 429, Retry-After, and X-RateLimit-Remaining headers.",
      steps: [
        {
          title: "Implement Redis SlidingWindowRateLimiter",
          instruction:
            "Create `src/pulseapi/rate_limit.py` with `RateLimitResult` and `SlidingWindowRateLimiter` using a Redis sorted set (`ZREMRANGEBYSCORE`, `ZCARD`, `ZADD`) to enforce sliding windows.",
          why: "Fixed-minute counters allow 2x bursts across minute boundaries; sorted-set sliding windows enforce smooth per-user quotas over any rolling interval.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/rate_limit.py",
              source: `import math
import time
import uuid
from collections.abc import Callable
from typing import Any

from fastapi import Depends, Header, HTTPException, Request, Response
from pydantic import BaseModel


class RateLimitResult(BaseModel):
    allowed: bool
    limit: int
    remaining: int
    retry_after: int


class SlidingWindowRateLimiter:
    """Per-user Redis sorted-set sliding-window rate limiter."""

    def __init__(
        self,
        redis_client: Any,
        limit: int = 10,
        window_seconds: int = 60,
        clock: Callable[[], float] = time.time,
    ) -> None:
        self.redis = redis_client
        self.limit = limit
        self.window_seconds = window_seconds
        self.clock = clock

    async def check(self, user_id: str) -> RateLimitResult:
        now = self.clock()
        window_start = now - self.window_seconds
        key = f"pulse:rl:{user_id}"

        await self.redis.zremrangebyscore(key, "-inf", window_start)
        current_count = int(await self.redis.zcard(key))

        if current_count >= self.limit:
            oldest = await self.redis.zrange(key, 0, 0, withscores=True)
            oldest_ts = float(oldest[0][1]) if oldest else now
            retry_after = max(1, math.ceil((oldest_ts + self.window_seconds) - now))
            return RateLimitResult(
                allowed=False,
                limit=self.limit,
                remaining=0,
                retry_after=retry_after,
            )

        member = f"{now:.6f}:{uuid.uuid4().hex[:8]}"
        await self.redis.zadd(key, {member: now})
        await self.redis.expire(key, self.window_seconds + 1)
        remaining = max(0, self.limit - (current_count + 1))
        return RateLimitResult(
            allowed=True,
            limit=self.limit,
            remaining=remaining,
            retry_after=0,
        )`,
            },
          ],
        },
        {
          title: "Create FastAPI rate-limiter dependency with 429 and headers",
          instruction:
            "Append `make_rate_limit_dependency` to `src/pulseapi/rate_limit.py` attaching `X-RateLimit-Remaining` on allowed calls and raising HTTP `429` with `Retry-After` on overflow.",
          why: "Returning standard `Retry-After` and `X-RateLimit-Remaining` headers lets SDK clients back off gracefully instead of hammering a saturated API.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/rate_limit.py (append FastAPI dependency)",
              source: `def make_rate_limit_dependency(limiter: SlidingWindowRateLimiter):  # type: ignore[no-untyped-def]
    async def rate_limit_dep(
        request: Request,
        response: Response,
        x_user_id: str = Header(default="anonymous"),
    ) -> RateLimitResult:
        _ = request
        res = await limiter.check(x_user_id)
        if not res.allowed:
            raise HTTPException(
                status_code=429,
                detail="Rate limit exceeded",
                headers={
                    "Retry-After": str(res.retry_after),
                    "X-RateLimit-Remaining": "0",
                },
            )
        response.headers["X-RateLimit-Remaining"] = str(res.remaining)
        return res

    return Depends(rate_limit_dep)`,
            },
          ],
        },
        {
          title: "Verify unique sorted-set member naming",
          instruction:
            "Inspect `SlidingWindowRateLimiter.check` ensuring each request gets a unique `member` string (`now:uuid`) so concurrent bursts at identical timestamps never overwrite each other in Redis ZSETs.",
          why: "Using raw timestamps as ZSET members would deduplicate concurrent requests and under-count bursts.",
        },
      ],
      test: [
        {
          title: "Test sliding-window quotas, 429 Retry-After headers, and window reset",
          instruction:
            "Create `tests/test_rate_limit.py` verifying `X-RateLimit-Remaining` decrements, `429` + `Retry-After` on burst overflow, per-user isolation, and window expiry.",
          why: "Testing with an injectable `clock` proves sliding-window expiration works without sleeping.",
          code: [
            {
              lang: "python",
              file: "tests/test_rate_limit.py",
              source: `import fakeredis.aioredis
from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.rate_limit import SlidingWindowRateLimiter, make_rate_limit_dependency


def _rate_limited_client(now_ref: list[float]) -> TestClient:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    limiter = SlidingWindowRateLimiter(
        redis, limit=2, window_seconds=30, clock=lambda: now_ref[0]
    )
    app = FastAPI()

    @app.get("/ping", dependencies=[make_rate_limit_dependency(limiter)])
    async def ping() -> dict[str, bool]:
        return {"ok": True}

    return TestClient(app)


def test_rate_limit_decrements_remaining_header() -> None:
    client = _rate_limited_client([1000.0])
    r1 = client.get("/ping", headers={"X-User-ID": "alice"})
    r2 = client.get("/ping", headers={"X-User-ID": "alice"})
    assert r1.status_code == 200 and r1.headers["X-RateLimit-Remaining"] == "1"
    assert r2.status_code == 200 and r2.headers["X-RateLimit-Remaining"] == "0"


def test_rate_limit_429_retry_after_and_per_user_isolation() -> None:
    client = _rate_limited_client([1000.0])
    client.get("/ping", headers={"X-User-ID": "alice"})
    client.get("/ping", headers={"X-User-ID": "alice"})

    r3 = client.get("/ping", headers={"X-User-ID": "alice"})
    assert r3.status_code == 429
    assert int(r3.headers["Retry-After"]) >= 1
    assert r3.headers["X-RateLimit-Remaining"] == "0"

    r_bob = client.get("/ping", headers={"X-User-ID": "bob"})
    assert r_bob.status_code == 200


def test_rate_limit_resets_after_window() -> None:
    now_ref = [1000.0]
    client = _rate_limited_client(now_ref)
    client.get("/ping", headers={"X-User-ID": "alice"})
    client.get("/ping", headers={"X-User-ID": "alice"})
    assert client.get("/ping", headers={"X-User-ID": "alice"}).status_code == 429

    now_ref[0] = 1031.0
    assert client.get("/ping", headers={"X-User-ID": "alice"}).status_code == 200`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`12 passed`",
        },
      ],
      commit: "feat(backend-14): Redis sliding-window rate limiter with 429 Retry-After",
    },
    15: {
      goal: "Prevent duplicate LLM billing on client retries using atomic Redis SET NX EX Idempotency-Key locks (409 on in-flight) and cached response replay.",
      steps: [
        {
          title: "Implement IdempotencyStore with atomic SET NX EX locks",
          instruction:
            "Create `src/pulseapi/idempotency.py` with `StoredResponse` and `IdempotencyStore` (`acquire_or_replay`, `save_result`, `release_lock`).",
          why: "Without an atomic `SET NX EX` lock, two simultaneous retries can both miss the cache, call the LLM twice, and double-charge the customer.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/idempotency.py",
              source: `import hashlib
import json
from collections.abc import Awaitable, Callable
from typing import Any, Literal

from fastapi import FastAPI, Header, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class StoredResponse(BaseModel):
    status_code: int
    body: dict[str, Any]
    request_hash: str


def hash_request_payload(payload: dict[str, Any]) -> str:
    canonical = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return hashlib.sha256(canonical).hexdigest()


class IdempotencyStore:
    """Atomic Redis SET NX EX idempotency deduplication and response replay store."""

    def __init__(
        self,
        redis_client: Any,
        ttl_seconds: int = 3600,
        lock_ttl_seconds: int = 60,
    ) -> None:
        self.redis = redis_client
        self.ttl_seconds = ttl_seconds
        self.lock_ttl_seconds = lock_ttl_seconds

    @staticmethod
    def _done_key(key: str) -> str:
        return f"pulse:idem:done:{key}"

    @staticmethod
    def _lock_key(key: str) -> str:
        return f"pulse:idem:lock:{key}"

    async def acquire_or_replay(
        self,
        key: str,
        request_hash: str,
    ) -> tuple[Literal["acquired", "in_flight", "replay", "mismatch"], StoredResponse | None]:
        raw_done = await self.redis.get(self._done_key(key))
        if raw_done is not None:
            stored = StoredResponse.model_validate_json(raw_done)
            if stored.request_hash != request_hash:
                return "mismatch", stored
            return "replay", stored

        locked = await self.redis.set(
            self._lock_key(key),
            "1",
            nx=True,
            ex=self.lock_ttl_seconds,
        )
        if not locked:
            return "in_flight", None
        return "acquired", None

    async def save_result(
        self,
        key: str,
        status_code: int,
        body: dict[str, Any],
        request_hash: str,
    ) -> None:
        record = StoredResponse(status_code=status_code, body=body, request_hash=request_hash)
        await self.redis.set(self._done_key(key), record.model_dump_json(), ex=self.ttl_seconds)
        await self.redis.delete(self._lock_key(key))

    async def release_lock(self, key: str) -> None:
        await self.redis.delete(self._lock_key(key))`,
            },
          ],
        },
        {
          title: "Mount idempotent POST /v1/ask handler",
          instruction:
            "Append `mount_idempotent_ask` to `src/pulseapi/idempotency.py` returning `409 Conflict` when a key is in-flight, `422` on payload mismatch, and replaying completed responses with `X-Idempotent-Replay: true`.",
          why: "Replaying identical `(status, body)` responses guarantees safe retries while releasing the lock on unexpected errors lets failed requests be retried.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/idempotency.py (append mount_idempotent_ask)",
              source: `class IdempotentAskRequest(BaseModel):
    query: str
    model: str = "gpt-4.1-mini"


def mount_idempotent_ask(
    app: FastAPI,
    store: IdempotencyStore,
    ask_fn: Callable[[str, str], Awaitable[str]],
) -> None:
    @app.post("/v1/ask")
    async def ask_idempotent(
        req: IdempotentAskRequest,
        idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    ) -> JSONResponse:
        if not idempotency_key:
            ans = await ask_fn(req.query, req.model)
            return JSONResponse(status_code=200, content={"answer": ans, "model": req.model})

        req_hash = hash_request_payload(req.model_dump())
        state, stored = await store.acquire_or_replay(idempotency_key, req_hash)
        if state == "in_flight":
            raise HTTPException(status_code=409, detail="Request with this Idempotency-Key is in flight.")
        if state == "mismatch":
            raise HTTPException(status_code=422, detail="Idempotency-Key reused with different payload.")
        if state == "replay" and stored is not None:
            return JSONResponse(
                status_code=stored.status_code,
                content=stored.body,
                headers={"X-Idempotent-Replay": "true"},
            )

        try:
            ans = await ask_fn(req.query, req.model)
            body = {"answer": ans, "model": req.model}
            await store.save_result(idempotency_key, 200, body, req_hash)
            return JSONResponse(
                status_code=200,
                content=body,
                headers={"X-Idempotent-Replay": "false"},
            )
        except Exception:
            await store.release_lock(idempotency_key)
            raise`,
            },
          ],
        },
        {
          title: "Verify lock cleanup on upstream exceptions",
          instruction:
            "Check `mount_idempotent_ask` calls `store.release_lock(idempotency_key)` inside `except Exception` before re-raising.",
          why: "If an upstream call fails transiently, leaving the `SET NX` lock stuck for 60 seconds would block legitimate client retries.",
        },
      ],
      test: [
        {
          title: "Test Idempotency-Key replay, 409 in-flight lock, and payload mismatch",
          instruction:
            "Create `tests/test_idempotency.py` verifying retries invoke the LLM once, active locks return `409`, and mismatched payloads return `422`.",
          why: "Testing all three state transitions confirms zero double-billing under retry storms.",
          code: [
            {
              lang: "python",
              file: "tests/test_idempotency.py",
              source: `import asyncio

import fakeredis.aioredis
from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.idempotency import IdempotencyStore, mount_idempotent_ask


def test_idempotency_replays_without_reinvoking_llm() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    store = IdempotencyStore(redis)
    calls = 0

    async def fake_ask(query: str, model: str) -> str:
        nonlocal calls
        calls += 1
        return f"reply:{query}"

    app = FastAPI()
    mount_idempotent_ask(app, store, fake_ask)
    client = TestClient(app)

    headers = {"Idempotency-Key": "idem-001"}
    r1 = client.post("/v1/ask", json={"query": "Summarize"}, headers=headers)
    assert r1.status_code == 200
    assert r1.headers["X-Idempotent-Replay"] == "false"

    r2 = client.post("/v1/ask", json={"query": "Summarize"}, headers=headers)
    assert r2.status_code == 200
    assert r2.headers["X-Idempotent-Replay"] == "true"
    assert r2.json() == r1.json()
    assert calls == 1


def test_payload_mismatch_on_reused_key_returns_422() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    store = IdempotencyStore(redis)

    async def fake_ask(query: str, model: str) -> str:
        return f"reply:{query}"

    app = FastAPI()
    mount_idempotent_ask(app, store, fake_ask)
    client = TestClient(app)

    headers = {"Idempotency-Key": "idem-002"}
    assert client.post("/v1/ask", json={"query": "Summarize"}, headers=headers).status_code == 200
    r_diff = client.post("/v1/ask", json={"query": "Different"}, headers=headers)
    assert r_diff.status_code == 422


def test_inflight_lock_returns_409_conflict() -> None:
    redis = fakeredis.aioredis.FakeRedis(decode_responses=True)
    store = IdempotencyStore(redis)
    asyncio.run(redis.set("pulse:idem:lock:busy-key", "1", nx=True, ex=60))

    async def never_called(q: str, m: str) -> str:
        raise AssertionError("Should not execute while locked")

    app = FastAPI()
    mount_idempotent_ask(app, store, never_called)
    resp = TestClient(app).post(
        "/v1/ask",
        json={"query": "Hello"},
        headers={"Idempotency-Key": "busy-key"},
    )
    assert resp.status_code == 409`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`15 passed`",
        },
      ],
      commit: "feat(backend-15): atomic Idempotency-Key deduplication and response replay",
    },
    16: {
      goal: "Wrap upstream calls in an async call_with_backoff helper using exponential backoff with full jitter on 429/502/503/timeouts while failing fast on 400/401/422.",
      steps: [
        {
          title: "Define UpstreamError and full_jitter_delay",
          instruction:
            "Create `src/pulseapi/retry.py` with `UpstreamError`, `TRANSIENT_STATUS_CODES`, `NON_RETRYABLE_STATUS_CODES`, and `full_jitter_delay` computing `rng.uniform(0, min(cap, base * 2 ** attempt))`.",
          why: "Adding full jitter desynchronizes retrying clients after an upstream outage, preventing synchronized thundering-herd spikes.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/retry.py",
              source: `import asyncio
import random
from collections.abc import Awaitable, Callable
from typing import TypeVar

T = TypeVar("T")

TRANSIENT_STATUS_CODES = frozenset({429, 502, 503, 504})
NON_RETRYABLE_STATUS_CODES = frozenset({400, 401, 403, 404, 422})


class UpstreamError(Exception):
    """Represents an HTTP error from an upstream AI provider."""

    def __init__(self, status_code: int, message: str = "") -> None:
        super().__init__(message or f"Upstream HTTP {status_code}")
        self.status_code = status_code


def full_jitter_delay(
    attempt: int,
    base: float = 0.5,
    cap: float = 10.0,
    rng: random.Random | None = None,
) -> float:
    generator = rng or random
    ceiling = min(cap, base * (2 ** attempt))
    return float(generator.uniform(0.0, ceiling))`,
            },
          ],
        },
        {
          title: "Implement async call_with_backoff",
          instruction:
            "Append `is_retryable` and `call_with_backoff` to `src/pulseapi/retry.py` retrying transient errors and timeouts while immediately raising non-retryable `400`/`401`/`422` errors.",
          why: "Retrying a `400 Bad Request` or `401 Unauthorized` wastes latency and quota because invalid payloads or credentials will fail identically on every retry.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/retry.py (append call_with_backoff)",
              source: `def is_retryable(exc: Exception) -> bool:
    if isinstance(exc, (TimeoutError, asyncio.TimeoutError)):
        return True
    status = getattr(exc, "status_code", None)
    if status in NON_RETRYABLE_STATUS_CODES:
        return False
    return status in TRANSIENT_STATUS_CODES


async def call_with_backoff(
    fn: Callable[[], Awaitable[T]],
    *,
    max_attempts: int = 4,
    base: float = 0.5,
    cap: float = 10.0,
    sleep_fn: Callable[[float], Awaitable[None]] = asyncio.sleep,
    rng: random.Random | None = None,
) -> T:
    """Execute async fn with exponential backoff + full jitter on transient failures."""
    if max_attempts < 1:
        raise ValueError("max_attempts must be >= 1")

    for attempt in range(max_attempts):
        try:
            return await fn()
        except Exception as exc:
            if attempt == max_attempts - 1 or not is_retryable(exc):
                raise
            delay = full_jitter_delay(attempt, base=base, cap=cap, rng=rng)
            await sleep_fn(delay)

    raise AssertionError("Unreachable")`,
            },
          ],
        },
        {
          title: "Confirm injectable sleep_fn and rng for deterministic tests",
          instruction:
            "Verify `call_with_backoff` accepts custom `sleep_fn` and seeded `random.Random` arguments.",
          why: "Injecting `sleep_fn` and `rng` lets tests verify exact backoff bounds in microseconds with zero real waiting.",
        },
      ],
      test: [
        {
          title: "Test transient retries, full-jitter bounds, and fail-fast 400/401/422",
          instruction:
            "Create `tests/test_retry.py` testing `429`/`503`/timeout recovery, zero retries on `400`/`401`/`422`, and final re-raise when `max_attempts` is exhausted.",
          why: "Deterministic tests prove both transient resilience and fast failure on client errors.",
          code: [
            {
              lang: "python",
              file: "tests/test_retry.py",
              source: `import asyncio
import random

import pytest

from pulseapi.retry import UpstreamError, call_with_backoff


def test_transient_failures_retry_with_bounded_full_jitter() -> None:
    attempts = 0
    delays: list[float] = []

    async def flaky() -> str:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            raise UpstreamError(429, "rate limited")
        if attempts == 2:
            raise TimeoutError("upstream timed out")
        if attempts == 3:
            raise UpstreamError(503, "service unavailable")
        return "recovered"

    async def fake_sleep(seconds: float) -> None:
        delays.append(seconds)

    out = asyncio.run(
        call_with_backoff(
            flaky,
            max_attempts=5,
            base=0.5,
            cap=4.0,
            sleep_fn=fake_sleep,
            rng=random.Random(42),
        )
    )
    assert out == "recovered"
    assert attempts == 4
    assert len(delays) == 3
    assert 0.0 <= delays[0] <= 0.5
    assert 0.0 <= delays[1] <= 1.0
    assert 0.0 <= delays[2] <= 2.0


def test_non_retryable_status_raises_immediately() -> None:
    for code in (400, 401, 422):
        attempts = 0
        delays: list[float] = []

        async def bad_client() -> str:
            nonlocal attempts
            attempts += 1
            raise UpstreamError(code, "client error")

        async def fake_sleep(seconds: float) -> None:
            delays.append(seconds)

        with pytest.raises(UpstreamError):
            asyncio.run(call_with_backoff(bad_client, max_attempts=4, sleep_fn=fake_sleep))

        assert attempts == 1
        assert delays == []


def test_exhausted_attempts_raise_final_error() -> None:
    async def always_502() -> str:
        raise UpstreamError(502, "bad gateway")

    async def no_sleep(_: float) -> None:
        return None

    with pytest.raises(UpstreamError) as exc_info:
        asyncio.run(call_with_backoff(always_502, max_attempts=3, sleep_fn=no_sleep))
    assert exc_info.value.status_code == 502`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`18 passed`",
        },
      ],
      commit: "feat(backend-16): exponential backoff with full jitter for transient failures",
    },
    17: {
      goal: "Validate content-type (application/pdf, image/png) and byte-size limits before issuing short-lived S3 presigned PUT URLs with tenant-scoped object keys.",
      steps: [
        {
          title: "Create PresignRequest, S3Signer protocol, and build_object_key",
          instruction:
            "Create `src/pulseapi/uploads.py` with `ALLOWED_CONTENT_TYPES`, `MAX_UPLOAD_BYTES`, `PresignRequest`, `PresignResponse`, `S3Signer`, `Boto3S3Signer`, `StubS3Signer`, and `build_object_key`.",
          why: "Uploading large PDFs or images directly to S3 via short-lived presigned `PUT` URLs keeps heavy binary payloads off your FastAPI workers.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/uploads.py",
              source: `import re
import uuid
from typing import Protocol

import boto3
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

ALLOWED_CONTENT_TYPES: dict[str, str] = {
    "application/pdf": ".pdf",
    "image/png": ".png",
}
MAX_UPLOAD_BYTES = 25 * 1024 * 1024  # 25 MiB
SAFE_USER_RE = re.compile(r"[^a-zA-Z0-9_-]")


class PresignRequest(BaseModel):
    filename: str
    content_type: str
    size_bytes: int


class PresignResponse(BaseModel):
    upload_url: str
    object_key: str
    expires_in: int
    headers: dict[str, str]


class S3Signer(Protocol):
    def presign_put(
        self,
        bucket: str,
        object_key: str,
        content_type: str,
        expires_in: int,
    ) -> str: ...


class Boto3S3Signer:
    """Production S3 signer using boto3 generate_presigned_url."""

    def __init__(self, region_name: str = "us-east-1") -> None:
        self._client = boto3.client("s3", region_name=region_name)

    def presign_put(
        self,
        bucket: str,
        object_key: str,
        content_type: str,
        expires_in: int,
    ) -> str:
        return self._client.generate_presigned_url(
            ClientMethod="put_object",
            Params={
                "Bucket": bucket,
                "Key": object_key,
                "ContentType": content_type,
            },
            ExpiresIn=expires_in,
        )


class StubS3Signer:
    """Offline S3 signer for unit and TestClient tests."""

    def presign_put(
        self,
        bucket: str,
        object_key: str,
        content_type: str,
        expires_in: int,
    ) -> str:
        return (
            f"https://{bucket}.s3.amazonaws.com/{object_key}"
            f"?X-Amz-Expires={expires_in}&Content-Type={content_type}"
        )


def build_object_key(user_id: str, content_type: str) -> str:
    safe_user = SAFE_USER_RE.sub("_", user_id).strip("_") or "anon"
    ext = ALLOWED_CONTENT_TYPES[content_type]
    return f"tenants/{safe_user}/{uuid.uuid4().hex}{ext}"`,
            },
          ],
        },
        {
          title: "Expose POST /v1/uploads/presign with validation",
          instruction:
            "Append `create_uploads_router` to `src/pulseapi/uploads.py` validating `content_type` and `size_bytes` before calling `signer.presign_put`.",
          why: "Generating server-controlled `tenants/{user}/{uuid}.pdf` object keys prevents path traversal and cross-tenant overwrites regardless of client-supplied `filename`.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/uploads.py (append router)",
              source: `def create_uploads_router(
    signer: S3Signer,
    bucket: str = "pulseapi-uploads-dev",
    max_bytes: int = MAX_UPLOAD_BYTES,
    expires_in: int = 300,
) -> APIRouter:
    router = APIRouter(prefix="/v1/uploads")

    @router.post("/presign", response_model=PresignResponse)
    async def presign_upload(
        req: PresignRequest,
        x_user_id: str = Header(default="anon"),
    ) -> PresignResponse:
        if req.content_type not in ALLOWED_CONTENT_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported content_type '{req.content_type}'. Allowed: {sorted(ALLOWED_CONTENT_TYPES)}",
            )
        if req.size_bytes <= 0 or req.size_bytes > max_bytes:
            raise HTTPException(
                status_code=400,
                detail=f"size_bytes must be between 1 and {max_bytes}.",
            )
        object_key = build_object_key(x_user_id, req.content_type)
        upload_url = signer.presign_put(
            bucket=bucket,
            object_key=object_key,
            content_type=req.content_type,
            expires_in=expires_in,
        )
        return PresignResponse(
            upload_url=upload_url,
            object_key=object_key,
            expires_in=expires_in,
            headers={"Content-Type": req.content_type},
        )

    return router`,
            },
          ],
        },
        {
          title: "Verify short expiry and path-traversal sanitization",
          instruction:
            "Check `build_object_key` strips non-alphanumeric characters from `x_user_id` and ignores untrusted path segments in `req.filename`.",
          why: "Untrusted filenames like `../../other-tenant/secret.pdf` must never determine S3 key paths.",
        },
      ],
      test: [
        {
          title: "Test presigned PUT URL generation and upload validation",
          instruction:
            "Create `tests/test_uploads.py` testing valid `application/pdf` and `image/png` presigns alongside invalid content-type and oversized file rejections.",
          why: "Offline tests with `StubS3Signer` validate security boundaries without AWS credentials.",
          code: [
            {
              lang: "python",
              file: "tests/test_uploads.py",
              source: `from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.uploads import MAX_UPLOAD_BYTES, StubS3Signer, create_uploads_router


def _client() -> TestClient:
    app = FastAPI()
    app.include_router(create_uploads_router(StubS3Signer(), bucket="pulse-bucket", expires_in=180))
    return TestClient(app)


def test_presign_valid_pdf_and_png() -> None:
    client = _client()
    r_pdf = client.post(
        "/v1/uploads/presign",
        json={"filename": "../../evil.pdf", "content_type": "application/pdf", "size_bytes": 1024},
        headers={"X-User-ID": "alice"},
    )
    assert r_pdf.status_code == 200
    body = r_pdf.json()
    assert body["object_key"].startswith("tenants/alice/")
    assert body["object_key"].endswith(".pdf")
    assert "evil" not in body["object_key"]
    assert body["expires_in"] == 180

    r_png = client.post(
        "/v1/uploads/presign",
        json={"filename": "diagram.png", "content_type": "image/png", "size_bytes": 2048},
        headers={"X-User-ID": "bob"},
    )
    assert r_png.status_code == 200
    assert r_png.json()["object_key"].endswith(".png")


def test_presign_rejects_disallowed_content_type() -> None:
    resp = _client().post(
        "/v1/uploads/presign",
        json={"filename": "payload.exe", "content_type": "application/x-msdownload", "size_bytes": 512},
    )
    assert resp.status_code == 400


def test_presign_rejects_invalid_size_bounds() -> None:
    client = _client()
    r_zero = client.post(
        "/v1/uploads/presign",
        json={"filename": "empty.pdf", "content_type": "application/pdf", "size_bytes": 0},
    )
    assert r_zero.status_code == 400

    r_big = client.post(
        "/v1/uploads/presign",
        json={
            "filename": "huge.pdf",
            "content_type": "application/pdf",
            "size_bytes": MAX_UPLOAD_BYTES + 1,
        },
    )
    assert r_big.status_code == 400`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`21 passed`",
        },
      ],
      commit: "feat(backend-17): validated S3 presigned upload URLs for large documents",
    },
    18: {
      goal: "Implement keyset cursor pagination at GET /v1/runs encoding (created_at, id) into an opaque base64url cursor so concurrent inserts cause zero duplicates or skipped rows.",
      steps: [
        {
          title: "Implement opaque base64url cursor codecs and Page schema",
          instruction:
            "Create `src/pulseapi/pagination.py` with `RunRecord`, `Page`, `encode_cursor`, and `decode_cursor` serializing `(created_at, id)` into base64url tokens.",
          why: "OFFSET pagination drifts whenever new rows arrive between page requests, duplicating already-seen items on page 2; keyset cursors anchor strictly to `(created_at, id)`.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/pagination.py",
              source: `import base64
import json
from typing import Generic, TypeVar

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

T = TypeVar("T")


class RunRecord(BaseModel):
    id: str
    created_at: str
    prompt: str
    response: str


class Page(BaseModel, Generic[T]):
    items: list[T]
    next_cursor: str | None = None
    has_more: bool


def encode_cursor(created_at: str, item_id: str) -> str:
    payload = json.dumps({"c": created_at, "i": item_id}, separators=(",", ":")).encode("utf-8")
    return base64.urlsafe_b64encode(payload).decode("ascii").rstrip("=")


def decode_cursor(cursor: str) -> tuple[str, str]:
    try:
        padded = cursor + "=" * (-len(cursor) % 4)
        raw = base64.urlsafe_b64decode(padded.encode("ascii"))
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict) or "c" not in data or "i" not in data:
            raise ValueError("Missing cursor keys")
        return str(data["c"]), str(data["i"])
    except Exception as exc:
        raise ValueError("Malformed pagination cursor") from exc`,
            },
          ],
        },
        {
          title: "Implement RunStore keyset query and GET /v1/runs",
          instruction:
            "Append `RunStore` (`add`, `list_page`) and `create_runs_router` serving `GET /v1/runs?limit=20&cursor=...` to `src/pulseapi/pagination.py`.",
          why: "Fetching `limit + 1` rows lets the server determine `has_more` accurately without running a separate `COUNT(*)` table scan.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/pagination.py (append RunStore and router)",
              source: `class RunStore:
    """Stores AI run history and serves deterministic (created_at, id) keyset pages."""

    def __init__(self, initial: list[RunRecord] | None = None) -> None:
        self._records: list[RunRecord] = list(initial or [])

    def add(self, record: RunRecord) -> None:
        self._records.append(record)

    def list_page(self, limit: int = 20, cursor: str | None = None) -> Page[RunRecord]:
        ordered = sorted(
            self._records,
            key=lambda r: (r.created_at, r.id),
            reverse=True,
        )
        if cursor is not None:
            cursor_ts, cursor_id = decode_cursor(cursor)
            ordered = [r for r in ordered if (r.created_at, r.id) < (cursor_ts, cursor_id)]

        window = ordered[: limit + 1]
        has_more = len(window) > limit
        items = window[:limit]
        next_cursor = (
            encode_cursor(items[-1].created_at, items[-1].id) if has_more and items else None
        )
        return Page[RunRecord](items=items, next_cursor=next_cursor, has_more=has_more)


def create_runs_router(store: RunStore) -> APIRouter:
    router = APIRouter(prefix="/v1")

    @router.get("/runs", response_model=Page[RunRecord])
    async def list_runs(
        limit: int = Query(default=20, ge=1, le=100),
        cursor: str | None = Query(default=None),
    ) -> Page[RunRecord]:
        try:
            return store.list_page(limit=limit, cursor=cursor)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

    return router`,
            },
          ],
        },
        {
          title: "Verify cursor stability under tie-breaking timestamps",
          instruction:
            "Review `RunStore.list_page` sorting by `(r.created_at, r.id)` descending so rows created in the exact same millisecond stay uniquely ordered.",
          why: "Adding `id` as a tie-breaker prevents skipped rows when multiple runs share an identical timestamp.",
        },
      ],
      test: [
        {
          title: "Test keyset pagination stability during concurrent inserts",
          instruction:
            "Create `tests/test_pagination.py` verifying full multi-page traversal, zero duplicates/skips when a new row is inserted mid-pagination, and `400` on invalid cursors.",
          why: "Simulating an insert between page 1 and page 2 directly proves keyset cursors solve OFFSET drift.",
          code: [
            {
              lang: "python",
              file: "tests/test_pagination.py",
              source: `from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.pagination import RunRecord, RunStore, create_runs_router


def _seed_store(count: int = 5) -> RunStore:
    store = RunStore()
    for i in range(1, count + 1):
        store.add(
            RunRecord(
                id=f"run-{i:02d}",
                created_at=f"2026-01-01T00:00:{i:02d}Z",
                prompt=f"p{i}",
                response=f"r{i}",
            )
        )
    return store


def test_keyset_pagination_walks_all_items_cleanly() -> None:
    store = _seed_store(5)
    app = FastAPI()
    app.include_router(create_runs_router(store))
    client = TestClient(app)

    collected: list[str] = []
    cursor: str | None = None
    while True:
        params = {"limit": 2}
        if cursor:
            params["cursor"] = cursor
        resp = client.get("/v1/runs", params=params)
        assert resp.status_code == 200
        page = resp.json()
        collected.extend(item["id"] for item in page["items"])
        cursor = page["next_cursor"]
        if not page["has_more"]:
            assert cursor is None
            break

    assert collected == ["run-05", "run-04", "run-03", "run-02", "run-01"]


def test_concurrent_insert_causes_zero_duplicates_or_skips() -> None:
    store = _seed_store(4)
    app = FastAPI()
    app.include_router(create_runs_router(store))
    client = TestClient(app)

    p1 = client.get("/v1/runs", params={"limit": 2}).json()
    assert [i["id"] for i in p1["items"]] == ["run-04", "run-03"]

    # Newest row arrives before client fetches page 2.
    store.add(
        RunRecord(
            id="run-99",
            created_at="2026-01-01T00:00:59Z",
            prompt="new",
            response="new",
        )
    )

    p2 = client.get("/v1/runs", params={"limit": 2, "cursor": p1["next_cursor"]}).json()
    assert [i["id"] for i in p2["items"]] == ["run-02", "run-01"]
    assert p2["has_more"] is False


def test_malformed_cursor_returns_400() -> None:
    app = FastAPI()
    app.include_router(create_runs_router(_seed_store(2)))
    resp = TestClient(app).get("/v1/runs", params={"cursor": "not-valid-base64!!!"})
    assert resp.status_code == 400`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`24 passed`",
        },
      ],
      commit: "feat(backend-18): keyset cursor pagination for conversation and job history",
    },
    19: {
      goal: "Enforce strict Pydantic v2 request validation (extra='forbid', whitespace stripping, numeric bounds, cross-field @model_validator) with normalized 422 error envelopes.",
      steps: [
        {
          title: "Define strict Pydantic v2 request and error envelope schemas",
          instruction:
            "Create `src/pulseapi/schemas.py` with `StrictAskRequest` (`ConfigDict(extra='forbid', str_strip_whitespace=True)`, bounds, and `@model_validator`), `ValidationErrorDetail`, and `ErrorEnvelope`.",
          why: "Forbidding unknown fields catches client typos immediately instead of silently ignoring parameters like `temperatur`, while cross-field `@model_validator` rules catch invalid parameter combinations before hitting the LLM.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/schemas.py",
              source: `from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field, model_validator


class StrictAskRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    prompt: str = Field(min_length=1, max_length=4000)
    system_prompt: str = Field(default="You are a helpful AI assistant.", max_length=2000)
    model: str = Field(default="gpt-4.1-mini", min_length=1, max_length=100)
    temperature: float = Field(default=0.2, ge=0.0, le=2.0)
    max_tokens: int = Field(default=512, ge=1, le=4096)
    json_mode: bool = False

    @model_validator(mode="after")
    def validate_json_mode_instruction(self) -> "StrictAskRequest":
        if self.json_mode:
            combined = f"{self.prompt} {self.system_prompt}".lower()
            if "json" not in combined:
                raise ValueError(
                    "When json_mode=True, prompt or system_prompt must explicitly mention 'json'."
                )
        return self


class ValidationErrorDetail(BaseModel):
    field: str
    message: str
    error_type: str


class ErrorEnvelope(BaseModel):
    error: str = "validation_error"
    request_id: str | None = None
    details: list[ValidationErrorDetail]`,
            },
          ],
        },
        {
          title: "Register 422 RequestValidationError envelope handler",
          instruction:
            "Append `register_validation_handler` to `src/pulseapi/schemas.py` converting FastAPI `RequestValidationError` exceptions into clean `422` `ErrorEnvelope` JSON responses.",
          why: "Normalizing validation responses into one consistent `ErrorEnvelope` gives frontend and SDK callers predictable field-level error structures.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/schemas.py (append validation handler)",
              source: `def register_validation_handler(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        details = [
            ValidationErrorDetail(
                field=".".join(str(part) for part in err.get("loc", ())),
                message=str(err.get("msg", "Invalid value")),
                error_type=str(err.get("type", "value_error")),
            )
            for err in exc.errors()
        ]
        envelope = ErrorEnvelope(
            request_id=request.headers.get("X-Request-ID"),
            details=details,
        )
        return JSONResponse(status_code=422, content=envelope.model_dump())`,
            },
          ],
        },
        {
          title: "Verify whitespace stripping precedes min_length validation",
          instruction:
            "Confirm `str_strip_whitespace=True` strips `'   '` down to `''` before `min_length=1` runs, rejecting blank prompts cleanly.",
          why: "Preventing whitespace-only prompts avoids wasted LLM calls and empty-input errors upstream.",
        },
      ],
      test: [
        {
          title: "Test strict Pydantic v2 validation and 422 error envelopes",
          instruction:
            "Create `tests/test_schemas.py` testing unknown extra fields, whitespace-only prompts, temperature bounds, `@model_validator` `json_mode` rule, and stripped valid input.",
          why: "Confirming every invalid case yields a structured `422` `ErrorEnvelope` locks down API input contracts.",
          code: [
            {
              lang: "python",
              file: "tests/test_schemas.py",
              source: `from fastapi import FastAPI
from fastapi.testclient import TestClient

from pulseapi.schemas import StrictAskRequest, register_validation_handler


def _client() -> TestClient:
    app = FastAPI()
    register_validation_handler(app)

    @app.post("/v2/ask")
    async def strict_ask(req: StrictAskRequest) -> dict[str, object]:
        return req.model_dump()

    return TestClient(app)


def test_rejects_extra_fields_and_blank_prompts_with_422_envelope() -> None:
    client = _client()
    r_extra = client.post(
        "/v2/ask",
        json={"prompt": "Hello", "unknown_param": 1},
        headers={"X-Request-ID": "req-123"},
    )
    assert r_extra.status_code == 422
    body = r_extra.json()
    assert body["error"] == "validation_error"
    assert body["request_id"] == "req-123"
    assert body["details"][0]["field"] == "body.unknown_param"

    r_blank = client.post("/v2/ask", json={"prompt": "    "})
    assert r_blank.status_code == 422


def test_temperature_range_and_model_validator_json_mode() -> None:
    client = _client()
    assert client.post("/v2/ask", json={"prompt": "Hi", "temperature": 2.5}).status_code == 422

    r_json_missing = client.post(
        "/v2/ask",
        json={"prompt": "Extract fields", "json_mode": True},
    )
    assert r_json_missing.status_code == 422
    assert "json" in r_json_missing.json()["details"][0]["message"].lower()


def test_strips_whitespace_on_valid_request() -> None:
    resp = _client().post(
        "/v2/ask",
        json={"prompt": "  Return valid json summary  ", "json_mode": True, "temperature": 0.0},
    )
    assert resp.status_code == 200
    assert resp.json()["prompt"] == "Return valid json summary"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`27 passed`",
        },
      ],
      commit: "feat(backend-19): strict Pydantic v2 request validation and 422 envelopes",
    },
    20: {
      goal: "Add structured JSON logging with contextvars X-Request-ID correlation, unhandled exception logging, and request/latency counters exposed at GET /metrics.",
      steps: [
        {
          title: "Implement JsonLogFormatter and contextvars request_id_var",
          instruction:
            "Create `src/pulseapi/observability.py` with `request_id_var`, `JsonLogFormatter`, and `MetricsRegistry` tracking request counts, error counts, and latency totals.",
          why: "Binding `X-Request-ID` to a `ContextVar` ensures every log emitted anywhere inside an async request carries the correlation ID without threading it manually through every function signature.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/observability.py",
              source: `import json
import logging
import threading
import time
import uuid
from collections import defaultdict
from contextvars import ContextVar
from datetime import datetime, timezone
from typing import Any

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

request_id_var: ContextVar[str | None] = ContextVar("request_id", default=None)


class JsonLogFormatter(logging.Formatter):
    """Formats log records as single-line JSON enriched with correlation request_id."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "request_id": request_id_var.get(),
        }
        for key in ("method", "path", "status_code", "duration_ms", "exc_type"):
            val = getattr(record, key, None)
            if val is not None:
                payload[key] = val
        if record.exc_info:
            payload["traceback"] = self.formatException(record.exc_info)
        return json.dumps(payload, separators=(",", ":"))


class MetricsRegistry:
    """Thread-safe request, error, and latency counters for GET /metrics."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self.requests_total: dict[str, int] = defaultdict(int)
        self.errors_total: dict[str, int] = defaultdict(int)
        self.duration_seconds_sum: float = 0.0
        self.duration_seconds_count: int = 0

    def record(self, method: str, path: str, status_code: int, duration_seconds: float, exc_type: str | None = None) -> None:
        with self._lock:
            self.requests_total[f"{method} {path} {status_code}"] += 1
            self.duration_seconds_sum += duration_seconds
            self.duration_seconds_count += 1
            if exc_type is not None or status_code >= 500:
                self.errors_total[f"{path}:{exc_type or status_code}"] += 1

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            avg_ms = (
                (self.duration_seconds_sum / self.duration_seconds_count) * 1000.0
                if self.duration_seconds_count
                else 0.0
            )
            return {
                "requests_total": dict(self.requests_total),
                "errors_total": dict(self.errors_total),
                "duration_seconds_sum": round(self.duration_seconds_sum, 6),
                "duration_seconds_count": self.duration_seconds_count,
                "avg_duration_ms": round(avg_ms, 3),
            }`,
            },
          ],
        },
        {
          title: "Implement ObservabilityMiddleware and GET /metrics",
          instruction:
            "Append `ObservabilityMiddleware` and `mount_observability` to `src/pulseapi/observability.py` correlating `X-Request-ID`, logging structured completion/exception events, and serving `GET /metrics`.",
          why: "Logging unhandled exceptions with traceback + `request_id` and returning a `500` JSON body gives incident responders instant root-cause visibility.",
          code: [
            {
              lang: "python",
              file: "src/pulseapi/observability.py (append middleware and mount helper)",
              source: `class ObservabilityMiddleware(BaseHTTPMiddleware):
    """Binds X-Request-ID, logs structured JSON request events, and updates MetricsRegistry."""

    def __init__(
        self,
        app,
        metrics: MetricsRegistry,
        logger: logging.Logger | None = None,
    ) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.metrics = metrics
        self.logger = logger or logging.getLogger("pulseapi.access")

    async def dispatch(self, request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        req_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        token = request_id_var.set(req_id)
        start = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception as exc:
            duration = time.perf_counter() - start
            self.metrics.record(
                request.method,
                request.url.path,
                500,
                duration,
                exc_type=type(exc).__name__,
            )
            self.logger.exception(
                "Unhandled request error",
                extra={
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": 500,
                    "duration_ms": round(duration * 1000.0, 3),
                    "exc_type": type(exc).__name__,
                },
            )
            request_id_var.reset(token)
            return JSONResponse(
                status_code=500,
                content={"error": "internal_server_error", "request_id": req_id},
                headers={"X-Request-ID": req_id},
            )

        duration = time.perf_counter() - start
        self.metrics.record(request.method, request.url.path, response.status_code, duration)
        self.logger.info(
            "Request completed",
            extra={
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": round(duration * 1000.0, 3),
            },
        )
        response.headers["X-Request-ID"] = req_id
        request_id_var.reset(token)
        return response


def mount_observability(
    app: FastAPI,
    metrics: MetricsRegistry | None = None,
    logger: logging.Logger | None = None,
) -> MetricsRegistry:
    registry = metrics or MetricsRegistry()
    app.add_middleware(ObservabilityMiddleware, metrics=registry, logger=logger)

    @app.get("/metrics")
    async def get_metrics() -> dict[str, Any]:
        return registry.snapshot()

    return registry`,
            },
          ],
        },
        {
          title: "Verify ContextVar token reset on every exit path",
          instruction:
            "Check `ObservabilityMiddleware.dispatch` calls `request_id_var.reset(token)` on both normal completion and exception paths.",
          why: "Resetting the `ContextVar` prevents a prior request's `X-Request-ID` from bleeding into unrelated background logs.",
        },
      ],
      test: [
        {
          title: "Test JSON logging correlation, /metrics counters, and error logging",
          instruction:
            "Create `tests/test_observability.py` verifying `X-Request-ID` correlation in JSON logs, `/metrics` counters, and structured `ERROR` logging on unhandled exceptions.",
          why: "Inspecting emitted JSON log lines directly proves correlation IDs and exception metadata match production logging requirements.",
          code: [
            {
              lang: "python",
              file: "tests/test_observability.py",
              source: `import io
import json
import logging

from fastapi.testclient import TestClient

from pulseapi.app import create_app
from pulseapi.observability import JsonLogFormatter, mount_observability


def _setup_logger() -> tuple[logging.Logger, io.StringIO]:
    buf = io.StringIO()
    handler = logging.StreamHandler(buf)
    handler.setFormatter(JsonLogFormatter())
    logger = logging.getLogger("pulseapi.test.obs")
    logger.handlers = [handler]
    logger.setLevel(logging.INFO)
    logger.propagate = False
    return logger, buf


def test_request_id_correlation_and_metrics() -> None:
    logger, buf = _setup_logger()

    async def fake_ask(q: str, s: str, m: str) -> str:
        logger.info("Calling upstream model")
        return f"ok:{q}"

    app = create_app(fake_ask)
    mount_observability(app, logger=logger)
    client = TestClient(app)

    r1 = client.post("/v1/ask", json={"query": "hello"}, headers={"X-Request-ID": "corr-999"})
    assert r1.status_code == 200
    assert r1.headers["X-Request-ID"] == "corr-999"

    r2 = client.get("/health")
    assert r2.status_code == 200
    assert len(r2.headers["X-Request-ID"]) > 0

    lines = [json.loads(line) for line in buf.getvalue().strip().splitlines()]
    assert all(line["request_id"] == "corr-999" for line in lines[:2])

    m = client.get("/metrics").json()
    assert m["requests_total"]["POST /v1/ask 200"] == 1
    assert m["requests_total"]["GET /health 200"] == 1
    assert m["duration_seconds_count"] == 2


def test_unhandled_exception_logs_json_error_and_increments_counter() -> None:
    logger, buf = _setup_logger()

    async def explode(q: str, s: str, m: str) -> str:
        raise RuntimeError("downstream exploded")

    app = create_app(explode)
    mount_observability(app, logger=logger)
    client = TestClient(app)

    resp = client.post("/v1/ask", json={"query": "boom"}, headers={"X-Request-ID": "err-42"})
    assert resp.status_code == 500
    assert resp.headers["X-Request-ID"] == "err-42"
    assert resp.json() == {"error": "internal_server_error", "request_id": "err-42"}

    err_log = json.loads(buf.getvalue().strip().splitlines()[-1])
    assert err_log["level"] == "ERROR"
    assert err_log["request_id"] == "err-42"
    assert err_log["exc_type"] == "RuntimeError"

    metrics = client.get("/metrics").json()
    assert metrics["errors_total"]["/v1/ask:RuntimeError"] == 1


def test_generates_unique_request_id_when_omitted() -> None:
    logger, buf = _setup_logger()
    app = create_app(lambda q, s, m: _async_echo(q))
    mount_observability(app, logger=logger)
    client = TestClient(app)

    r1 = client.get("/health")
    r2 = client.get("/health")
    assert r1.headers["X-Request-ID"] != r2.headers["X-Request-ID"]
    logs = [json.loads(line) for line in buf.getvalue().strip().splitlines()]
    assert logs[0]["request_id"] == r1.headers["X-Request-ID"]
    assert logs[1]["request_id"] == r2.headers["X-Request-ID"]


async def _async_echo(text: str) -> str:
    return text`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`30 passed`",
        },
        {
          title: "Smoke-check the live PulseAPI server and /metrics",
          instruction:
            "Start the backend with `uv run pulseapi serve` and verify `/health` and `/metrics` in a second terminal.",
          why: "Confirming Uvicorn boots and serves structured request IDs and `/metrics` validates the finished PulseAPI backend.",
          code: [
            {
              lang: "bash",
              source: `uv run pulseapi serve\n# In another terminal:\ncurl -i http://127.0.0.1:8000/health\ncurl http://127.0.0.1:8000/metrics`,
            },
          ],
          expected: "`X-Request-ID` header on `/health` and JSON telemetry counters on `/metrics`.",
        },
      ],
      commit: "feat(backend-20): structured JSON logging, request IDs, and metrics endpoint",
    },
  },
  finale: {
    summary:
      "PulseAPI is complete: a production-hardened async FastAPI backend for AI services featuring SHA-256 Redis cache-aside with TTL and X-Cache headers, Redis message queues with retries and dead-letter routing, async background summarization jobs, Redis sliding-window rate limiting with 429 Retry-After, atomic Idempotency-Key deduplication and replay, exponential backoff with full jitter, validated S3 presigned upload URLs, keyset cursor pagination immune to concurrent inserts, strict Pydantic v2 validation envelopes, and structured JSON observability with X-Request-ID correlation and /metrics.",
    checklist: [
      "Async Redis LLMCache hashing (model, system_prompt, normalized_query) with TTL and X-Cache: HIT|MISS (11)",
      "RedisMessageBroker with enqueue, consume_one, bounded retries, and dead-letter queue (12)",
      "Async JobManager processing queued -> running -> completed | failed jobs at POST/GET /v1/jobs (13)",
      "SlidingWindowRateLimiter returning HTTP 429, Retry-After, and X-RateLimit-Remaining (14)",
      "Atomic Redis SET NX EX IdempotencyStore with 409 in-flight lock and response replay (15)",
      "Async call_with_backoff using exponential backoff + full jitter on 429/502/503/timeouts (16)",
      "Validated POST /v1/uploads/presign generating tenant-scoped S3 PUT URLs (17)",
      "Keyset cursor pagination at GET /v1/runs with opaque base64url cursors (18)",
      "Strict Pydantic v2 StrictAskRequest (extra='forbid') and normalized 422 ErrorEnvelope (19)",
      "Structured JsonLogFormatter, ContextVar X-Request-ID middleware, and GET /metrics (20)",
    ],
    nextIdeas: [
      "Swap `fakeredis` in `create_app` for `redis.asyncio.from_url(settings.redis_url)` backed by a Docker Compose Redis service.",
      "Protect PulseAPI routes with ShieldAgent's `PolicyEngine`, `ModerationGate`, and `AuditLogger`.",
      "Deploy PulseAPI behind ShipRAG's least-connections Nginx proxy and Prometheus SLO alert rules.",
    ],
  },
};

export default backend;
