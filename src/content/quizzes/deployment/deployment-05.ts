import type { CustomQuiz } from "../types";

/**
 * GitHub Actions (deployment-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-05, GitHub Docs (GitHub Actions documentation),
 * GitHub Blog (How to secure GitHub Actions workflows).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A workflow has three jobs: `lint`, `test`, and `image` with `needs: test`. None of the others declare needs. How do they run after a push?",
      options: [
        "All three run one after another in the order they appear in the YAML file",
        "All three start together, and image is cancelled later if the test job fails",
        "lint and test start in parallel; image starts only after test has succeeded",
        "test runs first, then lint and image run in parallel once test has finished",
      ],
      correctAnswer: 2,
      explanation:
        "Jobs run in parallel by default; `needs` creates a dependency, so image waits for test to finish successfully while lint runs independently.",
    },
    {
      prompt:
        "Job `build` writes files to `dist/`. Job `deploy` has `needs: build`, runs on ubuntu-latest, and fails because `dist/` does not exist. Why?",
      options: [
        "Each job gets a fresh runner VM, so files must be passed on as an uploaded artifact",
        "The needs keyword only shares environment variables between jobs, never folders",
        "Files in dist/ are deleted because the checkout step resets the workspace each time",
        "The deploy job ran before build finished, because needs does not wait for success",
      ],
      correctAnswer: 0,
      explanation:
        "Nothing carries over between jobs on GitHub-hosted runners unless you use caches or artifacts (for example upload-artifact and download-artifact).",
    },
    {
      prompt: "In a job's steps, what is the difference between `- uses: actions/setup-python@v5` and `- run: pytest -q`?",
      options: [
        "uses runs on GitHub's servers, while run executes on your local developer machine",
        "uses starts a new job on another runner, while run stays inside the current job",
        "uses is only allowed in the first step, while run can be used in any later step",
        "uses invokes a packaged reusable action, while run executes a shell command",
      ],
      correctAnswer: 3,
      explanation:
        "A step is either a reusable action (`uses`, from the Marketplace or your repo) or a shell command (`run`); both execute on the job's runner.",
    },
    {
      prompt:
        "A test job declares `strategy: { matrix: { python: [\"3.11\", \"3.12\"] } }` and uses `${{ matrix.python }}` in setup-python. What happens?",
      options: [
        "One job installs both Python versions and runs the tests twice in sequence",
        "Two copies of the job run in parallel, one per Python version in the list",
        "The job picks one version at random on each run to spread test coverage",
        "The job uses 3.12 and falls back to 3.11 only if the first install fails",
      ],
      correctAnswer: 1,
      explanation:
        "A matrix expands one job definition into a job per combination, running in parallel, so you test every listed version on every run.",
    },
    {
      prompt:
        "A workflow sets `concurrency: { group: ci-${{ github.ref }}, cancel-in-progress: true }`. You push twice to the same branch within a minute. What happens?",
      options: [
        "Both runs finish, and only the second one is allowed to report a status check",
        "The second push waits in a queue until the first run has completely finished",
        "The run for the older push is cancelled, so only the latest commit is checked",
        "Both runs are cancelled, because two runs in the same group count as a conflict",
      ],
      correctAnswer: 2,
      explanation:
        "Runs in the same concurrency group cancel in-progress older runs when cancel-in-progress is true, saving runner time on commits nobody will merge.",
    },
  ],
  [
    {
      prompt:
        "A deploy job declares `environment: production`, and that environment has a required reviewer and its own secrets. What happens when the job is reached?",
      options: [
        "It runs at once, and the reviewer is notified after the deploy so they can audit it",
        "It waits for the reviewer's approval and only then runs with that environment's secrets",
        "It runs with repository secrets first and swaps to production secrets after approval",
        "It skips the job unless the person who pushed the commit is also listed as a reviewer",
      ],
      correctAnswer: 1,
      explanation:
        "Environment protection rules pause the job until approved, and environment-level secrets are only available to jobs that pass those rules.",
    },
    {
      prompt:
        "An eval job reads `secrets.ANTHROPIC_API_KEY`. It works on branches in your repo but fails on pull requests opened from forks. What is happening, and what is the usual fix?",
      options: [
        "Fork runners have no network access; move the eval job onto a self-hosted runner",
        "The key has expired for external users; rotate it so forks receive a fresh one",
        "Fork pull requests use a different YAML file; copy the workflow into each fork",
        "Forks get no secrets; skip the job cleanly or run it after a maintainer adds a label",
      ],
      correctAnswer: 3,
      explanation:
        "GitHub withholds secrets from workflows triggered by fork pull requests, so design the job to skip without failing or to run once a maintainer approves.",
    },
    {
      prompt: "Why give a deploy job `permissions: { id-token: write }` and configure OpenID Connect with your cloud provider?",
      options: [
        "The job can get a short-lived token the cloud trusts instead of using a stored access key",
        "The job can write its own ID into the image labels so deployments are traceable later",
        "The job can create new repository secrets on the fly for each environment it deploys to",
        "The job can sign commits with GitHub's key so the cloud knows the code was reviewed",
      ],
      correctAnswer: 0,
      explanation:
        "With OIDC the cloud exchanges GitHub's signed identity token for temporary credentials, so no long-lived cloud key has to live in secrets.",
    },
    {
      prompt: "You want the full, expensive eval suite to run every night against main and upload its report. Which trigger fits?",
      options: [
        "pull_request, filtered to the main branch so every review includes the nightly report",
        "push, combined with a sleep step that waits until midnight before running the suite",
        "schedule with a cron expression, uploading the report with an artifact upload step",
        "workflow_dispatch, so GitHub triggers the run automatically once a day at midnight",
      ],
      correctAnswer: 2,
      explanation:
        "`schedule` runs workflows on a cron timetable; workflow_dispatch is for manual runs with inputs, not timed ones.",
    },
    {
      prompt:
        "An eval job uses a paths filter so it only runs when files under `prompts/**` or `src/**` changed. What is the reason?",
      options: [
        "Evals cannot read files outside prompts/ and src/, so other changes would crash them",
        "Path filters make GitHub cache model responses between runs of the same workflow",
        "GitHub bills each workflow by the number of files changed in the triggering commit",
        "Evals call paid models and take time, so a README edit should not trigger them",
      ],
      correctAnswer: 3,
      explanation:
        "Running expensive jobs only when relevant files change saves money and time while still covering every change that can alter model behaviour.",
    },
  ],
  [
    {
      prompt:
        "Why does security guidance recommend pinning a third-party action to a full commit SHA rather than a tag like `@v3`?",
      options: [
        "Whoever controls the action can move a tag, and the new code runs with your secrets",
        "Tags are resolved only once per month, so pinned SHAs pick up security fixes sooner",
        "GitHub refuses to run actions referenced by tags in workflows that use any secrets",
        "A SHA reference makes the action run on a separate, isolated runner from your job",
      ],
      correctAnswer: 0,
      explanation:
        "A commit SHA is immutable; a tag can be repointed after a compromise. Pinning ensures the code you reviewed is the code that runs.",
    },
    {
      prompt:
        "A step runs `run: echo \"Checking ${{ github.event.pull_request.title }}\"`. Why is this risky?",
      options: [
        "Long titles exceed the shell's line limit and make the runner crash during the step",
        "The title is only available in push events, so the step always prints an empty value",
        "The title is untrusted text pasted into the script, so a crafted title can run commands",
        "Expressions inside run scripts are evaluated after the step, so the output is stale",
      ],
      correctAnswer: 2,
      explanation:
        "${{ }} is expanded before the shell runs, so attacker-controlled text becomes code. Pass it through `env` and reference the variable instead.",
    },
    {
      prompt:
        "A workflow uses the `pull_request_target` trigger and then checks out and runs the contributor's code from the pull request. What is the danger?",
      options: [
        "The workflow runs against the base branch, so the contributor's tests are never executed",
        "Untrusted code runs with your repository's secrets and a write-capable token",
        "The trigger is rate-limited, so busy repositories lose some pull request checks",
        "Checked-out code from forks is read-only, so the build step always fails",
      ],
      correctAnswer: 1,
      explanation:
        "pull_request_target runs in the context of the base repository with access to secrets; executing the fork's code there hands those secrets to the contributor.",
    },
    {
      prompt:
        "A workflow starts with `permissions: { contents: read }` at the top level, and only the image job adds `packages: write`. What does that achieve?",
      options: [
        "It stops the workflow from reading the repository until a maintainer approves the run",
        "It makes every job run on a self-hosted runner that has access to the package registry",
        "It encrypts the repository contents so they are unreadable to third-party actions",
        "The GITHUB_TOKEN gets the least access each job needs, so a compromised step can do less",
      ],
      correctAnswer: 3,
      explanation:
        "The permissions key scopes the automatic GITHUB_TOKEN. A read-only default with per-job grants limits what a hijacked action or injected command can change.",
    },
    {
      prompt:
        "An eval step appends a Markdown table of scores to `$GITHUB_STEP_SUMMARY`. What does that give reviewers?",
      options: [
        "The score table rendered on the run's summary page, without digging through logs",
        "A required status check that blocks the merge whenever any score in the table drops",
        "A cached copy of the scores that later runs reuse instead of calling the model again",
        "An artifact file that is attached automatically to the image pushed by the workflow",
      ],
      correctAnswer: 0,
      explanation:
        "Content written to GITHUB_STEP_SUMMARY is shown on the workflow run's summary page, so quality changes are visible at a glance. Blocking still needs a failing step.",
    },
  ],
];

export default quiz;
