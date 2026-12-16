import type { CustomQuiz } from "../types";

/**
 * CI/CD Pipelines (deployment-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-04, GitHub Docs (Continuous integration),
 * Martin Fowler (Continuous Integration; Continuous Delivery).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What distinguishes continuous delivery from continuous deployment?",
      options: [
        "In delivery every passing build is deployable and a person approves production; in deployment the pipeline releases it",
        "In delivery the pipeline only runs tests; in deployment it also builds an image and pushes it to the container registry",
        "In delivery each environment gets its own build; in deployment a single artifact is promoted between them",
        "In delivery releases happen on a fixed weekly schedule; in deployment they happen whenever a developer asks",
      ],
      correctAnswer: 0,
      explanation:
        "Both keep every passing build releasable. Continuous delivery stops at a human approval for production; continuous deployment lets the pipeline release automatically.",
    },
    {
      prompt:
        "Why should a pipeline build one image tagged with the commit SHA and promote it to staging and production, instead of building separately for each environment?",
      options: [
        "Registries reject a second push of the same code under a different environment tag",
        "Separate builds make the pipeline cheaper but leave the staging logs much harder to read",
        "A rebuild can pull different dependencies, so production would run something never tested",
        "Kubernetes can only deploy images whose tag matches the name of the target namespace",
      ],
      correctAnswer: 2,
      explanation:
        "The point of staging is to test the exact artifact that ships. Rebuilding may pick up newer packages or base layers, so promote one immutable image.",
    },
    {
      prompt:
        "If staging and production run the identical image, where should differences such as database URLs and API keys come from?",
      options: [
        "From build arguments, so each environment gets its own image with values baked in",
        "From configuration injected at runtime, such as environment variables and secrets",
        "From separate Git branches, each holding the settings for one target environment",
        "From the image tag itself, which the app parses at startup to choose its settings",
      ],
      correctAnswer: 1,
      explanation:
        "Build once and let runtime configuration carry environment differences; otherwise you are back to per-environment builds that were never tested.",
    },
    {
      prompt: "Why do well-run pipelines put lint, type checks and unit tests first and run them in parallel?",
      options: [
        "Linters must run before tests or the test runner cannot import the project's modules",
        "Parallel jobs share one runner, so running them together saves the cost of extra machines",
        "Cheap checks are less reliable, so they need to run first to warm the dependency cache",
        "Most failures then show up within minutes, so feedback is fast and slow steps are skipped",
      ],
      correctAnswer: 3,
      explanation:
        "Fast, cheap checks fail early and stop the pipeline before expensive builds, evals and deploys run, keeping feedback quick.",
    },
    {
      prompt:
        "All tests passed in CI, then the pipeline deployed to staging and ran `curl --fail https://staging.example.com/ready`. What does that smoke test catch that unit tests cannot?",
      options: [
        "That the deployed artifact actually starts and works with real config and dependencies",
        "That the unit tests themselves were written correctly and cover all of the code paths",
        "That the image was built from the right commit, by comparing its layers with Git history",
        "That the production database schema matches staging before any migration is applied",
      ],
      correctAnswer: 0,
      explanation:
        "Unit tests check code in isolation; a smoke test after deploy checks the running system: config, secrets, network and startup. A deploy without one is a hope.",
    },
  ],
  [
    {
      prompt:
        "A pipeline runs lint (1 min), type check (2 min) and unit tests (6 min) one after another, then a 4-minute image build. If the three checks run as parallel jobs before the build, what is the new wall-clock time?",
      options: ["13 minutes", "6 minutes", "4 minutes", "10 minutes"],
      correctAnswer: 3,
      explanation:
        "Sequential: 1 + 2 + 6 + 4 = 13 min. In parallel the checks take as long as the slowest (6 min), then the build: 6 + 4 = 10 min.",
    },
    {
      prompt: "A pull request edits only a prompt template in an LLM app. What extra pipeline step does that change call for?",
      options: [
        "None, because prompt files are text and cannot break the application at runtime",
        "Run the eval subset covering that prompt and post the score changes on the PR",
        "Rebuild the image without cache, since prompt files invalidate the dependency layers",
        "Redeploy production immediately, since prompts must be tested on real user traffic",
      ],
      correctAnswer: 1,
      explanation:
        "Prompts change behaviour as much as code. Treat them as code: run the relevant evals and show reviewers how quality moved.",
    },
    {
      prompt:
        "Your full eval suite calls real models, costs money and takes 25 minutes, and scores vary slightly between runs. What is a practical way to fit it into the pipeline?",
      options: [
        "Run the full suite on every push and retry it until the scores come back green",
        "Drop evals from CI and rely on production feedback to spot quality regressions",
        "A small, fast eval set on each pull request, the full suite nightly or before release",
        "Run the full suite only after deploying to production, then roll back on any drop",
      ],
      correctAnswer: 2,
      explanation:
        "Tiering keeps pull requests fast and cheap while still running the complete suite regularly and before releases.",
    },
    {
      prompt: "Your pipeline needs cloud access to deploy. Which credential setup does the deep dive recommend?",
      options: [
        "Short-lived credentials, e.g. OIDC federation from the CI system to your cloud account",
        "A long-lived admin key stored in the repository so every job can read it without setup",
        "A personal access key of the lead engineer, rotated whenever that engineer leaves",
        "A key printed in the job log once, so failed deploys can be reproduced by hand later",
      ],
      correctAnswer: 0,
      explanation:
        "Pipelines hold the keys to production. Short-lived, narrowly scoped credentials limit the damage if a job or log is compromised.",
    },
    {
      prompt:
        "During an outage, an engineer builds an image on their laptop and pushes it straight to production 'just this once'. What is the main problem afterwards?",
      options: [
        "Laptop-built images always run slower because they lack the CI runner's CPU flags",
        "Production will reject the image because only CI runners may push to registries",
        "The image cannot be rolled back, because laptop builds do not create image layers",
        "Nobody can tell what shipped or reproduce it, since CI never built or tested it",
      ],
      correctAnswer: 3,
      explanation:
        "Bypassing the pipeline breaks traceability: the artifact has no tested commit, no checks and no record, so debugging and repeating the release become guesswork.",
    },
  ],
  [
    {
      prompt:
        "One integration test fails about one run in ten with no code change, and the team has got used to clicking re-run until it is green. What should happen?",
      options: [
        "Keep re-running, since a test that passes nine times in ten is effectively reliable",
        "Quarantine or fix the flaky test now, because it teaches people to ignore red builds",
        "Increase the number of automatic retries so developers no longer see the failure",
        "Move the test to a nightly job where its failures cannot block anyone's work",
      ],
      correctAnswer: 1,
      explanation:
        "Flaky tests erode trust in the whole pipeline; once red means 'probably nothing', real failures get ignored too.",
    },
    {
      prompt:
        "The pipeline takes 40 minutes, and developers have started merging before it finishes. What does the deep dive suggest?",
      options: [
        "Remove the slowest tests, since speed matters more than coverage for most teams",
        "Run the pipeline only on the main branch after merge, so pull requests are never slowed",
        "Cache dependencies and Docker layers and run independent jobs in parallel",
        "Split the pipeline into optional jobs that developers can choose to skip",
      ],
      correctAnswer: 2,
      explanation:
        "Slow pipelines get bypassed. Caching and parallelism cut wall time without removing the checks that protect production.",
    },
    {
      prompt:
        "Your deploys reference images only by the mutable tags `staging` and `prod`. An incident starts. What becomes hard?",
      options: [
        "Knowing which commit is live and pointing back to the exact previous image",
        "Pulling the image, since registries throttle tags that are pushed very often",
        "Scaling the service, since Kubernetes cannot add replicas of mutable tags",
        "Reading logs, since containers started from mutable tags do not log at all",
      ],
      correctAnswer: 0,
      explanation:
        "A moving tag says nothing about which build it pointed to yesterday. Immutable tags such as the commit SHA make 'what is running' and 'what to roll back to' obvious.",
    },
    {
      prompt:
        "A pull request merges to main while its CI run is still red, and a bug reaches users. The pipeline itself worked. What setting was missing?",
      options: [
        "A concurrency group that cancels older runs when a new commit is pushed to the branch",
        "A dependency cache that would have made the run finish before the merge happened",
        "A scheduled nightly run of the same pipeline to catch anything that slipped through",
        "A branch protection rule that makes the pipeline a required status check on main",
      ],
      correctAnswer: 3,
      explanation:
        "A pipeline only protects you if passing it is required to merge. Required status checks make a red run block the merge.",
    },
    {
      prompt:
        "A deploy script starts with `set -euo pipefail`, then runs `docker push \"$IMAGE:$SHA\"` and `kubectl set image ...`. What does the first line buy you?",
      options: [
        "It retries each command up to three times before the script reports a failure",
        "The script stops at the first failing command, so a failed push never reaches deploy",
        "It runs the commands in parallel and fails only if all of them return an error",
        "It hides secret values from the log output of every command that follows it",
      ],
      correctAnswer: 1,
      explanation:
        "-e exits on errors, -u on unset variables and pipefail on failures inside pipes, so the script cannot carry on and deploy after a step broke.",
    },
  ],
];

export default quiz;
