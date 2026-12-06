import type { AreaBuildProject } from "./types";
import { pytestConfigCode, pytestConfigInstruction } from "./shared";

/**
 * Deployment, concepts 11-20: "ShipRAG", a progressive-delivery FastAPI + Docker
 * AI service covering Ollama local backends, in-flight concurrency autoscaling & HPA,
 * least-conn SSE load balancing, deterministic canary routing, runtime feature flags,
 * content-hashed YAML prompts, pinned model snapshots, cached readiness probes,
 * Prometheus SLO metrics/alerts, and automated health-gated rollbacks.
 */
const deployment: AreaBuildProject = {
  area: "deployment",
  name: "ShipRAG",
  repo: "shiprag",
  pitch:
    "A Python FastAPI and Docker progressive-delivery AI service: switchable Ollama/OpenAI LLMProvider and Compose stack, ASGI in-flight concurrency tracking with Kubernetes HPA, least-connections Nginx SSE load balancing with X-Instance-ID headers, deterministic SHA-256 canary traffic splitting, hot-reloadable feature flags with kill-switches, content-hashed YAML prompt manifests, pinned model snapshot cutover checks, cached liveness/readiness health endpoints, Prometheus SLO metrics and alert evaluation, and an immutable release ledger with one-command rollback.",
  stack: [
    "Python 3.11+",
    "uv",
    "FastAPI + Uvicorn",
    "Docker + Docker Compose",
    "OpenAI Python SDK + Ollama",
    "httpx + PyYAML",
    "prometheus-client",
    "Typer + Rich",
    "pytest",
  ],
  prerequisites: [
    "Python 3.11 or newer (`python --version`)",
    "Git (`git --version`)",
    "Docker Desktop or Docker Engine (for building images and running Compose stacks)",
    "An OpenAI API key or local Ollama runtime for live generation (all pytest suites run offline)",
    "Optional: a free GitHub account to host your repository",
  ],
  setup: [
    {
      title: "Install uv, the Python project manager",
      instruction:
        "Install `uv` for your operating system, open a new terminal, and verify `uv --version`.",
      why: "uv locks FastAPI, prometheus-client, httpx, and PyYAML in `uv.lock` so Docker image builds are reproducible across laptops and CI.",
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
        "Initialize a packaged Python project named `shiprag` with `uv init --package shiprag` and open it in your editor.",
      why: "Keeping application modules in `src/shiprag/` alongside `k8s/`, `nginx/`, `prompts/`, `ops/`, and `scripts/` mirrors real production deployment repos.",
      code: [
        {
          lang: "bash",
          source: `uv init --package shiprag\ncd shiprag\ncode .`,
        },
      ],
      expected: "A folder containing `pyproject.toml`, `README.md`, `.python-version`, and `src/shiprag/__init__.py`.",
    },
    {
      title: "Install FastAPI, HTTP, YAML, Prometheus, and CLI dependencies",
      instruction:
        "Add `fastapi`, `uvicorn`, `openai`, `pydantic`, `httpx`, `pyyaml`, `prometheus-client`, `typer`, `rich`, and `python-dotenv`, plus `pytest` as a dev dependency." + pytestConfigInstruction,
      why: "Installing the serving, telemetry, and test transport stack upfront ensures every deployment stage runs offline with `TestClient` and `MockTransport`.",
      code: [
        {
          lang: "bash",
          source: `uv add fastapi uvicorn openai pydantic httpx pyyaml prometheus-client typer rich python-dotenv\nuv add --dev pytest`,
        },
        pytestConfigCode,
      ],
    },
    {
      title: "Configure environment variables and .gitignore",
      instruction:
        "Create `.env` and `.env.example`, and append `.env` to `.gitignore`.",
      why: "Keeping runtime credentials and backend overrides out of Git prevents accidental leaks in container layers or public commits.",
      code: [
        {
          lang: "bash",
          file: ".env",
          source: `MODEL_BACKEND=openai\nOPENAI_API_KEY=sk-your-real-key\nOLLAMA_BASE_URL=http://ollama:11434/v1\nSHIPRAG_MODEL=gpt-4.1-mini-2025-04-14`,
        },
        {
          lang: "bash",
          file: ".env.example",
          source: `MODEL_BACKEND=ollama\nOPENAI_API_KEY=sk-...\nOLLAMA_BASE_URL=http://ollama:11434/v1\nSHIPRAG_MODEL=llama3.2:3b-instruct-q4_K_M`,
        },
        {
          lang: "bash",
          source: `echo ".env" >> .gitignore`,
        },
      ],
    },
    {
      title: "Create baseline FastAPI app.py and container Dockerfile",
      instruction:
        "Create `src/shiprag/config.py`, `src/shiprag/app.py` (`AskRequest`, `AskResponse`, `create_app`), and a production `Dockerfile` running Uvicorn.",
      why: "A factory function `create_app(...)` isolates state between tests while the `Dockerfile` establishes the immutable artifact you version, canary, and roll back.",
      code: [
        {
          lang: "python",
          file: "src/shiprag/config.py",
          source: `import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    model_backend: str = os.getenv("MODEL_BACKEND", "openai")
    ollama_base_url: str = os.getenv("OLLAMA_BASE_URL", "http://ollama:11434/v1")
    model: str = os.getenv("SHIPRAG_MODEL", "gpt-4.1-mini-2025-04-14")


settings = Settings()`,
        },
        {
          lang: "python",
          file: "src/shiprag/app.py",
          source: `from collections.abc import Callable

from fastapi import FastAPI
from openai import OpenAI
from pydantic import BaseModel

from .config import settings


class AskRequest(BaseModel):
    query: str


class AskResponse(BaseModel):
    answer: str
    model: str


def default_answer(query: str, model: str) -> str:
    client = OpenAI()
    resp = client.responses.create(model=model, input=query)
    return resp.output_text


def create_app(answer_fn: Callable[[str, str], str] | None = None) -> FastAPI:
    app = FastAPI(title="ShipRAG", version="0.1.0")
    fn = answer_fn or default_answer

    @app.get("/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @app.post("/v1/ask", response_model=AskResponse)
    def ask(req: AskRequest) -> AskResponse:
        return AskResponse(answer=fn(req.query, settings.model), model=settings.model)

    return app


app = create_app()`,
        },
        {
          lang: "dockerfile",
          file: "Dockerfile",
          source: `FROM python:3.11-slim

WORKDIR /app
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv

COPY pyproject.toml uv.lock* ./
RUN uv sync --frozen --no-dev || uv sync --no-dev

COPY src ./src
EXPOSE 8000
CMD ["uv", "run", "uvicorn", "shiprag.app:app", "--host", "0.0.0.0", "--port", "8000"]`,
        },
      ],
    },
    {
      title: "Add the CLI entrypoint and verify hello",
      instruction:
        "Create `src/shiprag/cli.py` with `hello` and `serve`, register `shiprag` in `pyproject.toml`, and run `uv sync` + `uv run shiprag hello`.",
      why: "Having a dedicated CLI entrypoint prepares `shiprag` for operational commands like `shiprag rollback` in stage 20.",
      code: [
        {
          lang: "python",
          file: "src/shiprag/cli.py",
          source: `import typer
import uvicorn
from rich import print

from .config import settings

app = typer.Typer(help="ShipRAG: progressive-delivery AI service.", no_args_is_help=True)


@app.command()
def hello() -> None:
    """Print active ShipRAG deployment configuration."""
    print(f"[green]ShipRAG ready[/green] (backend={settings.model_backend}, model={settings.model})")


@app.command()
def serve(host: str = "127.0.0.1", port: int = 8000) -> None:
    """Start the ShipRAG Uvicorn server."""
    uvicorn.run("shiprag.app:app", host=host, port=port, reload=False)`,
        },
        {
          lang: "toml",
          file: "pyproject.toml (add or replace [project.scripts])",
          source: `[project.scripts]\nshiprag = "shiprag.cli:app"`,
        },
        {
          lang: "bash",
          source: `uv sync\nuv run shiprag hello`,
        },
      ],
      expected: "`ShipRAG ready (backend=openai, model=gpt-4.1-mini-2025-04-14)`",
    },
    {
      title: "Initialize Git and make the initial commit",
      instruction: "Initialize Git in the `shiprag` folder and create the initial setup commit.",
      why: "Tracking each deployment and reliability capability as its own commit keeps container, proxy, and telemetry changes cleanly auditable.",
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
        "Create an empty `shiprag` repository on GitHub and push `main`, or run the GitHub CLI command.",
      why: "Hosting your service on GitHub connects naturally to CI image builds and release pipelines.",
      code: [
        {
          lang: "bash",
          source: `# Option A: repository created on github.com\ngit branch -M main\ngit remote add origin https://github.com/<your-username>/shiprag.git\ngit push -u origin main`,
        },
        {
          lang: "bash",
          source: `# Option B: GitHub CLI\ngh repo create shiprag --private --source=. --remote=origin --push`,
        },
      ],
      expected: "GitHub shows `shiprag` with `chore: project setup`.",
    },
  ],
  stages: {
    11: {
      goal: "Switch seamlessly between local Ollama models and cloud OpenAI models via MODEL_BACKEND using a unified LLMProvider and Docker Compose stack.",
      steps: [
        {
          title: "Create ProviderConfig and unified LLMProvider",
          instruction:
            "Create `src/shiprag/providers.py` with `ProviderConfig` (`from_env`) and `LLMProvider` routing `MODEL_BACKEND=ollama` to `http://ollama:11434/v1` and `openai` to `https://api.openai.com/v1`.",
          why: "Because Ollama exposes an OpenAI-compatible `/v1/chat/completions` endpoint, one `LLMProvider` class can run identical code against local weights in dev and cloud models in prod.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/providers.py",
              source: `import os
from typing import Literal

import httpx
from pydantic import BaseModel


class ProviderConfig(BaseModel):
    backend: Literal["ollama", "openai"]
    model: str
    base_url: str
    api_key: str

    @classmethod
    def from_env(cls) -> "ProviderConfig":
        backend_raw = os.getenv("MODEL_BACKEND", "openai").strip().lower()
        if backend_raw not in ("ollama", "openai"):
            raise ValueError(f"Unsupported MODEL_BACKEND: {backend_raw}")
        backend: Literal["ollama", "openai"] = backend_raw  # type: ignore[assignment]
        if backend == "ollama":
            return cls(
                backend="ollama",
                model=os.getenv("OLLAMA_MODEL", "llama3.2:3b-instruct-q4_K_M"),
                base_url=os.getenv("OLLAMA_BASE_URL", "http://ollama:11434/v1").rstrip("/"),
                api_key="ollama",
            )
        return cls(
            backend="openai",
            model=os.getenv("OPENAI_MODEL", "gpt-4.1-mini-2025-04-14"),
            base_url=os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/"),
            api_key=os.getenv("OPENAI_API_KEY", ""),
        )


class LLMProvider:
    """OpenAI-compatible provider supporting local Ollama and cloud OpenAI backends."""

    def __init__(
        self,
        config: ProviderConfig,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.config = config
        self._client = httpx.Client(
            base_url=config.base_url,
            headers={"Authorization": f"Bearer {config.api_key}"},
            timeout=30.0,
            transport=transport,
        )

    def generate(self, prompt: str, system: str = "You are a concise assistant.") -> str:
        resp = self._client.post(
            "/chat/completions",
            json={
                "model": self.config.model,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": prompt},
                ],
            },
        )
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"]`,
            },
          ],
        },
        {
          title: "Define the Docker Compose stack with Ollama service",
          instruction:
            "Create `docker-compose.yml` running `ollama` on port `11434` with persistent `ollama_data` volume and `shiprag` wired to `MODEL_BACKEND=ollama`.",
          why: "Docker Compose lets developers boot the API and local model server on one shared Docker network with `docker compose up`.",
          code: [
            {
              lang: "yaml",
              file: "docker-compose.yml",
              source: `services:
  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama

  shiprag:
    build: .
    ports:
      - "8000:8000"
    environment:
      MODEL_BACKEND: ollama
      OLLAMA_BASE_URL: http://ollama:11434/v1
      OLLAMA_MODEL: llama3.2:3b-instruct-q4_K_M
    depends_on:
      - ollama

volumes:
  ollama_data:`,
            },
          ],
        },
        {
          title: "Document local vs cloud switching without code edits",
          instruction:
            "Verify `ProviderConfig.from_env()` rejects invalid `MODEL_BACKEND` values and strips trailing slashes from `OLLAMA_BASE_URL`.",
          why: "Failing fast on unknown backend names prevents silent misconfiguration when switching between Compose and production manifests.",
        },
      ],
      test: [
        {
          title: "Test Ollama/OpenAI backend selection and Compose configuration",
          instruction:
            "Create `tests/test_providers.py` verifying `ProviderConfig.from_env`, offline `LLMProvider.generate` via `httpx.MockTransport`, and `docker-compose.yml` parsing.",
          why: "Using `httpx.MockTransport` tests exact URL routing and OpenAI-compatible payload formatting without needing a running GPU or Ollama container.",
          code: [
            {
              lang: "python",
              file: "tests/test_providers.py",
              source: `import json
from pathlib import Path

import httpx
import pytest
import yaml

from shiprag.providers import LLMProvider, ProviderConfig


def test_from_env_selects_ollama_or_openai(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("MODEL_BACKEND", "ollama")
    monkeypatch.delenv("OLLAMA_BASE_URL", raising=False)
    cfg = ProviderConfig.from_env()
    assert cfg.backend == "ollama"
    assert cfg.base_url == "http://ollama:11434/v1"

    monkeypatch.setenv("MODEL_BACKEND", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "sk-test-123456")
    cfg2 = ProviderConfig.from_env()
    assert cfg2.backend == "openai"
    assert cfg2.base_url == "https://api.openai.com/v1"


def test_llm_provider_calls_configured_endpoint() -> None:
    seen_urls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_urls.append(str(request.url))
        body = json.loads(request.content.decode("utf-8"))
        assert body["model"] == "llama3.2:3b-instruct-q4_K_M"
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "local-ollama-reply"}}]},
        )

    cfg = ProviderConfig(
        backend="ollama",
        model="llama3.2:3b-instruct-q4_K_M",
        base_url="http://ollama:11434/v1",
        api_key="ollama",
    )
    provider = LLMProvider(cfg, transport=httpx.MockTransport(handler))
    assert provider.generate("Hi") == "local-ollama-reply"
    assert seen_urls == ["http://ollama:11434/v1/chat/completions"]


def test_docker_compose_defines_ollama_and_shiprag() -> None:
    compose = yaml.safe_load(Path("docker-compose.yml").read_text(encoding="utf-8"))
    assert "ollama" in compose["services"]
    assert compose["services"]["shiprag"]["environment"]["MODEL_BACKEND"] == "ollama"
    assert compose["services"]["shiprag"]["environment"]["OLLAMA_BASE_URL"] == "http://ollama:11434/v1"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`3 passed`",
        },
      ],
      commit: "feat(deployment-11): configurable Ollama local model backend and Compose stack",
    },
    12: {
      goal: "Track active in-flight HTTP concurrency via ASGI middleware and scale ShipRAG pods from 2 to 10 in Kubernetes using CPU plus custom concurrency metrics.",
      steps: [
        {
          title: "Implement InflightTracker and InflightMiddleware",
          instruction:
            "Create `src/shiprag/inflight.py` with `InflightTracker` (maintaining `current`, `peak`, and a Prometheus `Gauge` named `shiprag_inflight_requests`) and `InflightMiddleware`.",
          why: "AI endpoints spend most of their request lifetime waiting on upstream tokens rather than burning local CPU, so tracking in-flight concurrency reveals saturation far earlier than CPU alone.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/inflight.py",
              source: `import threading

from prometheus_client import CollectorRegistry, Gauge
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class InflightTracker:
    """Thread-safe tracker and Prometheus Gauge for active in-flight requests."""

    def __init__(self, registry: CollectorRegistry | None = None) -> None:
        self._lock = threading.Lock()
        self.current = 0
        self.peak = 0
        self.total_completed = 0
        self.registry = registry or CollectorRegistry()
        self.gauge = Gauge(
            "shiprag_inflight_requests",
            "Number of active HTTP requests currently in flight",
            registry=self.registry,
        )

    def enter(self) -> int:
        with self._lock:
            self.current += 1
            if self.current > self.peak:
                self.peak = self.current
            self.gauge.set(self.current)
            return self.current

    def exit(self) -> int:
        with self._lock:
            self.current = max(0, self.current - 1)
            self.total_completed += 1
            self.gauge.set(self.current)
            return self.current


class InflightMiddleware(BaseHTTPMiddleware):
    """ASGI middleware updating InflightTracker even when downstream handlers raise."""

    def __init__(self, app, tracker: InflightTracker) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.tracker = tracker

    async def dispatch(self, request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        self.tracker.enter()
        try:
            return await call_next(request)
        finally:
            self.tracker.exit()`,
            },
          ],
        },
        {
          title: "Create Kubernetes HorizontalPodAutoscaler manifest",
          instruction:
            "Create `k8s/hpa.yaml` targeting `Deployment/shiprag` with `minReplicas: 2`, `maxReplicas: 10`, CPU utilization `70%`, and custom Pods metric `shiprag_inflight_requests`.",
          why: "Combining CPU and custom in-flight concurrency metrics lets Kubernetes scale out during slow upstream token streams while honoring a safe 2-replica floor.",
          code: [
            {
              lang: "yaml",
              file: "k8s/hpa.yaml",
              source: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: shiprag-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: shiprag
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Pods
      pods:
        metric:
          name: shiprag_inflight_requests
        target:
          type: AverageValue
          averageValue: "20"`,
            },
          ],
        },
        {
          title: "Confirm try/finally cleanup guarantees",
          instruction:
            "Inspect `InflightMiddleware.dispatch` to verify `tracker.exit()` runs inside `finally` so failed requests never leak ghost concurrency counts.",
          why: "A leaked gauge count would falsely keep Kubernetes scaled at `maxReplicas` after an error burst.",
        },
      ],
      test: [
        {
          title: "Test in-flight concurrency tracking and HPA manifest",
          instruction:
            "Create `tests/test_inflight.py` asserting `current` increments mid-request, returns to `0` on success or exception, and `k8s/hpa.yaml` configures `minReplicas: 2`, `maxReplicas: 10`, and both metrics.",
          why: "Verifying exception cleanup and YAML schema prevents autoscaler drift.",
          code: [
            {
              lang: "python",
              file: "tests/test_inflight.py",
              source: `from pathlib import Path

import yaml
from fastapi import FastAPI
from fastapi.testclient import TestClient

from shiprag.inflight import InflightMiddleware, InflightTracker


def test_inflight_increments_during_request_and_resets() -> None:
    tracker = InflightTracker()
    app = FastAPI()
    app.add_middleware(InflightMiddleware, tracker=tracker)

    observed: list[int] = []

    @app.get("/work")
    def work() -> dict[str, int]:
        observed.append(tracker.current)
        return {"inflight": tracker.current}

    client = TestClient(app)
    resp = client.get("/work")
    assert resp.status_code == 200
    assert observed == [1]
    assert tracker.current == 0
    assert tracker.peak == 1
    assert tracker.total_completed == 1


def test_inflight_decrements_even_when_handler_raises() -> None:
    tracker = InflightTracker()
    app = FastAPI()
    app.add_middleware(InflightMiddleware, tracker=tracker)

    @app.get("/boom")
    def boom() -> None:
        assert tracker.current == 1
        raise RuntimeError("upstream crash")

    client = TestClient(app, raise_server_exceptions=False)
    resp = client.get("/boom")
    assert resp.status_code == 500
    assert tracker.current == 0
    assert tracker.gauge._value.get() == 0.0


def test_hpa_manifest_scales_2_to_10_on_cpu_and_inflight() -> None:
    hpa = yaml.safe_load(Path("k8s/hpa.yaml").read_text(encoding="utf-8"))
    assert hpa["spec"]["minReplicas"] == 2
    assert hpa["spec"]["maxReplicas"] == 10
    metric_names = []
    for m in hpa["spec"]["metrics"]:
        if m["type"] == "Resource":
            metric_names.append(m["resource"]["name"])
        elif m["type"] == "Pods":
            metric_names.append(m["pods"]["metric"]["name"])
    assert metric_names == ["cpu", "shiprag_inflight_requests"]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`6 passed`",
        },
      ],
      commit: "feat(deployment-12): in-flight concurrency tracking and Kubernetes HPA",
    },
    13: {
      goal: "Configure a least-connections Nginx reverse proxy tailored for unbuffered SSE streaming and stamp every response with an X-Instance-ID replica header.",
      steps: [
        {
          title: "Add X-Instance-ID replica identification middleware",
          instruction:
            "Create `src/shiprag/instance.py` with `get_instance_id` and `InstanceHeaderMiddleware` attaching `X-Instance-ID` to every response.",
          why: "During multi-replica rollouts and load-balancer checks, `X-Instance-ID` proves traffic actually spreads across distinct containers.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/instance.py",
              source: `import os
import socket

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


def get_instance_id(override: str | None = None) -> str:
    if override:
        return override
    return os.getenv("INSTANCE_ID") or os.getenv("HOSTNAME") or socket.gethostname()


class InstanceHeaderMiddleware(BaseHTTPMiddleware):
    """Attaches X-Instance-ID response header to identify the serving replica."""

    def __init__(self, app, instance_id: str | None = None) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.instance_id = get_instance_id(instance_id)

    async def dispatch(self, request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        response = await call_next(request)
        response.headers["X-Instance-ID"] = self.instance_id
        return response`,
            },
          ],
        },
        {
          title: "Create least_conn Nginx reverse proxy config for SSE",
          instruction:
            "Create `nginx/nginx.conf` with a `least_conn` upstream block, `proxy_http_version 1.1`, and `proxy_buffering off;` so token streams flush immediately.",
          why: "Round-robin sends long SSE streams to already-busy pods, and default proxy buffering stalls token-by-token delivery until the entire response finishes.",
          code: [
            {
              lang: "nginx",
              file: "nginx/nginx.conf",
              source: `events {
    worker_connections 1024;
}

http {
    upstream shiprag_backends {
        least_conn;
        server shiprag-1:8000 max_fails=3 fail_timeout=15s;
        server shiprag-2:8000 max_fails=3 fail_timeout=15s;
        keepalive 32;
    }

    server {
        listen 80;

        location / {
            proxy_pass http://shiprag_backends;
            proxy_http_version 1.1;
            proxy_set_header Connection "";
            proxy_set_header Host $host;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            # Essential for real-time Server-Sent Events (SSE) token streaming
            proxy_buffering off;
            proxy_cache off;
            chunked_transfer_encoding on;
            proxy_read_timeout 300s;
        }
    }
}`,
            },
          ],
        },
        {
          title: "Verify proxy headers and keepalive settings",
          instruction:
            "Check `nginx/nginx.conf` uses `proxy_http_version 1.1` with empty `Connection` header so upstream keepalive connections stay open cleanly.",
          why: "HTTP/1.0 closes upstream sockets after each request and breaks SSE streaming.",
        },
      ],
      test: [
        {
          title: "Test X-Instance-ID headers and Nginx SSE directives",
          instruction:
            "Create `tests/test_load_balancing.py` verifying `X-Instance-ID` across simulated replicas and validating required directives in `nginx/nginx.conf`.",
          why: "Checking both application headers and proxy config catches buffering regressions before production deployment.",
          code: [
            {
              lang: "python",
              file: "tests/test_load_balancing.py",
              source: `from pathlib import Path

from fastapi.testclient import TestClient

from shiprag.app import create_app
from shiprag.instance import InstanceHeaderMiddleware


def test_instance_header_identifies_distinct_replicas() -> None:
    app_a = create_app(lambda q, m: q)
    app_a.add_middleware(InstanceHeaderMiddleware, instance_id="shiprag-pod-a")

    app_b = create_app(lambda q, m: q)
    app_b.add_middleware(InstanceHeaderMiddleware, instance_id="shiprag-pod-b")

    res_a = TestClient(app_a).get("/health")
    res_b = TestClient(app_b).get("/health")

    assert res_a.headers["X-Instance-ID"] == "shiprag-pod-a"
    assert res_b.headers["X-Instance-ID"] == "shiprag-pod-b"


def test_nginx_config_enables_least_conn_and_unbuffered_sse() -> None:
    conf = Path("nginx/nginx.conf").read_text(encoding="utf-8")
    assert "least_conn;" in conf
    assert "proxy_buffering off;" in conf
    assert "proxy_http_version 1.1;" in conf
    assert "shiprag-1:8000" in conf
    assert "shiprag-2:8000" in conf


def test_instance_middleware_preserves_post_ask_body() -> None:
    app = create_app(lambda q, m: f"echo:{q}")
    app.add_middleware(InstanceHeaderMiddleware, instance_id="replica-01")
    resp = TestClient(app).post("/v1/ask", json={"query": "hello"})
    assert resp.status_code == 200
    assert resp.headers["X-Instance-ID"] == "replica-01"
    assert resp.json()["answer"] == "echo:hello"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`9 passed`",
        },
      ],
      commit: "feat(deployment-13): least-connections load balancer config for SSE streams",
    },
    14: {
      goal: "Route a controlled percentage of requests to a canary release via deterministic SHA-256 bucketing and X-Canary-Override headers, tagging X-Release-Track.",
      steps: [
        {
          title: "Create CanaryConfig and deterministic CanaryRouter",
          instruction:
            "Create `src/shiprag/canary.py` with `CanaryConfig`, `CanaryDecision`, and `CanaryRouter` (`compute_bucket`, `select_track`) hashing `request_key` with SHA-256 and honoring `X-Canary-Override`.",
          why: "Deterministic hashing ensures a given user or session stays consistently on either `canary` or `stable` across retries instead of flipping tracks randomly.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/canary.py",
              source: `import hashlib
from typing import Literal

from pydantic import BaseModel, Field
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class CanaryConfig(BaseModel):
    canary_weight: float = Field(default=0.1, ge=0.0, le=1.0)
    stable_version: str = "v1.0.0"
    canary_version: str = "v1.1.0-rc1"


class CanaryDecision(BaseModel):
    track: Literal["canary", "stable"]
    version: str
    bucket: float


class CanaryRouter:
    """Deterministic SHA-256 canary router with X-Canary-Override support."""

    def __init__(self, config: CanaryConfig) -> None:
        self.config = config

    @staticmethod
    def compute_bucket(request_key: str) -> float:
        digest = hashlib.sha256(request_key.encode("utf-8")).hexdigest()
        return int(digest[:8], 16) / 0x1_0000_0000

    def select_track(
        self,
        request_key: str,
        override: str | None = None,
    ) -> CanaryDecision:
        bucket = self.compute_bucket(request_key)
        if override:
            normalized = override.strip().lower()
            if normalized in ("canary", "stable"):
                track: Literal["canary", "stable"] = normalized  # type: ignore[assignment]
                version = (
                    self.config.canary_version if track == "canary" else self.config.stable_version
                )
                return CanaryDecision(track=track, version=version, bucket=bucket)

        is_canary = bucket < self.config.canary_weight
        track = "canary" if is_canary else "stable"
        version = self.config.canary_version if is_canary else self.config.stable_version
        return CanaryDecision(track=track, version=version, bucket=bucket)`,
            },
          ],
        },
        {
          title: "Add CanaryMiddleware tagging X-Release-Track",
          instruction:
            "Append `CanaryMiddleware` to `src/shiprag/canary.py` reading `X-Request-Key` (or client IP) and `X-Canary-Override` and setting `X-Release-Track` and `X-Release-Version` headers.",
          why: "Tagging every response with `X-Release-Track` enables downstream telemetry and QA scripts to compare canary vs stable error rates.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/canary.py (append CanaryMiddleware)",
              source: `class CanaryMiddleware(BaseHTTPMiddleware):
    """Routes requests via CanaryRouter and attaches X-Release-Track headers."""

    def __init__(self, app, router: CanaryRouter) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.router = router

    async def dispatch(self, request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        key = request.headers.get("X-Request-Key") or (
            request.client.host if request.client else "anonymous"
        )
        override = request.headers.get("X-Canary-Override")
        decision = self.router.select_track(key, override=override)
        request.state.release_track = decision.track
        request.state.release_version = decision.version

        response = await call_next(request)
        response.headers["X-Release-Track"] = decision.track
        response.headers["X-Release-Version"] = decision.version
        return response`,
            },
          ],
        },
        {
          title: "Check boundary behavior for 0.0 and 1.0 weights",
          instruction:
            "Verify `compute_bucket` produces values strictly in `[0.0, 1.0)` so `canary_weight=0.0` routes 0% and `canary_weight=1.0` routes 100%.",
          why: "Dividing by `0x1_0000_0000` (`2**32`) guarantees `bucket < 1.0` for all possible hashes.",
        },
      ],
      test: [
        {
          title: "Test deterministic SHA-256 bucketing, overrides, and track headers",
          instruction:
            "Create `tests/test_canary.py` verifying traffic split distribution, `X-Canary-Override` forcing, and `X-Release-Track` FastAPI response headers.",
          why: "Statistical plus deterministic assertions confirm canary traffic proportions match configured weights.",
          code: [
            {
              lang: "python",
              file: "tests/test_canary.py",
              source: `from fastapi.testclient import TestClient

from shiprag.app import create_app
from shiprag.canary import CanaryConfig, CanaryMiddleware, CanaryRouter


def test_deterministic_bucketing_approximates_weight() -> None:
    router = CanaryRouter(CanaryConfig(canary_weight=0.10))
    first = router.select_track("user-42")
    second = router.select_track("user-42")
    assert first == second

    canary_hits = sum(
        1 for i in range(1000) if router.select_track(f"req-{i}").track == "canary"
    )
    assert 70 <= canary_hits <= 130


def test_canary_override_bypasses_weight() -> None:
    zero_router = CanaryRouter(CanaryConfig(canary_weight=0.0))
    assert zero_router.select_track("u-1", override="canary").track == "canary"

    full_router = CanaryRouter(CanaryConfig(canary_weight=1.0))
    assert full_router.select_track("u-1", override="stable").track == "stable"


def test_middleware_attaches_release_track_headers() -> None:
    app = create_app(lambda q, m: q)
    router = CanaryRouter(CanaryConfig(canary_weight=0.0, stable_version="v1", canary_version="v2"))
    app.add_middleware(CanaryMiddleware, router=router)
    client = TestClient(app)

    r_stable = client.get("/health", headers={"X-Request-Key": "acct-1"})
    assert r_stable.headers["X-Release-Track"] == "stable"
    assert r_stable.headers["X-Release-Version"] == "v1"

    r_canary = client.get(
        "/health",
        headers={"X-Request-Key": "acct-1", "X-Canary-Override": "canary"},
    )
    assert r_canary.headers["X-Release-Track"] == "canary"
    assert r_canary.headers["X-Release-Version"] == "v2"`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`12 passed`",
        },
      ],
      commit: "feat(deployment-14): deterministic canary traffic router and track headers",
    },
    15: {
      goal: "Add a hot-reloadable runtime FeatureFlags evaluator supporting instant kill-switches, user allowlists, and percentage rollouts without container restarts.",
      steps: [
        {
          title: "Define FlagRule and FeatureFlags evaluator",
          instruction:
            "Create `src/shiprag/flags.py` with `FlagRule` and `FeatureFlags` supporting `from_file`, `reload`, and `is_enabled`.",
          why: "Separating deployment from feature activation lets teams disable a buggy RAG re-ranker or streaming path in milliseconds via a kill-switch without redeploying images.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/flags.py",
              source: `import hashlib
import json
from pathlib import Path

import yaml
from pydantic import BaseModel, Field


class FlagRule(BaseModel):
    enabled: bool = True
    kill_switch: bool = False
    allowlist: list[str] = Field(default_factory=list)
    rollout_pct: int = Field(default=100, ge=0, le=100)


class FeatureFlags:
    """Hot-reloadable runtime feature flag evaluator with kill-switches."""

    def __init__(self, rules: dict[str, FlagRule] | None = None, path: Path | None = None) -> None:
        self._rules: dict[str, FlagRule] = rules or {}
        self._path = path

    @classmethod
    def from_file(cls, path: Path) -> "FeatureFlags":
        instance = cls(path=path)
        instance.reload()
        return instance

    def reload(self) -> None:
        if self._path is None:
            return
        raw_text = self._path.read_text(encoding="utf-8")
        if self._path.suffix.lower() == ".json":
            raw = json.loads(raw_text)
        else:
            raw = yaml.safe_load(raw_text) or {}
        self._rules = {name: FlagRule(**cfg) for name, cfg in raw.items()}

    @staticmethod
    def _bucket_pct(flag_name: str, user_id: str) -> int:
        digest = hashlib.sha256(f"{flag_name}:{user_id}".encode("utf-8")).hexdigest()
        return int(digest[:8], 16) % 100

    def is_enabled(self, flag_name: str, user_id: str | None = None) -> bool:
        rule = self._rules.get(flag_name)
        if rule is None or rule.kill_switch or not rule.enabled:
            return False
        if user_id and user_id in rule.allowlist:
            return True
        if rule.rollout_pct == 100:
            return True
        if rule.rollout_pct == 0 or not user_id:
            return False
        return self._bucket_pct(flag_name, user_id) < rule.rollout_pct`,
            },
          ],
        },
        {
          title: "Create a runtime flags.yaml ConfigMap manifest",
          instruction:
            "Create `flags.yaml` with initial flag rules (`reranker_v2`, `semantic_cache`) including `enabled`, `kill_switch`, `allowlist`, and `rollout_pct`.",
          why: "Mounting `flags.yaml` from a Kubernetes ConfigMap lets `FeatureFlags.reload()` update rollout percentages and kill-switches without rebuilding container images.",
          code: [
            {
              lang: "yaml",
              file: "flags.yaml",
              source: `reranker_v2:
  enabled: true
  kill_switch: false
  allowlist:
    - internal-qa
  rollout_pct: 25

semantic_cache:
  enabled: true
  kill_switch: false
  allowlist: []
  rollout_pct: 100`,
            },
          ],
        },
        {
          title: "Verify kill-switch precedence over allowlists and rollouts",
          instruction:
            "Check `FeatureFlags.is_enabled` evaluates `rule.kill_switch` before checking `allowlist` or `rollout_pct`.",
          why: "During an incident, flipping `kill_switch: true` must immediately halt the feature for every user, including internal testers on the allowlist.",
        },
      ],
      test: [
        {
          title: "Test kill-switches, user allowlists, and runtime hot reload",
          instruction:
            "Create `tests/test_flags.py` verifying kill-switch overrides, allowlist targeting at 0% rollout, and live updates via `reload()`.",
          why: "Confirming live file edits take effect immediately proves zero-redeploy control.",
          code: [
            {
              lang: "python",
              file: "tests/test_flags.py",
              source: `from pathlib import Path

import yaml

from shiprag.flags import FeatureFlags, FlagRule


def test_kill_switch_overrides_allowlist_and_full_rollout() -> None:
    flags = FeatureFlags(
        {
            "reranker_v2": FlagRule(
                enabled=True,
                kill_switch=True,
                allowlist=["alice"],
                rollout_pct=100,
            )
        }
    )
    assert flags.is_enabled("reranker_v2", user_id="alice") is False
    assert flags.is_enabled("reranker_v2", user_id="bob") is False


def test_allowlist_works_at_zero_percent_rollout() -> None:
    flags = FeatureFlags(
        {"beta_streaming": FlagRule(enabled=True, allowlist=["beta-user"], rollout_pct=0)}
    )
    assert flags.is_enabled("beta_streaming", user_id="beta-user") is True
    assert flags.is_enabled("beta_streaming", user_id="regular-user") is False
    assert flags.is_enabled("missing_flag", user_id="beta-user") is False


def test_hot_reload_picks_up_disk_changes(tmp_path: Path) -> None:
    flag_file = tmp_path / "flags.yaml"
    flag_file.write_text(
        yaml.safe_dump({"semantic_cache": {"enabled": True, "kill_switch": False, "rollout_pct": 100}}),
        encoding="utf-8",
    )
    flags = FeatureFlags.from_file(flag_file)
    assert flags.is_enabled("semantic_cache", user_id="u-1") is True

    flag_file.write_text(
        yaml.safe_dump({"semantic_cache": {"enabled": True, "kill_switch": True, "rollout_pct": 100}}),
        encoding="utf-8",
    )
    flags.reload()
    assert flags.is_enabled("semantic_cache", user_id="u-1") is False`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`15 passed`",
        },
      ],
      commit: "feat(deployment-15): runtime feature flag evaluator with kill-switches",
    },
    16: {
      goal: "Manage prompts as semantic-versioned YAML manifests with computed SHA-256 digests attached to API responses and integrity checks catching unversioned edits.",
      steps: [
        {
          title: "Create prompts/qa_v1.yaml manifest",
          instruction:
            "Create `prompts/qa_v1.yaml` defining `id`, `version`, `system`, and `template` for ShipRAG's Q&A prompt.",
          why: "Externalizing prompts into versioned YAML files lets teams diff, hash, and roll back prompt changes like code artifacts.",
          code: [
            {
              lang: "yaml",
              file: "prompts/qa_v1.yaml",
              source: `id: qa
version: "1.0.0"
system: "Answer concisely using only verified context."
template: "Question: {query}"`,
            },
          ],
        },
        {
          title: "Implement PromptManifest and PromptRegistry with unversioned-edit detection",
          instruction:
            "Create `src/shiprag/prompts.py` with `PromptManifest`, `PromptVersionError`, and `PromptRegistry` computing `sha256` digests and rejecting unversioned text edits.",
          why: "If someone tweaks a prompt sentence without bumping its semantic version, response telemetry and A/B comparisons become silently corrupted.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/prompts.py",
              source: `import hashlib
import json
import re
from pathlib import Path

import yaml
from pydantic import BaseModel, field_validator

SEMVER_RE = re.compile(r"^\\d+\\.\\d+\\.\\d+$")


class PromptVersionError(ValueError):
    """Raised when a prompt manifest fails semver or content-hash integrity checks."""


class PromptManifest(BaseModel):
    id: str
    version: str
    system: str
    template: str
    sha256: str | None = None

    @field_validator("version")
    @classmethod
    def check_semver(cls, value: str) -> str:
        if not SEMVER_RE.match(value):
            raise PromptVersionError(f"Invalid semantic version: {value}")
        return value

    @property
    def computed_sha256(self) -> str:
        canonical = json.dumps(
            {"id": self.id, "system": self.system, "template": self.template},
            sort_keys=True,
            separators=(",", ":"),
        ).encode("utf-8")
        return hashlib.sha256(canonical).hexdigest()

    def render(self, query: str) -> str:
        return f"{self.system}\\n\\n{self.template.format(query=query)}"


class PromptRegistry:
    """Loads YAML prompt manifests and detects unversioned edits."""

    def __init__(self, lock: dict[str, str] | None = None) -> None:
        self._prompts: dict[str, PromptManifest] = {}
        self._lock: dict[str, str] = lock or {}

    def register(self, manifest: PromptManifest) -> PromptManifest:
        digest = manifest.computed_sha256
        if manifest.sha256 is not None and manifest.sha256 != digest:
            raise PromptVersionError(
                f"Prompt '{manifest.id}@{manifest.version}' content modified without updating sha256."
            )
        lock_key = f"{manifest.id}@{manifest.version}"
        if lock_key in self._lock and self._lock[lock_key] != digest:
            raise PromptVersionError(
                f"Unversioned edit detected for {lock_key}: bump version before modifying prompt text."
            )
        self._lock[lock_key] = digest
        self._prompts[manifest.id] = manifest
        return manifest

    def load_file(self, path: Path) -> PromptManifest:
        raw = yaml.safe_load(path.read_text(encoding="utf-8"))
        manifest = PromptManifest(**raw)
        return self.register(manifest)

    def get(self, prompt_id: str) -> PromptManifest:
        if prompt_id not in self._prompts:
            raise KeyError(f"Unknown prompt_id: {prompt_id}")
        return self._prompts[prompt_id]`,
            },
          ],
        },
        {
          title: "Attach prompt_version and prompt_hash to responses",
          instruction:
            "Append `create_prompted_app` helper to `src/shiprag/prompts.py` exposing `POST /v1/ask` responses containing `prompt_version` and `prompt_hash`.",
          why: "Returning the exact prompt version and SHA-256 hash on every response lets logs and eval pipelines correlate quality shifts to exact prompt revisions.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/prompts.py (append PromptedAskResponse and attach helper)",
              source: `from collections.abc import Callable
from fastapi import FastAPI
from pydantic import BaseModel as _BaseModel


class PromptedAskRequest(_BaseModel):
    query: str
    prompt_id: str = "qa"


class PromptedAskResponse(_BaseModel):
    answer: str
    prompt_version: str
    prompt_hash: str


def mount_prompted_ask(
    app: FastAPI,
    registry: PromptRegistry,
    generate_fn: Callable[[str], str],
) -> None:
    @app.post("/v2/ask", response_model=PromptedAskResponse)
    def ask_prompted(req: PromptedAskRequest) -> PromptedAskResponse:
        manifest = registry.get(req.prompt_id)
        rendered = manifest.render(req.query)
        return PromptedAskResponse(
            answer=generate_fn(rendered),
            prompt_version=manifest.version,
            prompt_hash=manifest.computed_sha256,
        )`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test YAML prompt loading, unversioned edit detection, and response metadata",
          instruction:
            "Create `tests/test_prompts.py` validating `prompts/qa_v1.yaml`, rejecting modified text under the same version, and checking `prompt_version` / `prompt_hash` in responses.",
          why: "Catching unversioned edits in tests enforces strict prompt immutability in CI.",
          code: [
            {
              lang: "python",
              file: "tests/test_prompts.py",
              source: `from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from shiprag.prompts import (
    PromptManifest,
    PromptRegistry,
    PromptVersionError,
    mount_prompted_ask,
)


def test_load_qa_v1_yaml_and_compute_hash() -> None:
    registry = PromptRegistry()
    manifest = registry.load_file(Path("prompts/qa_v1.yaml"))
    assert manifest.id == "qa"
    assert manifest.version == "1.0.0"
    assert len(manifest.computed_sha256) == 64


def test_unversioned_edit_raises_prompt_version_error() -> None:
    registry = PromptRegistry()
    m1 = PromptManifest(id="qa", version="1.0.0", system="Be concise.", template="{query}")
    registry.register(m1)

    # Same id + version but altered wording must fail.
    m1_edited = PromptManifest(id="qa", version="1.0.0", system="Be verbose.", template="{query}")
    with pytest.raises(PromptVersionError, match="Unversioned edit"):
        registry.register(m1_edited)


def test_response_includes_prompt_version_and_hash() -> None:
    registry = PromptRegistry()
    manifest = registry.load_file(Path("prompts/qa_v1.yaml"))
    app = FastAPI()
    mount_prompted_ask(app, registry, lambda rendered: f"ok:{len(rendered)}")

    resp = TestClient(app).post("/v2/ask", json={"query": "What is canary?"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["prompt_version"] == "1.0.0"
    assert body["prompt_hash"] == manifest.computed_sha256`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`18 passed`",
        },
      ],
      commit: "feat(deployment-16): content-hashed YAML prompt registry",
    },
    17: {
      goal: "Pin immutable model snapshot IDs and GGUF SHA-256 digests in models.json, reject floating aliases, and run smoke verification before traffic cutover.",
      steps: [
        {
          title: "Create models.json with pinned snapshot IDs",
          instruction:
            "Create `models.json` pinning `gpt-4.1-mini-2025-04-14` for OpenAI and a `sha256:`-pinned local GGUF digest for Ollama.",
          why: "Floating aliases like `gpt-4o` or `:latest` silently change model behavior behind your back; pinned snapshots guarantee repeatable quality and latency.",
          code: [
            {
              lang: "json",
              file: "models.json",
              source: `{
  "models": [
    {
      "alias": "prod-fast",
      "provider": "openai",
      "snapshot_id": "gpt-4.1-mini-2025-04-14"
    },
    {
      "alias": "local-edge",
      "provider": "ollama",
      "snapshot_id": "llama3.2:3b-instruct-q4_K_M",
      "digest": "sha256:9f4e8c2a1b7d3e6f5a0c8b4d2e1f9a7c6b5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f"
    }
  ]
}`,
            },
          ],
        },
        {
          title: "Implement ModelRegistry and cutover smoke verification",
          instruction:
            "Create `src/shiprag/model_registry.py` with `ModelSpec`, `UnpinnedModelError`, `is_pinned_snapshot`, and `ModelRegistry` (`from_file`, `run_cutover_smoke_check`).",
          why: "Validating snapshot pinning at startup and running a smoke probe before shifting traffic prevents bad model aliases or broken endpoints from reaching users.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/model_registry.py",
              source: `import json
import re
from collections.abc import Callable
from pathlib import Path
from typing import Literal

from pydantic import BaseModel

DATED_SNAPSHOT_RE = re.compile(r".+-\\d{4}-\\d{2}-\\d{2}$")
SHA256_DIGEST_RE = re.compile(r"^sha256:[0-9a-f]{64}$")


class UnpinnedModelError(ValueError):
    """Raised when a floating alias or unverified digest is configured."""


class ModelSpec(BaseModel):
    alias: str
    provider: Literal["openai", "ollama"]
    snapshot_id: str
    digest: str | None = None


def is_pinned_snapshot(spec: ModelSpec) -> bool:
    if ":latest" in spec.snapshot_id:
        return False
    if spec.provider == "openai":
        return bool(DATED_SNAPSHOT_RE.match(spec.snapshot_id))
    return bool(spec.digest and SHA256_DIGEST_RE.match(spec.digest))


class ModelRegistry:
    """Registry enforcing pinned model snapshots and pre-cutover smoke checks."""

    def __init__(self, specs: list[ModelSpec]) -> None:
        self._models: dict[str, ModelSpec] = {}
        for spec in specs:
            if not is_pinned_snapshot(spec):
                raise UnpinnedModelError(
                    f"Model '{spec.alias}' ({spec.snapshot_id}) is not a pinned snapshot."
                )
            self._models[spec.alias] = spec

    @classmethod
    def from_file(cls, path: Path) -> "ModelRegistry":
        raw = json.loads(path.read_text(encoding="utf-8"))
        specs = [ModelSpec(**item) for item in raw.get("models", [])]
        return cls(specs)

    def get(self, alias: str) -> ModelSpec:
        if alias not in self._models:
            raise KeyError(f"Unknown model alias: {alias}")
        return self._models[alias]

    def run_cutover_smoke_check(
        self,
        alias: str,
        probe_fn: Callable[[ModelSpec, str], str],
    ) -> bool:
        spec = self.get(alias)
        reply = probe_fn(spec, "Reply with OK.")
        if not reply or not reply.strip():
            raise RuntimeError(f"Cutover smoke check failed for {spec.snapshot_id}: empty reply.")
        return True`,
            },
          ],
        },
        {
          title: "Verify startup pinning enforcement",
          instruction:
            "Check `ModelRegistry.__init__` rejects `:latest` tags and undated OpenAI IDs immediately on load.",
          why: "Failing before the container accepts traffic prevents floating model versions from ever reaching production.",
        },
      ],
      test: [
        {
          title: "Test snapshot pinning, floating-alias rejection, and cutover checks",
          instruction:
            "Create `tests/test_model_registry.py` verifying `models.json` passes, floating aliases raise `UnpinnedModelError`, and `run_cutover_smoke_check` gates cutover.",
          why: "Automated tests verify both OpenAI dated snapshots and Ollama SHA-256 digests are enforced.",
          code: [
            {
              lang: "python",
              file: "tests/test_model_registry.py",
              source: `from pathlib import Path

import pytest

from shiprag.model_registry import ModelRegistry, ModelSpec, UnpinnedModelError


def test_models_json_loads_pinned_snapshots() -> None:
    registry = ModelRegistry.from_file(Path("models.json"))
    assert registry.get("prod-fast").snapshot_id == "gpt-4.1-mini-2025-04-14"
    assert registry.get("local-edge").digest is not None


def test_floating_aliases_raise_unpinned_model_error() -> None:
    with pytest.raises(UnpinnedModelError):
        ModelRegistry([ModelSpec(alias="bad", provider="openai", snapshot_id="gpt-4.1-mini")])

    with pytest.raises(UnpinnedModelError):
        ModelRegistry([ModelSpec(alias="bad-ollama", provider="ollama", snapshot_id="llama3.2:latest")])


def test_cutover_smoke_check_passes_and_blocks_empty_probe() -> None:
    registry = ModelRegistry.from_file(Path("models.json"))
    assert registry.run_cutover_smoke_check("prod-fast", lambda spec, p: f"OK:{spec.snapshot_id}")

    with pytest.raises(RuntimeError, match="Cutover smoke check failed"):
        registry.run_cutover_smoke_check("prod-fast", lambda spec, p: "   ")`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`21 passed`",
        },
      ],
      commit: "feat(deployment-17): pinned model snapshot registry and cutover check",
    },
    18: {
      goal: "Separate lightweight GET /health/live liveness checks from cached GET /health/ready dependency readiness probes returning 503 when degraded.",
      steps: [
        {
          title: "Create ReadinessState with TTL-cached upstream probe",
          instruction:
            "Create `src/shiprag/health.py` with `ReadinessCheck` and `ReadinessState` verifying prompt registry, model config, and a TTL-cached upstream probe.",
          why: "If `/health/ready` calls the LLM provider uncached on every 5-second Kubernetes probe across 10 pods, health checks themselves become a self-inflicted rate-limit storm.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/health.py",
              source: `import time
from collections.abc import Callable

from fastapi import APIRouter
from fastapi.responses import JSONResponse
from pydantic import BaseModel


class ReadinessCheck(BaseModel):
    name: str
    ok: bool
    detail: str = "ok"


class ReadinessState:
    """Evaluates dependency readiness with a TTL-cached upstream probe."""

    def __init__(
        self,
        prompt_check: Callable[[], bool],
        config_check: Callable[[], bool],
        upstream_probe: Callable[[], bool],
        cache_ttl_seconds: float = 15.0,
        clock: Callable[[], float] = time.monotonic,
    ) -> None:
        self.prompt_check = prompt_check
        self.config_check = config_check
        self.upstream_probe = upstream_probe
        self.cache_ttl_seconds = cache_ttl_seconds
        self.clock = clock
        self._cached_upstream: tuple[float, bool] | None = None

    def _probe_upstream_cached(self) -> bool:
        now = self.clock()
        if self._cached_upstream is not None:
            ts, prev_ok = self._cached_upstream
            if (now - ts) < self.cache_ttl_seconds:
                return prev_ok
        try:
            ok = bool(self.upstream_probe())
        except Exception:
            ok = False
        self._cached_upstream = (now, ok)
        return ok

    def evaluate(self) -> tuple[bool, list[ReadinessCheck]]:
        prompts_ok = bool(self.prompt_check())
        config_ok = bool(self.config_check())
        upstream_ok = self._probe_upstream_cached()
        checks = [
            ReadinessCheck(name="prompts", ok=prompts_ok, detail="ok" if prompts_ok else "missing"),
            ReadinessCheck(name="config", ok=config_ok, detail="ok" if config_ok else "invalid"),
            ReadinessCheck(
                name="upstream",
                ok=upstream_ok,
                detail="ok" if upstream_ok else "unreachable",
            ),
        ]
        all_ok = all(c.ok for c in checks)
        return all_ok, checks`,
            },
          ],
        },
        {
          title: "Expose /health/live and /health/ready router",
          instruction:
            "Append `create_health_router` to `src/shiprag/health.py` serving `GET /health/live` (`200`) and `GET /health/ready` (`200` or `503` on degraded checks).",
          why: "Keeping `/health/live` dependency-free stops Kubernetes from restart-looping healthy pods during a brief upstream LLM outage, while `/health/ready` pulls degraded pods out of rotation.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/health.py (append create_health_router)",
              source: `def create_health_router(state: ReadinessState) -> APIRouter:
    router = APIRouter()

    @router.get("/health/live")
    def live() -> dict[str, str]:
        return {"status": "alive"}

    @router.get("/health/ready")
    def ready() -> JSONResponse:
        ok, checks = state.evaluate()
        payload = {
            "status": "ready" if ok else "degraded",
            "checks": [c.model_dump() for c in checks],
        }
        return JSONResponse(status_code=200 if ok else 503, content=payload)

    return router`,
            },
          ],
        },
        {
          title: "Verify probe exception handling",
          instruction:
            "Confirm `_probe_upstream_cached` catches exceptions and converts them to `ok=False` so `/health/ready` returns a structured `503` JSON payload instead of a `500` traceback.",
          why: "Load balancers and readiness controllers expect deterministic `503` status codes with diagnostic check details.",
        },
      ],
      test: [
        {
          title: "Test liveness, cached readiness probes, and 503 degradation",
          instruction:
            "Create `tests/test_health.py` verifying `/health/live` stays `200`, `/health/ready` caches upstream probes within TTL, and returns `503` when upstream fails.",
          why: "Testing with an injectable `clock` verifies TTL caching deterministically without `time.sleep`.",
          code: [
            {
              lang: "python",
              file: "tests/test_health.py",
              source: `from fastapi import FastAPI
from fastapi.testclient import TestClient

from shiprag.health import ReadinessState, create_health_router


def test_liveness_stays_200_even_when_upstream_fails() -> None:
    state = ReadinessState(
        prompt_check=lambda: True,
        config_check=lambda: True,
        upstream_probe=lambda: False,
    )
    app = FastAPI()
    app.include_router(create_health_router(state))
    client = TestClient(app)

    assert client.get("/health/live").status_code == 200
    r_ready = client.get("/health/ready")
    assert r_ready.status_code == 503
    assert r_ready.json()["status"] == "degraded"


def test_readiness_caches_upstream_probe_within_ttl() -> None:
    now = 100.0
    probe_calls = 0

    def probe() -> bool:
        nonlocal probe_calls
        probe_calls += 1
        return True

    state = ReadinessState(
        prompt_check=lambda: True,
        config_check=lambda: True,
        upstream_probe=probe,
        cache_ttl_seconds=15.0,
        clock=lambda: now,
    )
    app = FastAPI()
    app.include_router(create_health_router(state))
    client = TestClient(app)

    assert client.get("/health/ready").status_code == 200
    assert client.get("/health/ready").status_code == 200
    assert probe_calls == 1

    now = 120.0
    assert client.get("/health/ready").status_code == 200
    assert probe_calls == 2


def test_readiness_returns_503_when_prompt_registry_unhealthy() -> None:
    state = ReadinessState(
        prompt_check=lambda: False,
        config_check=lambda: True,
        upstream_probe=lambda: True,
    )
    app = FastAPI()
    app.include_router(create_health_router(state))
    resp = TestClient(app).get("/health/ready")
    assert resp.status_code == 503
    assert resp.json()["checks"][0]["ok"] is False`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`24 passed`",
        },
      ],
      commit: "feat(deployment-18): liveness and cached dependency readiness endpoints",
    },
    19: {
      goal: "Expose Prometheus request, latency, and error metrics at GET /metrics and evaluate SLO alert rules for error rates above 2% and p95 latency above 2.5s.",
      steps: [
        {
          title: "Implement TelemetryMiddleware and /metrics endpoint",
          instruction:
            "Create `src/shiprag/telemetry.py` with `ShipRAGMetrics` (`shiprag_requests_total`, `shiprag_request_duration_seconds`, `shiprag_errors_total`), `TelemetryMiddleware`, and `mount_metrics_endpoint`.",
          why: "Scoping Prometheus counters and histograms to a per-app `CollectorRegistry` gives clean `/metrics` output in production while keeping parallel test runs isolated.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/telemetry.py",
              source: `import math
import time

from fastapi import FastAPI, Response
from prometheus_client import (
    CONTENT_TYPE_LATEST,
    CollectorRegistry,
    Counter,
    Histogram,
    generate_latest,
)
from pydantic import BaseModel
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request


class ShipRAGMetrics:
    """Prometheus metrics bundle for ShipRAG request rate, latency, and errors."""

    def __init__(self, registry: CollectorRegistry | None = None) -> None:
        self.registry = registry or CollectorRegistry()
        self.requests_total = Counter(
            "shiprag_requests_total",
            "Total HTTP requests handled by ShipRAG",
            labelnames=["method", "path", "status"],
            registry=self.registry,
        )
        self.request_duration_seconds = Histogram(
            "shiprag_request_duration_seconds",
            "HTTP request latency in seconds",
            labelnames=["path"],
            buckets=(0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0),
            registry=self.registry,
        )
        self.errors_total = Counter(
            "shiprag_errors_total",
            "Total failed HTTP requests (5xx or unhandled exceptions)",
            labelnames=["path", "error_type"],
            registry=self.registry,
        )


class TelemetryMiddleware(BaseHTTPMiddleware):
    """Records Prometheus counters and duration histograms for every request."""

    def __init__(self, app, metrics: ShipRAGMetrics) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.metrics = metrics

    async def dispatch(self, request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
        start = time.perf_counter()
        path = request.url.path
        try:
            response = await call_next(request)
        except Exception as exc:
            elapsed = time.perf_counter() - start
            self.metrics.requests_total.labels(request.method, path, "500").inc()
            self.metrics.request_duration_seconds.labels(path).observe(elapsed)
            self.metrics.errors_total.labels(path, type(exc).__name__).inc()
            raise

        elapsed = time.perf_counter() - start
        self.metrics.requests_total.labels(request.method, path, str(response.status_code)).inc()
        self.metrics.request_duration_seconds.labels(path).observe(elapsed)
        if response.status_code >= 500:
            self.metrics.errors_total.labels(path, f"http_{response.status_code}").inc()
        return response


def mount_metrics_endpoint(app: FastAPI, metrics: ShipRAGMetrics) -> None:
    @app.get("/metrics")
    def metrics_endpoint() -> Response:
        return Response(content=generate_latest(metrics.registry), media_type=CONTENT_TYPE_LATEST)`,
            },
          ],
        },
        {
          title: "Add SLOAlertEvaluator checking error-rate > 2% and p95 > 2.5s",
          instruction:
            "Append `AlertFiring` and `SLOAlertEvaluator` (`evaluate`) to `src/shiprag/telemetry.py`.",
          why: "Evaluating the same SLO thresholds in Python lets automated canary gates and unit tests verify alert conditions without spinning up a Prometheus server.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/telemetry.py (append SLOAlertEvaluator)",
              source: `class AlertFiring(BaseModel):
    name: str
    severity: str
    value: float
    threshold: float
    summary: str


class SLOAlertEvaluator:
    """Evaluates error-rate (> 2%) and p95 latency (> 2.5s) SLO alert rules."""

    def __init__(self, max_error_rate: float = 0.02, max_p95_seconds: float = 2.5) -> None:
        self.max_error_rate = max_error_rate
        self.max_p95_seconds = max_p95_seconds

    @staticmethod
    def p95(samples: list[float]) -> float:
        if not samples:
            return 0.0
        ordered = sorted(samples)
        idx = max(0, math.ceil(0.95 * len(ordered)) - 1)
        return ordered[idx]

    def evaluate(
        self,
        total_requests: int,
        error_requests: int,
        latencies_seconds: list[float],
    ) -> list[AlertFiring]:
        alerts: list[AlertFiring] = []
        error_rate = (error_requests / total_requests) if total_requests > 0 else 0.0
        if error_rate > self.max_error_rate:
            alerts.append(
                AlertFiring(
                    name="ShipRAGHighErrorRate",
                    severity="critical",
                    value=round(error_rate, 4),
                    threshold=self.max_error_rate,
                    summary=f"Error rate {error_rate:.2%} exceeded {self.max_error_rate:.2%}",
                )
            )
        p95_val = self.p95(latencies_seconds)
        if p95_val > self.max_p95_seconds:
            alerts.append(
                AlertFiring(
                    name="ShipRAGHighLatencyP95",
                    severity="warning",
                    value=round(p95_val, 4),
                    threshold=self.max_p95_seconds,
                    summary=f"p95 latency {p95_val:.2f}s exceeded {self.max_p95_seconds:.2f}s",
                )
            )
        return alerts`,
            },
          ],
        },
        {
          title: "Create ops/alerts.yml PrometheusRule alerts",
          instruction:
            "Create `ops/alerts.yml` defining `ShipRAGHighErrorRate` (`> 0.02`) and `ShipRAGHighLatencyP95` (`> 2.5`).",
          why: "Checking Prometheus alert expressions into Git keeps dashboard thresholds synchronized with application SLO tests.",
          code: [
            {
              lang: "yaml",
              file: "ops/alerts.yml",
              source: `groups:
  - name: shiprag-slo-alerts
    rules:
      - alert: ShipRAGHighErrorRate
        expr: |
          sum(rate(shiprag_errors_total[5m]))
          / clamp_min(sum(rate(shiprag_requests_total[5m])), 1) > 0.02
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "ShipRAG error rate exceeded 2% SLO"

      - alert: ShipRAGHighLatencyP95
        expr: |
          histogram_quantile(
            0.95,
            sum(rate(shiprag_request_duration_seconds_bucket[5m])) by (le)
          ) > 2.5
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "ShipRAG p95 request latency exceeded 2.5s SLO"`,
            },
          ],
        },
      ],
      test: [
        {
          title: "Test /metrics exposition, SLOAlertEvaluator, and ops/alerts.yml",
          instruction:
            "Create `tests/test_telemetry.py` testing Prometheus `/metrics` output, alert firing above 2% error rate or 2.5s p95, and `ops/alerts.yml` parsing.",
          why: "Testing metrics exposition and alert evaluation confirms observability signals match documented SLOs.",
          code: [
            {
              lang: "python",
              file: "tests/test_telemetry.py",
              source: `from pathlib import Path

import yaml
from fastapi.testclient import TestClient

from shiprag.app import create_app
from shiprag.telemetry import (
    SLOAlertEvaluator,
    ShipRAGMetrics,
    TelemetryMiddleware,
    mount_metrics_endpoint,
)


def test_metrics_endpoint_records_requests_and_duration() -> None:
    metrics = ShipRAGMetrics()
    app = create_app(lambda q, m: "ok")
    app.add_middleware(TelemetryMiddleware, metrics=metrics)
    mount_metrics_endpoint(app, metrics)

    client = TestClient(app)
    assert client.post("/v1/ask", json={"query": "hi"}).status_code == 200
    body = client.get("/metrics").text
    assert "shiprag_requests_total" in body
    assert "shiprag_request_duration_seconds" in body


def test_slo_alert_evaluator_fires_on_breach() -> None:
    evaluator = SLOAlertEvaluator(max_error_rate=0.02, max_p95_seconds=2.5)
    assert evaluator.evaluate(100, 1, [0.2] * 95 + [1.2] * 5) == []

    alerts = evaluator.evaluate(100, 5, [0.4] * 90 + [3.1] * 10)
    names = {a.name for a in alerts}
    assert names == {"ShipRAGHighErrorRate", "ShipRAGHighLatencyP95"}


def test_ops_alerts_yml_defines_both_slo_rules() -> None:
    rules_doc = yaml.safe_load(Path("ops/alerts.yml").read_text(encoding="utf-8"))
    rules = rules_doc["groups"][0]["rules"]
    assert [r["alert"] for r in rules] == ["ShipRAGHighErrorRate", "ShipRAGHighLatencyP95"]`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`27 passed`",
        },
      ],
      commit: "feat(deployment-19): Prometheus metrics endpoint and SLO alert rules",
    },
    20: {
      goal: "Maintain an immutable releases.json ledger pairing image tag, prompt version, and model snapshot with automatic post-deploy health-gate rollback and a shiprag rollback command.",
      steps: [
        {
          title: "Implement ReleaseRecord and ReleaseLedger with post-deploy gate",
          instruction:
            "Create `src/shiprag/release.py` with `ReleaseRecord`, `RollbackError`, and `ReleaseLedger` (`deploy_with_gate`, `active_release`, `rollback`) backed by `releases.json`.",
          why: "Pairing image tag, prompt version, and model snapshot in one ledger guarantees a rollback restores the complete working configuration rather than leaving mismatched prompts or models behind.",
          code: [
            {
              lang: "python",
              file: "src/shiprag/release.py",
              source: `import json
from collections.abc import Callable
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

from pydantic import BaseModel


class RollbackError(RuntimeError):
    """Raised when no previous healthy release exists to roll back to."""


class ReleaseRecord(BaseModel):
    release_id: str
    image_tag: str
    prompt_version: str
    model_snapshot: str
    status: Literal["active", "previous", "rolled_back", "failed"]
    created_at: str


class ReleaseLedger:
    """Immutable release ledger supporting health-gated deploys and rollbacks."""

    def __init__(self, ledger_path: Path) -> None:
        self.ledger_path = ledger_path

    def load(self) -> list[ReleaseRecord]:
        if not self.ledger_path.exists():
            return []
        raw = json.loads(self.ledger_path.read_text(encoding="utf-8"))
        return [ReleaseRecord(**item) for item in raw]

    def save(self, records: list[ReleaseRecord]) -> None:
        self.ledger_path.parent.mkdir(parents=True, exist_ok=True)
        payload = [r.model_dump() for r in records]
        self.ledger_path.write_text(json.dumps(payload, indent=2) + "\\n", encoding="utf-8")

    def active_release(self) -> ReleaseRecord | None:
        for rec in reversed(self.load()):
            if rec.status == "active":
                return rec
        return None

    def deploy_with_gate(
        self,
        release_id: str,
        image_tag: str,
        prompt_version: str,
        model_snapshot: str,
        health_fn: Callable[[], int],
    ) -> ReleaseRecord:
        records = self.load()
        prev_active = [r for r in records if r.status == "active"]
        candidate = ReleaseRecord(
            release_id=release_id,
            image_tag=image_tag,
            prompt_version=prompt_version,
            model_snapshot=model_snapshot,
            status="active",
            created_at=datetime.now(timezone.utc).isoformat(),
        )

        if health_fn() != 200:
            candidate.status = "failed"
            records.append(candidate)
            self.save(records)
            return prev_active[-1] if prev_active else candidate

        for r in prev_active:
            r.status = "previous"
        records.append(candidate)
        self.save(records)
        return candidate

    def rollback(self) -> ReleaseRecord:
        records = self.load()
        current_idx = next(
            (i for i in range(len(records) - 1, -1, -1) if records[i].status == "active"),
            None,
        )
        previous_idx = next(
            (i for i in range(len(records) - 1, -1, -1) if records[i].status == "previous"),
            None,
        )
        if previous_idx is None:
            raise RollbackError("No previous known-good release found in ledger.")

        if current_idx is not None:
            records[current_idx].status = "rolled_back"
        records[previous_idx].status = "active"
        self.save(records)
        return records[previous_idx]`,
            },
          ],
        },
        {
          title: "Create scripts/rollback.py and wire shiprag rollback CLI",
          instruction:
            "Create `scripts/rollback.py` and add the `rollback` command to `src/shiprag/cli.py` invoking `ReleaseLedger.rollback()`.",
          why: "One-command rollback eliminates manual YAML hunting during an incident.",
          code: [
            {
              lang: "python",
              file: "scripts/rollback.py",
              source: `from pathlib import Path
import sys

from shiprag.release import ReleaseLedger, RollbackError


def main(ledger_path: Path = Path("releases.json")) -> int:
    ledger = ReleaseLedger(ledger_path)
    try:
        restored = ledger.rollback()
    except RollbackError as exc:
        print(f"Rollback failed: {exc}", file=sys.stderr)
        return 1
    print(
        f"Rolled back to {restored.release_id} "
        f"(image={restored.image_tag}, prompt={restored.prompt_version}, model={restored.model_snapshot})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())`,
            },
            {
              lang: "python",
              file: "src/shiprag/cli.py (append rollback command)",
              source: `from pathlib import Path

from .release import ReleaseLedger, RollbackError


@app.command()
def rollback(ledger_path: Path = Path("releases.json")) -> None:
    """Restore the previous known-good ShipRAG release from releases.json."""
    ledger = ReleaseLedger(ledger_path)
    try:
        restored = ledger.rollback()
    except RollbackError as exc:
        print(f"[red]Rollback failed:[/red] {exc}")
        raise typer.Exit(code=1) from exc
    print(
        f"[green]Rolled back to {restored.release_id}[/green] "
        f"(image={restored.image_tag}, prompt={restored.prompt_version}, model={restored.model_snapshot})"
    )`,
            },
          ],
        },
        {
          title: "Review atomic rollback state transitions",
          instruction:
            "Check that `deploy_with_gate` preserves prior `active` entries when `health_fn() != 200`, recording the failed candidate as `status='failed'`.",
          why: "Recording failed deployment attempts preserves an audit trail without ever promoting broken artifacts.",
        },
      ],
      test: [
        {
          title: "Test health-gated deploys and one-command CLI rollback",
          instruction:
            "Create `tests/test_release.py` verifying automatic health-gate rejection, manual `shiprag rollback` via `CliRunner`, and `scripts/rollback.py`.",
          why: "Proving both automated gate rejection and manual CLI rollback guarantees safe recovery under pressure.",
          code: [
            {
              lang: "python",
              file: "tests/test_release.py",
              source: `from pathlib import Path

from typer.testing import CliRunner

from shiprag.cli import app
from shiprag.release import ReleaseLedger


def test_health_gate_rejects_unhealthy_deploy(tmp_path: Path) -> None:
    ledger = ReleaseLedger(tmp_path / "releases.json")
    r1 = ledger.deploy_with_gate(
        "rel-1", "shiprag:1.0.0", "1.0.0", "gpt-4.1-mini-2025-04-14", lambda: 200
    )
    assert r1.status == "active"

    # Unhealthy rel-2 returns 503 -> active release stays rel-1.
    outcome = ledger.deploy_with_gate(
        "rel-2", "shiprag:1.1.0", "1.1.0", "gpt-4.1-mini-2025-04-14", lambda: 503
    )
    assert outcome.release_id == "rel-1"
    assert ledger.active_release() is not None
    assert ledger.active_release().release_id == "rel-1"


def test_cli_rollback_restores_previous_release(tmp_path: Path) -> None:
    ledger_path = tmp_path / "releases.json"
    ledger = ReleaseLedger(ledger_path)
    ledger.deploy_with_gate("rel-1", "shiprag:1.0.0", "1.0.0", "gpt-4.1-mini-2025-04-14", lambda: 200)
    ledger.deploy_with_gate("rel-2", "shiprag:1.1.0", "1.1.0", "gpt-4.1-mini-2025-04-14", lambda: 200)

    runner = CliRunner()
    res = runner.invoke(app, ["rollback", "--ledger-path", str(ledger_path)])
    assert res.exit_code == 0
    assert "Rolled back to rel-1" in res.stdout
    assert ledger.active_release().release_id == "rel-1"


def test_rollback_errors_cleanly_without_previous_release(tmp_path: Path) -> None:
    ledger_path = tmp_path / "releases.json"
    ledger = ReleaseLedger(ledger_path)
    ledger.deploy_with_gate("rel-1", "shiprag:1.0.0", "1.0.0", "gpt-4.1-mini-2025-04-14", lambda: 200)

    res = CliRunner().invoke(app, ["rollback", "--ledger-path", str(ledger_path)])
    assert res.exit_code == 1`,
            },
            { lang: "bash", source: `uv run pytest -q` },
          ],
          expected: "`30 passed`",
        },
        {
          title: "Verify the ShipRAG CLI and Docker build",
          instruction:
            "Run `uv run shiprag --help` to confirm both `serve` and `rollback` commands are registered cleanly.",
          why: "Confirming the packaged CLI runs without import errors validates the completed ShipRAG distribution.",
          code: [{ lang: "bash", source: `uv run shiprag --help` }],
          expected: "Typer help output listing `hello`, `serve`, and `rollback`.",
        },
      ],
      commit: "feat(deployment-20): release manifest ledger and one-command rollback",
    },
  },
  finale: {
    summary:
      "ShipRAG is complete: a container-ready FastAPI AI service engineered for progressive delivery, featuring configurable Ollama/OpenAI backends and Docker Compose, ASGI in-flight concurrency tracking and Kubernetes HPA, least-connections SSE load balancing with X-Instance-ID headers, deterministic SHA-256 canary routing, hot-reloadable feature flags with kill-switches, content-hashed YAML prompts, pinned model snapshot cutover checks, cached readiness health probes, Prometheus SLO metrics and alerts, and an immutable release ledger with one-command rollback.",
    checklist: [
      "Switchable local Ollama and cloud OpenAI LLMProvider with docker-compose.yml (11)",
      "InflightMiddleware Prometheus gauge and Kubernetes HPA scaling 2 to 10 pods (12)",
      "Least-connections Nginx config with proxy_buffering off for SSE and X-Instance-ID (13)",
      "Deterministic SHA-256 CanaryRouter with X-Canary-Override and X-Release-Track (14)",
      "Hot-reloadable runtime FeatureFlags with kill-switches and allowlists (15)",
      "Content-hashed YAML PromptRegistry catching unversioned prompt edits (16)",
      "ModelRegistry pinning immutable snapshots (gpt-4.1-mini-2025-04-14) and GGUF digests (17)",
      "Separate GET /health/live and TTL-cached GET /health/ready returning 503 when degraded (18)",
      "Prometheus GET /metrics endpoint and SLOAlertEvaluator (>2% error rate, >2.5s p95) (19)",
      "Immutable releases.json ledger with post-deploy health gate and shiprag rollback (20)",
    ],
    nextIdeas: [
      "Automate `ModelRegistry.run_cutover_smoke_check` and `ReleaseLedger.deploy_with_gate` inside a GitHub Actions CD workflow.",
      "Replace `FeatureFlags.reload()` manual triggers with a background file-watcher or Redis pub/sub listener.",
      "Integrate ShipRAG's `X-Release-Track` header with PulseAPI's structured JSON observability logs.",
    ],
  },
};

export default deployment;
