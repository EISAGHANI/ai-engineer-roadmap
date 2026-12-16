import type { CustomQuiz } from "../types";

/**
 * Context Precision (evals-08): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's concept text and deep dive for evals-08, Ragas documentation (Context Precision),
 * classic information-retrieval evaluation (precision, recall, average precision).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Retrievers X and Y each return 5 chunks, 2 of them useful. X ranks the useful ones 1st and 3rd; Y ranks them 4th and 5th. Plain precision is 0.4 for both. Why does context precision score X higher?",
      options: [
        "It counts tokens rather than chunks, and X's useful chunks are longer",
        "It penalises Y for returning more chunks than the question needed",
        "It averages precision at each useful rank, rewarding useful chunks on top",
        "It only looks at the top-ranked chunk, which is useful for X and not for Y",
      ],
      correctAnswer: 2,
      explanation:
        "Rank-weighted precision computes precision at each position holding a useful chunk and averages them: X gets (1/1 + 2/3) / 2 ≈ 0.83, Y gets (1/4 + 2/5) / 2 ≈ 0.33.",
    },
    {
      prompt:
        "Five chunks are retrieved, marked [noise, useful, useful, noise, noise]. Using rank-weighted context precision (average of precision at each useful rank), what is the score?",
      options: ["0.58", "0.40", "0.83", "0.67"],
      correctAnswer: 0,
      explanation:
        "Useful at rank 2 gives 1/2 = 0.50; at rank 3 gives 2/3 ≈ 0.67. The average is (0.50 + 0.67) / 2 ≈ 0.58. Plain precision would be 2/5 = 0.40.",
    },
    {
      prompt: "Context precision is usually reported together with context recall. What does context recall ask?",
      options: [
        "Of the chunks retrieved, how many were ranked above the useful ones",
        "Of the claims in the answer, how many the retrieved chunks support",
        "Of the questions asked, how many were answered without retrieval",
        "Of the information needed, how much the retriever actually fetched",
      ],
      correctAnswer: 3,
      explanation:
        "Precision asks whether the pile is clean; recall asks whether it is complete, which needs a reference answer or known relevant documents.",
    },
    {
      prompt: "Why is low context precision a problem even when the useful chunk is somewhere in the retrieved set?",
      options: [
        "Noise chunks are removed by the model before generation, wasting the retrieval",
        "Extra chunks cost tokens, distract the model and raise the risk of wrong facts",
        "Low precision means the vector database used the wrong distance metric",
        "The model only reads the first chunk, so the useful one is always ignored",
      ],
      correctAnswer: 1,
      explanation:
        "Noisy context costs you three ways: more tokens to pay for, distraction, and more chance of mixing in wrong or contradicting facts.",
    },
    {
      prompt: "Your useful chunks are usually retrieved but often sit at ranks 6-10 of 10. Which change most directly raises context precision?",
      options: [
        "Increasing top-k to 20 so even more useful chunks are included",
        "Raising the generation temperature so the model reads more widely",
        "Adding a reranker that reorders candidates before they are sent",
        "Switching to a larger LLM so it can cope with longer contexts",
      ],
      correctAnswer: 2,
      explanation:
        "A cross-encoder or reranking model moves useful chunks to the top, which is exactly what rank-weighted precision rewards; a larger k usually lowers precision.",
    },
  ],
  [
    {
      prompt: "You cut top-k from 20 to 5 and context precision rises sharply. What must you check before keeping the change?",
      options: [
        "That the reranker still runs, since it is skipped for small k values",
        "That recall or answer correctness did not drop from missing facts",
        "That faithfulness stayed constant, since it depends only on top-k",
        "That embedding latency fell by the same factor as the chunk count",
      ],
      correctAnswer: 1,
      explanation:
        "Sending fewer chunks raises precision but can drop needed facts; tune k by looking at precision and recall on the same golden set.",
    },
    {
      prompt: "You have no reference answers, only questions. What can an LLM judge reliably decide about each retrieved chunk?",
      options: [
        "Whether the chunk contains every fact the ideal answer would need",
        "Whether the chunk is the single best one in the whole index",
        "Whether the chunk is factually true according to world knowledge",
        "Mostly whether it is on-topic, a weaker signal than real usefulness",
      ],
      correctAnswer: 3,
      explanation:
        "Without a reference a judge can only check topicality; human chunk labels or a reference answer let it judge whether a chunk holds the needed information.",
    },
    {
      prompt:
        "Questions about the 2025 travel policy often retrieve chunks from the 2022 policy, which are similar in wording. Which lever fits this precision problem best?",
      options: [
        "A metadata filter on year or version before the similarity search",
        "A larger top-k, so the 2025 chunks are more likely to be included",
        "A longer system prompt telling the model that 2025 is the current year",
        "A smaller embedding model, so near-duplicate chunks are spread apart",
      ],
      correctAnswer: 0,
      explanation:
        "When old and new documents look alike semantically, filtering by year, product or tenant before search removes them from consideration.",
    },
    {
      prompt:
        "Read this loop: `for rank, chunk in enumerate(retrieved, start=1): if useful(chunk): hits += 1; total += hits / rank`, then `return total / hits`. What does `hits / rank` represent?",
      options: [
        "The recall of the list up to this rank",
        "The share of useful chunks in the whole list",
        "The precision of the list up to this rank",
        "The reciprocal rank of the first useful chunk",
      ],
      correctAnswer: 2,
      explanation:
        "At a useful position, hits / rank is the fraction of chunks so far that are useful, i.e. precision at that rank; the function averages these over useful positions.",
    },
    {
      prompt:
        "Your pipeline always sends 10 chunks. For simple questions only 1-2 are relevant; the rest score very low in the reranker. What change targets this?",
      options: [
        "Retrieve more chunks for simple questions so the reranker has more choice",
        "Drop chunks below a rerank score threshold instead of always sending k",
        "Shuffle the chunk order so that low-scoring ones are not always last",
        "Merge all ten chunks into one long chunk so precision counts it once",
      ],
      correctAnswer: 1,
      explanation:
        "A score threshold sends only chunks that are likely useful, so easy questions get a short clean context while hard ones can still get more.",
    },
  ],
  [
    {
      prompt:
        "After changing retrieval to return a single chunk, context precision jumps to 0.98. Users then complain that answers often miss parts of their question. What happened?",
      options: [
        "The judge became lenient, since one chunk is always judged useful",
        "The reranker stopped working, since it needs at least two chunks",
        "Precision rose at the cost of recall, so needed facts are missing",
        "The model now ignores the context, since one chunk is too little text",
      ],
      correctAnswer: 2,
      explanation:
        "The easiest way to get high precision is to retrieve very little; always report recall or answer correctness alongside precision.",
    },
    {
      prompt:
        "Many retrieved chunks cover several unrelated topics each (e.g. opening hours, fines and parking in one block). How does this affect context precision, and what helps?",
      options: [
        "Each chunk is half-useful at best; better chunking along topics helps",
        "Precision rises, because one chunk now answers many kinds of question",
        "Nothing changes, because precision counts chunks rather than topics",
        "Precision falls; doubling top-k compensates for the mixed chunks",
      ],
      correctAnswer: 0,
      explanation:
        "Chunks that mix topics bring mostly irrelevant text even when 'useful'; splitting along topic boundaries makes retrieved context cleaner.",
    },
    {
      prompt:
        "Five chunks are retrieved and exactly two are useful, at ranks 4 and 5. What is the rank-weighted context precision?",
      options: ["0.40", "0.83", "0.65", "0.33"],
      correctAnswer: 3,
      explanation:
        "Precision at rank 4 is 1/4 = 0.25 and at rank 5 is 2/5 = 0.40; the average is (0.25 + 0.40) / 2 = 0.325 ≈ 0.33.",
    },
    {
      prompt:
        "Retrieval returns both the old and the new refund policy, which contradict each other. Why is this worse for answer quality than a plainly irrelevant chunk?",
      options: [
        "Contradicting chunks double the token cost compared with irrelevant ones",
        "Plausible but conflicting context can lead the model to use the wrong fact",
        "The model refuses to answer whenever two chunks share the same topic",
        "Contradicting chunks lower faithfulness to zero for the whole answer",
      ],
      correctAnswer: 1,
      explanation:
        "Models are distracted most by plausible chunks, especially conflicting ones; an obviously off-topic chunk is easier to ignore than an outdated rule.",
    },
    {
      prompt:
        "On one golden case, context precision is 1.0, but the answer misses a key fact that the reference contains. Where does the problem most likely lie?",
      options: [
        "In precision: a score of 1.0 means the usefulness judge was wrong",
        "In the reranker: it moved the useful chunks to the bottom of the list",
        "In answer relevance: the judge rated the question as out of scope",
        "In recall: a needed chunk was never retrieved, which precision can't see",
      ],
      correctAnswer: 3,
      explanation:
        "Precision only judges what was retrieved; a clean but incomplete pile scores 1.0 while the missing fact shows up as low context recall.",
    },
  ],
];

export default quiz;
