import type { CustomQuiz } from "../types";

/**
 * Eval Gates in CI (deployment-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept card and deep dive for deployment-06, Hamel Husain (Your AI Product Needs Evals),
 * the further-reading guides on CI/CD integration for LLM evals.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "The gate is a Python script that ends with `sys.exit(0 if all(checks.values()) else 1)`. How does that stop a bad pull request from merging?",
      options: [
        "The script edits the pull request and converts it back to a draft whenever a check fails",
        "The script deletes the branch, so there is nothing left for the reviewer to merge",
        "The exit code is posted as a comment that reviewers are asked to read before merging",
        "A non-zero exit fails the CI job, and branch protection blocks merging on a failed check",
      ],
      correctAnswer: 3,
      explanation:
        "The pipeline only respects exit codes. A failing job plus a required status check turns eval scores into a release control.",
    },
    {
      prompt: "Why combine absolute thresholds (e.g. pass rate ≥ 0.90) with relative rules (no drop of more than 0.02 versus main)?",
      options: [
        "Absolute floors measure latency and relative rules measure quality, so both are needed",
        "Floors stop disasters, while relative rules catch slow decay that stays above the floor",
        "Relative rules replace floors once the baseline exists, so floors only matter at first",
        "Floors are for pull requests and relative rules for releases, so each runs separately",
      ],
      correctAnswer: 1,
      explanation:
        "A floor alone lets quality slide down to it one small step at a time; comparing with the live baseline catches each of those steps.",
    },
    {
      prompt:
        "Gate rules: pass rate ≥ 0.90, faithfulness ≥ 0.85, pass rate ≥ baseline − 0.02, p95 ≤ 3 s. Baseline pass rate is 0.93. The candidate scores pass rate 0.905, faithfulness 0.88, p95 2.6 s. What happens?",
      options: [
        "It passes, because every score is above its absolute floor",
        "It fails the pass-rate floor, because 0.905 rounds down to 0.90",
        "It fails only the regression rule, because 0.905 < 0.93 − 0.02 = 0.91",
        "It fails the faithfulness rule, because 0.88 is below the baseline",
      ],
      correctAnswer: 2,
      explanation:
        "0.905 clears the 0.90 floor, but the regression check needs at least 0.93 − 0.02 = 0.91, so the gate blocks the change.",
    },
    {
      prompt: "Before you switch on a gate with a 'no regression' tolerance, what should you measure first?",
      options: [
        "How much the score moves when the unchanged main branch is evaluated several times",
        "How many test cases the suite contains compared with the number of unit tests in the repo",
        "How long the full suite takes on the slowest runner available to the project",
        "How the scores compare with a public benchmark for the same model family",
      ],
      correctAnswer: 0,
      explanation:
        "LLM outputs and LLM judges vary between runs. If the tolerance is smaller than that natural spread, the gate fails randomly and people learn to re-run it.",
    },
    {
      prompt:
        "A change raises the overall pass rate from 0.91 to 0.92, but the 'billing questions' category falls from 0.90 to 0.70. A gate that checks only the overall rate passes it. Which rule would have caught this?",
      options: [
        "A tighter overall tolerance, such as no drop of more than 0.01 against main",
        "A higher absolute floor on the overall pass rate, for example 0.95 instead of 0.90",
        "A latency budget, because the weaker category is usually also the slowest one",
        "A per-slice check, such as no category dropping by more than 5 points",
      ],
      correctAnswer: 3,
      explanation:
        "An average can rise while one slice collapses. Per-category rules stop regressions from hiding behind gains elsewhere.",
    },
  ],
  [
    {
      prompt: "Why must the baseline scores the gate compares against come only from runs on main, never from pull request branches?",
      options: [
        "So a regression accepted on a branch cannot quietly lower the bar for later changes",
        "Because the CI system cannot store artifacts produced by pull request workflow runs",
        "Because branch runs use cheaper models, so their scores are not comparable at all",
        "So the baseline updates on every push, keeping the gate in step with each branch",
      ],
      correctAnswer: 0,
      explanation:
        "The baseline should describe what is live. Updating it from a branch lets a worse candidate become the new reference and ratchets quality down.",
    },
    {
      prompt: "Which approach reduces eval noise cheaply without making the gate meaningless?",
      options: [
        "Rerun the whole suite until two consecutive runs agree with each other within half a point",
        "Drop every LLM-judged case so that only deterministic checks remain in the suite",
        "Temperature 0 where possible, deterministic checks, and repeats of only noisy judged cases",
        "Lower all thresholds by 10 points so normal variation can never trigger a failure",
      ],
      correctAnswer: 2,
      explanation:
        "Deterministic graders and temperature 0 remove most variance; repeating only the noisy LLM-judged cases and gating on their mean handles the rest.",
    },
    {
      prompt:
        "You run the unchanged main branch five times and get pass rates 0.90, 0.92, 0.91, 0.93 and 0.89. Why would a 'no drop of more than 0.01' rule be a bad gate?",
      options: [
        "Because five runs are too few to compute any meaningful baseline score for the gate",
        "Because runs of unchanged code already differ by up to 0.04, so it fails at random",
        "Because the mean is 0.91, which already sits above the usual 0.90 absolute floor",
        "Because a tolerance must always be set to exactly half of the absolute floor value",
      ],
      correctAnswer: 1,
      explanation:
        "The spread is 0.93 − 0.89 = 0.04. With a tolerance of 0.01, identical code would often look like a regression, making the gate flaky.",
    },
    {
      prompt: "A production incident needs a fix shipped now, but the eval gate is failing on an unrelated, known issue. What is the recommended setup?",
      options: [
        "Delete the gate step for the hot-fix and add it back in a follow-up pull request",
        "Give every engineer admin rights so anyone can merge past failed status checks",
        "Edit the baseline file in the hot-fix branch so the gate compares against lower scores",
        "A visible override, e.g. a label only maintainers can apply, logged with the reason",
      ],
      correctAnswer: 3,
      explanation:
        "Emergencies need an escape hatch, but every use should be deliberate, restricted and recorded so overrides do not become the norm.",
    },
    {
      prompt:
        "A candidate swaps to a different model. The pass rate is unchanged, but cost per request doubles and p95 latency rises from 2 s to 5 s. What should the gate include to catch this?",
      options: [
        "Budget rules on p95 latency and cost per request next to the quality metrics",
        "A stricter faithfulness floor, since slower models tend to hallucinate more",
        "A larger eval set, since doubling the cases would reveal the hidden quality drop",
        "A hard-zero rule on safety cases, since model swaps mainly affect safety",
      ],
      correctAnswer: 0,
      explanation:
        "Quality metrics alone miss cheap-but-slow or fast-but-expensive changes; latency and cost budgets make those regressions block too.",
    },
  ],
  [
    {
      prompt:
        "Your product added document upload and an agent tool six months ago, but the eval set has not changed since launch. The gate keeps passing while users report bugs in the new features. Why?",
      options: [
        "The baseline is too old, so the gate compares against scores that are always lower",
        "The gate uses temperature 0, which hides bugs that appear only at higher temperatures",
        "The eval set does not cover the new features, so the gate guards yesterday's product",
        "The thresholds are too strict, so the gate quietly switches to report-only mode",
      ],
      correctAnswer: 2,
      explanation:
        "A gate can only block what its cases test. The eval set must grow with the product, ideally from real failures seen in production.",
    },
    {
      prompt: "The eval gate runs the full paid suite on every pull request, including typo fixes in the README. What is the better setup?",
      options: [
        "Run the gate only on the main branch after merge, so pull requests are never slowed",
        "Cache all model responses forever, so the suite never calls a model after its first run",
        "Make the gate optional on small pull requests and let authors decide whether to run it",
        "Trigger it on prompt, model config, retrieval code and eval set changes, tiered by size",
      ],
      correctAnswer: 3,
      explanation:
        "Gate where behaviour can change, with a small representative set per pull request and the full suite nightly or before release.",
    },
    {
      prompt: "A team gates only on average answer length and a string-similarity score because they are cheap to compute. What is the risk?",
      options: [
        "Proxy metrics can pass while answers are wrong or unsafe, which users actually care about",
        "Cheap metrics run so fast that the CI system marks the gate job as skipped instead of passed",
        "String similarity is non-deterministic, so the gate becomes flaky on every single run",
        "Length metrics push the model toward longer answers, which always lowers latency",
      ],
      correctAnswer: 0,
      explanation:
        "Gate on what matters to users, such as correctness, faithfulness and safety; cheap proxies can stay green while real quality falls.",
    },
    {
      prompt:
        "Why do eval gates often use a 'hard zero' rule (no failures at all) on safety and PII cases, instead of a pass-rate threshold?",
      options: [
        "Safety cases are too few for any pass rate to be calculated reliably by the grader",
        "Some failures must never ship, and a high pass rate can still hide a few of them",
        "Hard-zero rules are cheaper because they stop the suite at the first failure found",
        "Pass-rate thresholds only work for latency metrics, not for any kind of quality metric",
      ],
      correctAnswer: 1,
      explanation:
        "A 98% pass rate can include a PII leak. For things that must never happen, any single failure should block the release.",
    },
    {
      prompt:
        "In the eval job, the step that writes the score summary has `if: always()`, and the gate script runs as the last step. Why mark the report step that way?",
      options: [
        "So the report runs before the eval suite and warms up the model response cache",
        "So the report step can override the gate result when the scores look acceptable",
        "So reviewers still get the score report even when an earlier step in the job failed",
        "So the report runs on every branch, including fork pull requests that have no access to secrets",
      ],
      correctAnswer: 2,
      explanation:
        "Steps normally stop after a failure. always() keeps the per-case report visible on the pull request exactly when people need it to see what broke.",
    },
  ],
];

export default quiz;
