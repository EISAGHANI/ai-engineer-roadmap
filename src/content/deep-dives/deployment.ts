import type { DeepDive } from "./types";

const deepDives: Record<string, DeepDive> = {
  "deployment-01": {
    minutes: 5,
    intro:
      "Docker turns your application into an **image**: a read-only bundle of the operating system libraries, the language runtime, your dependencies and your code. Running that image gives you a **container**, an isolated process that behaves the same on your laptop, in CI and on a cloud server. For an AI engineer this ends the classic \"works on my machine\" problem: the exact Python version, the exact `torch` or `anthropic` package and the exact system libraries travel together. Almost every hosting option you will meet later (Compose, Kubernetes, serverless containers, GPU clouds) starts from a container image, so writing a good Dockerfile is a skill you use constantly.",
    sections: [
      {
        id: "image-vs-container",
        heading: "Images, layers and containers",
        blocks: [
          {
            type: "p",
            text: "A Dockerfile is a recipe. Each instruction (`FROM`, `COPY`, `RUN`) produces a **layer**, a snapshot of the file changes it made. Stacked together, the layers form the image. When you run the image, Docker adds a thin writable layer on top and starts your process inside its own filesystem, network and process namespace. Stop and delete the container and that writable layer is gone; the image stays untouched.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Dockerfile", sub: "the recipe, in your repo" },
                { label: "docker build", sub: "runs each step, caches layers" },
                { label: "Image", sub: "immutable, tagged rag-api:1.4.0", highlight: true },
                { label: "Registry", sub: "GHCR, Docker Hub, ECR, ACR" },
                { label: "Container", sub: "a running instance anywhere" },
              ],
              edges: ["build", "tag", "push", "pull + run"],
              note: "Build once, then run the same image in every environment.",
            },
            caption:
              "The life of an image: you build it from a Dockerfile, push it to a registry, and any machine with Docker can pull it and start identical containers.",
          },
          {
            type: "p",
            text: "Containers are not virtual machines. They share the host's kernel, which is why they start in about the time it takes your process to start and why you can run many on one server. The isolation is good enough for packaging and deployment, but a container is not a security boundary you should rely on alone.",
          },
        ],
      },
      {
        id: "multi-stage-example",
        heading: "A worked example: a lean image for a Python API",
        blocks: [
          {
            type: "p",
            text: "Layer caching is the key to fast builds. Docker reuses a cached layer as long as the instruction and its inputs have not changed; once one layer changes, every layer after it is rebuilt. So you copy `requirements.txt` and install dependencies first, then copy the code that changes on every commit. A **multi-stage build** goes one step further: you install everything in a build stage and copy only the finished virtual environment into a clean final stage, leaving compilers and caches behind.",
          },
          {
            type: "code",
            lang: "dockerfile",
            caption: "Multi-stage Dockerfile for a FastAPI RAG service",
            source: `# ---- build stage: install dependencies into a virtualenv ----
FROM python:3.12-slim AS build
WORKDIR /app
RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ---- final stage: only the runtime and the code ----
FROM python:3.12-slim
WORKDIR /app
COPY --from=build /opt/venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH" PYTHONUNBUFFERED=1
COPY src/ ./src/
RUN useradd --create-home app
USER app
EXPOSE 8000
CMD ["uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]`,
          },
          {
            type: "code",
            lang: "bash",
            caption: ".dockerignore keeps junk and secrets out of the build context",
            source: `# .dockerignore
.git
.env
.venv/
__pycache__/
*.pyc
data/
models/          # weights are downloaded or mounted, not baked in
notebooks/`,
          },
        ],
      },
      {
        id: "daily-commands",
        heading: "The commands you will use every day",
        blocks: [
          {
            type: "table",
            headers: ["Command", "What it does"],
            rows: [
              ["`docker build -t rag-api:1.4.0 .`", "Builds an image from the Dockerfile in the current folder and tags it."],
              ["`docker run --rm -p 8000:8000 --env-file .env rag-api:1.4.0`", "Starts a container, maps port 8000 and injects settings at runtime."],
              ["`docker ps` / `docker logs -f <id>`", "Lists running containers and follows one container's output."],
              ["`docker exec -it <id> sh`", "Opens a shell inside a running container for debugging."],
              ["`docker image ls` / `docker history rag-api:1.4.0`", "Shows image sizes and which layer added what."],
              ["`docker push ghcr.io/you/rag-api:1.4.0`", "Uploads the image to a registry so servers can pull it."],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Tag with something traceable",
            text: "Use a version number or the Git commit SHA as the tag. When something breaks in production you can then answer \"which code is running?\" in one look, and rolling back means running an older tag.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Copying the whole repo before installing dependencies.** Every code change then reinstalls every package.",
              "**Baking `.env` or API keys into the image.** Deleting them in a later layer does not remove them from earlier layers.",
              "**Running as root.** If the app is compromised, the attacker gets root inside the container.",
              "**Writing important data inside the container.** It disappears with the container; use volumes or a database.",
              "**Using `latest` in production.** It moves, so two servers can silently run different code.",
            ],
          },
        ],
      },
      {
        id: "ai-images",
        heading: "Docker for AI workloads: weights, GPUs and size",
        blocks: [
          {
            type: "p",
            text: "AI images get big fast. A GPU image based on a CUDA runtime plus `torch` can run to several gigabytes before you add a single model. Every new server has to pull that before it can serve traffic, which slows deployments and autoscaling. Two decisions matter most: which base image you start from, and where model weights live.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Weights baked into the image",
                items: [
                  "Container starts without any download",
                  "Image is huge; every push and pull is slow",
                  "Changing the model means rebuilding the image",
                ],
              },
              right: {
                title: "Weights loaded at startup",
                items: [
                  "Small image, fast builds and pulls",
                  "Pulled from a bucket, model hub or shared volume",
                  "Pin the exact revision so startups are reproducible",
                ],
                highlight: true,
              },
              note: "API-only apps (calling a hosted LLM) need no weights at all: keep those images slim.",
            },
            caption:
              "For most teams, keeping weights out of the image and loading a pinned revision at startup gives faster pipelines. Baking them in can make sense for small models that must start instantly.",
          },
          {
            type: "p",
            text: "To use a GPU inside a container, the host needs NVIDIA drivers and the NVIDIA Container Toolkit; then `docker run --gpus all ...` exposes the GPU. The CUDA version inside the image must be supported by the host driver, which is a frequent source of \"works on one server, crashes on another\" bugs.",
          },
        ],
      },
    ],
    takeaways: [
      "An image is the immutable recipe output; a container is a running instance of it.",
      "Order Dockerfile steps from rarely changing to often changing so the layer cache works.",
      "Multi-stage builds and `.dockerignore` keep images small and free of secrets.",
      "Inject secrets and settings at runtime, and tag images with versions or commit SHAs.",
      "For AI services, keep model weights out of the image unless instant startup really matters.",
    ],
  },

  "deployment-02": {
    minutes: 5,
    intro:
      "A real AI app is rarely one container. A RAG service typically needs the API, a background worker for ingestion, Postgres with `pgvector` or a vector database, and Redis for queues or caching. Docker Compose describes all of them in one `compose.yaml` and starts them with `docker compose up`. You get a repeatable local environment that any teammate can start in one command, a clean setup for integration tests in CI, and a reasonable way to run a small production app on a single server. This deep dive covers how Compose wires services together, a worked example, and the traps that catch most people.",
    sections: [
      {
        id: "how-compose-works",
        heading: "How Compose wires services together",
        blocks: [
          {
            type: "p",
            text: "Compose reads `compose.yaml` and creates a **project** named after the folder. For that project it creates a private network and attaches every service to it. Inside that network each service is reachable by its name: the API connects to `postgresql://db:5432`, not to `localhost`. Named volumes hold data that must survive restarts, and `ports` publishes a container port on your machine so your browser can reach it.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["docker compose", "db", "api"],
              steps: [
                { from: 0, to: 1, label: "create network, start db" },
                { from: 1, to: 1, label: "healthcheck: pg_isready until it passes" },
                { from: 1, to: 0, label: "healthy", reply: true },
                { from: 0, to: 2, label: "start api (depends_on healthy)" },
                { from: 2, to: 1, label: "connect to db:5432" },
                { from: 1, to: 2, label: "connection accepted", reply: true },
              ],
            },
            caption:
              "With `depends_on` plus `condition: service_healthy`, Compose waits until the database health check passes before starting the API, so the API's first connection does not fail.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: API, worker, vector store and a local model",
        blocks: [
          {
            type: "p",
            text: "This file builds one image for both the API and the worker (they just run different commands), uses `pgvector` for retrieval, and adds an optional Ollama service behind a **profile**, so it only starts when you ask for it. The GPU reservation lets the model container use an NVIDIA GPU on hosts that have one.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "compose.yaml for a local RAG stack",
            source: `services:
  api:
    build: .
    ports: ["8000:8000"]
    env_file: .env
    environment:
      DATABASE_URL: postgresql://postgres:dev@db:5432/rag
    depends_on:
      db: { condition: service_healthy }
  worker:
    build: .
    command: python -m src.worker
    env_file: .env
    environment:
      DATABASE_URL: postgresql://postgres:dev@db:5432/rag
    depends_on:
      db: { condition: service_healthy }
  db:
    image: pgvector/pgvector:pg17
    environment: { POSTGRES_PASSWORD: dev, POSTGRES_DB: rag }
    volumes: ["pgdata:/var/lib/postgresql/data"]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
  ollama:
    image: ollama/ollama
    profiles: [local-llm]          # only with --profile local-llm
    volumes: ["ollama:/root/.ollama"]
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
volumes:
  pgdata:
  ollama:`,
          },
          {
            type: "table",
            headers: ["Command", "Effect"],
            rows: [
              ["`docker compose up -d --build`", "Rebuild changed images and start everything in the background."],
              ["`docker compose --profile local-llm up -d`", "Also start services that belong to the `local-llm` profile."],
              ["`docker compose logs -f api`", "Follow the logs of one service."],
              ["`docker compose exec db psql -U postgres rag`", "Open a SQL shell inside the running database container."],
              ["`docker compose down`", "Stop and remove containers and the network; named volumes stay."],
              ["`docker compose down -v`", "Also delete named volumes, so your local data is gone."],
            ],
          },
        ],
      },
      {
        id: "environments",
        heading: "Dev, CI and a small production server",
        blocks: [
          {
            type: "p",
            text: "Compose automatically merges `compose.override.yaml` on top of `compose.yaml` if it exists. Teams use that for developer conveniences such as mounting the source folder for hot reload or exposing the database port, while the base file stays close to what runs in production. You can also pass several files explicitly with `-f`, for example a `compose.prod.yaml` with restart policies and no published database port.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Use the same Compose file in CI to start real Postgres and Redis for integration tests, then `docker compose down -v` at the end.",
              "Add `restart: unless-stopped` on a single production server so services come back after a crash or reboot.",
              "Keep a `.env.example` in Git and the real `.env` out of it.",
            ],
          },
        ],
      },
      {
        id: "traps",
        heading: "Traps that catch almost everyone",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Using `localhost` between services.** Inside a container, `localhost` is the container itself; use the service name.",
              "**Relying on `depends_on` without a health condition.** It only orders startup; the database may not accept connections yet.",
              "**Publishing database ports in production.** Services talk over the internal network; only the API or proxy needs `ports`.",
              "**Running `down -v` by habit.** It wipes your local vector index and you will spend an hour re-ingesting documents.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Compose is single-host",
            text: "Compose runs everything on one machine. It restarts crashed containers, but it does not move them to another server, balance across machines or do rolling updates. When you need those, move to Kubernetes or a managed container platform, ideally reusing the same images.",
          },
        ],
      },
      {
        id: "ai-angle",
        heading: "Why AI engineers lean on Compose",
        blocks: [
          {
            type: "p",
            text: "AI apps have more moving parts than a typical CRUD API: an ingestion worker, an embedding step, a vector store, often a local model for offline testing, sometimes an observability tool such as a tracing UI. Compose lets you capture that whole stack in one reviewed file. A new teammate clones the repo, copies `.env.example` to `.env`, runs one command and has the same retrieval pipeline you have, which makes bugs reproducible and eval results comparable.",
          },
        ],
      },
    ],
    takeaways: [
      "Compose describes a multi-container app in one `compose.yaml` and starts it with one command.",
      "Services reach each other by service name on a private network, never via `localhost`.",
      "Use health checks with `depends_on` so services start in a truly ready order.",
      "Named volumes keep data; `down -v` deletes it.",
      "Compose fits local dev, CI and single-server apps; multi-server production needs an orchestrator.",
    ],
  },
  "deployment-03": {
    minutes: 6,
    intro:
      "Kubernetes runs containers on a cluster of machines and keeps them running the way you described. You do not tell it \"start a container on server 3\"; you declare \"I want three copies of `rag-api:1.4.0`, reachable at one address\", and its controllers work continuously to make reality match. For AI engineers this matters once one server is no longer enough: you need several replicas behind a load balancer, rolling updates without downtime, automatic restarts, and scheduling onto GPU nodes. This deep dive covers the core objects, the commands you will use, and when Kubernetes is worth its complexity.",
    sections: [
      {
        id: "reconciliation",
        heading: "Desired state and the reconciliation loop",
        blocks: [
          {
            type: "p",
            text: "Everything in Kubernetes is an object stored in the API server: you submit YAML manifests with `kubectl apply`, and controllers watch those objects. Each controller runs the same loop: read the desired state, observe the actual state, act to close the gap. If a node dies and takes a pod with it, the Deployment's controller notices there are two pods instead of three and creates a new one; the scheduler picks a node with enough free CPU, memory or GPUs for it.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Your manifest", sub: "replicas: 3, image: rag-api:1.4.0" },
                { label: "API server", sub: "stores the desired state" },
                { label: "Controllers", sub: "compare desired vs actual", highlight: true },
                { label: "Scheduler + kubelet", sub: "place and run pods on nodes" },
              ],
              edges: ["kubectl apply", "watch", "create pods"],
              note: "The loop never stops: crashes, node failures and updates are all just gaps to close.",
            },
            caption:
              "You declare what you want; controllers keep comparing it with what is running and create, delete or replace pods until both match.",
          },
        ],
      },
      {
        id: "core-objects",
        heading: "The objects you actually need",
        blocks: [
          {
            type: "table",
            headers: ["Object", "What it is", "Typical use in an AI app"],
            rows: [
              ["Pod", "One or more containers that share a network address and volumes", "One API instance; rarely created directly"],
              ["Deployment", "Keeps N identical pods running and replaces them gradually on updates", "The stateless API and workers"],
              ["Service", "A stable name and virtual IP that balances across matching pods", "`http://rag-api` for other services"],
              ["Ingress / Gateway", "HTTP routing from outside the cluster, often with TLS", "`api.example.com` to the API Service"],
              ["ConfigMap / Secret", "Configuration and sensitive values injected as env vars or files", "Model names, provider API keys"],
              ["Job / CronJob", "Pods that run to completion, once or on a schedule", "Nightly re-embedding, eval runs"],
              ["Namespace", "A folder for objects, with its own quotas and permissions", "Separate `staging` and `production`"],
            ],
          },
          {
            type: "p",
            text: "Pods and Deployments are connected to Services by **labels**, not by names. The Service from the concept card selects `app: rag-api`; any pod with that label receives traffic, as long as its readiness probe passes. Getting a label wrong is a classic reason for a Service that answers with connection errors.",
          },
        ],
      },
      {
        id: "kubectl-session",
        heading: "A worked example: deploy, inspect, update",
        blocks: [
          {
            type: "code",
            lang: "bash",
            caption: "A typical kubectl session for the rag-api Deployment",
            source: `kubectl apply -f k8s/                          # create or update everything in the folder
kubectl get pods -l app=rag-api                 # are 3 pods Running and READY 1/1?
kubectl describe pod rag-api-7c9d6-x2k4p        # events: image pull errors, failed probes, OOMKilled
kubectl logs -f deploy/rag-api                  # follow logs from one pod of the Deployment

# Roll out a new image and watch it replace pods one by one
kubectl set image deploy/rag-api api=ghcr.io/you/rag-api:1.5.0
kubectl rollout status deploy/rag-api

# Talk to the Service from your laptop without exposing it publicly
kubectl port-forward svc/rag-api 8080:80`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Keep manifests in Git",
            text: "Running `kubectl set image` is fine for learning, but in a real setup the image tag is changed in the manifest (or a Helm or Kustomize value) by your pipeline, so Git always shows what is deployed.",
          },
        ],
      },
      {
        id: "resources-and-gpus",
        heading: "Requests, limits and GPU scheduling",
        blocks: [
          {
            type: "p",
            text: "**Requests** are what the scheduler reserves for a pod; **limits** are the ceiling it may use. A container that exceeds its memory limit is killed (`OOMKilled`), which is a common surprise when a model or a large batch of embeddings loads into RAM. GPUs are requested as an extended resource such as `nvidia.com/gpu: 1`, which requires the NVIDIA device plugin on GPU nodes. GPUs are not shared between pods by default, so one pod gets the whole card.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "Container resources for a self-hosted model server",
            source: `resources:
  requests: { cpu: "2", memory: 16Gi }
  limits:
    memory: 24Gi
    nvidia.com/gpu: 1       # schedules only onto nodes that offer a GPU`,
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When Kubernetes is worth it",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "A managed platform is enough",
                items: [
                  "One or two services that call hosted LLM APIs",
                  "Small team without dedicated platform engineers",
                  "Traffic fits a few instances with built-in autoscaling",
                ],
              },
              right: {
                title: "Kubernetes pays off",
                items: [
                  "Many services, workers and scheduled jobs",
                  "Self-hosted models on a pool of GPU nodes",
                  "Need for canaries, custom autoscaling or strict isolation",
                ],
                highlight: true,
              },
              note: "Managed clusters (EKS, GKE, AKS) remove control-plane work, not the learning curve.",
            },
            caption:
              "Kubernetes solves real problems at scale but brings networking, security and upgrade work. Start simpler and move when the pain is concrete.",
          },
        ],
      },
    ],
    takeaways: [
      "Kubernetes keeps the actual state of your cluster matching the state you declare.",
      "Deployments manage replicated pods; Services give them one stable address via labels.",
      "Set resource requests and limits, and request GPUs explicitly with `nvidia.com/gpu`.",
      "Readiness probes keep traffic away from pods that are still loading.",
      "Adopt Kubernetes when you have the scale and the people for it, not by default.",
    ],
  },

  "deployment-04": {
    minutes: 5,
    intro:
      "A CI/CD pipeline is the automated path from a commit to running software. **Continuous integration (CI)** checks every push and pull request: lint, type checks, tests, evals, security scans and a build. **Continuous delivery or deployment (CD)** takes the artifact that passed and releases it to staging and production. For an AI engineer the pipeline is where quality becomes enforceable: a prompt edit, a new retrieval setting or a model upgrade goes through the same checks as code, and the exact image that was tested is the one that reaches users. This deep dive walks through the stages, a promotion example and the design choices that keep pipelines fast and trusted.",
    sections: [
      {
        id: "stages",
        heading: "The stages of a pipeline",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Push / pull request", sub: "a change to code, prompts or config" },
                { label: "CI checks", sub: "lint, types, tests, evals, scans" },
                { label: "Build artifact", sub: "image tagged with the commit SHA", highlight: true },
                { label: "Staging", sub: "deploy + smoke tests" },
                { label: "Production", sub: "same image, maybe after approval" },
              ],
              edges: ["trigger", "all green", "promote", "promote"],
              note: "Any red step stops everything after it.",
            },
            caption:
              "Every change takes the same route. The artifact is built once, then promoted unchanged from staging to production.",
          },
          {
            type: "table",
            headers: ["Term", "What is automated", "Who decides to release"],
            rows: [
              ["Continuous integration", "Checks and builds on every change, merged often into main", "Nobody releases yet"],
              ["Continuous delivery", "Every passing build is deployable and deployed to staging", "A person approves production"],
              ["Continuous deployment", "Every passing build goes all the way to production", "The pipeline itself"],
            ],
          },
        ],
      },
      {
        id: "promotion-example",
        heading: "A worked example: build once, promote by tag",
        blocks: [
          {
            type: "p",
            text: "The most important rule is that production runs exactly what you tested. Instead of rebuilding for each environment (and maybe picking up a newer dependency), you build one image tagged with the commit SHA and promote it. Environment differences come from configuration injected at runtime, not from different builds.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "Promotion script: the image is built once, then only re-tagged and deployed",
            source: `#!/usr/bin/env bash
set -euo pipefail
SHA=$(git rev-parse --short HEAD)
IMAGE=ghcr.io/you/rag-api

# CI: build and push once
docker build -t "$IMAGE:$SHA" .
docker push "$IMAGE:$SHA"

# CD to staging: deploy that exact tag, then smoke-test it
kubectl -n staging set image deploy/rag-api api="$IMAGE:$SHA"
kubectl -n staging rollout status deploy/rag-api
curl --fail https://staging.example.com/ready

# CD to production: the same image, no rebuild
kubectl -n production set image deploy/rag-api api="$IMAGE:$SHA"
kubectl -n production rollout status deploy/rag-api`,
          },
        ],
      },
      {
        id: "fast-and-trusted",
        heading: "Keeping the pipeline fast and trusted",
        blocks: [
          {
            type: "p",
            text: "A pipeline only protects you if people respect it. If it takes forty minutes or fails randomly, developers start merging around it. Speed and reliability are features, not polish.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Run cheap checks (lint, types, unit tests) first and in parallel so most failures show up within minutes.",
              "Cache dependencies and Docker layers between runs.",
              "Make the pipeline a required status check on the main branch.",
              "Quarantine or fix flaky tests immediately instead of re-running until green.",
              "Run smoke tests against staging after every deploy, not only unit tests before it.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Secrets in pipelines",
            text: "Pipelines hold the keys to production: registry credentials, cloud access, LLM provider keys. Limit which jobs can read which secrets, prefer short-lived credentials (for example OIDC federation to your cloud) over long-lived keys, and never print secrets in logs.",
          },
        ],
      },
      {
        id: "ai-pipelines",
        heading: "What changes when the app contains LLMs",
        blocks: [
          {
            type: "p",
            text: "AI apps add checks that ordinary pipelines do not have. Eval suites call real models, so they cost money and give slightly different scores on each run. Prompts, model IDs and retrieval settings live in the repo and deserve the same pipeline as code. A practical split is a small, fast eval set on every pull request and the full suite nightly or before a release.",
          },
          {
            type: "table",
            headers: ["Change", "Extra pipeline step"],
            rows: [
              ["Prompt template edited", "Run the eval subset that covers that prompt; post score changes on the pull request"],
              ["Model ID or parameters changed", "Full eval suite plus latency and cost per request comparison"],
              ["Chunking or embedding settings changed", "Retrieval evals on a fixed question set; flag if a re-index is needed"],
              ["New dependency (e.g. SDK upgrade)", "Contract tests against the provider API in staging"],
            ],
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Deploying from a developer laptop \"just this once\": nobody can reproduce what was shipped.",
              "Using mutable tags like `latest` or `staging` as the only reference to what is deployed.",
              "Letting the pipeline deploy but not verify: a deploy without a smoke test is a hope, not a release.",
              "Keeping pipeline logic in a wiki instead of in versioned pipeline files next to the code.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "CI checks every change; CD releases the artifact that passed.",
      "Build one immutable artifact per commit and promote it; never rebuild per environment.",
      "Fast, reliable, required pipelines are the only ones people actually follow.",
      "Treat prompts, model IDs and retrieval settings as code that goes through the pipeline.",
      "Split evals into a quick pull request set and a full nightly or pre-release run.",
    ],
  },

  "deployment-05": {
    minutes: 5,
    intro:
      "GitHub Actions is the CI/CD system built into GitHub. You describe automation in YAML files under `.github/workflows/`, and GitHub runs them on events such as a push, a pull request, a schedule or a manual button. Because it lives next to your code, it is usually the fastest way for an AI engineer to get tests, evals, image builds and deployments running for a project. This deep dive explains the building blocks, walks through a pull request workflow with a matrix and caching, and covers the security settings that matter when your workflows hold LLM keys and cloud credentials.",
    sections: [
      {
        id: "building-blocks",
        heading: "Workflows, jobs, steps and runners",
        blocks: [
          {
            type: "table",
            headers: ["Concept", "Meaning", "Example"],
            rows: [
              ["Workflow", "A YAML file with triggers and jobs", "`.github/workflows/ci.yml`"],
              ["Event", "What starts the workflow", "`push`, `pull_request`, `schedule`, `workflow_dispatch`"],
              ["Job", "A group of steps on one runner; jobs run in parallel unless `needs` links them", "`test`, `build`, `deploy`"],
              ["Step", "A shell command (`run`) or a reusable action (`uses`)", "`run: pytest -q`"],
              ["Runner", "The machine that executes a job", "`ubuntu-latest` or a self-hosted GPU box"],
              ["Action", "A packaged, reusable step from the Marketplace or your repo", "`actions/checkout`"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Developer", "GitHub", "Runner"],
              steps: [
                { from: 0, to: 1, label: "push / open pull request" },
                { from: 1, to: 1, label: "match event to workflow files" },
                { from: 1, to: 2, label: "start job on a fresh VM" },
                { from: 2, to: 2, label: "checkout, install, test, build" },
                { from: 2, to: 1, label: "status + logs + artifacts", reply: true },
                { from: 1, to: 0, label: "green or red check on the PR", reply: true },
              ],
            },
            caption:
              "Each job on a GitHub-hosted runner gets a fresh virtual machine. Nothing carries over between jobs unless you use caches or artifacts.",
          },
        ],
      },
      {
        id: "pr-workflow",
        heading: "A worked example: a pull request workflow",
        blocks: [
          {
            type: "p",
            text: "This workflow tests two Python versions in parallel with a matrix, caches pip downloads, cancels outdated runs when you push again to the same branch, and only runs the eval job when prompts or source files changed. The eval job reads an API key from repository secrets.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: ".github/workflows/ci.yml",
            source: `name: ci
on:
  pull_request:
    branches: [main]
permissions:
  contents: read
concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        python: ["3.11", "3.12"]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: \${{ matrix.python }}
          cache: pip
      - run: pip install -r requirements.txt -r requirements-dev.txt
      - run: ruff check . && pytest -q
  evals:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dorny/paths-filter@v3
        id: changes
        with:
          filters: |
            ai:
              - 'prompts/**'
              - 'src/**'
      - if: steps.changes.outputs.ai == 'true'
        uses: actions/setup-python@v5
        with: { python-version: "3.12", cache: pip }
      - if: steps.changes.outputs.ai == 'true'
        run: pip install -r requirements.txt && python -m evals.run --subset smoke
        env:
          ANTHROPIC_API_KEY: \${{ secrets.ANTHROPIC_API_KEY }}`,
          },
        ],
      },
      {
        id: "environments-and-deploys",
        heading: "Secrets, environments and deployments",
        blocks: [
          {
            type: "p",
            text: "Secrets can live at the repository, organization or **environment** level. An environment such as `production` can require a reviewer's approval and restrict which branches may deploy to it; a job that declares `environment: production` waits for that approval and only then sees the environment's secrets. For cloud deployments, prefer OpenID Connect: give the job `permissions: id-token: write`, and your cloud trusts GitHub's short-lived token instead of a stored access key.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "Create `staging` and `production` environments in the repository settings.",
              "Add required reviewers and a branch rule (only `main`) to `production`.",
              "Store each environment's secrets there instead of at repository level.",
              "Reference the environment in the deploy job; GitHub records every deployment in its history.",
            ],
          },
        ],
      },
      {
        id: "security",
        heading: "Security settings that matter",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Set a default `permissions: contents: read` at the top and grant more only per job.",
              "Pin third-party actions to a full commit SHA; tags like `@v3` can be moved by whoever controls the action.",
              "Treat pull request titles, branch names and issue text as untrusted input; pass them through `env` instead of pasting `${{ }}` expressions straight into `run` scripts.",
              "Avoid `pull_request_target` with a checkout of the contributor's code: it runs with your secrets.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Forks and secrets",
            text: "Workflows triggered by pull requests from forks do not receive your secrets. Design eval jobs so they are skipped cleanly (not failed) when the API key is missing, or run them only after a maintainer applies a label.",
          },
        ],
      },
      {
        id: "ai-specific",
        heading: "Actions for AI projects",
        blocks: [
          {
            type: "p",
            text: "A few patterns show up again and again in AI repos: a `schedule` trigger that runs the full eval suite every night and uploads the report as an artifact; a `workflow_dispatch` workflow with inputs for manually re-indexing documents in staging; and a step that writes a Markdown table of eval scores to `$GITHUB_STEP_SUMMARY` so reviewers see quality changes without opening logs. GPU tests need a self-hosted or larger runner, so keep them in a separate job that only runs when needed.",
          },
        ],
      },
    ],
    takeaways: [
      "Workflows are YAML files in `.github/workflows/` that run jobs on events.",
      "Jobs run in parallel on fresh runners; use `needs`, caches and artifacts to connect them.",
      "Use environments with approvals for production and OIDC instead of long-lived cloud keys.",
      "Pin actions to SHAs and keep `permissions` minimal.",
      "Use path filters and schedules so expensive eval jobs run only when they add value.",
    ],
  },

  "deployment-06": {
    minutes: 5,
    intro:
      "An eval gate is a step in your pipeline that runs your evaluation suite against a candidate change and **blocks the merge or the deploy** when quality drops. Without it, evals are a report that someone might read; with it, they are a release control that nobody can forget. For AI apps this is essential, because a one-line prompt tweak or a \"cheaper, similar\" model can quietly break answers that unit tests never look at. This deep dive covers how a gate decides, how to set thresholds that are strict but not flaky, a worked example in GitHub Actions, and how to handle cost and overrides.",
    sections: [
      {
        id: "how-a-gate-decides",
        heading: "How a gate decides",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Candidate", sub: "new prompt, model, code or setting" },
                { label: "Run eval suite", sub: "fixed dataset, graders, metrics" },
                { label: "Compare", sub: "thresholds + baseline from main", highlight: true },
                { label: "Pass or block", sub: "exit code 0 or 1, report on the PR" },
              ],
              edges: ["CI trigger", "scores", "decision"],
            },
            caption:
              "The gate is just a script whose exit code the pipeline respects. The interesting part is the comparison: absolute floors plus a check against the current baseline.",
          },
          {
            type: "p",
            text: "Two kinds of rules work together. **Absolute thresholds** say \"never ship below this\": a minimum pass rate, a minimum faithfulness score, zero failures on safety cases. **Relative rules** say \"don't get worse than what is live\": compare with baseline scores produced from the main branch and stored as an artifact. Absolute floors catch disasters; relative rules catch slow decay that would otherwise slide under the floor one small step at a time.",
          },
        ],
      },
      {
        id: "thresholds-and-noise",
        heading: "Setting thresholds that are strict but not flaky",
        blocks: [
          {
            type: "p",
            text: "LLM outputs vary between runs, and LLM-as-judge graders vary too. If you set a threshold without measuring that noise, the gate will fail randomly and people will learn to re-run it until it passes. Before you turn a gate on, run the unchanged main branch through the suite several times and look at how much the score moves. Your tolerance for \"no regression\" must be larger than that natural spread.",
          },
          {
            type: "table",
            headers: ["Rule type", "Example", "Good for"],
            rows: [
              ["Hard zero", "0 failures on the `safety` and `pii` case sets", "Things that must never happen"],
              ["Absolute floor", "Pass rate at least 0.90", "Minimum acceptable quality"],
              ["Relative tolerance", "Pass rate not more than 0.02 below baseline", "Catching regressions"],
              ["Per-slice check", "No category drops more than 5 points", "Regressions hidden by a good average"],
              ["Budget", "p95 latency and cost per request within limits", "Cheap-but-slow or fast-but-expensive changes"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Reduce noise cheaply",
            text: "Use temperature 0 where the product allows it, grade with deterministic checks (exact match, JSON schema, citations present) wherever possible, and repeat only the noisy LLM-judged cases a few times, gating on their mean.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: the gate in GitHub Actions",
        blocks: [
          {
            type: "p",
            text: "Here the eval job downloads the baseline produced by the last run on `main`, runs the suite, writes a summary for reviewers and then runs the gate script from the concept card. If the script exits with 1, the job fails, and branch protection keeps the pull request from merging.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "Eval gate job (excerpt)",
            source: `  eval-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: "3.12", cache: pip }
      - run: pip install -r requirements.txt
      - name: Fetch baseline scores from main
        run: |
          RUN_ID=$(gh run list --branch main --workflow evals.yml --status success \\
            --limit 1 --json databaseId --jq '.[0].databaseId')
          gh run download "$RUN_ID" --name eval-baseline
        env:
          GH_TOKEN: \${{ github.token }}
      - name: Run eval suite
        run: python -m evals.run --out results.json
        env:
          ANTHROPIC_API_KEY: \${{ secrets.ANTHROPIC_API_KEY }}
      - name: Report
        if: always()
        run: python -m evals.report results.json baseline.json >> "$GITHUB_STEP_SUMMARY"
      - name: Gate
        run: python evals/gate.py`,
          },
        ],
      },
      {
        id: "cost-and-overrides",
        heading: "Cost, speed and the emergency override",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Run the gate only when it matters.** Trigger it on changes to prompts, model config, retrieval code and the eval set itself, not on README edits.",
              "**Tier the suite.** A few dozen representative cases on every pull request; the full suite before release or nightly.",
              "**Cache model responses** for unchanged inputs during development so repeated runs do not pay twice.",
              "**Allow an override, but make it visible.** For example a label like `eval-override` that only maintainers can apply, logged together with the reason.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes that make gates useless",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Gating only on an average score, so a collapse in one category hides behind gains elsewhere.",
              "Letting the eval set go stale while the product changes; the gate then guards yesterday's features.",
              "Updating the baseline from a pull request branch instead of only from `main`.",
              "Making the gate optional \"for now\", which in practice means forever.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "An eval gate turns eval scores into a pass or fail decision the pipeline enforces.",
      "Combine absolute floors with regression checks against a baseline from `main`.",
      "Measure run-to-run noise before choosing tolerances, or the gate will be flaky.",
      "Gate per slice and on latency and cost, not only on one average.",
      "Keep an override path, but make every use visible and logged.",
    ],
  },
  "deployment-07": {
    minutes: 5,
    intro:
      "Your app runs in several places: on your laptop, in CI, in staging and in production. The code and the container image should be identical in all of them; what differs is **configuration**: database URLs, API keys, model names, log levels, rate limits, feature flags. Environment configuration is the discipline of keeping those values outside the code, loading them from the environment at startup, validating them, and keeping secrets in a proper secret store. For AI apps it also decides very practical things, such as which model each environment calls and how many tokens a single request may spend.",
    sections: [
      {
        id: "config-vs-code",
        heading: "What belongs in config, and what belongs in code",
        blocks: [
          {
            type: "p",
            text: "A simple test: anything that would change if you deployed the same commit to a different environment is configuration. Anything that stays the same everywhere (business logic, the shape of your prompts, default timeouts that are part of the design) stays in code. Following the twelve-factor approach, configuration reaches the process as environment variables, which every platform supports, from Docker to Kubernetes to serverless.",
          },
          {
            type: "table",
            headers: ["Setting", "dev", "staging", "production"],
            rows: [
              ["`DATABASE_URL`", "local Compose Postgres", "staging database", "production database"],
              ["`LLM_MODEL`", "a small, cheap model", "same as production", "the pinned production model"],
              ["`ANTHROPIC_API_KEY`", "personal dev key with low spend limit", "staging key", "production key from the secret manager"],
              ["`LOG_LEVEL`", "DEBUG", "INFO", "INFO"],
              ["`MAX_TOKENS_PER_REQUEST`", "500", "2000", "2000"],
            ],
            caption: "Same code, different values. Staging should mirror production wherever it is affordable.",
          },
        ],
      },
      {
        id: "layers",
        heading: "Where values come from, and which one wins",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Defaults in code", sub: "safe values for optional settings" },
                { label: ".env file", sub: "local development only" },
                { label: "Environment variables", sub: "set by the platform or Compose" },
                { label: "Secret manager", sub: "keys, passwords, tokens", highlight: true },
              ],
              edges: ["overridden by", "overridden by", "injected as"],
              note: "Validate the final merged result once, at startup.",
            },
            caption:
              "Values are layered: code defaults are overridden by a local `.env`, which is overridden by real environment variables. Secrets come from a secret manager and arrive as environment variables or mounted files.",
          },
          {
            type: "p",
            text: "In Python, `pydantic-settings` implements this layering for you: real environment variables take priority over values from the `.env` file, which take priority over field defaults. Because the settings class is typed, a missing `DATABASE_URL` or a `MAX_TOKENS_PER_REQUEST=abc` makes the app crash on startup with a clear message instead of failing at the first request in production.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: validated settings with environment rules",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "settings.py: one typed source of truth, with extra rules for production",
            source: `from typing import Literal
from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["dev", "staging", "production"] = "dev"
    database_url: str
    llm_model: str
    anthropic_api_key: SecretStr
    log_level: str = "INFO"
    max_tokens_per_request: int = 2_000
    debug: bool = False

    @model_validator(mode="after")
    def production_rules(self):
        if self.environment == "production" and self.debug:
            raise ValueError("debug must be off in production")
        return self

settings = Settings()   # import this everywhere; never call os.getenv elsewhere`,
          },
          {
            type: "code",
            lang: "bash",
            caption: ".env.example is committed; .env is not",
            source: `# .env.example: copy to .env and fill in
ENVIRONMENT=dev
DATABASE_URL=postgresql://postgres:dev@localhost:5432/rag
LLM_MODEL=
ANTHROPIC_API_KEY=
LOG_LEVEL=DEBUG`,
          },
        ],
      },
      {
        id: "secrets",
        heading: "Secrets are configuration with extra rules",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Plain configuration",
                items: [
                  "Model name, log level, timeouts, URLs without passwords",
                  "Can live in Git, ConfigMaps or platform settings",
                  "Safe to print at startup for debugging",
                ],
              },
              right: {
                title: "Secrets",
                items: [
                  "API keys, database passwords, signing keys",
                  "Live in a secret manager (Vault, AWS, Azure, GCP)",
                  "Masked in logs, rotated, access audited",
                ],
                highlight: true,
              },
            },
            caption:
              "Treat secrets as a separate class: stored encrypted, granted per service, never committed and never logged. `SecretStr` keeps them out of accidental `print` output.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Kubernetes Secrets are not encrypted by default",
            text: "Values in a Kubernetes Secret are base64-encoded, which is an encoding, not encryption. Enable encryption at rest in the cluster, restrict who can read Secrets, or sync them from an external secret manager.",
          },
        ],
      },
      {
        id: "ai-config",
        heading: "Configuration choices specific to AI apps",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Use **separate provider API keys per environment**, each with its own spending limit, so a runaway test loop cannot drain the production budget.",
              "Keep the **model ID, temperature and token limits in config**, but pin them per environment and review changes like code.",
              "Make staging use the **same model as production**; testing on a cheaper model hides quality problems.",
              "Log the active environment, model and prompt version at startup so every trace can be explained later.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Build once; let configuration, not code, change between environments.",
      "Load config from environment variables into one typed settings object at startup.",
      "Fail fast on missing or invalid values instead of at the first request.",
      "Keep secrets in a secret manager, never in Git or images, and never in logs.",
      "Give each environment its own LLM key and spending limit.",
    ],
  },

  "deployment-08": {
    minutes: 6,
    intro:
      "Infrastructure as Code (IaC) means describing your cloud resources (networks, databases, storage buckets, Kubernetes clusters, GPU machines, DNS records, permissions) in files that live in Git, and letting a tool create and update the real resources to match. Instead of clicking through a console and hoping you remember what you did, you review a pull request and read a plan before anything changes. For AI engineers this is how you get a staging environment that really matches production, spin up an expensive GPU box for a fine-tuning run and tear it down afterwards, and rebuild everything after a mistake.",
    sections: [
      {
        id: "plan-apply",
        heading: "How Terraform works: code, state, plan, apply",
        blocks: [
          {
            type: "p",
            text: "Terraform (and its open-source fork OpenTofu) reads your `.tf` files, which declare resources, and a **state file**, which records what it created last time and the real IDs behind each resource. `terraform plan` asks the cloud provider what currently exists, compares it with code and state, and prints a list of creates, updates and deletes. `terraform apply` executes that list. Providers translate resources into the cloud's API calls.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: ".tf files in Git", sub: "the desired infrastructure" },
                { label: "terraform plan", sub: "diff of code, state and reality", highlight: true },
                { label: "Review", sub: "a human reads the plan in the PR" },
                { label: "terraform apply", sub: "API calls to the cloud" },
                { label: "Updated state", sub: "remote, locked, versioned" },
              ],
              edges: ["compare", "approve", "execute", "record"],
            },
            caption:
              "The plan is the safety net: you see exactly what will be created, changed or destroyed before any real resource is touched.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: remote state and a protected database",
        blocks: [
          {
            type: "p",
            text: "Two settings separate a toy setup from a team setup. First, state lives in a remote backend with locking, so two people (or two pipeline runs) cannot apply at once. Second, critical resources such as the production database get `prevent_destroy`, so a careless rename cannot delete them. Variables let one module serve every environment.",
          },
          {
            type: "code",
            lang: "hcl",
            caption: "Remote state, variables and a guarded database",
            source: `terraform {
  required_providers {
    aws = { source = "hashicorp/aws" }
  }
  backend "s3" {
    bucket       = "acme-terraform-state"
    key          = "rag/production.tfstate"
    region       = "eu-central-1"
    use_lockfile = true          # lock so only one apply runs at a time
  }
}

variable "environment" { type = string }
variable "db_password" {
  type      = string
  sensitive = true               # hidden in plan output
}

resource "aws_s3_bucket" "documents" {
  bucket = "acme-rag-documents-\${var.environment}"
}

resource "aws_db_instance" "rag" {
  identifier        = "rag-\${var.environment}"
  engine            = "postgres"
  instance_class    = var.environment == "production" ? "db.m7g.large" : "db.t4g.micro"
  allocated_storage = 50
  username          = "rag"
  password          = var.db_password

  lifecycle {
    prevent_destroy = true
  }
}`,
          },
          {
            type: "table",
            headers: ["Command", "When you run it"],
            rows: [
              ["`terraform init`", "Once per checkout: downloads providers and connects to the backend"],
              ["`terraform fmt` / `terraform validate`", "Before committing; both are cheap CI checks"],
              ["`terraform plan -out=tfplan`", "On every pull request; save the plan so you apply exactly what was reviewed"],
              ["`terraform apply tfplan`", "After approval, usually from the pipeline"],
              ["`terraform destroy`", "To tear down short-lived environments, such as a GPU experiment"],
            ],
          },
        ],
      },
      {
        id: "environments",
        heading: "Organising environments and modules",
        blocks: [
          {
            type: "p",
            text: "Put reusable pieces (\"a Postgres with pgvector\", \"a container app with its secrets\") into **modules**, then call those modules from one small folder per environment, each with its own state file and variable values. Keeping production in separate state means a broken staging apply can never touch it. Pulumi and AWS CDK follow the same idea but let you write infrastructure in Python or TypeScript, which some teams prefer for loops and abstractions.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "State contains secrets",
            text: "Terraform stores resource attributes in state in plain text, including generated passwords and values marked `sensitive`. Restrict access to the state bucket, enable encryption, and prefer letting the cloud generate and keep database passwords in its secret manager.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Fixing things by hand in the console.** The next apply reverts your change, or the code no longer describes reality.",
              "**Skimming the plan.** A line saying `must be replaced` on a database means delete and recreate.",
              "**Keeping state on a laptop.** It gets lost, goes stale or is applied from two places at once.",
              "**One giant state for everything.** Every plan becomes slow and every mistake has a huge blast radius.",
            ],
          },
        ],
      },
      {
        id: "ai-infra",
        heading: "IaC for AI infrastructure",
        blocks: [
          {
            type: "p",
            text: "AI projects create a lot of short-lived, expensive resources: GPU instances for fine-tuning, a bigger vector database for a load test, a temporary bucket for an evaluation dataset. With IaC you can create them from a reviewed definition, run the job, and `destroy` them afterwards, so nothing keeps billing over the weekend. Model endpoints, provider-side quotas, IAM roles for accessing model storage and network rules that keep a self-hosted model private all belong in code too.",
          },
        ],
      },
    ],
    takeaways: [
      "IaC describes cloud resources in versioned code, and a tool makes reality match it.",
      "Always read the plan; replacements can mean data loss.",
      "Use remote state with locking, and treat state as sensitive.",
      "Separate state per environment and reuse logic through modules.",
      "Use IaC to create and destroy expensive AI resources such as GPU machines on purpose.",
    ],
  },

  "deployment-09": {
    minutes: 5,
    intro:
      "Serverless functions let you deploy a handler, not a server. The platform starts an instance when a request or event arrives, scales the number of instances with traffic, and can scale to zero when nothing happens, so you pay per invocation and duration instead of for idle machines. AWS Lambda, Cloudflare Workers and Vercel Functions are the classic examples, and serverless container platforms such as Google Cloud Run or Azure Container Apps apply the same idea to whole containers. For AI apps they are great for webhooks, light APIs that call hosted LLMs, and glue code, but cold starts, time limits and the usual lack of GPUs shape what you can do.",
    sections: [
      {
        id: "lifecycle",
        heading: "The lifecycle: cold starts and warm instances",
        blocks: [
          {
            type: "p",
            text: "When no instance is available, the platform must create one: start a sandbox, load your code and dependencies, run module-level initialisation, and only then call your handler. That is a **cold start**. Afterwards the instance stays warm for a while and handles further requests directly. That is why the concept card creates the `Anthropic()` client outside the handler: it is built once per instance and reused.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Client", "Platform", "Instance"],
              steps: [
                { from: 0, to: 1, label: "request 1" },
                { from: 1, to: 2, label: "create instance (cold start)" },
                { from: 2, to: 2, label: "import libraries, create LLM client" },
                { from: 2, to: 0, label: "response 1 (slower)", reply: true },
                { from: 0, to: 1, label: "request 2" },
                { from: 1, to: 2, label: "reuse warm instance" },
                { from: 2, to: 0, label: "response 2 (fast)", reply: true },
              ],
            },
            caption:
              "The first request after idle time pays for startup. Small dependencies and lazy imports shorten cold starts; heavy libraries such as `torch` make them painful.",
          },
        ],
      },
      {
        id: "flavours",
        heading: "Three flavours of serverless",
        blocks: [
          {
            type: "table",
            headers: ["Flavour", "Examples", "Strengths", "Watch out for"],
            rows: [
              ["Functions", "AWS Lambda, Azure Functions, Vercel Functions", "Event integrations, per-request billing", "Time and memory limits, package size"],
              ["Edge functions", "Cloudflare Workers, Vercel Edge", "Run close to users, very fast startup", "Restricted runtime APIs, not for heavy compute"],
              ["Serverless containers", "Google Cloud Run, Azure Container Apps", "Any Docker image, longer requests, scale to zero", "Cold starts grow with image size"],
            ],
          },
          {
            type: "p",
            text: "Limits differ per platform and change over time, so check the current documentation. As one well-known example, a single AWS Lambda invocation can run for at most 15 minutes. Long agent runs or document ingestion jobs can exceed limits like that, which is the main reason to design for them up front.",
          },
        ],
      },
      {
        id: "async-pattern",
        heading: "A worked example: accept fast, process in the background",
        blocks: [
          {
            type: "p",
            text: "Long LLM work fits serverless if you split it. The HTTP function validates the request, puts a job on a queue and immediately returns `202 Accepted` with a job ID. A second function is triggered by the queue, does the slow work and stores the result. The client polls a status endpoint or gets a webhook.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Lambda handler that enqueues a summarisation job and returns 202",
            source: `import json, os, uuid
import boto3

sqs = boto3.client("sqs")                       # created once per warm instance
QUEUE_URL = os.environ["SUMMARY_QUEUE_URL"]

def handler(event, context):
    body = json.loads(event["body"])
    job_id = str(uuid.uuid4())
    sqs.send_message(
        QueueUrl=QUEUE_URL,
        MessageBody=json.dumps({"job_id": job_id, "document_id": body["document_id"]}),
    )
    return {
        "statusCode": 202,
        "headers": {"Location": f"/jobs/{job_id}"},
        "body": json.dumps({"job_id": job_id, "status": "queued"}),
    }`,
          },
        ],
      },
      {
        id: "cost-tradeoffs",
        heading: "When serverless is cheaper, and when it is not",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Serverless fits",
                items: [
                  "Spiky or low traffic with long idle periods",
                  "Webhooks, cron jobs, file-upload triggers",
                  "Thin APIs that call hosted LLM providers",
                ],
                highlight: true,
              },
              right: {
                title: "Always-on servers fit",
                items: [
                  "High, steady traffic around the clock",
                  "GPU inference with large models in memory",
                  "Long-lived connections and strict latency targets",
                ],
              },
            },
            caption:
              "Serverless removes idle cost and server management. Under constant high load, per-request pricing can cost more than a few reserved instances; compare with your own numbers.",
          },
          {
            type: "callout",
            tone: "tip",
            title: "Waiting still costs money",
            text: "Most function platforms bill for wall-clock duration. A function that waits 20 seconds for an LLM response is billed for those 20 seconds, even though it does almost nothing. Streaming, async queues or platforms that bill differently for idle waiting can matter at scale.",
          },
        ],
      },
      {
        id: "ai-tips",
        heading: "Tips for AI apps on serverless",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Keep the package small: call hosted models over HTTP instead of importing ML frameworks.",
              "Reuse clients and database connections across invocations; use a connection pooler for Postgres.",
              "Set the platform timeout above your LLM client's timeout, so you can return a clean error instead of being killed.",
              "Cap concurrency so a traffic spike does not blow through your LLM provider's rate limits.",
              "Run heavy inference on GPU servers or a serverless GPU platform and call it from the function.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Serverless runs handlers on demand, scales automatically and bills per use.",
      "Cold starts happen after idle time; small packages and reused clients reduce them.",
      "Time limits and lack of GPUs mean long or heavy AI work goes to queues or dedicated servers.",
      "Return `202` and process in the background for slow LLM jobs.",
      "Under steady high traffic, compare costs with always-on instances.",
    ],
  },

  "deployment-10": {
    minutes: 6,
    intro:
      "When you serve or fine-tune open models yourself, you need GPUs, and in practice you rent them as cloud instances. The decision is less about raw speed than about memory: the model's weights plus the KV cache for all concurrent requests must fit into GPU memory (VRAM), or the model will not load or will serve only a handful of users. This deep dive shows how to estimate memory, how to pick between GPU types and pricing models, how to run a model server on the machine, and how to avoid paying for idle hardware.",
    sections: [
      {
        id: "memory-math",
        heading: "Sizing: weights plus KV cache",
        blocks: [
          {
            type: "p",
            text: "Weights need roughly **parameters times bytes per parameter**. 16-bit formats (FP16, BF16) use 2 bytes, 8-bit quantization 1 byte, 4-bit about half a byte, plus a little overhead. On top comes the **KV cache**: for every token in every active request the model stores keys and values for each layer. Its size per token is `2 x layers x kv_heads x head_dim x bytes`. Long contexts and many concurrent users can make the KV cache as large as the weights.",
          },
          {
            type: "table",
            headers: ["Model size", "16-bit weights", "8-bit weights", "4-bit weights"],
            rows: [
              ["8B parameters", "about 16 GB", "about 8 GB", "about 4-5 GB"],
              ["70B parameters", "about 140 GB", "about 70 GB", "about 35-40 GB"],
            ],
            caption: "Weights only. Add the KV cache and runtime overhead before choosing a GPU.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Worked example: KV cache for Llama 3.1 8B (32 layers, 8 KV heads, head size 128, 16-bit)",
            source: `layers, kv_heads, head_dim, bytes_per_value = 32, 8, 128, 2

per_token = 2 * layers * kv_heads * head_dim * bytes_per_value
print(per_token / 1024, "KiB per token")              # 128.0 KiB

context = 8192
per_request = per_token * context
print(per_request / 1024**3, "GiB per full request")  # 1.0 GiB

# 16 GB of weights + 16 concurrent 8k-token requests ~ 16 GB + 16 GiB
# -> too much for a 24 GB GPU, fine for an 80 GB GPU`,
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing a GPU and a pricing model",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Model + precision", sub: "e.g. 8B in BF16, or 70B in 4-bit" },
                { label: "VRAM needed", sub: "weights + KV cache + overhead", highlight: true },
                { label: "GPU type and count", sub: "one card, or several with fast links" },
                { label: "Pricing model", sub: "on-demand, spot, reserved, serverless" },
              ],
              edges: ["estimate", "fits on", "rent as"],
            },
            caption:
              "Work from the model outward: memory decides which GPUs are even possible; throughput, availability and price decide among them.",
          },
          {
            type: "p",
            text: "Beyond VRAM, **memory bandwidth** largely determines how fast tokens are generated, because each new token reads the weights. For models split across several GPUs, the interconnect between them matters. On pricing: **on-demand** instances are flexible but cost the most; **spot or preemptible** instances are much cheaper but can be taken away at short notice; **reserved or committed** capacity lowers the price for steady load; **serverless GPU** platforms bill per second of use and can scale to zero, at the cost of cold starts while the model loads.",
          },
        ],
      },
      {
        id: "serving",
        heading: "On the machine: drivers, containers and a model server",
        blocks: [
          {
            type: "code",
            lang: "bash",
            caption: "Run vLLM in a container on a GPU instance",
            source: `# Host needs NVIDIA drivers + NVIDIA Container Toolkit
nvidia-smi                                  # GPU visible? driver and CUDA version?

docker run --gpus all -p 8000:8000 \\
  -v ~/.cache/huggingface:/root/.cache/huggingface \\
  -e HF_TOKEN \\
  vllm/vllm-openai \\
  --model meta-llama/Llama-3.1-8B-Instruct \\
  --max-model-len 8192 \\
  --gpu-memory-utilization 0.90

# OpenAI-compatible API on port 8000
curl http://localhost:8000/v1/models`,
          },
          {
            type: "p",
            text: "Mounting the Hugging Face cache means weights are downloaded once and reused on restart. vLLM pre-allocates most of the GPU memory you allow it for the KV cache, so `nvidia-smi` showing a nearly full GPU right after startup is expected, not a leak. Pin the vLLM image tag in real deployments; the example omits it for brevity.",
          },
        ],
      },
      {
        id: "cost-control",
        heading: "Controlling cost and risk",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Stop or scale to zero when idle; an idle GPU costs exactly as much as a busy one.",
              "Checkpoint fine-tuning runs regularly so a reclaimed spot instance only loses minutes.",
              "Measure utilisation; a GPU running at low load all day may be better replaced by a hosted API.",
              "Set budget alerts and auto-shutdown for experiment machines.",
              "Check regional availability early; popular high-end GPUs are often scarce.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Self-hosting is not automatically cheaper",
            text: "Hosted model APIs share hardware across many customers and keep it busy. A dedicated GPU only beats them on cost when you keep it well utilised, or when you need things an API cannot give you: data that may not leave your network, custom fine-tuned weights or full control over the model version.",
          },
        ],
      },
    ],
    takeaways: [
      "VRAM is the first constraint: weights plus KV cache plus overhead must fit.",
      "Quantization shrinks weights; long contexts and concurrency grow the KV cache.",
      "Memory bandwidth drives token speed; interconnect matters for multi-GPU models.",
      "Pick on-demand, spot, reserved or serverless GPUs based on how steady your load is.",
      "Shut down idle GPUs and compare honestly with hosted APIs.",
    ],
  },

  "deployment-11": {
    minutes: 5,
    intro:
      "Ollama is a tool for running open-weight models such as Llama, Qwen, Mistral and Gemma on your own computer. One command downloads a model, mostly in a quantized GGUF format, and starts it behind a local HTTP API, including an OpenAI-compatible endpoint. For an AI engineer it is a handy development companion: you can build and test features without API costs, work offline, keep sensitive data on your machine, and quickly compare models. This deep dive covers how Ollama works, how to call it from code, how to customise a model with a Modelfile, and where its limits are.",
    sections: [
      {
        id: "how-it-works",
        heading: "How Ollama works",
        blocks: [
          {
            type: "p",
            text: "Ollama runs a small background server that listens on `localhost:11434`. When a request names a model, the server loads it into GPU memory if there is room (or into system RAM, running on the CPU) and keeps it loaded for a few minutes after the last request, so follow-up calls are fast. Models are pulled from the Ollama library by name and tag; the tag usually encodes size and quantization, for example `llama3.1:8b`.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Your app or CLI", sub: "Python, curl, LangChain, IDE plugin" },
                { label: "Ollama server", sub: "localhost:11434", highlight: true },
                { label: "Model in memory", sub: "GGUF weights in VRAM or RAM" },
              ],
              edges: ["HTTP request", "load + generate"],
              note: "Nothing leaves your machine once the model has been downloaded.",
            },
            caption:
              "Ollama is a local model server. Your code talks HTTP to it exactly as it would to a hosted API, which makes swapping between local and hosted models easy.",
          },
          {
            type: "table",
            headers: ["Command", "What it does"],
            rows: [
              ["`ollama pull qwen2.5:7b`", "Download a model"],
              ["`ollama run qwen2.5:7b`", "Chat with it in the terminal (pulls first if needed)"],
              ["`ollama list`", "Models on disk and their sizes"],
              ["`ollama ps`", "Models currently loaded and whether they run on GPU or CPU"],
              ["`ollama show qwen2.5:7b`", "Parameters, context length, quantization and template"],
              ["`ollama rm qwen2.5:7b`", "Delete a model to free disk space"],
            ],
          },
        ],
      },
      {
        id: "from-code",
        heading: "A worked example: the same code for local and hosted models",
        blocks: [
          {
            type: "p",
            text: "Because Ollama exposes an OpenAI-compatible API under `/v1`, you can point the standard `openai` client at it. Make the base URL and model name configuration, and the same code runs against a local model during development and a hosted model in production.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Chat and embeddings against a local Ollama server",
            source: `import os
from openai import OpenAI

client = OpenAI(
    base_url=os.getenv("LLM_BASE_URL", "http://localhost:11434/v1"),
    api_key=os.getenv("LLM_API_KEY", "ollama"),   # Ollama ignores the key
)

reply = client.chat.completions.create(
    model=os.getenv("LLM_MODEL", "llama3.1:8b"),
    messages=[{"role": "user", "content": "Explain RAG in one sentence."}],
    temperature=0.2,
)
print(reply.choices[0].message.content)

# Local embeddings for a private RAG prototype (after: ollama pull nomic-embed-text)
emb = client.embeddings.create(model="nomic-embed-text", input=["Invoice terms: 30 days"])
print(len(emb.data[0].embedding))`,
          },
        ],
      },
      {
        id: "modelfile",
        heading: "Customising a model with a Modelfile",
        blocks: [
          {
            type: "p",
            text: "A Modelfile builds a named variant of a base model with your own defaults: a system prompt, temperature and, importantly, the context window. The default context length is often much smaller than what the model supports, which silently truncates long documents in RAG experiments.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "Modelfile, then: ollama create library-bot -f Modelfile",
            source: `FROM llama3.1:8b
PARAMETER temperature 0.2
PARAMETER num_ctx 8192
SYSTEM """
You answer questions about the city library. If the answer is not in the
provided context, say that you don't know.
"""`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "More context costs memory",
            text: "Raising `num_ctx` increases the KV cache. On a laptop GPU that can push part of the model onto the CPU and make it much slower. Check `ollama ps` after changing it.",
          },
        ],
      },
      {
        id: "limits",
        heading: "What Ollama is not for",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Ollama",
                items: [
                  "One developer, one machine, easy setup",
                  "Quantized GGUF models on CPU, Apple Silicon or consumer GPUs",
                  "Prototyping, offline work, private experiments",
                ],
                highlight: true,
              },
              right: {
                title: "vLLM or similar servers",
                items: [
                  "Many concurrent users on data-centre GPUs",
                  "Continuous batching and efficient KV cache management",
                  "Production throughput, metrics and scaling",
                ],
              },
            },
            caption:
              "Ollama optimises for convenience on one machine. When many users hit a self-hosted model at once, a dedicated serving engine gives far better throughput.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Judging your product's final quality on a small local model; evaluate on the model you will ship.",
              "Exposing port 11434 to the internet; the API has no authentication by default.",
              "Assuming every local model supports tool calling or long contexts the same way a frontier model does.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Ollama runs open-weight models locally behind an HTTP API on port 11434.",
      "Its OpenAI-compatible endpoint lets one codebase switch between local and hosted models.",
      "Set the context window explicitly with `num_ctx`; the default is often small.",
      "Use it for development, privacy and offline work, not for high-throughput serving.",
      "Never expose the Ollama port publicly without an authenticating proxy.",
    ],
  },
  "deployment-12": {
    minutes: 5,
    intro:
      "Autoscaling adds instances when load rises and removes them when it falls, always between a minimum and a maximum you choose. Done well, users get steady latency during a launch or a busy Monday morning, and you stop paying for capacity at night. For AI services the details matter more than usual: CPU is often a poor signal for apps that mostly wait on LLM calls, GPU-backed instances take minutes to become ready, and scaling your own pods does nothing for your LLM provider's rate limits. This deep dive covers the control loop, the formula Kubernetes uses, better signals for AI workloads and the traps to avoid.",
    sections: [
      {
        id: "control-loop",
        heading: "The control loop",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Measure", sub: "CPU, in-flight requests, queue length" },
                { label: "Compare to target", sub: "e.g. 10 queued jobs per worker" },
                { label: "Decide replicas", sub: "clamped to min and max", highlight: true },
                { label: "Add or remove", sub: "new instances must start and warm up" },
              ],
              edges: ["metric", "ratio", "apply"],
              note: "Then measure again. Stabilisation windows stop it from flapping.",
            },
            caption:
              "An autoscaler is a feedback loop: it watches a metric, computes how many instances would bring it back to target, and adjusts within your limits.",
          },
          {
            type: "p",
            text: "**Horizontal** scaling changes the number of copies; **vertical** scaling gives one copy more CPU or memory. Stateless APIs and workers scale horizontally well. Underneath, a second layer often scales the machines themselves: in Kubernetes a cluster autoscaler adds nodes when pods cannot be scheduled, which can take minutes, especially for GPU nodes.",
          },
        ],
      },
      {
        id: "formula",
        heading: "A worked example: how the Kubernetes HPA calculates replicas",
        blocks: [
          {
            type: "p",
            text: "The Horizontal Pod Autoscaler uses a simple ratio: `desired = ceil(current replicas x current metric / target)`. The result is then limited to `minReplicas` and `maxReplicas`, and scale-down is delayed by the stabilisation window so short dips don't remove pods you will need again a minute later.",
          },
          {
            type: "table",
            headers: ["Current pods", "Average CPU", "Target", "Calculation", "Desired pods"],
            rows: [
              ["4", "90%", "60%", "ceil(4 x 90 / 60) = ceil(6.0)", "6"],
              ["6", "35%", "60%", "ceil(6 x 35 / 60) = ceil(3.5)", "4 (after the window)"],
              ["4", "20%", "60%", "ceil(4 x 20 / 60) = ceil(1.33)", "2, the configured minimum"],
            ],
          },
        ],
      },
      {
        id: "signals",
        heading: "Choosing the right signal for AI workloads",
        blocks: [
          {
            type: "p",
            text: "An API that forwards prompts to a hosted model spends most of its time waiting on the network, so its CPU stays low even when it is overloaded with open requests. A self-hosted model server is limited by GPU memory and batch capacity. Pick a metric that rises before users feel the pain.",
          },
          {
            type: "table",
            headers: ["Workload", "Good scaling signal"],
            rows: [
              ["API calling hosted LLMs", "Concurrent in-flight requests per instance"],
              ["Ingestion or embedding workers", "Queue length per worker"],
              ["Self-hosted model server", "Requests waiting in the server's queue, or KV cache usage"],
              ["Classic CPU-bound service", "CPU utilisation"],
            ],
          },
          {
            type: "code",
            lang: "yaml",
            caption: "KEDA ScaledObject: scale ingestion workers on a Redis list, down to zero",
            source: `apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: ingest-worker
spec:
  scaleTargetRef:
    name: ingest-worker          # the Deployment to scale
  minReplicaCount: 0             # no jobs, no workers
  maxReplicaCount: 20            # cost and rate-limit ceiling
  cooldownPeriod: 300
  triggers:
    - type: redis
      metadata:
        address: redis.default.svc.cluster.local:6379
        listName: ingest-jobs
        listLength: "10"         # target: about 10 queued jobs per worker`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Traps to avoid",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Scaling on CPU for I/O-bound LLM proxies.** The autoscaler sees idle pods while users wait.",
              "**Forgetting the warm-up time.** If a new GPU instance needs minutes to load weights, scaling at 95% load is far too late.",
              "**No maximum.** A retry storm or a bot can scale you into a very large bill.",
              "**Aggressive scale-down.** Removing pods quickly kills in-flight streaming answers unless shutdown is graceful.",
              "**Scaling past your provider's limits.** More pods sending more requests just turns into more `429` errors.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Keep a warm floor",
            text: "Set a minimum that can absorb normal traffic plus a short burst while new instances start. For GPU services, that floor is usually what keeps latency acceptable; scale-to-zero suits background work and internal tools better than user-facing chat.",
          },
        ],
      },
      {
        id: "beyond-pods",
        heading: "Scaling the rest of the system",
        blocks: [
          {
            type: "p",
            text: "Autoscaling the API only moves the bottleneck if the layers behind it stay fixed. Check that your database has enough connections (use a pooler), that your vector store can handle the extra query load, and that your LLM provider quota matches your `maxReplicas` times the per-instance concurrency. Load-test the whole path once with your scaling settings, so the first real spike is not also the first test.",
          },
        ],
      },
    ],
    takeaways: [
      "Autoscaling adjusts instance counts between a minimum and a maximum based on a metric.",
      "The HPA formula is `ceil(current x metric / target)`, limited by min, max and stabilisation.",
      "For LLM services, in-flight requests or queue length usually beat CPU as signals.",
      "Account for warm-up time; keep a warm minimum for user-facing GPU services.",
      "Make sure databases and provider rate limits can keep up with your maximum.",
    ],
  },

  "deployment-13": {
    minutes: 5,
    intro:
      "A load balancer gives your service one address and spreads incoming requests across several healthy instances behind it. It is what makes horizontal scaling, zero-downtime deployments and surviving a crashed instance possible. For AI apps there is a twist: request durations vary enormously. One request returns a cached answer in milliseconds, the next streams a long answer for half a minute. That changes which balancing algorithm works, which timeouts you need and how you handle streaming connections. This deep dive explains the layers, the algorithms and the LLM-specific settings.",
    sections: [
      {
        id: "l4-vs-l7",
        heading: "Layer 4 and layer 7 load balancing",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Layer 4 (TCP/UDP)",
                items: [
                  "Forwards connections, does not read HTTP",
                  "Very fast, works for any protocol",
                  "Balances per connection, not per request",
                ],
              },
              right: {
                title: "Layer 7 (HTTP)",
                items: [
                  "Reads paths, headers and cookies",
                  "Routes `/api` and `/admin` to different services",
                  "Terminates TLS, retries, rate-limits per request",
                ],
                highlight: true,
              },
              note: "Most web and AI APIs sit behind a layer-7 balancer or ingress.",
            },
            caption:
              "Layer-4 balancers move connections; layer-7 balancers understand HTTP and can route and balance per request. Cloud application load balancers, nginx and Kubernetes ingress controllers work at layer 7.",
          },
          {
            type: "p",
            text: "Health checks keep the pool honest. **Active** checks call an endpoint such as `/ready` every few seconds and remove instances that fail. **Passive** checks watch real traffic and temporarily eject an instance after several errors, like the `max_fails` setting in the nginx example on the concept card.",
          },
        ],
      },
      {
        id: "algorithms",
        heading: "Balancing algorithms",
        blocks: [
          {
            type: "table",
            headers: ["Algorithm", "How it picks", "Good for", "Weak when"],
            rows: [
              ["Round robin", "Next instance in turn", "Short, uniform requests", "Durations vary a lot"],
              ["Least connections / least outstanding requests", "Instance with the fewest active requests", "LLM calls and streaming", "Instances have very different capacity"],
              ["Weighted", "Share proportional to a weight", "Mixed machine sizes, canary splits", "Weights are not kept up to date"],
              ["Hash (e.g. by user or prefix)", "Same key goes to the same instance", "Cache locality", "One hot key overloads one instance"],
            ],
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: why round robin hurts LLM traffic",
        blocks: [
          {
            type: "p",
            text: "Imagine three instances and a stream of requests where every third one is a long agent run of around 30 seconds and the rest are quick lookups. With strict round robin, every long request lands on the same instance, which piles up dozens of long runs while the other two sit almost idle. Least outstanding requests notices that the first instance is busy and sends new work elsewhere, so the load evens out without you predicting request lengths.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Load balancer", "api-1", "api-2", "api-3"],
              steps: [
                { from: 0, to: 1, label: "long agent run" },
                { from: 0, to: 2, label: "quick lookup" },
                { from: 0, to: 3, label: "quick lookup" },
                { from: 2, to: 0, label: "done", reply: true },
                { from: 0, to: 2, label: "next long run (least busy)" },
                { from: 1, to: 1, label: "still streaming the first answer" },
              ],
            },
            caption:
              "Least outstanding requests sends new work to whichever instance has the fewest active requests right now, instead of blindly taking turns.",
          },
        ],
      },
      {
        id: "llm-settings",
        heading: "Settings that matter for LLM and streaming traffic",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Raise read and idle timeouts on generation routes; defaults around a minute can cut off long answers.",
              "Turn off response buffering for Server-Sent Events, so tokens reach the user as they are generated.",
              "Retry only idempotent requests, and never retry a request that has already started streaming.",
              "Use connection draining so instances being removed finish their in-flight streams first.",
              "Keep instances stateless (chat history in a database or cache) so any instance can serve any request.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Cache-aware routing for self-hosted models",
            text: "Model servers can reuse the KV cache for prompts that share a prefix, such as a long system prompt. Routing requests with the same prefix to the same replica raises cache hits, which is why some LLM-serving stacks route by prefix instead of purely by load.",
          },
        ],
      },
      {
        id: "provider-balancing",
        heading: "Balancing across model providers",
        blocks: [
          {
            type: "p",
            text: "The same idea applies one level up. An LLM gateway can spread calls across several API keys, regions or providers, fall back to a second model when the first returns `429` or `5xx` errors, and route cheap tasks to smaller models. Treat it like any load balancer: health-check the backends, cap retries so a provider outage does not double your traffic, and log which backend answered each request so you can explain differences in quality.",
          },
        ],
      },
    ],
    takeaways: [
      "A load balancer gives one address and spreads requests over healthy instances.",
      "Layer-7 balancers understand HTTP: routing by path, TLS termination and per-request balancing.",
      "For LLM traffic, least outstanding requests beats round robin.",
      "Long timeouts, no buffering and connection draining keep streaming answers intact.",
      "Keep instances stateless so balancing and failover just work.",
    ],
  },

  "deployment-14": {
    minutes: 5,
    intro:
      "A canary release sends a small share of real traffic to a new version while everyone else stays on the current one. You compare the two on errors, latency, cost and quality signals, and widen the share step by step only while the canary looks healthy. If it does not, traffic goes back to the old version and only a few users ever saw the problem. For AI apps this is the safety net behind your evals: real users ask questions your test set never covered, and a new prompt or model can be worse in ways that only show up in production.",
    sections: [
      {
        id: "how-it-works",
        heading: "How a canary rollout works",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "5% to canary", sub: "watch for 30 minutes" },
                { label: "25%", sub: "watch for an hour", highlight: true },
                { label: "50%", sub: "same checks, more data" },
                { label: "100%", sub: "old version retired" },
              ],
              edges: ["healthy", "healthy", "healthy"],
              note: "At any step: metrics worse than baseline means automatic rollback to 0%.",
            },
            caption:
              "Each step raises the canary's share only if its metrics stay within limits compared with the stable version during the same period.",
          },
          {
            type: "p",
            text: "The traffic split is done by whatever sits in front of your instances: a load balancer with weighted targets, a service mesh, an API gateway, or a rollout controller such as Argo Rollouts or Flagger in Kubernetes. Without a mesh or smart ingress, Kubernetes can only approximate weights by the ratio of old and new pods.",
          },
        ],
      },
      {
        id: "what-to-compare",
        heading: "What to compare between canary and stable",
        blocks: [
          {
            type: "table",
            headers: ["Signal", "Example limit", "Why it matters for AI"],
            rows: [
              ["Error rate (5xx)", "No higher than stable plus a small margin", "Broken tool calls or parsing failures"],
              ["p95 latency", "Within 20% of stable", "A bigger model or longer prompt slows answers"],
              ["Cost per request", "Within budget", "Prompt changes can add many tokens"],
              ["Thumbs-down or escalation rate", "Not clearly worse", "Quality regressions evals missed"],
              ["Refusal or empty-answer rate", "Not clearly worse", "Overly strict prompts or broken retrieval"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Small traffic, weak signal",
            text: "Quality signals such as thumbs-down are sparse. At 5% of a small app's traffic, a canary step may see too few votes to mean anything. Either wait longer, use larger steps, or rely on automatic checks such as an LLM grader on a sample of canary answers.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: automatic analysis with Argo Rollouts",
        blocks: [
          {
            type: "p",
            text: "An AnalysisTemplate defines a check that runs during the rollout. Here, the canary's share of server errors is queried from Prometheus every five minutes; if it exceeds 2%, the analysis fails and Argo Rollouts aborts and shifts traffic back to the stable version. You reference the template from a step in the Rollout's canary strategy.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "AnalysisTemplate plus the steps that use it",
            source: `apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: error-rate
spec:
  metrics:
    - name: error-rate
      interval: 5m
      failureLimit: 1
      successCondition: result[0] < 0.02
      provider:
        prometheus:
          address: http://prometheus.monitoring:9090
          query: |
            sum(rate(http_requests_total{app="rag-api",track="canary",status=~"5.."}[5m]))
            /
            sum(rate(http_requests_total{app="rag-api",track="canary"}[5m]))
---
# In the Rollout spec:
#   strategy:
#     canary:
#       steps:
#         - setWeight: 5
#         - analysis: { templates: [{ templateName: error-rate }] }
#         - setWeight: 25
#         - pause: { duration: 1h }
#         - setWeight: 100`,
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Design choices",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Canary",
                items: [
                  "Gradual shift of real traffic",
                  "Small blast radius, needs good metrics",
                  "Old and new run side by side for a while",
                ],
                highlight: true,
              },
              right: {
                title: "Blue-green",
                items: [
                  "Full second environment, switch all at once",
                  "Instant switch back, double capacity while both run",
                  "Every user meets the new version at the same moment",
                ],
              },
            },
            caption:
              "Both strategies keep the old version ready for a fast rollback. Canary limits how many users a bad release reaches; blue-green keeps the switch simple.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Stickiness:** keep a user on one version for a whole conversation, so a chat does not change personality halfway through.",
              "**Compatibility:** both versions share the database, caches and queues, so schemas and message formats must work for both.",
              "**Prompt and model canaries:** the same idea works without a new deployment by routing a share of users to a new prompt or model through a feature flag.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "A canary exposes a new version to a small share of real traffic first.",
      "Compare canary and stable over the same period on errors, latency, cost and quality.",
      "Automate the analysis so a bad canary rolls back without a human watching.",
      "Small traffic gives weak signals; wait longer or add automated quality checks.",
      "Keep users on one version per conversation and keep data formats compatible.",
    ],
  },

  "deployment-15": {
    minutes: 5,
    intro:
      "A feature flag is a switch in your code whose value is decided at runtime, per request, user or customer, instead of at deploy time. Code for a new feature can be deployed while switched off, turned on for your team, then for 10% of users, then for everyone, and switched off again in seconds if something goes wrong. That separates **deploying** (putting code on servers) from **releasing** (letting users see it). For AI engineers flags are especially useful: you can roll out a new agent tool, a different model or a new prompt gradually, and keep a kill switch for anything that might misbehave.",
    sections: [
      {
        id: "evaluation",
        heading: "How a flag is evaluated",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Request", sub: "user 4711, plan: pro, country: DE" },
                { label: "Evaluation context", sub: "targeting key + attributes" },
                { label: "Flag rules", sub: "staff on; pro 10%; others off", highlight: true },
                { label: "Variant", sub: "true / false, or \"model-b\"" },
              ],
              edges: ["build", "evaluate", "result"],
              note: "Rules are fetched from the flag service and cached in the app.",
            },
            caption:
              "Your code asks for a flag value with a context describing the user. The rules decide the value; changing the rules changes behaviour without a deploy.",
          },
          {
            type: "p",
            text: "Flag SDKs download the rules and evaluate them locally, so checking a flag costs microseconds and keeps working if the flag service is briefly unreachable. OpenFeature is a vendor-neutral API for this: your code calls the OpenFeature client, and a provider plugs in LaunchDarkly, Unleash, flagd or your own backend.",
          },
        ],
      },
      {
        id: "percentage-rollout",
        heading: "A worked example: a stable percentage rollout",
        blocks: [
          {
            type: "p",
            text: "A \"10% of users\" rollout must be stable: the same user should see the same variant on every request, and raising the share to 20% should keep the first 10% in. Flag systems do this by hashing the flag name with the user ID into a bucket from 0 to 99. The sketch below shows the idea; in practice your flag SDK does it for you.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Deterministic bucketing behind a percentage rollout",
            source: `import hashlib

def bucket(flag: str, user_id: str) -> int:
    digest = hashlib.sha256(f"{flag}:{user_id}".encode()).hexdigest()
    return int(digest[:8], 16) % 100            # 0..99, same for this user every time

def is_enabled(flag: str, user_id: str, rollout_percent: int) -> bool:
    return bucket(flag, user_id) < rollout_percent

# Raising rollout_percent from 10 to 20 keeps everyone who already had it.
print(is_enabled("agentic-search", "user-4711", 10))`,
          },
        ],
      },
      {
        id: "flag-types",
        heading: "Kinds of flags and how long they live",
        blocks: [
          {
            type: "table",
            headers: ["Type", "Example", "Lifetime"],
            rows: [
              ["Release flag", "New agentic search for 10%, then everyone", "Days to weeks; delete after full rollout"],
              ["Experiment flag", "Prompt A versus prompt B, measured on feedback", "Until the experiment concludes"],
              ["Ops / kill switch", "Turn off the web-browsing tool if it misbehaves", "Long-lived, tested regularly"],
              ["Permission flag", "Beta features for enterprise customers only", "Long-lived, part of the product"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Flags are technical debt with a timer",
            text: "Every release flag adds a branch to test and a question for the next reader. Give each flag an owner and a removal date when you create it, and make deleting finished flags part of the definition of done.",
          },
        ],
      },
      {
        id: "ai-uses",
        heading: "Feature flags in AI systems",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Model switch:** a string flag returns the model ID, so you can move 5% of traffic to a new model and back without a deploy.",
              "**Kill switch for agent tools:** if a tool starts taking wrong actions, turn it off for everyone instantly while the agent keeps working without it.",
              "**Cost guard:** temporarily route free-tier users to a cheaper model during a cost spike.",
              "**Per-customer behaviour:** a customer who forbids sending data to a certain provider gets a flag that routes them elsewhere.",
            ],
          },
          {
            type: "p",
            text: "Always log the flag values that shaped a response, next to the prompt and model versions. When a user reports a strange answer, you need to know whether they were in the new variant.",
          },
        ],
      },
      {
        id: "practices",
        heading: "Good and bad practice",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Default to the safe, old behaviour when the flag cannot be evaluated.",
              "Evaluate a flag once per request and pass the result down, so one request never mixes variants.",
              "Test both paths in CI while a flag is active.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Nesting flags inside flags; the combinations quickly become untestable.",
              "Using flags as a replacement for configuration that never changes at runtime.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Feature flags decide behaviour at runtime, separating deploy from release.",
      "Stable percentage rollouts hash the user ID so each user sees a consistent variant.",
      "Use kill switches for risky AI features such as agent tools.",
      "Log flag values with every response so outputs can be explained.",
      "Give every release flag an owner and a removal date.",
    ],
  },

  "deployment-16": {
    minutes: 5,
    intro:
      "In an LLM app, the prompt is part of the program. Changing one sentence can change every answer, so prompts deserve the same treatment as code: stored with a version, changed through review, tested by evals, released deliberately and recorded with every request. Prompt versioning is that discipline. It lets you answer \"which instructions produced this answer?\", compare two prompt versions with evidence, and go back to the last good prompt in seconds. This deep dive covers what a version must contain, a file-based registry, how releases and rollbacks work, and when a prompt-management platform helps.",
    sections: [
      {
        id: "what-is-a-version",
        heading: "What a prompt version actually contains",
        blocks: [
          {
            type: "p",
            text: "A prompt version is more than the text. The same text behaves differently with another model, temperature or tool list. A useful version is an **immutable bundle**: the template with its variables, the model it was tested with, the generation parameters, any tool or output schemas, and a short changelog. Once published, a version never changes; a fix becomes the next version.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "prompts/library_bot/v15.yaml",
            source: `id: library_bot
version: v15
model: claude-sonnet-5-5           # the model this version was evaluated with
params: { temperature: 0.2, max_tokens: 600 }
variables: [context, question]
changelog: "Cite the source document for every claim; shorter answers."
system: |
  You answer questions about the city library.
  Use only the context below. After each claim, cite the document title in brackets.
  If the context does not contain the answer, say you don't know.

  Context:
  {{ context }}
user: "{{ question }}"`,
          },
        ],
      },
      {
        id: "release-flow",
        heading: "From edit to production",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "New version file", sub: "v15 next to v14, never in place" },
                { label: "Pull request", sub: "diff reviewed like code" },
                { label: "Eval gate", sub: "v15 vs v14 on the same dataset", highlight: true },
                { label: "Label moves", sub: "staging: v15, then production: v15" },
              ],
              edges: ["open PR", "CI runs", "merge"],
              note: "Rollback = move the production label back to v14.",
            },
            caption:
              "Versions are immutable files; labels such as `staging` and `production` point at versions. Releasing and rolling back mean moving a label, not editing text.",
          },
          {
            type: "table",
            headers: ["Moment", "registry.yaml for library_bot", "Effect"],
            rows: [
              ["Before", "`production: v14, staging: v14`", "Everyone uses v14"],
              ["Testing", "`production: v14, staging: v15`", "Staging tries v15"],
              ["Release", "`production: v15, staging: v15`", "Everyone uses v15"],
              ["Incident", "`production: v14, staging: v15`", "Instant rollback, v15 kept for debugging"],
            ],
          },
        ],
      },
      {
        id: "traceability",
        heading: "Logging the version with every request",
        blocks: [
          {
            type: "p",
            text: "Versioning only pays off if every request records which version it used. Put `prompt=library_bot@v15` and the model ID into your logs and traces. Then a support ticket with a bad answer leads you straight to the exact instructions and model, you can replay the case against another version, and your dashboards can split feedback and cost by prompt version.",
          },
          {
            type: "callout",
            tone: "tip",
            title: "Hash the rendered prompt too",
            text: "Labels can move. Logging a short hash of the final rendered system prompt alongside the version name lets you prove later exactly what text the model received, even if someone edited a file they should not have.",
          },
        ],
      },
      {
        id: "where-to-store",
        heading: "Git files or a prompt-management platform?",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Prompts as files in Git",
                items: [
                  "Same review, history and CI as the code",
                  "No extra service or vendor",
                  "Changing a label usually needs a deploy or config reload",
                ],
                highlight: true,
              },
              right: {
                title: "Prompt-management platform",
                items: [
                  "Non-engineers can edit and compare in a UI",
                  "Labels change at runtime without a deploy",
                  "Needs caching and a fallback if the service is down",
                ],
              },
            },
            caption:
              "Both work. Git keeps everything in one reviewed place; a platform adds runtime switching and collaboration. Either way, versions must be immutable and evaluated.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Editing the live prompt in place \"just to fix a typo\"; even small edits shift outputs.",
              "Building prompts with string concatenation scattered through the code, so no single file shows the real prompt.",
              "Comparing prompt versions on a handful of hand-picked examples instead of the eval set.",
              "Upgrading the model while keeping the old prompt version untested on it.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Treat prompts as code: versioned, reviewed, evaluated and released deliberately.",
      "A version bundles template, model, parameters and schemas, and never changes once published.",
      "Labels such as `production` point at versions; rollback means moving the label.",
      "Log the prompt version (and ideally a hash) with every request.",
      "Git files and prompt platforms both work if versions are immutable and evaluated.",
    ],
  },
  "deployment-17": {
    minutes: 5,
    intro:
      "Your app's behaviour depends on the model as much as on your code. If the model behind a name changes, your answers change, even though you deployed nothing. Model versioning means pinning exact model identifiers, recording which model and parameters served each request, and treating every model change as a release that goes through evals and a gradual rollout. It covers hosted models from providers, open models you download, and models you fine-tune yourself, and it includes embedding models, where a change silently breaks retrieval unless you re-embed.",
    sections: [
      {
        id: "aliases-vs-pins",
        heading: "Aliases versus pinned versions",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Floating alias",
                items: [
                  "A name like `latest` or a branch like `main`",
                  "Silently starts pointing at something new",
                  "Fine for exploring in a notebook",
                ],
              },
              right: {
                title: "Pinned version",
                items: [
                  "A dated model ID, a commit hash or a registry version",
                  "Changes only when you change config",
                  "Required for production and for reproducible evals",
                ],
                highlight: true,
              },
            },
            caption:
              "Providers and model hubs often offer convenient aliases. In production, pin the most specific identifier available so behaviour only changes when you decide.",
          },
          {
            type: "p",
            text: "Check how your provider names models: some IDs refer to a fixed snapshot, others are aliases that move to newer snapshots. For open models on Hugging Face, the repository name is not a version; the commit hash (`revision`) is. For your own fine-tuned models, a registry such as MLflow assigns increasing version numbers and lets you attach aliases like `champion` that you move deliberately.",
          },
        ],
      },
      {
        id: "per-request-record",
        heading: "What to record with every request",
        blocks: [
          {
            type: "table",
            headers: ["Field", "Example", "Why"],
            rows: [
              ["Model ID", "`claude-sonnet-5-5`", "Which model answered"],
              ["Provider / endpoint", "direct API, or a cloud region", "Same model, different deployments can differ"],
              ["Parameters", "temperature 0.2, max_tokens 600", "Behaviour depends on them"],
              ["Prompt version", "`library_bot@v15`", "Prompt and model are tested as a pair"],
              ["Embedding model", "`text-embedding-3-small`, 1536 dims", "Explains retrieval results"],
              ["Model revision (self-hosted)", "a Hugging Face commit hash", "Reproduce the exact weights"],
            ],
          },
        ],
      },
      {
        id: "registry-example",
        heading: "A worked example: promoting a fine-tuned model with MLflow",
        blocks: [
          {
            type: "p",
            text: "Each training run registers a new version of the model. Serving code never loads \"the newest\" version; it loads whatever the `champion` alias points at. Promotion is a single, reviewed alias change after evals pass, and rollback is the same call with the previous version number.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Register, promote by alias, and load by alias",
            source: `import mlflow
from mlflow import MlflowClient

client = MlflowClient()
NAME = "ticket-classifier"

# After training: register the run's model as a new version (e.g. version 7)
result = mlflow.register_model("runs:/<run_id>/model", NAME)

# After evals pass: point the champion alias at it (rollback = set it back to 6)
client.set_registered_model_alias(NAME, "champion", result.version)

# Serving code: always load by alias, never "latest"
model = mlflow.pyfunc.load_model(f"models:/{NAME}@champion")
print("serving", NAME, "version", result.version)`,
          },
        ],
      },
      {
        id: "upgrades",
        heading: "Upgrading models safely",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Candidate model", sub: "new snapshot or provider model" },
                { label: "Offline evals", sub: "same dataset, current prompt" },
                { label: "Prompt tuning", sub: "new model may need a new prompt" },
                { label: "Canary / flag", sub: "a small share of real traffic", highlight: true },
                { label: "Pin in config", sub: "old ID kept for rollback" },
              ],
              edges: ["test", "adjust", "roll out", "promote"],
            },
            caption:
              "A model upgrade is a release. Evaluate it with your prompts, adapt prompts if needed, expose it gradually, then pin the new ID while keeping the old one one config change away.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Deprecations come with deadlines",
            text: "Hosted providers retire older models on published schedules. Track the deprecation dates of every model you use, and start evaluating the successor well before the cut-off, so an upgrade is a planned release and not an emergency.",
          },
        ],
      },
      {
        id: "embeddings",
        heading: "Changing the embedding model means re-embedding",
        blocks: [
          {
            type: "p",
            text: "Vectors from different embedding models live in different spaces; comparing a query embedded with model B against documents embedded with model A gives meaningless similarity scores, even when the dimensions match. So an embedding change is a data migration, not a config tweak.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "Create a new index or column for the new model's vectors, labelled with the model ID.",
              "Backfill: embed all documents with the new model while the old index keeps serving.",
              "Run retrieval evals on the new index and compare with the old one.",
              "Switch queries to the new index (ideally via a flag), then write new documents to both until you are sure.",
              "Delete the old index once rollback is no longer needed.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Pin exact model identifiers or revisions in production; avoid floating aliases.",
      "Record model ID, parameters and prompt version with every request.",
      "Use a registry with aliases for self-hosted and fine-tuned models.",
      "Treat model upgrades as releases: evals, prompt checks, canary, then pin.",
      "An embedding model change requires re-embedding everything.",
    ],
  },

  "deployment-18": {
    minutes: 5,
    intro:
      "Health checks are small endpoints or commands that the platform calls to decide what to do with an instance: send it traffic, wait, or restart it. They look trivial, but badly designed checks cause some of the most confusing outages: pods restarted in a loop while a model loads, every instance taken out of service because the database blipped, or traffic sent to a server that cannot answer yet. AI services make this sharper because they often need a long time to start (downloading or loading a model, warming caches) and depend on several external systems. This deep dive explains the three probe types, a full Kubernetes configuration and graceful shutdown.",
    sections: [
      {
        id: "three-questions",
        heading: "Three different questions",
        blocks: [
          {
            type: "table",
            headers: ["Probe", "Question", "If it fails", "Should check"],
            rows: [
              ["Startup", "Has the app finished starting?", "Keep waiting, up to a limit, then restart", "Same as liveness; just with a long allowance"],
              ["Liveness", "Is the process stuck or broken?", "Restart the container", "Only the process itself, cheaply"],
              ["Readiness", "Can it serve traffic right now?", "Remove from the load balancer, no restart", "Model loaded, critical dependencies reachable"],
            ],
          },
          {
            type: "p",
            text: "The key difference is the consequence. A failing liveness probe **restarts** the container, so it must only fail when a restart would actually help, such as a deadlock. A failing readiness probe just **pauses traffic** to that instance, which is the right reaction to temporary problems like a slow dependency or a model that is still loading.",
          },
        ],
      },
      {
        id: "startup-sequence",
        heading: "What happens while a model server starts",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["kubelet", "Pod", "Load balancer"],
              steps: [
                { from: 0, to: 1, label: "startup probe /live" },
                { from: 1, to: 1, label: "loading model weights..." },
                { from: 1, to: 0, label: "200 once the server responds", reply: true },
                { from: 0, to: 1, label: "readiness probe /ready" },
                { from: 1, to: 0, label: "503 until model + DB are ready", reply: true },
                { from: 1, to: 0, label: "200 ready", reply: true },
                { from: 0, to: 2, label: "add pod to endpoints" },
              ],
            },
            caption:
              "The startup probe protects the slow start from liveness restarts; the readiness probe keeps traffic away until the model is loaded and dependencies answer.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: probes for a model-backed API",
        blocks: [
          {
            type: "p",
            text: "These probes use the `/live` and `/ready` endpoints from the concept card. The startup probe allows up to 30 failures at 10-second intervals, so the model has five minutes to load before Kubernetes gives up. After that, liveness takes over with a strict but cheap check, and readiness runs more often so traffic reacts quickly.",
          },
          {
            type: "code",
            lang: "yaml",
            caption: "Container probes in a Deployment",
            source: `containers:
  - name: api
    image: ghcr.io/you/rag-api:1.4.0
    ports: [{ containerPort: 8000 }]
    startupProbe:
      httpGet: { path: /live, port: 8000 }
      periodSeconds: 10
      failureThreshold: 30        # up to 5 minutes to load the model
    livenessProbe:
      httpGet: { path: /live, port: 8000 }
      periodSeconds: 10
      timeoutSeconds: 2
      failureThreshold: 3
    readinessProbe:
      httpGet: { path: /ready, port: 8000 }
      periodSeconds: 5
      timeoutSeconds: 2
      failureThreshold: 2`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Outside Kubernetes",
            text: "The same ideas exist elsewhere: a `HEALTHCHECK` instruction in a Dockerfile, a `healthcheck` in Compose, target-group health checks on cloud load balancers and health probes on container platforms. Usually only one combined check is available, so make it a readiness-style check.",
          },
        ],
      },
      {
        id: "shutdown",
        heading: "Graceful shutdown: the other half of health",
        blocks: [
          {
            type: "p",
            text: "When a pod is removed during a rollout or scale-down, Kubernetes sends `SIGTERM` and, after the grace period (`terminationGracePeriodSeconds`, 30 seconds by default), `SIGKILL`. A streaming LLM answer that is cut off mid-sentence is a bad user experience, so the app should stop accepting new work, finish in-flight requests and then exit.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "On `SIGTERM`, start failing `/ready` so the load balancer stops sending new requests.",
              "Keep serving requests that are already in flight, including open streams.",
              "Stop background workers from taking new jobs; let current jobs finish or return them to the queue.",
              "Exit once everything is done, well before the grace period ends; raise the period if answers can run long.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes that cause outages",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Checking dependencies in liveness.** A short database outage then restarts every pod at once, making recovery slower.",
              "**Calling the LLM provider in a health check.** It costs money on every probe, eats rate limit and fails when the provider is slow, not you.",
              "**No timeouts inside `/ready`.** A hanging dependency check makes the probe itself time out.",
              "**A readiness check that always returns 200.** Traffic hits pods that cannot answer yet.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Liveness restarts, readiness pauses traffic, startup protects slow boots.",
      "Keep liveness cheap and local; let readiness check the model and critical dependencies.",
      "Give model-loading services a startup probe with enough time.",
      "Never call a paid LLM API from a health check.",
      "Fail readiness on shutdown and drain in-flight streams before exiting.",
    ],
  },

  "deployment-19": {
    minutes: 5,
    intro:
      "Dashboards and alerts are how you know your app is healthy without staring at logs. A dashboard shows the important numbers over time so you can see trends and investigate; an alert interrupts a human when something needs attention now. AI apps need the usual signals (traffic, errors, latency) plus their own: tokens and cost per feature, provider errors and rate limits, retrieval quality, refusals and user feedback. This deep dive covers what to measure, how to instrument it, how to design dashboards that answer questions, and how to write alerts people trust.",
    sections: [
      {
        id: "what-to-measure",
        heading: "What to measure",
        blocks: [
          {
            type: "table",
            headers: ["Group", "Metric", "Why it matters"],
            rows: [
              ["Traffic", "Requests per second, by route and feature", "Context for every other number"],
              ["Errors", "5xx rate; provider 429 and 5xx rate", "Distinguishes your bugs from provider trouble"],
              ["Latency", "p50, p95, p99; time to first token", "Users feel the slow tail and the first token"],
              ["Cost", "Input and output tokens, cost per request and per feature", "Catches prompt bloat and abuse early"],
              ["Quality", "Thumbs-down rate, refusal rate, empty-retrieval rate", "Signals of wrong or unhelpful answers"],
              ["Saturation", "Queue length, GPU utilisation and memory, DB connections", "Warns before things break"],
            ],
          },
          {
            type: "p",
            text: "Averages hide problems. If one request in twenty takes fifteen seconds, the average still looks fine. Use percentiles for latency, and break every important metric down by feature, model and prompt version, because a regression usually lives in one slice.",
          },
        ],
      },
      {
        id: "instrumentation",
        heading: "A worked example: instrumenting LLM calls",
        blocks: [
          {
            type: "p",
            text: "Metrics start in code. This wrapper around the LLM call records latency as a histogram and tokens and cost as counters, labelled by feature and model. Prometheus scrapes them from the app's `/metrics` endpoint, and the dashboard and alert rules from the concept card are built on top. Keep label values few and fixed: never use user IDs or prompts as labels.",
          },
          {
            type: "code",
            lang: "python",
            caption: "prometheus_client metrics around an LLM call",
            source: `import time
from prometheus_client import Counter, Histogram

LLM_LATENCY = Histogram("llm_request_duration_seconds", "LLM call latency",
                        ["feature", "model"], buckets=[0.5, 1, 2, 4, 8, 16, 32])
LLM_TOKENS = Counter("llm_tokens_total", "Tokens used", ["feature", "model", "kind"])
LLM_COST = Counter("llm_cost_usd_total", "Estimated spend in USD", ["feature", "model"])
LLM_ERRORS = Counter("llm_errors_total", "Failed LLM calls", ["feature", "model", "status"])

def tracked_call(feature: str, model: str, call, price_in: float, price_out: float):
    start = time.perf_counter()
    try:
        reply = call()
    except Exception as exc:
        LLM_ERRORS.labels(feature, model, getattr(exc, "status_code", "unknown")).inc()
        raise
    finally:
        LLM_LATENCY.labels(feature, model).observe(time.perf_counter() - start)
    usage = reply.usage
    LLM_TOKENS.labels(feature, model, "input").inc(usage.input_tokens)
    LLM_TOKENS.labels(feature, model, "output").inc(usage.output_tokens)
    LLM_COST.labels(feature, model).inc(
        usage.input_tokens * price_in + usage.output_tokens * price_out)
    return reply`,
          },
        ],
      },
      {
        id: "dashboards",
        heading: "Dashboards that answer questions",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Overview", sub: "traffic, errors, p95, spend today", highlight: true },
                { label: "Per feature", sub: "chat, search, summaries side by side" },
                { label: "Dependencies", sub: "LLM provider, vector DB, Postgres" },
                { label: "Traces and logs", sub: "the individual slow or failed request" },
              ],
              edges: ["drill down", "drill down", "drill down"],
            },
            caption:
              "Lay dashboards out from the top down: one overview that says whether things are fine, then views that narrow the problem to a feature, a dependency and finally a single trace.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Put deploy markers on graphs, so you can see whether a change lines up with a release.",
              "Show this week next to last week for cost and traffic, which makes unusual patterns obvious.",
              "Link each panel to the traces or logs behind it.",
            ],
          },
        ],
      },
      {
        id: "alerts",
        heading: "Alerts people trust",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Noisy alert",
                items: [
                  "CPU above 80% for one minute",
                  "Fires at night, nobody needs to act",
                  "No link to what to do next",
                ],
              },
              right: {
                title: "Useful alert",
                items: [
                  "p95 latency above 4 s for 10 minutes on chat",
                  "Users are affected, action is needed",
                  "Links to a runbook and the dashboard",
                ],
                highlight: true,
              },
              note: "Alert on symptoms users feel; show causes on dashboards.",
            },
            caption:
              "An alert should mean \"a human must act now\". Everything else belongs on a dashboard or in a ticket that someone reviews during working hours.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Use `for:` durations** so a single spike does not page anyone.",
              "**Split severities:** page for user-facing outages; create tickets for cost drift or slow quality decay.",
              "**Write a runbook per alert:** what it means, how to check, what usually fixes it.",
              "**Review alerts monthly:** delete or tune the ones that fired without needing action.",
            ],
          },
        ],
      },
      {
        id: "ai-alerts",
        heading: "Alerts specific to AI apps",
        blocks: [
          {
            type: "p",
            text: "Some failures only AI apps have. A rising empty-retrieval rate often means ingestion broke or an index was rebuilt incorrectly. A jump in refusals after a release points at the prompt. A spike in provider `429` errors means you hit rate limits, and a sudden rise in tokens per request can be a prompt bug or someone abusing your endpoint. Set a hard spending alert at the provider as well as in your own metrics: if your app is down, your app's metrics cannot warn you that a leaked key is being used elsewhere.",
          },
        ],
      },
    ],
    takeaways: [
      "Measure traffic, errors, latency percentiles, cost, quality and saturation.",
      "Break metrics down by feature, model and prompt version; averages hide regressions.",
      "Instrument LLM calls with latency histograms and token and cost counters with few labels.",
      "Alert on user-facing symptoms with durations, severities and runbooks.",
      "Add AI-specific alerts: cost spikes, provider 429s, refusals and empty retrievals.",
    ],
  },

  "deployment-20": {
    minutes: 5,
    intro:
      "A rollback returns your system to the last version that worked, in one step and within minutes. Every other deployment practice relies on it: you can release often and boldly only if undoing a bad release is quick and boring. In AI apps there are several things you might need to roll back (code, configuration, a prompt, a model, a feature flag, an index), and each has its own mechanism. This deep dive covers how to choose the right lever, a rehearsed rollback script, the database changes that make rollbacks impossible, and the side effects no rollback can undo.",
    sections: [
      {
        id: "which-lever",
        heading: "Pick the lever that matches the change",
        blocks: [
          {
            type: "table",
            headers: ["What changed", "Fastest way back", "Needs a deploy?"],
            rows: [
              ["Application code", "Redeploy the previous image tag or `kubectl rollout undo`", "Yes (redeploy of an old artifact)"],
              ["Feature behind a flag", "Turn the flag off", "No"],
              ["Prompt", "Move the `production` label to the previous version", "No, or a config reload"],
              ["Model", "Switch config or flag back to the previous pinned model ID", "Usually not"],
              ["Configuration", "Restore the previous config version and restart", "Often a restart only"],
              ["Embedding index", "Point queries back at the old index if you kept it", "No"],
              ["Database schema", "Usually not rolled back; fixed forward", "Yes"],
            ],
          },
          {
            type: "p",
            text: "The smallest lever is usually the best one. If a new prompt is the problem, moving a label back is safer than redeploying code that also contains unrelated fixes. That is one of the reasons to separate prompts, models and flags from code in the first place.",
          },
        ],
      },
      {
        id: "incident-flow",
        heading: "During an incident: roll back first, debug later",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Detect", sub: "alert, canary analysis or user reports" },
                { label: "Decide", sub: "did it start with a release?" },
                { label: "Roll back", sub: "one command, practised before", highlight: true },
                { label: "Verify", sub: "errors and latency back to normal" },
                { label: "Fix forward", sub: "find the cause calmly, then re-release" },
              ],
              edges: ["triage", "yes", "watch", "later"],
            },
            caption:
              "If a problem started right after a release, restore the last good version first. Investigating while users suffer is slower and riskier than undoing the change.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a rehearsed rollback script",
        blocks: [
          {
            type: "p",
            text: "Turn the rollback into one script that anyone on call can run, and run it in staging regularly so you know it works. This version rolls back a Kubernetes Deployment to its previous revision, waits for it to become healthy and checks the readiness endpoint.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "scripts/rollback.sh",
            source: `#!/usr/bin/env bash
set -euo pipefail
NS=\${1:-production}
APP=rag-api

echo "Current image:"
kubectl -n "$NS" get deploy "$APP" -o jsonpath='{.spec.template.spec.containers[0].image}'; echo

kubectl -n "$NS" rollout history deploy/"$APP" | tail -n 3
kubectl -n "$NS" rollout undo deploy/"$APP"            # back to the previous revision
kubectl -n "$NS" rollout status deploy/"$APP" --timeout=5m

echo "Now running:"
kubectl -n "$NS" get deploy "$APP" -o jsonpath='{.spec.template.spec.containers[0].image}'; echo
curl --fail --silent "https://api.example.com/ready" && echo "ready"`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Remember to fix Git too",
            text: "If manifests live in Git and a tool like Argo CD syncs them, a manual `rollout undo` will be overwritten on the next sync. Roll back by reverting the commit that changed the image tag, or pause the sync while you investigate.",
          },
        ],
      },
      {
        id: "migrations",
        heading: "Database changes that keep rollbacks possible",
        blocks: [
          {
            type: "p",
            text: "Code is easy to roll back; data is not. If release 2.0 renames a column, the old code from 1.9 cannot read the table any more, so rolling back the code breaks the app. The **expand-and-contract** pattern avoids this by spreading a breaking change over several releases, each compatible with the one before.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "**Expand:** add the new column or table; old code ignores it.",
              "**Migrate:** release code that writes to both and reads the new one; backfill old rows.",
              "**Verify:** run for a while; rolling back is still safe because the old column is intact.",
              "**Contract:** in a later release, remove the old column once nothing uses it.",
            ],
          },
        ],
      },
      {
        id: "side-effects",
        heading: "What a rollback cannot undo",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "Emails, notifications or webhooks that the bad version already sent.",
              "Records it wrote or corrupted, including documents ingested with a broken chunker.",
              "Actions an AI agent took through tools, such as tickets created or refunds issued.",
              "Answers users already read and may have acted on.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Plan the clean-up path",
            text: "Tag data with the version that wrote it (for example an `ingested_by` field with the commit SHA), and log agent tool calls with the prompt and model version. Then, after a rollback, you can find and repair exactly what the bad release touched.",
          },
        ],
      },
    ],
    takeaways: [
      "A fast, boring rollback is what makes frequent releases safe.",
      "Use the smallest lever: a flag, a prompt label or a model ID before a full redeploy.",
      "Roll back first when trouble starts after a release; debug afterwards.",
      "Keep database changes backwards compatible with expand-and-contract.",
      "Rollbacks don't undo side effects; tag data and agent actions by version so you can clean up.",
    ],
  },
};

export default deepDives;
