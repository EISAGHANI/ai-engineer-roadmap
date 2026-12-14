import type { CustomQuiz } from "../types";

/**
 * Error Analysis (evals-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-02, Hamel Husain (Your AI Product Needs Evals),
 * qualitative-research practice (open and axial coding).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In error analysis, why do you write a free-text note for each failing trace before deciding on any failure categories?",
      options: [
        "Free-text notes can be fed straight into a regression test without further work",
        "Categories then come from the data rather than from what you expected",
        "Notes are cheaper to store than category labels in most observability tools",
        "A fixed category list must first be approved by the team before it can be used",
      ],
      correctAnswer: 1,
      explanation:
        "Starting with a fixed label list makes you find only the problems you already expected; open notes first lets real, unexpected failure modes surface.",
    },
    {
      prompt:
        "A trace shows: the user asked about the 2025 policy, retrieval returned the 2022 PDF, and the answer quoted the old rule in a long, rambling paragraph. What should the error-analysis note record?",
      options: [
        "The rambling format, because it is what the user noticed first when reading",
        "All three issues as separate categories, so the counts reflect every symptom",
        "The wrong policy year in the answer, because the output is what gets graded",
        "The wrong document being retrieved, since that is the first thing that broke",
      ],
      correctAnswer: 3,
      explanation:
        "Record the first thing that went wrong (the root cause); downstream symptoms follow from it and would inflate the counts of the wrong categories.",
    },
    {
      prompt:
        "From 80 failing traces you count: wrong document retrieved 29, ignores a constraint 17, answer buried 12, wrong refusal 9, other 13. The team was planning to switch LLMs. What does the analysis suggest?",
      options: [
        "Fix retrieval first: over a third of failures come from fetching the wrong document",
        "Switch LLMs first, since a stronger model resolves every category in this table",
        "Fix the refusals first, since they are the easiest category to prompt away",
        "Tackle 'other' first, since one-off failures are the hardest for users to spot",
      ],
      correctAnswer: 0,
      explanation:
        "29 of 80 (36%) is a retrieval problem that no model swap would fix; ranking by count points the effort where it helps the most failures.",
    },
    {
      prompt:
        "A team starts its eval work by adding generic 'helpfulness' and 'coherence' scores to a dashboard, before reading any failures. What is the main risk?",
      options: [
        "Generic scores are too expensive to compute on every production request",
        "Dashboards cannot display metrics that have not been validated by humans",
        "They may track qualities that are fine while real failures go unmeasured",
        "Generic metrics always disagree with each other, so the chart is unreadable",
      ],
      correctAnswer: 2,
      explanation:
        "Choosing metrics before reading failures leads to measuring the wrong things; error analysis tells you which specific failure modes deserve a metric.",
    },
    {
      prompt:
        "You are reading failing traces one by one and writing notes. What is a good signal that you have read enough for this round?",
      options: [
        "New traces stop producing new kinds of failure and fit existing groups",
        "You have read exactly 1,000 traces, the minimum for a valid sample",
        "Every category holds the same number of notes, so the groups are balanced",
        "The LLM judge agrees with every one of your notes on the latest traces",
      ],
      correctAnswer: 0,
      explanation:
        "Saturation (new traces no longer reveal new categories) usually arrives after a few dozen to a hundred traces; balance between categories is not a goal.",
    },
  ],
  [
    {
      prompt:
        "You have 90 hand-written failure notes and want help grouping them. What is a sound way to use an LLM in this step?",
      options: [
        "Let the LLM read the raw traces and write the notes, then skip the review",
        "Have the LLM invent the category list before anyone reads a single trace",
        "Use the LLM to delete notes that do not fit any of the existing categories",
        "Ask it to propose groupings of your notes, then fix wrong assignments",
      ],
      correctAnswer: 3,
      explanation:
        "An LLM can speed up clustering of notes you wrote, but a person reviews the assignments; letting it write notes or define categories alone gives shallow, plausible labels.",
    },
    {
      prompt:
        "Error analysis reveals a category 'ignores a constraint in the question' (e.g. asked for Berlin only, got all offices). What should this category turn into?",
      options: [
        "A new generic 'overall quality' score that also covers constraint handling",
        "A targeted fix plus a narrow eval checking only that constraints are kept",
        "A note in the backlog to revisit after the next model release improves it",
        "A larger temperature setting so the model explores more possible answers",
      ],
      correctAnswer: 1,
      explanation:
        "Each important category gets a targeted fix and a narrow eval (a few golden cases plus a judge asking only about constraints), so you can tell whether the fix worked.",
    },
    {
      prompt:
        "To save time, an engineer reads only the traces that the LLM judge scored lowest. Why is this a weak sampling strategy for error analysis?",
      options: [
        "Low-scored traces are usually duplicates, so the sample is too small to count",
        "Judges score long traces lower, so the sample is made up only of long chats",
        "The judge may be blind to the failures that matter, so those never get read",
        "Low-scored traces are already fixed by the time anyone gets to read them",
      ],
      correctAnswer: 2,
      explanation:
        "Filtering by the judge inherits its blind spots; sample real traces (including user-flagged and random ones) so failures the judge misses can still be found.",
    },
    {
      prompt:
        "You annotate 120 failing traces: 42 wrong document, 30 ignores the date, 18 wrong refusal, 30 other. What share of failures does the top category account for?",
      options: ["35%", "42%", "25%", "30%"],
      correctAnswer: 0,
      explanation: "The top category is 'wrong document' with 42 traces, and 42 / 120 = 0.35, so it explains 35% of failures.",
    },
    {
      prompt:
        "After fixing retrieval, the biggest failure category shrinks from 36% to 5% of failures. What should the team do next?",
      options: [
        "Stop doing error analysis, because the main failure mode is now solved",
        "Reuse the old category counts to plan the next fix, since they are known",
        "Add more categories to the old list without reading any new traces",
        "Redo the analysis on fresh traces, as a different category is now largest",
      ],
      correctAnswer: 3,
      explanation:
        "Fixing one category changes the distribution; repeating error analysis on fresh production samples shows which problem is now the biggest.",
    },
  ],
  [
    {
      prompt:
        "After reading 100 traces, a team ends up with 22 fine-grained failure categories, many with only one or two members. What is the problem?",
      options: [
        "Too many thin categories make it hard to rank and act; a handful is better",
        "Twenty-two is fine; finer categories always produce more precise metrics",
        "The categories must now each get a separate model fine-tune to fix them",
        "With so many categories the counts no longer need any manual review",
      ],
      correctAnswer: 0,
      explanation:
        "The goal is a ranked list you can act on; merging into a handful of categories beats a perfect taxonomy where nothing has enough cases to prioritise.",
    },
    {
      prompt:
        "A team lets an LLM read every failing trace and write the notes, with nobody reading the traces themselves. What do they most likely lose?",
      options: [
        "The ability to export the notes, since LLM output cannot be saved as CSV",
        "Speed, because LLM-written notes take longer to produce than human notes",
        "Depth: the notes are plausible but shallow, and the team learns little",
        "Privacy, because notes written by an LLM must be shown to every end user",
      ],
      correctAnswer: 2,
      explanation:
        "The value of error analysis is the understanding gained by reading; LLM-only notes give generic labels and miss domain-specific root causes.",
    },
    {
      prompt:
        "A medical-information bot needs error analysis. Who should do the first rounds of reading and note-writing?",
      options: [
        "A crowd of general annotators, because more readers reduce personal bias",
        "A domain expert, because judging what went wrong needs domain knowledge",
        "The newest engineer, as a way of learning the codebase and the product",
        "A second LLM, because it is consistent and never gets tired of reading",
      ],
      correctAnswer: 1,
      explanation:
        "Deciding whether an answer is wrong, and why, needs someone who understands the domain; a person with that knowledge should read at least the first rounds.",
    },
    {
      prompt:
        "Your trace viewer shows only the user question and the final answer. Why does that make error analysis less effective?",
      options: [
        "Without token counts you cannot tell which model produced the final answer",
        "Final answers are stored in a format that most viewers cannot render cleanly",
        "Questions and answers alone are too short to support any free-text notes",
        "The root cause often sits in retrieved chunks or tool calls you cannot see",
      ],
      correctAnswer: 3,
      explanation:
        "To record root causes you need the whole trace on one screen: input, retrieved context, tool calls and output, because many failures start before generation.",
    },
    {
      prompt:
        "The dashboard's average helpfulness score has sat at 4.1/5 for a month, yet support tickets about wrong answers are rising. What is the most useful next step?",
      options: [
        "Raise the alert threshold so the stable score triggers a warning sooner",
        "Swap the helpfulness judge for a larger model and compare the two averages",
        "Read a sample of real recent traces and the ticketed conversations by hand",
        "Wait another month to see whether the average score starts to move down",
      ],
      correctAnswer: 2,
      explanation:
        "Aggregate scores can stay flat while specific failures grow; reading real traces shows what is actually going wrong before choosing any new metric.",
    },
  ],
];

export default quiz;
