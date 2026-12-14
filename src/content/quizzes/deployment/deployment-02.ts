import type { CustomQuiz } from "../types";

/**
 * Docker Compose (deployment-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-02, Docker Docs (Docker Compose),
 * GeeksforGeeks (Containerizing Applications with Docker Compose).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In a Compose project, the api service connects to `postgresql://postgres:dev@localhost:5432/rag` and gets 'connection refused', although the db service is running. What is wrong?",
      options: [
        "Compose blocks port 5432 between services unless the db service publishes it with ports",
        "Inside the api container localhost is the api itself; it should connect to the host name db",
        "Postgres refuses connections from other containers until POSTGRES_HOST_AUTH is enabled",
        "The api and db services sit on separate networks unless both declare the same volume",
      ],
      correctAnswer: 1,
      explanation:
        "Compose puts every service on one project network where each is reachable by its service name. localhost inside a container points back at that container.",
    },
    {
      prompt:
        "The api service has `depends_on: [db]` and no health condition. On a fresh `docker compose up`, the API crashes on its first database query. Why?",
      options: [
        "depends_on with a list makes Compose start db and api in random order on each startup",
        "depends_on copies the db environment into api, overriding the api's own DATABASE_URL",
        "depends_on stops api from reaching db until a healthcheck is defined on the api service",
        "depends_on only orders container start, so api can run before Postgres accepts connections",
      ],
      correctAnswer: 3,
      explanation:
        "A started container is not a ready database. Adding a healthcheck to db and `condition: service_healthy` makes Compose wait until pg_isready passes.",
    },
    {
      prompt:
        "After `docker compose down -v` and `up`, your local pgvector index is empty and you must re-ingest every document. What did the -v flag do?",
      options: [
        "It deleted the named volumes, which held the Postgres data directory",
        "It rebuilt every image from scratch, which resets the database schema",
        "It recreated the network, which disconnected the database from its files",
        "It pulled a newer pgvector image, which runs migrations that drop old tables",
      ],
      correctAnswer: 0,
      explanation:
        "Plain `down` removes containers and the network but keeps named volumes; `down -v` also removes the volumes, and with them the stored data.",
    },
    {
      prompt:
        "Why does the db service mount `pgdata:/var/lib/postgresql/data` with a top-level `volumes: { pgdata: }` entry?",
      options: [
        "So the api service can read Postgres data files directly without opening a connection",
        "So Compose can copy the database into the image on the next docker compose build",
        "So database files survive when the db container is stopped, removed or recreated",
        "So Postgres runs in memory and flushes data to the host only when Compose shuts down",
      ],
      correctAnswer: 2,
      explanation:
        "A container's own filesystem disappears with the container. A named volume is managed separately, so the data persists across container recreation.",
    },
    {
      prompt:
        "In this compose.yaml the db service has no `ports` entry at all. Can the api service still reach Postgres at db:5432?",
      options: [
        "No, every container port must be published with ports before other services can use it",
        "Yes, services on one network reach each other's ports; ports publishes to the host",
        "Only if api declares `links: [db]`, since service discovery is disabled by default",
        "Only after EXPOSE 5432 is added to the Postgres image and the image is rebuilt locally",
      ],
      correctAnswer: 1,
      explanation:
        "Containers on the same Compose network can talk on any port. `ports` maps a container port onto the host machine, which the database usually does not need.",
    },
  ],
  [
    {
      prompt:
        "A team keeps a `compose.override.yaml` next to `compose.yaml` that mounts the source folder for hot reload and exposes the database port. What happens on a plain `docker compose up`?",
      options: [
        "Compose ignores the override file unless it is passed explicitly with the -f flag",
        "Compose starts a second copy of each service, one from each file, on the same network",
        "Compose fails because two files in the same folder define the same service names",
        "Compose merges the override on top of the base file, adding the dev-only settings",
      ],
      correctAnswer: 3,
      explanation:
        "compose.override.yaml is merged automatically when present. That keeps developer conveniences out of the base file, which stays close to production.",
    },
    {
      prompt:
        "An ollama service in compose.yaml has `profiles: [local-llm]`. A teammate runs `docker compose up -d`. What happens to ollama?",
      options: [
        "It is not started; it only starts when the local-llm profile is enabled, e.g. with --profile",
        "It is started last, after every service without a profile has reported itself healthy",
        "It is started but paused, so it uses no GPU until another service sends it a request",
        "It is started on its own isolated network so other services cannot reach it by name",
      ],
      correctAnswer: 0,
      explanation:
        "Services with a profile are optional and are skipped unless that profile is activated, for example `docker compose --profile local-llm up -d`.",
    },
    {
      prompt:
        "The api and worker services both use `build: .`, but worker adds `command: python -m src.worker`. What does that setup give you?",
      options: [
        "Two different images, because Compose rebuilds the Dockerfile separately per command",
        "One container running both processes, since services with the same build are merged",
        "The same image for both, with worker overriding the image's default command at start",
        "A worker that inherits api's published ports, since both are built from the same folder",
      ],
      correctAnswer: 2,
      explanation:
        "`command` replaces the image's CMD for that service, so one codebase and image serve as both API and background worker.",
    },
    {
      prompt:
        "A small app runs well with Compose on one server. Which requirement is the clearest sign it is time to move to Kubernetes or a managed container platform?",
      options: [
        "You want services to reach each other by name rather than by IP address",
        "Containers must be rescheduled to other machines when a server fails",
        "You need the database to keep its data across container restarts",
        "You want crashed containers to restart automatically on the same server",
      ],
      correctAnswer: 1,
      explanation:
        "Compose is single-host: it can restart containers and offers name-based networking and volumes, but it cannot move work across machines or balance between them.",
    },
    {
      prompt:
        "On a single production server you add `restart: unless-stopped` to each service. What behaviour do you get?",
      options: [
        "Containers restart after a crash or a host reboot, unless you stopped them yourself",
        "Containers restart only when their healthcheck fails, never after an ordinary crash",
        "Containers restart once after a crash and then stay down until someone runs compose up",
        "Containers are recreated from a freshly pulled image every time the process exits",
      ],
      correctAnswer: 0,
      explanation:
        "unless-stopped tells Docker to bring containers back after crashes and daemon restarts, but to respect a manual stop.",
    },
  ],
  [
    {
      prompt:
        "A team deploys their dev compose.yaml unchanged to a public server. The db service has `ports: [\"5432:5432\"]` and `POSTGRES_PASSWORD: dev`. What is the main risk?",
      options: [
        "The api can no longer reach the database because published ports leave the internal network",
        "Postgres runs slower because published ports route all queries through the host firewall",
        "The database is reachable from outside with a default password; only the API needs ports",
        "Compose refuses to start because published database ports are blocked on public servers",
      ],
      correctAnswer: 2,
      explanation:
        "Publishing 5432 exposes the database on the host's interfaces. Services already reach it over the internal network, so only the API or proxy should publish a port.",
    },
    {
      prompt:
        "A db healthcheck uses `test: [\"CMD-SHELL\", \"pg_isready -U postgres\"]`, `interval: 5s`, `retries: 10`. Ignoring timeouts and start periods, roughly how long can Postgres keep failing the check before Docker marks it unhealthy?",
      options: ["5 seconds", "50 seconds", "15 seconds", "10 minutes"],
      correctAnswer: 1,
      explanation:
        "The service becomes unhealthy after `retries` consecutive failures spaced by `interval`: 10 × 5 s ≈ 50 s.",
    },
    {
      prompt:
        "A developer changes the API code and runs `docker compose up -d`, but the running API still shows the old behaviour. The service uses `build: .` and no source mount. What fixes it?",
      options: [
        "Running docker compose down -v first, because volumes cache the compiled source code",
        "Adding depends_on to the api service, so Compose knows its code has changed",
        "Renaming the service, because Compose only rebuilds services it has never seen before",
        "Running docker compose up -d --build, because up reuses an image that already exists",
      ],
      correctAnswer: 3,
      explanation:
        "`up` builds an image only when none exists; `--build` forces a rebuild of changed images before the containers are recreated.",
    },
    {
      prompt:
        "The api service sets `env_file: .env` (which contains LOG_LEVEL=info) and also `environment: { LOG_LEVEL: debug }`. Which value does the container see?",
      options: [
        "debug, because values under environment take precedence over values from env_file",
        "info, because env_file is read last and overwrites any inline environment values",
        "Neither, because Compose refuses to start when one variable is defined twice",
        "Both, because Compose joins duplicate variables into a comma-separated value",
      ],
      correctAnswer: 0,
      explanation:
        "In Compose, the `environment` attribute overrides the same variable loaded from `env_file`, which is handy for per-service overrides.",
    },
    {
      prompt:
        "Your CI job runs `docker compose up -d`, executes integration tests against real Postgres and Redis, then runs `docker compose down -v`. Why end with -v here, when it is a trap on a laptop?",
      options: [
        "CI runners cannot stop containers unless their volumes are removed in the same command",
        "It speeds up the next job's image pulls because volumes share storage with image layers",
        "Each run should start from a clean, known database, so leftover test data must not persist",
        "It uploads the volume contents to the CI artifact store for later debugging of failures",
      ],
      correctAnswer: 2,
      explanation:
        "In CI, deleting volumes guarantees the next run starts with empty, reproducible state. Locally, the same flag throws away data you want to keep.",
    },
  ],
];

export default quiz;
