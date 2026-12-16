import type { CustomQuiz } from "../types";

/**
 * Rubric Scoring (evals-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-05, Anthropic Docs (Define success criteria
 * and build evaluations), general marking-scheme practice (descriptors, anchor examples).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Two rubrics both score 'correctness' from 1 to 4. Rubric X just says '1 = worst, 4 = best'. Rubric Y writes out what each level looks like. Why does Y give more consistent grades?",
      options: [
        "Y uses fewer tokens per call, so the judge has more room to think",
        "Y forces graders to average levels, which cancels out their noise",
        "Graders share concrete definitions instead of inventing their own",
        "Written levels let the judge skip reading the answer it is grading",
      ],
      correctAnswer: 2,
      explanation:
        "Descriptors such as '3 = correct with minor gaps' give every grader, human or LLM, the same meaning for each number; bare numbers drift between graders.",
    },
    {
      prompt:
        "Thresholds: correct ≥ 4, complete ≥ 3, actionable ≥ 3, tone ≥ 2. An answer scores correct 3, complete 2, actionable 1, tone 3. Which criteria does it fail on?",
      options: [
        "Only actionable, because it is the only criterion that scored 1",
        "Correct, complete and actionable",
        "None: the average of 2.25 clears the lowest threshold of 2",
        "Complete and actionable, since correct scored 3 out of 4",
      ],
      correctAnswer: 1,
      explanation:
        "3 < 4 fails correct, 2 < 3 fails complete, 1 < 3 fails actionable, and 3 ≥ 2 passes tone, so the answer fails on three criteria.",
    },
    {
      prompt: "Why do most teams combine rubric criteria with a minimum threshold per criterion rather than an average across criteria?",
      options: [
        "So a strong score on one criterion cannot hide a failure on another",
        "Because averages require every criterion to use the same scale size",
        "Because thresholds are cheaper to compute in the judge's JSON output",
        "So the final score is always a whole number that fits on a dashboard",
      ],
      correctAnswer: 0,
      explanation:
        "Averaging lets a friendly tone compensate for a wrong answer; per-criterion bars (stricter on what matters most) make sure a wrong answer cannot pass.",
    },
    {
      prompt: "Why do rubric guides usually prefer scales of 2-4 levels over 1-10 for each criterion?",
      options: [
        "Larger scales cannot be represented in the judge's JSON schema",
        "Short scales give higher average scores, which reads better in reports",
        "Ten levels need ten judge calls, one for each point on the scale",
        "Each level can be described and told apart, so graders agree more",
      ],
      correctAnswer: 3,
      explanation:
        "Nobody can write and apply ten distinct descriptors reliably; with a few well-described levels graders can actually tell a 2 from a 3.",
    },
    {
      prompt:
        "A rubric has criteria 'helpful', 'useful', 'correct' and 'tone'. Scores for 'helpful' and 'useful' almost always move together. What is the problem?",
      options: [
        "Correlated criteria make the judge's JSON output fail to parse",
        "The two overlap, so the rubric double-counts one quality",
        "Two similar criteria make graders more lenient on the others",
        "Overlapping criteria need a 1-10 scale to separate them properly",
      ],
      correctAnswer: 1,
      explanation:
        "Criteria should be independent; overlapping ones count the same quality twice and add grading effort without new information.",
    },
  ],
  [
    {
      prompt:
        "Graders keep disagreeing on whether an answer is a '2' or a '3' on correctness, even with written descriptors. What usually helps the most?",
      options: [
        "Switching the criterion to a 1-10 scale so graders have more room",
        "Averaging the two graders' scores and rounding to the nearest level",
        "Removing the correctness criterion and relying on the other ones",
        "Adding a real anchor answer for each level to the guide and judge prompt",
      ],
      correctAnswer: 3,
      explanation:
        "Graders who see what a '2' and a '3' actually look like agree far more often than graders who only read the descriptions.",
    },
    {
      prompt:
        "The legal team requires every answer to cite a source document. How does this requirement best enter your evaluation?",
      options: [
        "As its own rubric criterion with a pass bar the answer must meet",
        "As a sentence in the product prompt, which removes the need to check it",
        "As a bonus point added to the tone score whenever a citation appears",
        "As a rule applied only to answers that already scored low elsewhere",
      ],
      correctAnswer: 0,
      explanation:
        "Rubrics are where product requirements meet evaluation: a must-have requirement becomes an explicit criterion with its own threshold.",
    },
    {
      prompt:
        "A judge is asked to score ten rubric criteria in a single call. Reviewers notice the last few criteria get almost the same score on every answer. What is the likely fix?",
      options: [
        "Raise the temperature so the later criteria get more varied scores",
        "Ask the judge to output the criteria in reverse order on every call",
        "Cut to a few key criteria, or score them in separate focused calls",
        "Average the last few criteria into one score to reduce their noise",
      ],
      correctAnswer: 2,
      explanation:
        "Judging many criteria in one call degrades quality on the later ones; three to five criteria, or separate focused calls, keep each score meaningful.",
    },
    {
      prompt:
        "A rubric judge prompt asks for one sentence of evidence per criterion before each score. What is the main benefit?",
      options: [
        "The evidence replaces the need for written level descriptors",
        "Scores are tied to specific parts of the answer and can be reviewed",
        "It lets the judge skip criteria it has no evidence for at all",
        "It makes the JSON output shorter and cheaper to parse downstream",
      ],
      correctAnswer: 1,
      explanation:
        "Evidence ties each score to what the answer actually says, which makes scores more consistent and lets you check why a criterion failed.",
    },
    {
      prompt: "Why is it useful to have human labelers and the LLM judge grade with exactly the same rubric?",
      options: [
        "You can measure, per criterion, how well the judge agrees with people",
        "The judge can then reuse the humans' scores instead of grading itself",
        "Humans grade faster when the rubric has already been tuned for a judge",
        "It removes the need for humans once the rubric has been written down",
      ],
      correctAnswer: 0,
      explanation:
        "Shared criteria and levels make the two sets of grades directly comparable, so you can see which criterion the judge gets wrong and fix it.",
    },
  ],
  [
    {
      prompt:
        "Halfway through a project, the team rewrites the descriptors for 'complete' to be stricter, then reports that completeness dropped from 3.4 to 2.9. What is wrong with this report?",
      options: [
        "Completeness scores cannot be compared across different model versions",
        "The old and new scores measure different things, so they are not comparable",
        "Stricter descriptors always raise scores, so the drop must be a bug",
        "Averages of rubric levels are invalid for any criterion with four levels",
      ],
      correctAnswer: 1,
      explanation:
        "Changing descriptors changes what each number means; rescore old outputs with the new rubric or compare only within one rubric version.",
    },
    {
      prompt:
        "For three months every answer has scored the top level on 'format', while error analysis keeps finding answers that ignore constraints in the question. How should the rubric evolve?",
      options: [
        "Keep both as they are, since rubrics must stay fixed once published",
        "Raise the format bar until some answers start failing it again",
        "Merge constraints into 'format' so the rubric keeps the same length",
        "Drop or demote 'format' and add a criterion for respecting constraints",
      ],
      correctAnswer: 3,
      explanation:
        "A criterion that always passes adds little; a recurring failure category from error analysis is a good candidate for a new criterion.",
    },
    {
      prompt:
        "Two labelers grade 'completeness' on a 1-10 scale with no descriptions and agree poorly. What change addresses the cause?",
      options: [
        "Add a third labeler and use the median of the three scores",
        "Ask the labelers to grade faster so they rely more on instinct",
        "Use a short scale with written descriptors and anchor examples",
        "Hide the question from labelers so they only judge the answer",
      ],
      correctAnswer: 2,
      explanation:
        "Scales without level descriptions drift between graders; a few described levels with anchor examples give everyone the same yardstick.",
    },
    {
      prompt:
        "A rubric grader returns {\"passed\": false, \"failed_on\": [\"actionable\"]} instead of a single score of 2.6. Why is this more useful to the team?",
      options: [
        "It says what to fix: answers need a clear next step for the user",
        "It hides the individual scores, which keeps the dashboard simpler",
        "It lets the team ship anyway, since only one criterion failed",
        "It proves the judge agrees with human labelers on this answer",
      ],
      correctAnswer: 0,
      explanation:
        "Per-criterion results are actionable: a failure on 'actionable' points straight at the missing next step, which a single number cannot tell you.",
    },
    {
      prompt:
        "A team passes any answer whose average over four criteria is at least 3. An answer scores correct 1, complete 4, actionable 4, tone 4. What happens?",
      options: [
        "It fails, since the average is 2.5 once the 1 is counted twice",
        "It fails, since any score of 1 automatically fails the average rule",
        "It passes with an average of 4, since outliers are excluded",
        "It passes with an average of 3.25 despite being wrong",
      ],
      correctAnswer: 3,
      explanation:
        "(1 + 4 + 4 + 4) / 4 = 3.25 ≥ 3, so a wrong answer passes; a per-criterion bar such as correct ≥ 4 would have failed it.",
    },
  ],
];

export default quiz;
