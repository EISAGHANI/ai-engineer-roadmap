import type { CustomQuiz } from "../types";

/**
 * Environment Configs (deployment-07): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-07, The Twelve-Factor App (Config),
 * pydantic-settings documentation.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A simple test for configuration: would the value change if you deployed the same commit to a different environment? By that test, which of these belongs in config?",
      options: [
        "The step-by-step structure of the system prompt that defines the assistant's behaviour",
        "The database URL, which points to a different database in staging and production",
        "The retry logic that decides how failed provider calls are retried with backoff",
        "The function that splits documents into chunks before they are embedded and stored",
      ],
      correctAnswer: 1,
      explanation:
        "The database URL differs per environment, so it is config. Prompt structure, retry logic and chunking are part of the design and stay the same everywhere, so they live in code.",
    },
    {
      prompt:
        "A pydantic-settings class has `log_level: str = \"WARNING\"`. The local .env file says LOG_LEVEL=DEBUG, and the container is started with the environment variable LOG_LEVEL=INFO. Which value does the app use?",
      options: [
        "WARNING, because a default declared in code always wins over external values",
        "DEBUG, because the .env file is read last and overrides earlier sources",
        "INFO, because real environment variables take priority over the .env file",
        "None, because conflicting sources make the settings class raise an error",
      ],
      correctAnswer: 2,
      explanation:
        "Values are layered: field defaults are overridden by .env, which is overridden by real environment variables set by the platform.",
    },
    {
      prompt:
        "Why load all settings into one typed settings object when the app starts, instead of calling os.getenv where each value is needed?",
      options: [
        "A missing or invalid value then stops the app at startup with a clear error message",
        "Typed settings are cached by the operating system, so every later lookup costs nothing",
        "os.getenv cannot read variables that the container platform injects at runtime",
        "Settings objects encrypt every value in memory, which os.getenv cannot provide",
      ],
      correctAnswer: 0,
      explanation:
        "Validating once at startup turns a missing DATABASE_URL into a failed deploy, not into an error on the first real request in production.",
    },
    {
      prompt: "How should a team share which environment variables the app needs without leaking real secrets?",
      options: [
        "Commit .env but encrypt the repository so only team members can read the file",
        "Commit .env to a private branch that is never merged into main or deployed",
        "Store .env inside the Docker image so every environment has the same values",
        "Commit a .env.example with empty or dummy values, and list .env in .gitignore",
      ],
      correctAnswer: 3,
      explanation:
        "The example file documents the variables; the real .env stays local. Real secrets come from a secret manager in deployed environments.",
    },
    {
      prompt:
        "A settings field is declared `anthropic_api_key: SecretStr`. A developer adds `print(settings)` while debugging. What appears for the key?",
      options: [
        "The full key, because SecretStr only hides values from the standard logging module",
        "A masked placeholder, because SecretStr hides the value unless explicitly unwrapped",
        "An empty string, because SecretStr deletes the value after it is first read",
        "A hash of the key, because SecretStr stores only a fingerprint of secret values",
      ],
      correctAnswer: 1,
      explanation:
        "SecretStr renders as asterisks in repr and str output; code must call get_secret_value() on purpose to use the real key.",
    },
  ],
  [
    {
      prompt: "Why give dev, staging and production their own LLM provider API key, each with its own spending limit?",
      options: [
        "Providers require one key per environment and reject requests from shared keys",
        "Separate keys make every request faster because each key has its own rate pool",
        "Separate keys let the provider cache prompts separately for every environment",
        "A runaway test loop in dev or staging then cannot drain the production budget",
      ],
      correctAnswer: 3,
      explanation:
        "Per-environment keys limit the blast radius: a bug in a test burns only that key's budget, and keys can be rotated independently.",
    },
    {
      prompt: "To save money, staging uses a small, cheap model while production uses the pinned production model. What is the main problem?",
      options: [
        "Staging no longer shows how the real model behaves, so quality issues slip through",
        "Staging requests would be billed at the production model's price per token anyway",
        "The cheap model cannot read environment variables, so staging config is ignored",
        "Production would load the staging model at startup, because both share one image",
      ],
      correctAnswer: 0,
      explanation:
        "Staging should mirror production wherever affordable. A different model hides exactly the quality problems staging is meant to catch.",
    },
    {
      prompt: "A colleague says the provider key is safe because it is stored in a Kubernetes Secret, which is base64-encoded. What is the accurate reply?",
      options: [
        "Correct, because base64 output cannot be reversed without the cluster's private key",
        "Correct, because only pods in the same namespace can ever decode base64 values",
        "Base64 is encoding, not encryption; enable encryption at rest and restrict access",
        "Base64 is weaker than hex encoding, so switch the Secret's encoding to hexadecimal",
      ],
      correctAnswer: 2,
      explanation:
        "Anyone who can read the Secret can decode base64 instantly. Encryption at rest, tight RBAC or an external secret manager provide real protection.",
    },
    {
      prompt:
        "A team copies `config.production.json` or `config.staging.json` into the image at build time, producing one image per environment. What principle does this break?",
      options: [
        "Images should never contain JSON files, only Python modules and compiled binaries",
        "Build once: the tested image should be promoted, with config injected at runtime",
        "Configuration should be fetched from a remote server on every single request instead",
        "Staging must always use more replicas than production to find load issues",
      ],
      correctAnswer: 1,
      explanation:
        "Per-environment images mean production runs a build that staging never tested, and every config change needs a rebuild. Keep config outside the artifact.",
    },
    {
      prompt:
        "A settings class has a validator that raises an error when `environment == \"production\"` and `debug` is true. What does that buy you?",
      options: [
        "Debug output is automatically redirected to a separate log file in production",
        "The debug flag is silently switched off in production, while the app keeps running",
        "Developers can no longer turn debug on in dev, which keeps all of the environments equal",
        "A production deploy with debug enabled refuses to start instead of running unsafely",
      ],
      correctAnswer: 3,
      explanation:
        "Environment-specific rules checked at startup turn a dangerous misconfiguration into a failed deploy, which is visible and easy to fix.",
    },
  ],
  [
    {
      prompt:
        "A rarely used export endpoint reads `os.getenv(\"S3_BUCKET\")` inside the handler. Production has no S3_BUCKET set, but every deploy succeeds. When does the team find out?",
      options: [
        "During the build, because Docker checks that every referenced variable exists",
        "During the deploy, because the platform validates all os.getenv calls at start",
        "When a user first calls that endpoint in production and the request fails",
        "Never, because os.getenv falls back to the value used in the staging environment",
      ],
      correctAnswer: 2,
      explanation:
        "Lazily read config hides missing values until the code path runs. Loading and validating settings at startup surfaces it on deploy.",
    },
    {
      prompt:
        "Long answers are cut off in production but never in staging. The code and image are identical. Staging has MAX_TOKENS_PER_REQUEST=4000, production 2000. What does this illustrate?",
      options: [
        "Config that silently differs between staging and production makes staging miss bugs",
        "Token limits must be hard-coded, because environment variables are not read reliably",
        "Production providers ignore max_tokens settings that differ from staging's value",
        "Identical images always behave identically, so the cause must be a provider outage",
      ],
      correctAnswer: 0,
      explanation:
        "Staging only predicts production if its config matches where it matters. Differences should be deliberate, reviewed and visible.",
    },
    {
      prompt:
        "A developer commits .env with a real API key, notices, and deletes the file in the next commit before anyone else pulls. What must still happen?",
      options: [
        "Nothing, because deleting the file in a new commit removes it from the repository",
        "Rotate the key, because it remains in Git history and may already have been copied",
        "Rename the variable in code, because old commits are only readable by its author",
        "Run git gc, because garbage collection removes deleted files from all remote copies",
      ],
      correctAnswer: 1,
      explanation:
        "A later commit does not erase history, and pushed secrets can be scraped quickly. Treat the key as leaked: revoke and rotate it.",
    },
    {
      prompt:
        "The settings class declares `max_tokens_per_request: int = 2_000`. A deploy sets MAX_TOKENS_PER_REQUEST=abc by mistake. What happens?",
      options: [
        "The app starts and silently uses the default of 2,000 tokens for every request",
        "The app starts and sends the string 'abc' to the provider as the token limit",
        "Settings() raises a validation error at startup, so the deploy fails visibly",
        "The app starts and converts 'abc' to 0, so every reply comes back empty",
      ],
      correctAnswer: 2,
      explanation:
        "Typed settings validate on load: a value that cannot be parsed as an int fails startup with a clear message instead of misbehaving later.",
    },
    {
      prompt: "Why log the active environment, model ID and prompt version once at startup (and with each request)?",
      options: [
        "So every trace and odd output can later be tied to the exact configuration behind it",
        "So the logging system can switch models automatically when one of them gets too expensive",
        "So the provider can bill each environment to a different invoice by reading logs",
        "So the app can reload its configuration from the log file after every restart",
      ],
      correctAnswer: 0,
      explanation:
        "When behaviour changes, you need to know which settings produced it; logging them makes outputs explainable and reproducible.",
    },
  ],
];

export default quiz;
