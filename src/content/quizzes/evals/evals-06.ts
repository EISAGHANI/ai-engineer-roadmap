import type { CustomQuiz } from "../types";

/**
 * Faithfulness (evals-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-06, Ragas documentation (Faithfulness),
 * Es et al., 2023 (RAGAS: Automated Evaluation of Retrieval Augmented Generation, arXiv:2309.15217).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why does the standard faithfulness method split an answer into atomic claims instead of asking a judge whether the whole paragraph is supported?",
      options: [
        "Short claims cost fewer tokens, so the judge can run at a higher temperature",
        "Atomic claims let the judge use its own world knowledge for each fact separately",
        "Paragraph-level judging is not allowed by the JSON output format of most judges",
        "One invented detail can hide among correct ones in a whole-paragraph verdict",
      ],
      correctAnswer: 3,
      explanation:
        "Checking each small, independently true-or-false statement against the context exposes a single unsupported detail that a whole-paragraph verdict tends to miss.",
    },
    {
      prompt:
        "An answer is split into 5 atomic claims. Checked against the retrieved context, 3 are supported and 2 are not. What is its faithfulness score?",
      options: ["0.40", "0.60", "1.50", "0.80"],
      correctAnswer: 1,
      explanation: "Faithfulness = supported claims / total claims = 3 / 5 = 0.60. 0.40 is the unsupported share.",
    },
    {
      prompt:
        "The context covers notice periods but says nothing about how notice is delivered. The answer adds 'Notice must be given in writing by email', which is in fact company practice. How should a faithfulness check score that claim?",
      options: [
        "Supported, because the claim is true and matches real company practice",
        "Skipped, because claims about procedure are outside the metric's scope",
        "Unsupported, because it does not come from the retrieved context",
        "Supported, as long as the judge model also believes it is correct",
      ],
      correctAnswer: 2,
      explanation:
        "Faithfulness checks grounding in the retrieved context, not truth in the world; a true but ungrounded claim was still made up, and next time it may be false.",
    },
    {
      prompt: "A bot answers 'I don't know' to a question its context could have answered. What faithfulness score does that reply get, and what follows?",
      options: [
        "A perfect score, as it makes no claims; pair it with relevance",
        "A score of zero, because a refusal contradicts the retrieved context",
        "No score at all, because refusals are removed before claims are made",
        "A score of 0.5, since half credit is given for honest refusals",
      ],
      correctAnswer: 0,
      explanation:
        "A refusal contains no claims, so it cannot be unfaithful; answer relevance catches that it failed to address the question.",
    },
    {
      prompt:
        "Retrieval fetched last year's travel policy, and the bot's answer repeats its outdated rules exactly. Faithfulness is 1.0. What does this show?",
      options: [
        "The faithfulness judge is broken, since a wrong answer cannot score 1.0",
        "A faithful answer can still be wrong when the retrieved context is wrong",
        "The bot hallucinated, because the rules no longer apply this year",
        "Faithfulness also measures recency, so the score should have dropped",
      ],
      correctAnswer: 1,
      explanation:
        "Faithfulness only asks whether the answer stays within its sources; pair it with context metrics and correctness checks to catch bad retrieval.",
    },
  ],
  [
    {
      prompt:
        "A faithfulness verifier prompt says: 'Answer supported only if the context states it or it follows directly. Do not use outside knowledge.' Why the last sentence?",
      options: [
        "Otherwise true but ungrounded claims pass, hiding that they were invented",
        "Outside knowledge makes the verifier slower, which matters at large scale",
        "Judges are not trained on factual data, so their outside knowledge is wrong",
        "Without it the verifier refuses to return any JSON for claims it doubts",
      ],
      correctAnswer: 0,
      explanation:
        "If the judge fills gaps from its own knowledge, invented claims that happen to be true count as supported and the metric stops measuring groundedness.",
    },
    {
      prompt:
        "Your faithfulness dashboard shows a drop from 0.94 to 0.88. Why do good implementations also store the list of unsupported claims with each score?",
      options: [
        "The list is needed to recompute the score when the judge model changes",
        "Storing claims makes the next faithfulness run cheaper through caching",
        "The invented sentences are what lets someone find the cause and fix it",
        "Regulators require every unsupported claim to be kept for audit purposes",
      ],
      correctAnswer: 2,
      explanation:
        "The number signals a problem; the concrete unsupported sentences show whether the model is embellishing or a source document is missing.",
    },
    {
      prompt:
        "A faithfulness run repeatedly flags the claim 'Notice must be given in writing'. Which pair of fixes should the team consider first?",
      options: [
        "Raise the generation temperature, or switch to a model with a bigger window",
        "Lower the faithfulness threshold, or drop the claim extraction step entirely",
        "Remove notice questions from the golden set, or average the score over tags",
        "Tell the model to stay within its context, or index the document with the rule",
      ],
      correctAnswer: 3,
      explanation:
        "Either the model needs a stricter instruction to use only the context, or the policy that contains the rule is missing from the index.",
    },
    {
      prompt:
        "Some products run a lightweight groundedness check before showing an answer to the user. What can they do with its result?",
      options: [
        "Retrain the retriever on the spot using the unsupported claims as labels",
        "Remove unsupported sentences or add a warning before the user sees them",
        "Skip retrieval for the next request, since the context was not needed",
        "Raise the answer's relevance score to balance out the faithfulness loss",
      ],
      correctAnswer: 1,
      explanation:
        "Because each claim is checked separately, unsupported sentences can be dropped or flagged at runtime, at the cost of extra latency.",
    },
    {
      prompt:
        "Context: 'The office opens at 9:00 and closes at 17:00.' Answer: 'The office is open for 8 hours a day.' Graders disagree on whether this claim is supported. What is the right way to handle it?",
      options: [
        "Decide if claims that follow directly count, and say so in the verifier prompt",
        "Always mark derived claims unsupported, because only verbatim text is grounded",
        "Let each grader decide case by case, since inference cannot be specified",
        "Remove numeric claims from faithfulness and check them with a separate tool",
      ],
      correctAnswer: 0,
      explanation:
        "Paraphrase and inference are grey zones; writing the rule (e.g. 'or follows directly from the context') into the prompt makes verdicts consistent.",
    },
  ],
  [
    {
      prompt:
        "An answer states six facts, one of them invented. The claim extractor merges them into two broad claims, and the verifier supports both. What went wrong?",
      options: [
        "Nothing: two supported claims out of two is a correct score of 1.0",
        "The verifier used outside knowledge, which turned the invented fact true",
        "Poor claim extraction hid the invented fact, so the score is too high",
        "The context was too long, so the verifier stopped reading after two claims",
      ],
      correctAnswer: 2,
      explanation:
        "Claim extraction quality limits the metric: if facts are merged or skipped, unsupported ones disappear from the count, so spot-check extractions by hand.",
    },
    {
      prompt:
        "Someone 'simplifies' the claim check prompt to: 'Claim: {claim}. Is this claim true? Reply yes or no.' What does the metric now measure?",
      options: [
        "The same thing as before, because true claims are always in the context",
        "Answer relevance, because the judge now compares the claim with the question",
        "Context precision, because the judge now decides which chunks were useful",
        "The judge's opinion of factual truth, no longer grounding in the context",
      ],
      correctAnswer: 3,
      explanation:
        "Without the context in the check, the judge grades claims from its own knowledge, so ungrounded but plausible claims pass and groundedness is no longer measured.",
    },
    {
      prompt:
        "After a stricter system prompt, average faithfulness rose from 0.85 to 0.95, but the share of 'I can't find that' replies also doubled. How should you read the rise?",
      options: [
        "Part of the gain may be refusals scoring a trivial 1.0; check relevance",
        "The stricter prompt clearly reduced hallucination, so the change should ship",
        "The judge became lenient, because refusals make it pass every other answer",
        "Faithfulness cannot rise without better retrieval, so the run is invalid",
      ],
      correctAnswer: 0,
      explanation:
        "Refusals contain no claims and score perfectly, so more refusals inflate the average; answer relevance shows whether questions are still being answered.",
    },
    {
      prompt: "A product team wants each sentence of an answer to link to the chunk that supports it. Why is the faithfulness pipeline a natural starting point?",
      options: [
        "It already rewrites every answer so that each sentence quotes one chunk",
        "It ranks chunks by usefulness, which is the order citations must follow",
        "It already checks each claim against the chunks, so support is traced",
        "It stores the user's question per sentence, which citations need to show",
      ],
      correctAnswer: 2,
      explanation:
        "Claim-by-claim verification already determines which context supports which statement, so the same machinery can attach a source to each sentence.",
    },
    {
      prompt:
        "The generator sees the top 5 retrieved chunks, but the faithfulness check is given only the top 1 chunk to save tokens. What is the likely effect?",
      options: [
        "Faithfulness rises, since fewer chunks leave less room for contradictions",
        "Claims backed by chunks 2-5 are marked unsupported, so the score is too low",
        "Nothing changes, since the most useful facts are always in the top chunk",
        "The judge falls back to its own knowledge, so the score is unaffected",
      ],
      correctAnswer: 1,
      explanation:
        "Faithfulness must be checked against the same context the generator used; otherwise correctly grounded claims look invented.",
    },
  ],
];

export default quiz;
