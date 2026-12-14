import type { CustomQuiz } from "../types";

/**
 * Reflection (agents-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Engineering (Building effective AI agents),
 * Shinn et al., 2023 (Reflexion), Madaan et al., 2023 (Self-Refine), LangChain (Reflection Agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Which feedback signal makes reflection most reliable for generated code?",
      options: [
        "Asking the same model 'Are you sure?' right after it has produced its answer",
        "A second sample from the same prompt, compared word by word with the first one",
        "Failing unit tests and compiler errors fed back to the model as the critique",
        "A longer system prompt telling the model to be extra careful the first time",
      ],
      correctAnswer: 2,
      explanation:
        "Reflection is only as good as its signal; tests and compiler errors are external, specific and objective, so the revision has something real to fix.",
    },
    {
      prompt: "What can happen when a model is asked to critique a correct answer without any external signal?",
      options: [
        "It may swap the correct answer for a wrong one, because the prompt implies a flaw",
        "It always confirms the answer, so ungrounded reflection costs tokens but is safe",
        "It refuses to answer, since models cannot evaluate the text they produced themselves",
        "It returns identical text, because most models ignore critique prompts entirely",
      ],
      correctAnswer: 0,
      explanation:
        "A critique prompt suggests something is wrong; without a real check, models sometimes 'fix' correct answers, so measure with and without reflection.",
    },
    {
      prompt: "In a generate-critique-revise loop, why should the critic return structured verdicts (pass or fail per criterion)?",
      options: [
        "Structured output is cheaper, because JSON tokens are billed at a lower rate",
        "It allows the generator to skip reading the critique and simply retry blindly",
        "Free-text critiques cannot be passed back to the generator in a later prompt",
        "Your code, not the model, can then decide whether another round is needed",
      ],
      correctAnswer: 3,
      explanation:
        "Structured verdicts let deterministic code control the loop (stop on all-pass or at the round cap) instead of trusting the model's mood.",
    },
    {
      prompt: "Why cap reflection at one to three rounds?",
      options: [
        "Models lose the ability to read critiques after the third consecutive revision",
        "Each round costs a full call, and most of the gain comes from the first revision",
        "Rubrics can only be applied three times before their criteria become invalid",
        "Providers limit how many times one prompt may be revised within one session",
      ],
      correctAnswer: 1,
      explanation: "Rounds have a fixed cost but diminishing returns; the first revision usually captures most of the improvement.",
    },
    {
      prompt: "Which setup usually critiques better than adding 'check your work' to the same generation prompt?",
      options: [
        "A separate critic prompt or model that reviews the draft against explicit criteria",
        "Appending 'think step by step' to the end of the original generation prompt",
        "Generating at temperature zero so that the first draft is always the best one",
        "Running the same prompt twice in parallel and returning the shorter of the drafts",
      ],
      correctAnswer: 0,
      explanation: "A dedicated critic with written criteria gives more independent, specific feedback than same-turn self-checking.",
    },
  ],
  [
    {
      prompt: "An extraction pipeline returns JSON that sometimes fails Pydantic validation. What is a grounded reflection step?",
      options: [
        "Ask the model to rate its own confidence and retry if the rating is below eight",
        "Send the validation errors back and ask the model to repair just those fields",
        "Re-run the same prompt unchanged until one of the responses happens to validate",
        "Ask a second model whether the JSON looks reasonable before saving it to disk",
      ],
      correctAnswer: 1,
      explanation: "Schema validation is a grounded signal; feeding the exact errors back gives the model a precise repair target.",
    },
    {
      prompt: "A revision prompt says 'Fix only these points' and lists the failed rubric criteria. Why that wording?",
      options: [
        "It lowers cost, because the model then returns only the changed sentences",
        "It prevents the critic from adding new criteria in the following round",
        "It makes the model skip reading the draft, so the revision is faster",
        "It stops the writer from rewriting parts that already passed the rubric",
      ],
      correctAnswer: 3,
      explanation: "Without that constraint the writer may rewrite everything and break criteria that already passed.",
    },
    {
      prompt:
        "In a reflection loop, tests run locally (no model call), and each failing round makes one critique call and one revise call after the initial generation call. With a cap of 3 rounds, what is the maximum number of model calls per task?",
      options: ["4", "6", "7", "9"],
      correctAnswer: 2,
      explanation: "1 initial generation + 3 rounds × 2 calls (critique + revise) = 7 model calls in the worst case.",
    },
    {
      prompt: "When does an LLM judge with a written rubric make sense as the reflection signal?",
      options: [
        "For qualities like tone and completeness, where no test or schema can check them",
        "For generated code, where it is more reliable than running the test suite",
        "For JSON outputs, where it replaces schema validation as the stronger check",
        "For arithmetic, where a judge model catches mistakes better than running code",
      ],
      correctAnswer: 0,
      explanation:
        "Use the cheapest grounded check first; a rubric judge is only partly grounded, so it fits where tests and schemas cannot reach.",
    },
    {
      prompt:
        "Your reflection loop stops after 3 rounds and returns the latest draft, but the logs show draft 2 scored best on the rubric. What should change?",
      options: [
        "Raise the round limit until the last draft is always also the best one",
        "Drop the rubric and let the writer decide which of the drafts it prefers",
        "Return the first draft, since the original one is usually the most faithful",
        "Keep the best-scoring version seen so far, not just the most recent one",
      ],
      correctAnswer: 3,
      explanation: "Revisions can make things worse; tracking scores and returning the best draft protects against a late regression.",
    },
  ],
  [
    {
      prompt: "Before shipping a reflection step to production, what should you measure?",
      options: [
        "Only the average latency added per request, since quality cannot be measured",
        "How often the critic finds at least one problem, as a proxy for its usefulness",
        "The length of revised drafts, since longer revisions indicate deeper fixes",
        "Quality on your eval set with and without the reflection step, plus its cost",
      ],
      correctAnswer: 3,
      explanation: "Reflection can hurt as well as help; only an A/B comparison on evals shows whether its extra cost buys quality.",
    },
    {
      prompt: "A coding agent runs the tests, reads the failures, edits and reruns. Why is this reflection with the strongest signal?",
      options: [
        "Coding models are specially trained to critique their own outputs reliably",
        "Test results are an external, objective check the model cannot argue with",
        "Tests run without any model calls, so the reflection loop itself costs nothing",
        "Code is shorter than prose, so the critique fits more easily into the context",
      ],
      correctAnswer: 1,
      explanation: "Pass/fail from real tests is grounded feedback, unlike a model's opinion of its own output.",
    },
    {
      prompt:
        "A RAG answer generator adds a reflection step that checks whether each claim appears in the retrieved sources. How grounded is this signal?",
      options: [
        "Mostly grounded: it checks claims against real text, though the check can err",
        "Ungrounded: any check done by a model is the same as 'review your answer'",
        "Fully grounded: source checks are as objective as compiling and running code",
        "Irrelevant: RAG answers cannot be revised once the retrieval step has finished",
      ],
      correctAnswer: 0,
      explanation:
        "Comparing claims to sources ties the critique to real evidence, but the comparison itself is fallible, so it sits between tests and opinion.",
    },
    {
      prompt: "Logs show reflection doubles cost while answer quality is unchanged on your evals. What is the sensible decision?",
      options: [
        "Add more rounds, since the benefit of reflection only appears after about five",
        "Keep it anyway, because reflection always improves quality in production",
        "Remove it or swap in a grounded check, since it adds cost without any gain",
        "Move the critique into the same prompt so that the extra call becomes free",
      ],
      correctAnswer: 2,
      explanation: "A step that costs tokens without measurable gain should go, or be replaced with a check that gives real feedback.",
    },
    {
      prompt: "Why are the logged drafts and critiques from a reflection loop valuable later?",
      options: [
        "They can be sent as cached prefixes to make future generations cheaper",
        "They are good eval material, showing real failures and how they were fixed",
        "They prove to users that every single answer was checked by a second model",
        "They let you delete the rubric, since the critiques capture all its criteria",
      ],
      correctAnswer: 1,
      explanation: "Failed drafts with their critiques are realistic test cases for your eval set and for tuning prompts.",
    },
  ],
];

export default quiz;
