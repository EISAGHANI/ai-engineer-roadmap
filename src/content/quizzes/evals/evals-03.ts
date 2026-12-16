import type { CustomQuiz } from "../types";

/**
 * LLM as a Judge (evals-03): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-03, Hamel Husain (Creating a LLM-as-a-Judge
 * That Drives Business Results), Zheng et al., 2023 (Judging LLM-as-a-Judge, arXiv:2306.05685).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Judge calls are usually run at temperature 0 and asked to return JSON such as {\"reasoning\": ..., \"verdict\": \"pass\"}. What does that combination buy you?",
      options: [
        "It makes the judge immune to position and verbosity bias in its grading",
        "It lets the judge skip the reference answer and grade from memory alone",
        "It lowers the judge's token cost, as JSON output is billed at a lower rate",
        "Repeatable verdicts in a machine-readable form a harness can aggregate",
      ],
      correctAnswer: 3,
      explanation:
        "Temperature 0 reduces run-to-run variation and structured output can be parsed and counted per tag; neither removes the judge's biases.",
    },
    {
      prompt: "Why do judge prompts often ask for one or two sentences of reasoning before the verdict, rather than the verdict alone?",
      options: [
        "Reasoning tokens are free, so they add context to the verdict at no extra cost",
        "It makes verdicts more consistent and gives you text to read on disagreements",
        "The verdict field is ignored by most parsers unless reasoning appears before it",
        "Reasoning first makes the judge prefer shorter answers, which offsets verbosity",
      ],
      correctAnswer: 1,
      explanation:
        "Reasoning before the verdict lets the verdict condition on it, which helps consistency, and the reasoning shows you why the judge disagreed with a human.",
    },
    {
      prompt:
        "A judge is compared with human labels on 100 answers. Judge PASS & human PASS: 58. Judge PASS & human FAIL: 9. Judge FAIL & human PASS: 4. Judge FAIL & human FAIL: 29. What share of the real failures does the judge catch?",
      options: ["87%", "91%", "76%", "71%"],
      correctAnswer: 2,
      explanation:
        "Humans failed 9 + 29 = 38 answers and the judge caught 29 of them: 29 / 38 ≈ 76%. The 87% figure is raw agreement, (58 + 29) / 100.",
    },
    {
      prompt:
        "Instead of one judge giving each answer an overall 1-10 quality score, a team runs several judges that each give PASS/FAIL on one criterion. Why is this usually more reliable?",
      options: [
        "Each binary check forces a defined bar and is far easier to validate against humans",
        "Binary judges cost fewer tokens per call, so you can afford to call them more often",
        "A 1-10 scale is not supported by JSON output, so it must be parsed from free text",
        "Several judges average out their position bias, which a single judge cannot do",
      ],
      correctAnswer: 0,
      explanation:
        "Narrow binary criteria force you to define pass precisely and make agreement with human labels easy to measure, while broad 1-10 scores drift and cluster.",
    },
    {
      prompt:
        "Your golden answer is 'Books can be borrowed for three weeks'. The bot says 'You may keep a book for 21 days'. Why is an LLM judge a better grader here than exact string matching?",
      options: [
        "The judge can rewrite the bot's answer so that it matches the reference text",
        "It recognises the same meaning in different words, which string matching fails",
        "String matching is too slow to run over a golden set of more than a few cases",
        "Exact matching only works when the reference answer is written in JSON format",
      ],
      correctAnswer: 1,
      explanation:
        "Open-ended answers can be phrased many ways; a judge with a reference checks meaning, while string matching would mark this correct answer as wrong.",
    },
  ],
  [
    {
      prompt: "When grading factual correctness, why should the judge prompt include a reference answer whenever one exists?",
      options: [
        "Without one the judge must know the facts itself, which is far less reliable",
        "A reference answer lets the judge run at a higher temperature without drifting",
        "Providers require a reference field before they return structured JSON output",
        "The reference tells the judge which answer was written by the newer prompt version",
      ],
      correctAnswer: 0,
      explanation:
        "Judging correctness from the judge's own knowledge is much harder and error-prone; comparing against a vetted reference turns it into a checkable comparison.",
    },
    {
      prompt:
        "Your product uses a small, cheap model to answer questions. Which model should grade those answers in your offline evals?",
      options: [
        "The same small model, so the judge shares the product's view of the task",
        "The cheapest model available, since judge calls run on every single case",
        "A strong, capable model, even though the product itself uses a cheaper one",
        "A random model per case, so that no single model's bias dominates scores",
      ],
      correctAnswer: 2,
      explanation:
        "Judging is a different task from answering and offline eval cost is bounded, so a strong judge is worth it; a weak judge produces confident but unreliable verdicts.",
    },
    {
      prompt:
        "A team wants to use its judge online, on live traffic. Why do they typically score only a sample of production traces, such as 5% of conversations?",
      options: [
        "Judges are only allowed to read conversations that users have explicitly rated",
        "Scoring every trace would make the judge learn from users and drift over time",
        "Online judging blocks the user's response until the verdict has been returned",
        "A sample is enough to spot quality drift and pick traces for human review",
      ],
      correctAnswer: 3,
      explanation:
        "Online judging is for trends and for choosing traces to review; a sample catches drift at a fraction of the cost of judging every conversation.",
    },
    {
      prompt: "You want to add a few labelled examples to a judge prompt. Which examples help the most?",
      options: [
        "The clearest, most obvious passes, so the judge learns the ideal answer",
        "Borderline cases taken from real disagreements between judge and humans",
        "Examples copied from the golden set's test cases, so scores line up",
        "Randomly generated examples, so the judge does not overfit to real data",
      ],
      correctAnswer: 1,
      explanation:
        "Borderline examples from real disagreements teach the judge exactly where your bar sits; obvious cases add little and golden-set cases leak the test.",
    },
    {
      prompt:
        "Answers are generated by a model from family X and judged by another model from family X. What bias should you worry about, and what is the usual countermeasure?",
      options: [
        "Self-preference for its own style; judge with a different model family",
        "Position bias toward the first answer; swap the order of every answer",
        "Verbosity bias toward short answers; tell the judge to prefer long text",
        "Leniency toward rare words; strip uncommon tokens before judging them",
      ],
      correctAnswer: 0,
      explanation:
        "Models can favour outputs in their own style; using a judge from a different model family where possible reduces that self-preference.",
    },
  ],
  [
    {
      prompt:
        "A new prompt makes answers about 40% longer. The judge's pass rate rises by 8 points, but experts reviewing the same answers see no real improvement. What is the most likely cause?",
      options: [
        "Position bias: the longer answers happened to be shown to the judge first",
        "Leniency bias: the judge passes nearly everything regardless of the answer",
        "Verbosity bias: the judge rewards length rather than better content",
        "Self-preference: the judge favours answers written in its own language",
      ],
      correctAnswer: 2,
      explanation:
        "Judges tend to prefer longer answers; say explicitly that length is not a quality signal and test the judge with short correct answers.",
    },
    {
      prompt:
        "A dashboard shows '91% helpful', computed by an LLM judge that has never been compared with human labels. What does the number actually tell you?",
      options: [
        "That 91% of users rated their conversation as helpful in a survey",
        "That the product passes the bar it needs to ship, within a 9% margin",
        "That humans would agree with the judge on roughly 91% of conversations",
        "What the judge thinks, with no evidence it matches expert opinion",
      ],
      correctAnswer: 3,
      explanation:
        "An unvalidated judge is an unverified opinion; report which judge produced a score and how well it agreed with human labels when last checked.",
    },
    {
      prompt:
        "You tuned a judge prompt on 100 human-labelled answers until it agreed with the humans 96% of the time. What should you do before relying on it?",
      options: [
        "Measure agreement on a fresh labelled sample the prompt was not tuned on",
        "Raise the temperature so the 96% holds across different random seeds",
        "Nothing more: 96% agreement is enough to trust it from now on",
        "Retune it on the same 100 answers until agreement reaches 100%",
      ],
      correctAnswer: 0,
      explanation:
        "Tuning on one sample can overfit the judge to those cases; agreement on a fresh sample shows whether it generalises.",
    },
    {
      prompt:
        "Mid-quarter, someone reworded the judge prompt to be stricter. This month's pass rate fell from 88% to 79% with no product change. What practice would have avoided the confusion?",
      options: [
        "Running the judge at a higher temperature so wording changes average out",
        "Switching to a larger judge model whenever the pass rate drops sharply",
        "Versioning judge prompts and only comparing scores from the same version",
        "Letting each engineer keep a personal copy of the judge prompt locally",
      ],
      correctAnswer: 2,
      explanation:
        "Changing the judge changes what every score means, so judge prompts are versioned like other prompts and scores are compared only within one version.",
    },
    {
      prompt:
        "A judge function ends with `return json.loads(out)[\"verdict\"] == \"pass\"`, but the judge sometimes answers `{\"verdict\": \"PASS\"}`. What happens to those cases?",
      options: [
        "json.loads raises an error, so the whole eval run stops at that case",
        "They silently count as failures, so the pass rate is understated",
        "Python compares strings case-insensitively, so they count as passes",
        "They are skipped, so the pass rate is computed over fewer cases",
      ],
      correctAnswer: 1,
      explanation:
        "'PASS' == 'pass' is False in Python, so valid passes become fails; validate the verdict against allowed values (as an assert would) instead of trusting the format.",
    },
  ],
];

export default quiz;
