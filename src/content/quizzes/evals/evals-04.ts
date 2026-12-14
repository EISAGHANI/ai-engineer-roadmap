import type { CustomQuiz } from "../types";

/**
 * Pairwise Comparison (evals-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-04, Zheng et al., 2023
 * (Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena, arXiv:2306.05685), Elo / Bradley-Terry ratings.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why do pairwise judgements ('which of these two answers is better?') tend to be more consistent than absolute 1-10 scores?",
      options: [
        "The grader only has to notice a difference, not hold a stable internal scale",
        "Pairwise prompts are shorter, so the judge model makes fewer token errors",
        "Comparing two answers doubles the evidence, which halves the judge's bias",
        "A 1-10 scale cannot be parsed reliably, while 'A' or 'B' always can be",
      ],
      correctAnswer: 0,
      explanation:
        "Absolute scores drift and cluster because graders disagree on what a 6 means; a preference only needs a noticed difference, which graders agree on more often.",
    },
    {
      prompt:
        "You run the judge twice with the order swapped. Run 1 (answer_1 shown as A) says 'A'. Run 2 (answer_2 shown as A) also says 'A'. What should you record?",
      options: [
        "A win for answer_1, because it was preferred in the first, unbiased run",
        "A win for answer_2, because the later run reflects the judge's final view",
        "A tie, since the verdict followed the position rather than the content",
        "A third run at higher temperature, and keep whichever verdict wins 2 of 3",
      ],
      correctAnswer: 2,
      explanation:
        "The judge picked whatever was in position A both times, so the verdict reflects position bias, not quality; inconsistent verdicts are counted as ties.",
    },
    {
      prompt:
        "On 60 golden questions, the new prompt wins 27 comparisons, loses 15 and ties 18. Using win rate = (wins + 0.5 × ties) / total, what is the new prompt's win rate?",
      options: ["45%", "60%", "64%", "55%"],
      correctAnswer: 1,
      explanation: "(27 + 0.5 × 18) / 60 = (27 + 9) / 60 = 36 / 60 = 60%. 45% ignores ties and 64% drops them from the total.",
    },
    {
      prompt: "A new prompt beats the old one in 70% of pairwise comparisons. What question does this result leave unanswered?",
      options: [
        "Whether the judge preferred the new prompt's answers on the golden set",
        "Whether the old prompt lost more comparisons than it won on these cases",
        "Whether the judge's verdicts were checked with both answer orders",
        "Whether either prompt's answers are actually good enough to ship",
      ],
      correctAnswer: 3,
      explanation:
        "Pairwise is relative: 'better than the old one' can still be bad, so keep an absolute pass bar to decide if the winner can ship.",
    },
    {
      prompt:
        "A pairwise judge prompt ends with 'Ignore length unless it hurts clarity.' Which judge tendency is this line meant to counter?",
      options: [
        "Position bias, where the answer shown first tends to win more often",
        "Self-preference, where a judge favours text written in its own style",
        "Leniency, where the judge declares a tie for almost every pair it sees",
        "Verbosity bias, where the longer answer tends to be picked as better",
      ],
      correctAnswer: 3,
      explanation:
        "Judges tend to favour longer answers; telling them length is not a quality signal targets that bias, while position bias is handled by swapping the order.",
    },
  ],
  [
    {
      prompt: "In which situation is pairwise comparison the best fit?",
      options: [
        "Deciding whether a single new answer meets the legal team's citation rule",
        "Checking whether an agent called the right tool with the right arguments",
        "Choosing between two prompt versions on tone and clarity before an A/B test",
        "Measuring the share of claims in one answer that the context supports",
      ],
      correctAnswer: 2,
      explanation:
        "Pairwise shines when choosing between versions on subjective qualities; rule checks, tool calls and faithfulness are absolute properties of one output.",
    },
    {
      prompt:
        "Your new prompt wins 60% of pairwise comparisons against the old one, but the old prompt still wins 15 cases outright. What should you do before switching?",
      options: [
        "Read the 15 losses, which often point to a regression worth fixing first",
        "Switch now, since any win rate above 50% proves the new prompt is better",
        "Remove the 15 losing cases from the golden set, as they are outliers",
        "Count the 15 losses as ties, since the judge must have been inconsistent",
      ],
      correctAnswer: 0,
      explanation:
        "The cases the old version wins consistently often reveal something the new prompt broke (e.g. a dropped caveat); fix that before switching.",
    },
    {
      prompt:
        "You compare 6 prompt versions in every possible pair, on 50 questions, running each pair in both orders. How many judge calls does that take?",
      options: ["3,000", "1,500", "600", "1,800"],
      correctAnswer: 1,
      explanation:
        "6 versions give 6 × 5 / 2 = 15 pairs; 15 pairs × 2 orders × 50 questions = 1,500 calls. This growth is why teams use a fixed baseline or a rating system.",
    },
    {
      prompt:
        "Public leaderboards collect crowd votes where people pick the better of two anonymous answers. How are those many pairwise votes turned into one ranking of models?",
      options: [
        "By averaging the 1-10 scores voters give each answer after choosing",
        "By counting only votes where both models answered in the same length",
        "By ranking models on their total number of votes, wins and losses alike",
        "By fitting a rating system such as Elo or Bradley-Terry to the outcomes",
      ],
      correctAnswer: 3,
      explanation:
        "Rating systems like Elo or Bradley-Terry estimate a strength per model from who beat whom, so not every pair needs to be compared directly.",
    },
    {
      prompt:
        "Read this logic: `v1 = judge(a=old, b=new)`, `v2 = judge(a=new, b=old)`; return 'new' if v1 == 'B' and v2 == 'A', 'old' if v1 == 'A' and v2 == 'B', else 'tie'. What does it return when v1 == 'B' and v2 == 'B'?",
      options: [
        "'new', because the new answer won in the first, unswapped run",
        "'old', because the old answer won in the second, swapped run",
        "'tie', because the judge picked position B both times",
        "An error, because this combination is not a valid verdict",
      ],
      correctAnswer: 2,
      explanation:
        "B/B means the judge chose whatever sat in second place each time, so neither consistent-preference branch matches and the code falls through to 'tie'.",
    },
  ],
  [
    {
      prompt:
        "To halve cost, a team skips the order swap and always shows the new answer in position B. The new prompt wins 70% of comparisons. What is the risk?",
      options: [
        "Single runs exceed the judge's context window, so verdicts get truncated",
        "Position bias alone could produce much of the win, giving a fake winner",
        "The judge cannot output a tie without a swapped second run to compare",
        "Showing the new answer second always makes the judge favour the old one",
      ],
      correctAnswer: 1,
      explanation:
        "If the judge favours a position, an unswapped setup turns that bias into an apparent win; running both orders and counting flips as ties removes it.",
    },
    {
      prompt:
        "A team uses 'new version beats last week's version in more than 50% of pairs' as its only release gate. Why is this risky?",
      options: [
        "Win rates above 50% are impossible to reach once ties are counted as half",
        "Pairwise judges cannot be run in CI because they need two model calls",
        "Comparing to last week makes the judge prefer the newer model's style",
        "Small relative wins can accumulate while absolute quality stays poor or slips",
      ],
      correctAnswer: 3,
      explanation:
        "Pairwise says which is better, not whether either is good enough; without an absolute pass bar a release can be 'better than last week' and still be bad.",
    },
    {
      prompt:
        "In a pairwise run, 30% of all verdicts flip when the order is swapped. What does that most likely tell you?",
      options: [
        "The judge often cannot separate the two answers and reacts to position",
        "The new version is clearly better, since flips favour the newer answer",
        "The golden set is too large, so the judge loses track of earlier pairs",
        "The temperature is too low, which forces the judge into one fixed answer",
      ],
      correctAnswer: 0,
      explanation:
        "Frequent flips mean many verdicts depend on order rather than content; record them as ties and check whether the judge prompt or criterion needs sharpening.",
    },
    {
      prompt:
        "On 40 questions, prompt B has a 55% win rate over prompt A. What is the most defensible conclusion?",
      options: [
        "Prompt B is better and should ship, since its win rate is above 50%",
        "Prompt A is better, since ties pulled B's win rate up artificially",
        "The margin is small for 40 cases; it may be noise, so gather more evidence",
        "The judge is broken, since a valid judge produces win rates near 100%",
      ],
      correctAnswer: 2,
      explanation:
        "With few cases random variation is substantial, so a 5-point margin over 50% is weak evidence; use more cases and read the losses before deciding.",
    },
    {
      prompt:
        "To save time, a pairwise run compares the old prompt's answers to last month's questions with the new prompt's answers to this month's questions. What is wrong?",
      options: [
        "Nothing, as long as both question sets came from the same product",
        "The two answers in each pair must respond to the same input to compare",
        "Pairwise judges need answers that were generated on the same day",
        "Answers from different months must be scored on a 1-10 scale instead",
      ],
      correctAnswer: 1,
      explanation:
        "A preference is only meaningful when both answers address the same question; otherwise you are comparing question difficulty, not prompt quality.",
    },
  ],
];

export default quiz;
