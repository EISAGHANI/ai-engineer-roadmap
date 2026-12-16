import type { CustomQuiz } from "../types";

/**
 * Secrets Management (security-11): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP Secrets Management Cheat Sheet, AWS Secrets Manager docs, GitHub (Secret scanning),
 * API Key Security, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Most secret leaks come from copies, not from a breach of the secret store. Which runtime setup keeps the number of copies of a provider key at one?",
      options: [
        "The key is written into a .env file that is baked into the container image",
        "The key is kept in a CI variable that the build writes into a config file",
        "The service fetches it from the secret manager into memory at runtime",
        "The key is shared in the team wiki so every service owner can paste it in",
      ],
      correctAnswer: 2,
      explanation:
        "With workload identity, the service proves who it is and receives the secret in memory; no file, image or person holds another copy.",
    },
    {
      prompt:
        "A Dockerfile does `COPY .env /app/.env` and, in a later step, `RUN rm /app/.env`. Is the key gone from the published image?",
      options: [
        "No: the earlier layer still contains the file and can be extracted",
        "Yes: the final filesystem has no .env, so the image holds no copy",
        "Yes: Docker squashes deleted files out of every layer automatically",
        "No: but only users with push rights to the registry can ever read it",
      ],
      correctAnswer: 0,
      explanation:
        "Image layers are stacked, and deleting a file in a later layer only hides it; anyone who can pull the image can read the layer that added it. Inject secrets at runtime instead.",
    },
    {
      prompt:
        "A team ships a single-page app that calls the model provider directly from the browser with the real API key, minified in the bundle. What is the problem?",
      options: [
        "Minification hides the key well, but provider calls from browsers are slower",
        "The key is safe while the site uses HTTPS, which encrypts the bundle contents",
        "Providers reject browser calls, so the only issue is that the feature fails",
        "Anyone can read the key in the shipped code; calls belong on your backend",
      ],
      correctAnswer: 3,
      explanation:
        "Everything shipped to the client is public, minified or not. The backend should hold the key and proxy requests, adding its own auth and limits.",
    },
    {
      prompt:
        "A developer commits an API key, notices a minute later and pushes a commit that deletes it. What should happen first?",
      options: [
        "Rewrite Git history to remove the key, then keep using it",
        "Rotate the key, then clean up history and check usage logs",
        "Nothing more, since the key was public for only a minute",
        "Make the repository private, which removes existing copies",
      ],
      correctAnswer: 1,
      explanation:
        "A committed secret is a leaked secret: clones, forks and scanners may already have it. Rotation is what makes every copy useless; history clean-up is hygiene.",
    },
    {
      prompt:
        "Why are cloud workload identities and short-lived tokens preferred over static keys where the platform supports them?",
      options: [
        "They remove the need to give each service its own permissions",
        "They let the model provider read keys from your cloud account",
        "There is no long-lived string that a person or file could copy",
        "They make secret managers unnecessary for every kind of secret",
      ],
      correctAnswer: 2,
      explanation:
        "A service authenticates as itself and receives short-lived credentials, so there is nothing durable to leak through Git, images or chat.",
    },
  ],
  [
    {
      prompt:
        "Development, staging and production share one provider key. A notebook with the key is leaked from a developer laptop. Why does the shared key make this worse?",
      options: [
        "Shared keys cost more per request, so the leak raises the bill",
        "Production is exposed too, and rotating breaks every environment",
        "Shared keys are logged by providers, so the leak becomes public",
        "Shared keys cannot be rotated at all, only deleted and recreated",
      ],
      correctAnswer: 1,
      explanation:
        "Separate keys per service and environment keep blast radius small: a leaked development key would not touch production, and rotating it would not disrupt other systems.",
    },
    {
      prompt:
        "A log filter calls scrub(), which replaces values whose key matches /(authorization|api[_-]?key|secret|token|password)/i, and masks sk-… strings inside text. What does scrub({\"api_key\": \"abc\", \"user\": \"sam\"}) return?",
      options: [
        "{\"api_key\": \"abc\", \"user\": \"sam\"}",
        "{\"api_key\": \"[REDACTED]\", \"user\": \"[REDACTED]\"}",
        "{\"[REDACTED]\": \"abc\", \"user\": \"sam\"}",
        "{\"api_key\": \"[REDACTED]\", \"user\": \"sam\"}",
      ],
      correctAnswer: 3,
      explanation:
        "The key name 'api_key' matches the sensitive pattern, so its value is masked; 'sam' is neither under a sensitive key nor key-like text, so it is kept.",
    },
    {
      prompt:
        "Why set spend limits or usage alerts with model providers as part of secrets management?",
      options: [
        "Misuse of a leaked key shows up quickly as unusual spend",
        "Spend limits encrypt the key once a threshold is crossed",
        "Usage alerts stop the key from being committed to Git",
        "Providers only allow rotation once a spend limit is set",
      ],
      correctAnswer: 0,
      explanation:
        "Provider keys are directly billable, so a cost spike is often the first sign that a key leaked; alerts shorten the time to rotation.",
    },
    {
      prompt:
        "Why run a secret scanner in CI even though developers have a pre-commit hook that runs the same scanner?",
      options: [
        "CI scanners find different secrets than pre-commit ones do",
        "Pre-commit hooks only scan files, while CI scans prompts too",
        "Hooks can be skipped or missing; CI is the enforced gate",
        "CI scanning rotates the key automatically when it finds one",
      ],
      correctAnswer: 2,
      explanation:
        "Pre-commit hooks are local and optional (a flag skips them); scanning in CI and on the Git host catches what slips past individual machines.",
    },
    {
      prompt:
        "Provider keys keep appearing in the third-party error tracker. No code logs them explicitly. What is the most likely cause?",
      options: [
        "The provider returns the key in every error message it sends back",
        "The tracker records request headers, including Authorization, by default",
        "The secret manager writes keys into error reports when calls fail",
        "The model repeats the key in its reply whenever a provider request times out",
      ],
      correctAnswer: 1,
      explanation:
        "HTTP clients, error trackers and tracing libraries may capture headers unless configured not to; check their defaults and add scrubbing.",
    },
  ],
  [
    {
      prompt:
        "To unblock a colleague, someone pastes a production key into a team chat thread and deletes the message ten minutes later. What is the right follow-up?",
      options: [
        "Nothing more, since deleting the message removed the only copy of the key",
        "Ask everyone in the channel to confirm in writing they did not copy the key",
        "Move the conversation to a private channel and keep using the current key",
        "Treat the key as leaked: rotate it and grant access via the secret manager",
      ],
      correctAnswer: 3,
      explanation:
        "Chat tools keep copies in notifications, backups and exports; a pasted key should be rotated, and people should get access through the secret manager instead.",
    },
    {
      prompt:
        "Why enable and review the secret manager's access logs for production secrets?",
      options: [
        "They show who or what read a secret, and unusual reads stand out",
        "They are required before the secret manager will encrypt values",
        "They replace the need to rotate keys on a regular schedule",
        "They store a backup copy of each secret in case it is lost",
      ],
      correctAnswer: 0,
      explanation:
        "Restricting and auditing reads of production secrets lets you spot a developer role or unknown workload fetching a key it should not need.",
    },
    {
      prompt:
        "An agent's http_get tool returns the full raw HTTP exchange, including the Authorization header the tool added, as the tool result. Where can the key now end up?",
      options: [
        "Nowhere, because tool results are discarded after each tool call",
        "In model context, and from there in replies, traces and evals",
        "Only in the provider's logs, which are deleted after a day",
        "Only in the tool's own memory, which the model cannot read",
      ],
      correctAnswer: 1,
      explanation:
        "Anything in context can be repeated by the model and copied into traces and evals. Tools should return only the fields the model needs, never credentials.",
    },
    {
      prompt:
        "The CI step runs `gitleaks detect --redact`. What does --redact add?",
      options: [
        "Found secrets are removed from Git history automatically",
        "Found secrets are rotated with the provider automatically",
        "Found secrets are replaced in the source files with stubs",
        "Found secrets are masked in the scanner's own report",
      ],
      correctAnswer: 3,
      explanation:
        "Without redaction, a scanner can print the secrets it finds into CI logs, creating a new copy; --redact hides the values in its report.",
    },
    {
      prompt:
        "get_secret() is wrapped in @lru_cache, so each process reads the key once and keeps it. What does this mean when the key is rotated?",
      options: [
        "Running processes keep the old key until restarted or refreshed",
        "Running processes pick up the new key on their very next call",
        "Running processes fail at once, since the cache is invalidated",
        "Running processes read both keys and try each in turn per call",
      ],
      correctAnswer: 0,
      explanation:
        "An unbounded in-memory cache never re-reads the secret, which is why the rotation runbook restarts services or uses a cache with a short lifetime.",
    },
  ],
];

export default quiz;
