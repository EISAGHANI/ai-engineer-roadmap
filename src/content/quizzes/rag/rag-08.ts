import type { CustomQuiz } from "../types";

/**
 * BM25 Keyword Search (rag-08): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-08 concept card and deep dive, Wikipedia (Okapi BM25), the rank_bm25 library,
 * Robertson and Zaragoza, 2009 (The Probabilistic Relevance Framework: BM25 and Beyond).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In BM25, the query 'the XR-200 manual' matches thousands of documents on 'the'. Why does 'the' barely affect the ranking?",
      options: [
        "BM25 removes every word shorter than four characters before it scores anything",
        "Its inverse document frequency is near zero, because it appears almost everywhere",
        "Its term frequency is capped at one, so it adds the same tiny constant to all",
        "BM25 scores only the last query term, which in this query is 'manual'",
      ],
      correctAnswer: 1,
      explanation:
        "IDF is large for rare terms and close to zero for terms in most documents, so common words contribute almost nothing to the score.",
    },
    {
      prompt:
        "Document A mentions 'refund' once; document B mentions it 20 times. Under BM25 (k1 = 1.2), how do their scores for 'refund' compare, all else equal?",
      options: [
        "B scores exactly 20 times higher, because term frequency is counted linearly",
        "A scores higher, because repeated terms are treated as keyword spam",
        "They score the same, because BM25 only checks whether a term is present",
        "B scores higher, but far less than 20 times, because term frequency saturates",
      ],
      correctAnswer: 3,
      explanation:
        "The term-frequency part rises with occurrences but saturates (k1 controls how fast), so the 20th mention adds much less than the first.",
    },
    {
      prompt: "What problem does BM25's length normalisation (the b parameter, usually about 0.75) solve?",
      options: [
        "Long documents would otherwise win simply by containing more words",
        "Short queries would otherwise match too few documents to rank them",
        "Rare terms would otherwise outweigh common terms in every document",
        "Documents in other languages would otherwise receive zero score",
      ],
      correctAnswer: 0,
      explanation:
        "A long document contains more terms and more repetitions by chance; normalising by length relative to the average keeps short, focused documents competitive.",
    },
    {
      prompt:
        "Use idf = ln(1 + (N − n + 0.5) / (n + 0.5)) with N = 1,000 documents. 'XR-200' appears in n = 10 documents and 'manual' in n = 500. What are their IDF values?",
      options: [
        "XR-200 ≈ 0.69 and manual ≈ 4.56",
        "XR-200 ≈ 4.56 and manual ≈ 2.30",
        "XR-200 ≈ 4.56 and manual ≈ 0.69",
        "XR-200 ≈ 100 and manual ≈ 2.00",
      ],
      correctAnswer: 2,
      explanation:
        "XR-200: ln(1 + 990.5 / 10.5) = ln(95.33) ≈ 4.56. manual: ln(1 + 500.5 / 500.5) = ln 2 ≈ 0.69. The rare code dominates the score.",
    },
    {
      prompt:
        "Code: `bm25 = BM25Okapi([d.lower().split() for d in docs])`, then `bm25.get_scores(\"XR-200 Manual\".split())`. The docs contain 'XR-200 manual'. What scores come back?",
      options: [
        "High scores for the matching document, since BM25 ignores letter case",
        "All zeros, because the query tokens are not lowercased like the index",
        "An error, because get_scores expects a string rather than a list of tokens",
        "Equal non-zero scores for all documents, since both terms are present",
      ],
      correctAnswer: 1,
      explanation:
        "The index holds 'xr-200' and 'manual'; 'XR-200' and 'Manual' are different terms, so nothing matches. Query and documents need the same analyzer.",
    },
  ],
  [
    {
      prompt: "Which query is BM25 most likely to answer better than a dense embedding retriever?",
      options: [
        "The error message 'ERR_SSL_PROTOCOL_ERROR 0x80092013' from a log",
        "'How do I make my laptop stop overheating when I play games?'",
        "'Something like the doc about saving money on cloud servers'",
        "A question in Spanish over a corpus that is written in English",
      ],
      correctAnswer: 0,
      explanation:
        "Exact identifiers and error codes are BM25's strength; paraphrased, vague or cross-language questions favour embeddings.",
    },
    {
      prompt:
        "An analyzer splits 'XR-200' into the terms 'xr' and '200'. What happens to searches for 'XR-200'?",
      options: [
        "They improve, because each part of the code now gets its own IDF weight",
        "They fail completely, because hyphenated terms are dropped from the index",
        "They also match every XR model and every '200' in the corpus, adding noise",
        "They behave as before, since BM25 joins adjacent terms back at query time",
      ],
      correctAnswer: 2,
      explanation:
        "Splitting a code into common pieces turns one rare, precise term into two frequent ones that match unrelated documents; analyzers must keep identifiers intact.",
    },
    {
      prompt:
        "Stemming improves recall on your prose but damages matching on product codes and version numbers. What do production search systems often do?",
      options: [
        "Disable stemming everywhere, since codes matter more than prose recall",
        "Rely on embeddings for prose and drop keyword search for all prose fields",
        "Add every code to a synonym list so the stemmer leaves those terms alone",
        "Index the same text twice with different analyzers and query both fields",
      ],
      correctAnswer: 3,
      explanation:
        "A stemmed field helps natural language and an exact or lightly analysed field preserves identifiers; querying both gets the benefit of each.",
    },
    {
      prompt:
        "A prototype uses the in-process `rank_bm25` library. The production corpus is 5 million documents that change every hour. What is the main concern?",
      options: [
        "rank_bm25 uses a different formula, so its rankings cannot match search engines",
        "The index lives in memory and must be rebuilt on changes; use a search engine",
        "rank_bm25 cannot handle more than one query term, so long queries are truncated",
        "In-process BM25 requires a GPU, which the production servers do not have",
      ],
      correctAnswer: 1,
      explanation:
        "In-memory libraries suit prototypes and small corpora; at scale with frequent updates you want an engine with an incremental inverted index.",
    },
    {
      prompt:
        "A compliance team must explain to auditors why each search result was returned. Why is BM25 attractive for this?",
      options: [
        "BM25 scores are calibrated probabilities that a document is relevant",
        "BM25 returns documents in a fixed order that never changes over time",
        "BM25 needs no index, so every query reads the original documents directly",
        "Each score is a sum over matched query terms, so the reason is inspectable",
      ],
      correctAnswer: 3,
      explanation:
        "You can show which terms matched and how much each contributed (IDF × saturated TF), which is far easier to explain than a dense-vector similarity.",
    },
  ],
  [
    {
      prompt:
        "A user searches 'automobile insurance' and BM25 misses a highly relevant page titled 'Car cover explained'. Why?",
      options: [
        "The page is too short, so length normalisation pushes it below the cut-off",
        "The query terms are too rare, so their IDF values are close to zero",
        "BM25 scores only documents sharing query terms, and this page shares none",
        "The page title is stored as metadata, which BM25 never reads at all",
      ],
      correctAnswer: 2,
      explanation:
        "Without word overlap a document is not scored at all; synonyms and paraphrases are exactly where embeddings complement BM25.",
    },
    {
      prompt:
        "A hybrid retriever ranks by `bm25_score + cosine_similarity`. Results look almost identical to BM25 alone. Why?",
      options: [
        "BM25 scores are unbounded and often far above 1, so they swamp the cosine term",
        "Cosine similarity is always negative for keyword matches, cancelling them out",
        "Addition is commutative, so the order of the two legs makes no difference",
        "The cosine leg was computed on a different chunking than the BM25 index",
      ],
      correctAnswer: 0,
      explanation:
        "BM25 scores can be 5 to 20 or more while cosine sits roughly between 0 and 1; fuse by rank (for example RRF) or normalise scores first.",
    },
    {
      prompt: "Users often type 'micorscope' instead of 'microscope'. How does plain BM25 handle this?",
      options: [
        "It corrects the spelling using IDF, since the correct form is more frequent",
        "It finds no match for that term unless fuzzy matching is added to the analyzer",
        "It matches by shared letters, so the misspelling scores slightly lower",
        "It treats unknown terms as wildcards that match every document equally",
      ],
      correctAnswer: 1,
      explanation:
        "BM25 matches exact terms from the analyzer; typos produce a different term that is absent from the index, so you need fuzzy matching or a dense leg.",
    },
    {
      prompt:
        "Someone sets BM25's b parameter to 0 to 'stop penalising long documents'. What should you expect?",
      options: [
        "Short documents win more often, since their terms are denser per word",
        "Rare terms lose their IDF weight, so common words now dominate scores",
        "Term frequency stops saturating, so repeated words count linearly",
        "Long documents win more often, since length no longer offsets their counts",
      ],
      correctAnswer: 3,
      explanation:
        "b = 0 removes length normalisation, so long documents that contain query terms more often by sheer size get higher scores. b does not affect IDF or saturation.",
    },
    {
      prompt:
        "Your corpus is in English, but many users ask in German. Which retrieval approach handles this, and why?",
      options: [
        "BM25 with German stemming, since stems are shared across languages",
        "BM25 alone, since IDF makes rare German words match English equivalents",
        "A multilingual embedding model, since BM25 needs the same words in both texts",
        "Keyword search with a higher k1, so partial word matches count for more",
      ],
      correctAnswer: 2,
      explanation:
        "BM25 needs shared terms, which different languages rarely have; a multilingual embedder places translations close together (or you translate the query first).",
    },
  ],
];

export default quiz;
