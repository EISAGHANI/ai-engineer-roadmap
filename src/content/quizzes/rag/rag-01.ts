import type { CustomQuiz } from "../types";

/**
 * Embeddings (rag-01): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-01 concept card and deep dive (sentence-transformers docs, MTEB, E5 model cards),
 * plus well-established knowledge of contrastively trained text-embedding models.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A 6-word user question and a 500-token document chunk are both passed through the same embedding model. Why can their vectors be compared directly?",
      options: [
        "The model pads the shorter text with zeros until both inputs have exactly the same token count",
        "The model returns one vector per token, and the search engine aligns tokens across both texts",
        "Pooling collapses the per-token vectors into one vector whose length is fixed by the model",
        "The tokenizer truncates every input to the same length before the encoder ever sees it",
      ],
      correctAnswer: 2,
      explanation:
        "The encoder makes a vector per token, then mean pooling or a special token squeezes them into one vector of the model's fixed size, whatever the input length.",
    },
    {
      prompt:
        "Modern text-embedding models are trained contrastively on pairs such as a question and its answer. What does 'close together in the vector space' therefore mean in practice?",
      options: [
        "The texts resemble the kinds of pairs the model was trained to pull together",
        "The texts share a large fraction of the same words after stemming and lowercasing",
        "The texts are logically consistent, so one of them can be inferred from the other",
        "The texts have similar length and were tokenized into similar numbers of tokens",
      ],
      correctAnswer: 0,
      explanation:
        "The loss pulls paired texts together and pushes unrelated ones apart, so nearness reflects training pairs, which usually but not always matches what users mean by similar.",
    },
    {
      prompt:
        'Code: `v = model.encode(["puppy care?", "caring for a young dog", "pizza dough"], normalize_embeddings=True)` then `scores = v[0] @ v[1:].T`. With a 384-dimension model, what is `scores`?',
      options: [
        "A 3 × 3 matrix of Euclidean distances between every pair of the three input texts",
        "A 384-number vector holding the element-wise product of the query and the documents",
        "A single scalar: the average similarity of the query to both of the documents",
        "Two cosine similarities, one per document, because the vectors have unit length",
      ],
      correctAnswer: 3,
      explanation:
        "v[0] has shape (384,) and v[1:].T has shape (384, 2), giving 2 scores; on unit-length vectors the dot product equals cosine similarity.",
    },
    {
      prompt:
        "A search for 'how do I look after a young dog' returns a chunk titled 'Puppy care basics' even though the two texts share no content words. What makes this possible?",
      options: [
        "The vector database expands each query with a synonym dictionary before searching",
        "The model maps texts with similar meaning to nearby vectors, regardless of wording",
        "The tokenizer splits 'puppy' and 'dog' into the same subword pieces at index time",
        "The index stores word-overlap statistics that give partial credit to related words",
      ],
      correctAnswer: 1,
      explanation:
        "Dense embeddings encode meaning learned in training, so paraphrases land close together; this is exactly what keyword search cannot do.",
    },
    {
      prompt:
        "A team embeds each 40-page policy PDF as one vector to 'keep the whole context'. Specific questions now retrieve the wrong documents. What is the most likely cause?",
      options: [
        "One vector for 40 pages averages many topics, so it matches no specific question well",
        "The embedding model refuses long inputs, so the stored vectors are filled with zeros",
        "Long documents always get higher cosine scores, so they outrank the relevant short ones",
        "PDF text cannot be embedded at all until it is translated into plain Markdown tables",
      ],
      correctAnswer: 0,
      explanation:
        "Squeezing many topics into one fixed-length vector blurs them into an average (and long inputs may be truncated); chunk the document so each vector holds one idea.",
    },
  ],
  [
    {
      prompt:
        "You must choose between three embedding models for an internal legal-documents search. Which selection method gives the most trustworthy answer?",
      options: [
        "Pick the model with the most dimensions, because more numbers always capture more meaning",
        "Pick the top model on a public leaderboard average, since it was tested on many tasks",
        "Pick the model whose cosine scores are highest on average for a few sample queries",
        "Label 30+ real questions with their answer chunks and compare Recall@k per model",
      ],
      correctAnswer: 3,
      explanation:
        "A small golden set measures your documents and your users' wording; leaderboards are a starting point, and raw score levels are not comparable across models.",
    },
    {
      prompt:
        "You switch to an open model from the E5 family whose model card says inputs should start with 'query: ' or 'passage: '. You skip the prefixes. What should you expect?",
      options: [
        "An error from the model, because unprefixed inputs fail its input validation step",
        "Retrieval that silently gets worse, since the model was trained with those prefixes",
        "Identical results, because prefixes only matter for multilingual input texts",
        "Better results, because the prefixes only add noise tokens to every vector",
      ],
      correctAnswer: 1,
      explanation:
        "Models trained with query/passage prefixes or instructions expect them at inference; leaving them out raises no error but lowers retrieval quality.",
    },
    {
      prompt:
        "You store 1,000,000 chunk embeddings of 1,536 dimensions as 32-bit floats (4 bytes each), ignoring index overhead. Roughly how much memory do the raw vectors need?",
      options: ["About 1.5 GB", "About 6.1 GB", "About 12.3 GB", "About 0.6 GB"],
      correctAnswer: 1,
      explanation:
        "1,000,000 × 1,536 × 4 bytes = 6,144,000,000 bytes, about 6.1 GB before any HNSW graph or metadata.",
    },
    {
      prompt:
        "An ingestion job embeds 50,000 chunks by calling a hosted embedding API once per chunk, and it takes hours. What is the most effective first fix?",
      options: [
        "Switch to a model with more dimensions so that fewer chunks are needed overall",
        "Embed only the first sentence of every chunk to make each individual request faster",
        "Send many chunks per request in batches, cutting the round trips by orders of magnitude",
        "Normalise the vectors before sending, which lets the provider skip its pooling step",
      ],
      correctAnswer: 2,
      explanation:
        "Per-request latency dominates; one request with many texts is far cheaper than many requests with one text each.",
    },
    {
      prompt:
        "A support team wants to flag incoming tickets that duplicate an already-solved ticket. How do embeddings fit this job?",
      options: [
        "Embed tickets once and treat very high similarity to a solved ticket as a candidate duplicate",
        "Embed only the ticket titles, because embedding models cannot read multi-sentence bodies",
        "Train a new embedding model per customer so that their tickets share a private space",
        "Compare the raw token ids of each ticket, which the embedding model exposes for reuse",
      ],
      correctAnswer: 0,
      explanation:
        "Deduplication and 'similar solved ticket' features compare a new vector to stored ones and treat very close neighbours as near-duplicates.",
    },
  ],
  [
    {
      prompt:
        "Users searching 'hotels that do not allow dogs' keep getting dog-friendly hotels at the top. What property of embeddings explains this?",
      options: [
        "The tokenizer drops stop words such as 'not' and 'do' before the text is encoded",
        "Cosine similarity flips sign for negated sentences, so the ranking is reversed",
        "The hotel chunks are too short, so their vectors have too little magnitude to rank",
        "Embeddings capture topic well but handle negation poorly, so both texts land close",
      ],
      correctAnswer: 3,
      explanation:
        "A sentence and its negation share almost all of their topic, so their vectors are usually very close; logic like negation needs filters, keyword logic or a reranker.",
    },
    {
      prompt:
        "A query for invoice 'INV-48213' returns invoices INV-48231 and INV-43821 above the right one. What is the most appropriate fix?",
      options: [
        "Increase the embedding dimension so that every digit gets its own coordinate",
        "Add keyword search such as BM25, because embeddings blur exact codes and numbers",
        "Lower the similarity threshold so that more invoice chunks make it into the results",
        "Re-embed the invoices with normalisation turned off so that magnitude adds signal",
      ],
      correctAnswer: 1,
      explanation:
        "Dense vectors place similar-looking identifiers close together; exact-match keyword retrieval (often fused with vectors) handles codes, names and numbers.",
    },
    {
      prompt:
        "Halfway through re-embedding a collection with a new model, search quality collapses for queries embedded with the new model. Why?",
      options: [
        "The new model's vectors are longer, so the HNSW graph must be rebuilt from scratch",
        "Old vectors are cached in RAM, so the new ones are never read during the search",
        "Vectors from different models live in unrelated spaces, so cross-model scores are noise",
        "The new model needs a lower similarity threshold, which the index has not learned yet",
      ],
      correctAnswer: 2,
      explanation:
        "Each model defines its own coordinate system; comparing a new-model query with old-model chunks is meaningless, so build a new collection and switch over when complete.",
    },
    {
      prompt:
        "Which ingestion design makes a future embedding-model upgrade cheap and safe?",
      options: [
        "Keep each chunk's original text and model version, rebuild a new collection, then switch",
        "Store only the vectors and drop the source text, since the vectors encode its meaning",
        "Overwrite vectors in place one batch at a time so the live collection is never duplicated",
        "Average the old and new vectors for each chunk so both models remain usable at once",
      ],
      correctAnswer: 0,
      explanation:
        "You cannot re-embed text you did not keep; versioning vectors and rebuilding in the background avoids a mixed, half-migrated index.",
    },
    {
      prompt:
        "A developer notices that dimension 17 of their embeddings is high for angry tickets and proposes filtering on it as a 'sentiment score'. What is the problem?",
      options: [
        "Dimension 17 is reserved for padding and is reset to zero after normalisation",
        "Filtering on one dimension is fine, but only after the vectors are de-normalised",
        "Sentiment is always stored in the first dimension, so dimension 17 is the wrong one",
        "Single dimensions have no stable nameable meaning; only whole-vector position matters",
      ],
      correctAnswer: 3,
      explanation:
        "Embedding coordinates are not interpretable features and can change entirely between model versions; use a classifier or labelled examples for sentiment.",
    },
  ],
];

export default quiz;
