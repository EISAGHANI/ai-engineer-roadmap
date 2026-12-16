import type { CustomQuiz } from "../types";

/**
 * Cosine Similarity (rag-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-02 concept card and deep dive, Wikipedia (Cosine similarity),
 * pgvector and Qdrant documentation on distance operators and metrics.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Vector a = [1, 2] and vector b = [2, 4]. Vector b is twice as long as a. What is their cosine similarity, and why?",
      options: [
        "0.5, because b is twice as long, so the angle between them is halved",
        "1.0, because the formula divides out length and both point the same way",
        "2.0, because the dot product grows with the length of the longer vector",
        "0.0, because vectors of different lengths are treated as perpendicular",
      ],
      correctAnswer: 1,
      explanation:
        "cos θ = a·b / (|a||b|) = 10 / (√5 × √20) = 10 / 10 = 1; dividing by the lengths leaves only direction.",
    },
    {
      prompt: "Compute the cosine similarity of a = [1, 0, 1] and b = [1, 1, 0].",
      options: ["1.0", "0.0", "0.71", "0.5"],
      correctAnswer: 3,
      explanation: "a·b = 1×1 + 0×1 + 1×0 = 1; |a| = |b| = √2, so cos = 1 / (√2 × √2) = 1 / 2 = 0.5.",
    },
    {
      prompt:
        "Why do many retrieval systems normalise every embedding to unit length at indexing time?",
      options: [
        "Cosine then equals the plain dot product, which indexes and hardware compute fast",
        "Normalised vectors take half the storage, because the length no longer needs a float",
        "Unit vectors make cosine scores comparable across different embedding models",
        "Normalising converts similarities into calibrated probabilities of relevance",
      ],
      correctAnswer: 0,
      explanation:
        "With |a| = |b| = 1 the denominator is 1, so cosine is just a·b, and a query against all rows becomes one matrix multiplication.",
    },
    {
      prompt:
        "A pgvector query `SELECT id, embedding <=> $1 AS d FROM chunks ORDER BY d LIMIT 3` returns d = 0.15 for the top row. What cosine similarity does that correspond to?",
      options: [
        "0.15, because the operator returns cosine similarity directly",
        "−0.15, because the operator returns the negative cosine similarity",
        "0.85, because the operator returns cosine distance, 1 − similarity",
        "0.0225, because the operator returns the squared cosine distance",
      ],
      correctAnswer: 2,
      explanation:
        "pgvector's <=> is cosine distance (smaller is closer), so similarity = 1 − 0.15 = 0.85.",
    },
    {
      prompt:
        "All your vectors are normalised to length 1. How do rankings by cosine similarity, dot product and Euclidean (L2) distance compare?",
      options: [
        "Dot product agrees with cosine, but L2 distance reverses the order of the top results",
        "They give the same nearest neighbours, since squared L2 equals 2 − 2 × cosine",
        "Only L2 is correct for unit vectors; cosine and dot product become constant at 1",
        "All three differ, because L2 measures position while the others measure direction",
      ],
      correctAnswer: 1,
      explanation:
        "For unit vectors |a − b|² = 2 − 2(a·b), so a smaller L2 distance always means a higher dot product and cosine, giving identical rankings.",
    },
  ],
  [
    {
      prompt:
        "An app answers 'I found nothing' when the best cosine score is below 0.8. After switching embedding models, it says that for almost every query. What is the best explanation?",
      options: [
        "The new model produces negative scores for most texts, which the threshold rejects",
        "The index still uses the old metric, so all scores are now computed as distances",
        "Each model has its own score distribution, so a cut-off tuned for one model breaks",
        "Cosine similarity is undefined for vectors longer than the old model's dimension",
      ],
      correctAnswer: 2,
      explanation:
        "One model may put good matches near 0.5 and another near 0.85; thresholds must be re-chosen from a labelled sample whenever the model changes.",
    },
    {
      prompt:
        "A product manager wants search results to show 'Relevance: 83%' using the raw cosine score. What is wrong with that?",
      options: [
        "Cosine scores are not probabilities, and their scale differs from model to model",
        "Cosine scores are always between 0 and 0.5, so percentages would look too low",
        "The score must be squared first to turn it into a valid relevance percentage",
        "Nothing is wrong, provided the vectors were normalised before indexing",
      ],
      correctAnswer: 0,
      explanation:
        "A cosine of 0.83 means a small angle in one model's space, not an 83% chance of relevance; users read it as a calibrated number when it is not.",
    },
    {
      prompt:
        "A developer writes `ORDER BY embedding <=> $1 DESC LIMIT 5` in pgvector to get 'the highest scores first'. What actually comes back?",
      options: [
        "The five most similar rows, since DESC is ignored for vector operators",
        "An error, because pgvector operators cannot appear in an ORDER BY clause",
        "The five most similar rows, but ranked from the fifth best to the best",
        "The five least similar rows, because <=> is a distance and DESC inverts it",
      ],
      correctAnswer: 3,
      explanation:
        "<=> returns cosine distance, where smaller is closer; sorting it descending returns the farthest rows (and also prevents the HNSW index from being used).",
    },
    {
      prompt: "Compute the cosine similarity of a = [3, 4] and b = [4, 3].",
      options: ["0.75", "0.96", "0.50", "1.00"],
      correctAnswer: 1,
      explanation: "a·b = 12 + 12 = 24; |a| = |b| = 5, so cos = 24 / 25 = 0.96.",
    },
    {
      prompt:
        "You need a reliable 'no good answer in the knowledge base' decision. Which approach is most robust?",
      options: [
        "Use a reranker's relevance score with a cut-off chosen from a labelled query sample",
        "Hard-code 0.7 for cosine, since that is the standard relevance cut-off for embeddings",
        "Return nothing whenever the top result's cosine is lower than the second result's",
        "Compare the top cosine score with the average cosine score of the whole collection",
      ],
      correctAnswer: 0,
      explanation:
        "Rerankers judge query and passage together and are better suited to relevance decisions; any threshold should be picked from labelled real queries, not a universal constant.",
    },
  ],
  [
    {
      prompt:
        "Query q = [1, 0]. Unnormalised documents: d1 = [1, 0.1] and d2 = [3, 3]. Which document ranks first by inner product, and which by cosine?",
      options: [
        "d1 by inner product and d2 by cosine, since cosine favours the longer vector",
        "d2 by both, since d2 is larger along every axis of the query space",
        "d1 by both, since d1 points almost exactly in the query's direction",
        "d2 by inner product (3 vs 1), but d1 by cosine (0.995 vs 0.707)",
      ],
      correctAnswer: 3,
      explanation:
        "q·d1 = 1 and q·d2 = 3, but cos(q, d1) = 1 / 1.005 ≈ 0.995 and cos(q, d2) = 3 / 4.24 ≈ 0.707; without normalisation, longer vectors win inner-product search unfairly.",
    },
    {
      prompt:
        "A pgvector table has `USING hnsw (embedding vector_l2_ops)`, but queries use `ORDER BY embedding <=> $1 LIMIT 5`. Latency is terrible on 5M rows. Why?",
      options: [
        "HNSW cannot serve cosine queries, so the table must be converted to IVFFlat",
        "The index is built for L2 distance, so the planner skips it and scans every row",
        "The query is correct, but HNSW is always slow until ef_search is raised to 1000",
        "Cosine requires normalised vectors, so pgvector normalises all 5M rows per query",
      ],
      correctAnswer: 1,
      explanation:
        "The ORDER BY operator must match the index operator class (vector_cosine_ops for <=>); otherwise Postgres falls back to an exact, slow scan.",
    },
    {
      prompt:
        "A search service merges hits from two collections, one built with model A and one with model B, by sorting on raw cosine score. What goes wrong?",
      options: [
        "Nothing, because cosine is bounded between −1 and 1 for every model",
        "The merged list double-counts documents that appear in both collections",
        "Scores from different models are on different scales, so the merge is biased",
        "Sorting fails, because the scores from model B are returned as distances",
      ],
      correctAnswer: 2,
      explanation:
        "Same bounds do not mean same distribution: one model may cluster everything near 0.8 and dominate the merge. Fuse by rank (for example RRF) instead.",
    },
    {
      prompt:
        "A brute-force search loop computes `np.linalg.norm(row)` for each of 200,000 stored vectors on every query. What is the standard fix?",
      options: [
        "Normalise every vector once when storing it, then score with one matrix product",
        "Cache the query's norm, since that is the expensive part of each comparison",
        "Switch to Euclidean distance, which needs no norms or square roots at all",
        "Round each vector to integers so that the norm can be computed in hardware",
      ],
      correctAnswer: 0,
      explanation:
        "Pre-normalising at index time removes all per-query norm work: scores = matrix @ query gives every cosine in one fast multiplication.",
    },
    {
      prompt:
        "An older model outputs unnormalised vectors whose length grows with text length. Why is Euclidean (L2) distance a poor choice here?",
      options: [
        "L2 distance is only defined for vectors with fewer than 1,000 dimensions",
        "L2 distance always produces the same ranking as random ordering on text",
        "Two texts on the same topic but of different lengths can end up far apart",
        "L2 distance ignores magnitude entirely, so long and short texts become identical",
      ],
      correctAnswer: 2,
      explanation:
        "L2 compares absolute position, so magnitude differences add distance even when directions match; cosine ignores length and compares only direction.",
    },
  ],
];

export default quiz;
