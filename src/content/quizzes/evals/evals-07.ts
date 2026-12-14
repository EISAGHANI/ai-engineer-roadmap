import type { CustomQuiz } from "../types";

/**
 * Answer Relevance (evals-07): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-07, Ragas documentation (Answer Relevancy),
 * Es et al., 2023 (RAGAS: Automated Evaluation of Retrieval Augmented Generation, arXiv:2309.15217).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A RAG answer directly and completely addresses the user's question, but the price it quotes appears nowhere in the retrieved context. How would answer relevance and faithfulness score it?",
      options: [
        "High relevance and low faithfulness",
        "Low relevance and high faithfulness",
        "Both low, since the price is invented",
        "Both high, since the answer is on point",
      ],
      correctAnswer: 0,
      explanation:
        "Relevance ignores factual accuracy and only asks whether the question is addressed; faithfulness catches the claim that is not in the context.",
    },
    {
      prompt: "How does the 'reverse question' method (used by Ragas) compute answer relevance?",
      options: [
        "It asks a judge to rewrite the answer until it matches the question's wording",
        "It counts how many words of the question also appear in the generated answer",
        "It generates likely questions from the answer and compares them to the real one",
        "It retrieves the answer's sources and checks that they match the question topic",
      ],
      correctAnswer: 2,
      explanation:
        "An LLM guesses questions from the answer alone; these are embedded and compared by cosine similarity with the original question, so on-point answers score high.",
    },
    {
      prompt:
        "Question: 'Can I bring my dog to the Berlin office?' Answer: 'Our Munich office allows dogs on Fridays.' How should a relevance rubric rate this answer?",
      options: [
        "High: it is about dogs in offices, which matches the question's topic",
        "Low: it answers a different question, about another office",
        "High: it gives a concrete rule, which is better than a vague reply",
        "Unscorable: relevance cannot be judged without the retrieved context",
      ],
      correctAnswer: 1,
      explanation:
        "Staying on the general topic is not enough; answering about Munich instead of Berlin answers a neighbouring question, which rates low.",
    },
    {
      prompt:
        "An IT-only help bot replies 'I can only help with IT questions; please ask HR' to an HR question. Why should the relevance rubric contain an explicit rule for such replies?",
      options: [
        "Because refusals must always score the lowest level to discourage them",
        "Because the judge cannot read refusals without a special output format",
        "Because scope replies are graded by faithfulness, not by relevance",
        "Because a correct scope redirect can be the right reply, and judges vary",
      ],
      correctAnswer: 3,
      explanation:
        "A refusal can be the right response when the question is out of scope; without a written rule the judge decides such cases inconsistently.",
    },
    {
      prompt:
        "Question: 'What does the plan cost, and does that include VAT?' The answer states the price clearly but says nothing about VAT. What relevance rating fits best?",
      options: [
        "Full marks, because the main part of the question was answered",
        "The lowest level, because any missing part makes it off-topic",
        "No rating, because multi-part questions must be split first",
        "A partial score, because only one of two parts was answered",
      ],
      correctAnswer: 3,
      explanation:
        "Multi-part questions need every part for full marks; answering only one part is a partial answer, not an off-topic one.",
    },
  ],
  [
    {
      prompt: "Compared with the reverse-question method, what is the main advantage of measuring relevance with a rubric judge?",
      options: [
        "It needs no LLM calls at all, so it is free to run on every trace",
        "It can never disagree with human graders once the levels are written",
        "It is easy to explain and adjust, and can say why an answer scored low",
        "It also measures faithfulness, so a separate grounding check is not needed",
      ],
      correctAnswer: 2,
      explanation:
        "A rubric judge grades against level descriptions and can give a reason (off-topic, partial, buried); the similarity score from reverse questions is harder to interpret.",
    },
    {
      prompt:
        "A team tunes its prompt hard to maximise answer relevance alone. Over a few iterations answers get much shorter and users start asking more follow-ups. What happened?",
      options: [
        "Optimising one metric made answers terse and lose useful context",
        "The relevance judge drifted, because short answers break its parser",
        "Users ask more follow-ups because the answers are now less faithful",
        "Shorter answers increase latency, so users repeat their questions",
      ],
      correctAnswer: 0,
      explanation:
        "Metrics shape behaviour: pushing relevance alone penalises helpful detail, so watch it together with completeness or user feedback.",
    },
    {
      prompt:
        "A user asks 'How do I reset it?' with no earlier context about which device. Under a well-designed relevance rubric, how should a short clarifying question be rated?",
      options: [
        "As off-topic, since it does not contain any reset instructions",
        "As relevant, if the rubric says clarifying ambiguous questions counts",
        "As unscorable, since no answer was given to compare with the question",
        "As relevant only if it also guesses a device and gives its steps",
      ],
      correctAnswer: 1,
      explanation:
        "Ambiguous questions need a rule; a rubric can define a short clarifying question as a relevant response (e.g. a 4) so the judge treats it consistently.",
    },
    {
      prompt: "After a release, answer relevance drops on a golden set. Which pair of causes is common for this, and how do you tell them apart?",
      options: [
        "A slower model or a smaller context window; compare p95 latency per run",
        "A new embedding model or a new tokenizer; compare the token counts per case",
        "A lenient judge or a stale golden set; rerun the old version on the same set",
        "Context about a neighbouring topic or a hedging prompt; read low-scoring traces",
      ],
      correctAnswer: 3,
      explanation:
        "Low relevance often comes from retrieval returning a neighbouring topic (so the model answers that) or an over-cautious prompt; error analysis on those traces shows which.",
    },
    {
      prompt:
        "With the reverse-question method, an answer yields three generated questions whose cosine similarities to the original question are 0.9, 0.8 and 0.7. What relevance score results from averaging?",
      options: ["0.70", "0.90", "0.80", "2.40"],
      correctAnswer: 2,
      explanation: "The score is the average similarity: (0.9 + 0.8 + 0.7) / 3 = 2.4 / 3 = 0.80.",
    },
  ],
  [
    {
      prompt:
        "Question: 'Can I bring my dog to the office?' Answer: 'Our offices value a healthy work-life balance and many teams enjoy pets.' Why does this answer deserve a low relevance score?",
      options: [
        "It contains an unsupported claim about teams that the context never made",
        "It stays on the topic but never actually answers the yes-or-no question",
        "It is too short to count as a complete answer under any rubric",
        "It answers about pets in general rather than about dogs specifically",
      ],
      correctAnswer: 1,
      explanation:
        "Being on-topic is not addressing the question; the user asked whether they can bring a dog and the answer never says yes or no.",
    },
    {
      prompt:
        "A bot scores 4.8/5 on answer relevance across the golden set, yet users report many wrong facts. Which statement explains this?",
      options: [
        "The relevance judge must be broken, since wrong answers cannot be relevant",
        "The golden set is too easy, since relevance and accuracy always move together",
        "Users misread the answers, since high relevance means the facts were checked",
        "Relevance ignores truth: an on-topic answer can still be invented",
      ],
      correctAnswer: 3,
      explanation:
        "Answer relevance deliberately ignores factual accuracy, so it must be paired with faithfulness or correctness checks.",
    },
    {
      prompt:
        "A strict relevance judge marks down any answer with content beyond the direct answer, including a one-line safety warning. What is the risk, and the fix?",
      options: [
        "Useful detail gets penalised; define 'unneeded' content with examples",
        "Warnings are unfaithful; move all safety text into the system prompt",
        "Answers get too long; cap every answer at one sentence in the prompt",
        "Scores become too high; lower the pass threshold to compensate",
      ],
      correctAnswer: 0,
      explanation:
        "A short warning or next step is often what makes an answer useful; the rubric should say what counts as unneeded so helpful detail is not punished.",
    },
    {
      prompt:
        "Why can the reverse-question method give a fairly high score to an evasive answer that mainly restates the user's topic without answering it?",
      options: [
        "The embedding model ignores the question and only embeds the answer",
        "Evasive answers are shorter, and shorter texts always embed more closely",
        "Questions guessed from it still resemble the original question's wording",
        "Ragas scores evasive answers as faithful, which lifts relevance as well",
      ],
      correctAnswer: 2,
      explanation:
        "The method only compares guessed questions with the real one; an answer that echoes the topic yields similar guesses, which is why spot checks against human judgement matter.",
    },
    {
      prompt:
        "A rubric defines 5 = direct and complete, 4 = answers with some unneeded material OR correctly says it is out of scope, 3 = answers part, 2 = never answers or answers a different question. With `is_relevant = score >= 4`, which reply passes?",
      options: [
        "An answer that covers one of the two parts the user asked about",
        "A correct 'this is out of scope, please ask HR' reply for an HR question",
        "An answer that stays on the topic but never answers the question",
        "An answer about the Munich office when the user asked about Berlin",
      ],
      correctAnswer: 1,
      explanation:
        "A correct scope redirect scores 4 under this rubric and passes; a partial answer scores 3, and dodging or answering a different question scores 2.",
    },
  ],
];

export default quiz;
