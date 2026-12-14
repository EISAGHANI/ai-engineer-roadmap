import type { CustomQuiz } from "../types";

/**
 * Vector Databases (rag-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-04 concept card and deep dive, Qdrant documentation (collections, payload indexes),
 * plus well-established approximate nearest-neighbour search practice.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why do vector databases use approximate nearest-neighbour (ANN) indexes instead of comparing the query with every stored vector?",
      options: [
        "Exact search returns wrong neighbours once a collection has more than a million vectors",
        "ANN indexes return exactly the same results as exact search, only compressed on disk",
        "Exact search needs a GPU, while ANN indexes are the only option that runs on a CPU",
        "Scanning tens of millions of vectors per query is too slow, so ANN checks only a few",
      ],
      correctAnswer: 3,
      explanation:
        "Brute force is exact but scales linearly with collection size; ANN indexes inspect a small part of the data, trading a little recall for large speed-ups.",
    },
    {
      prompt:
        "Why should each stored point carry its chunk text and metadata (the payload) next to the vector?",
      options: [
        "The embedding model needs the text again at query time to recompute the vector",
        "Hits can be filtered, shown and put into the prompt without a second lookup",
        "Vectors cannot be indexed unless each one has at least one text field attached",
        "The payload is what the ANN index actually compares when ranking the results",
      ],
      correctAnswer: 1,
      explanation:
        "The vector only finds neighbours; the payload is what you filter on, cite and send to the LLM, so storing it avoids an extra fetch per hit.",
    },
    {
      prompt:
        "An ingestion job derives each point id from `document_id + chunk_number` and uses upsert. What does that buy you when the job is re-run on the same documents?",
      options: [
        "Points are overwritten in place, so re-runs do not create duplicate chunks",
        "Each re-run creates a fresh copy, which keeps a full history of every version",
        "The database skips the embedding call, because the id already encodes the vector",
        "Ids sort chunks by position, which the ANN index needs in order to search them",
      ],
      correctAnswer: 0,
      explanation:
        "Deterministic ids make ingestion idempotent: the same chunk maps to the same id, so upserting replaces it instead of adding a duplicate.",
    },
    {
      prompt: "What happens, in order, inside a typical filtered vector query in a RAG backend?",
      options: [
        "Filter by keyword, embed the matching chunks, then sort them by their length",
        "Send the question to the LLM, embed its answer, then store it as a new point",
        "Embed the question with the indexing model, run filtered ANN, return payloads",
        "Scan all payloads for the filter, then compute exact distances on every point",
      ],
      correctAnswer: 2,
      explanation:
        "The query is embedded with the same model used for the documents, an approximate search runs with the filter applied, and hits come back with their text and metadata.",
    },
    {
      prompt:
        "A startup already runs Postgres and expects about 2 million chunks. Which consideration should drive the choice of vector store?",
      options: [
        "The engine with the fastest published benchmark, since latency is all that matters",
        "Scale, filtering needs and operational effort, which may favour pgvector here",
        "A dedicated vector database, since Postgres cannot store more than 100k vectors",
        "The engine with the most index types, since more options always mean better recall",
      ],
      correctAnswer: 1,
      explanation:
        "At a few million vectors with Postgres already running, adding pgvector avoids a new system to secure and sync; benchmark headlines rarely decide real choices.",
    },
  ],
  [
    {
      prompt:
        "You run a multi-tenant SaaS with one shared collection. How should tenant isolation be enforced on search?",
      options: [
        "Store a tenant field on every point and add the tenant filter in code on every query",
        "Ask the LLM in the system prompt to ignore chunks that belong to other tenants",
        "Rely on vectors from different tenants being far apart in the embedding space",
        "Filter by tenant after the answer is generated, by removing other tenants' citations",
      ],
      correctAnswer: 0,
      explanation:
        "Isolation must be a hard filter applied by server code on each query (or a collection per large tenant); prompts and embedding geometry enforce nothing.",
    },
    {
      prompt:
        "Filtered queries on `doc_type` got slower and slower as the collection grew to 20 million points. What is the most likely missing step?",
      options: [
        "The vectors were not normalised, so the filter has to compute every norm again",
        "The collection uses cosine distance, which is incompatible with payload filters",
        "No payload index exists on doc_type, so filtering checks far too many points",
        "The ANN index is too accurate, so it needs a lower recall setting to stay fast",
      ],
      correctAnswer: 2,
      explanation:
        "Engines need an index on the payload fields you filter on; without it, filtered search degrades sharply as the collection grows.",
    },
    {
      prompt:
        "You are moving from one embedding model to another on a live collection. What is the safest migration?",
      options: [
        "Re-embed points in place, batch by batch, so no extra storage is ever needed",
        "Embed new documents with the new model and leave older vectors untouched",
        "Average old and new vectors per point, so both models can query the collection",
        "Build a new collection with the new model, then switch an alias when it is ready",
      ],
      correctAnswer: 3,
      explanation:
        "A side-by-side collection avoids a half-migrated index of incomparable vectors, and an alias switch makes cut-over (and rollback) instant.",
    },
    {
      prompt:
        "You lower an ANN search parameter to cut latency. What should you check before shipping the change?",
      options: [
        "That the collection's vector dimension still matches the embedding model's output",
        "Recall against exact brute-force search on a sample of real queries",
        "That the average similarity score of the top hit has not changed at all",
        "That the payload indexes were rebuilt to match the new search parameter",
      ],
      correctAnswer: 1,
      explanation:
        "ANN parameters trade speed for recall, so compare the approximate top-k with exact top-k on a sample to see how many true neighbours you lose.",
    },
    {
      prompt:
        "For 100 sample queries you compute the exact top-10 neighbours (1,000 in total). The ANN index's top-10 lists contain 940 of them. What is the ANN recall@10?",
      options: ["0.94", "0.06", "0.904", "9.4"],
      correctAnswer: 0,
      explanation: "Recall@10 = true neighbours found / true neighbours that exist = 940 / 1,000 = 0.94.",
    },
  ],
  [
    {
      prompt:
        "A policy document was replaced last month, but the assistant still quotes the old version. The ingestion job only upserts new chunks. What is missing?",
      options: [
        "A higher similarity threshold so that older chunks score below the cut-off",
        "A reranker that recognises outdated text and moves it to the bottom",
        "Deleting the old document's chunks when it is removed or replaced",
        "A recency boost in the prompt asking the LLM to prefer newer text",
      ],
      correctAnswer: 2,
      explanation:
        "Upserts never remove chunks that no longer exist; deletes and replacements must remove old points, or retired content keeps being retrieved.",
    },
    {
      prompt:
        "A team stores chunk text only inside the vector database and deletes the original files after ingestion. What risk have they taken on?",
      options: [
        "Queries become slower, because payloads are not compressed like original files",
        "The ANN index cannot be built, because it needs the files on disk to link points",
        "Metadata filters stop working, because they read fields from the original files",
        "If the store is lost or the model changes, they cannot re-parse and rebuild cleanly",
      ],
      correctAnswer: 3,
      explanation:
        "The vector store is a derived index, not the source of truth; keep originals elsewhere so you can re-chunk, re-embed or recover.",
    },
    {
      prompt:
        "Someone proposes skipping backups of the vector database because 'it is only an index we can regenerate'. What is the strongest counter-argument?",
      options: [
        "Vector databases cannot be regenerated, because embeddings are non-deterministic",
        "Rebuilding means re-embedding millions of chunks, which costs time and money",
        "Backups are required, because ANN indexes corrupt themselves after each restart",
        "Without backups, every query falls back to exact search until a restore finishes",
      ],
      correctAnswer: 1,
      explanation:
        "Regeneration is possible but slow and expensive at scale (parsing, embedding API calls, index builds), so an outage could last hours or days.",
    },
    {
      prompt:
        "Code: `client.create_collection(\"docs\", vectors_config=VectorParams(size=384, distance=Distance.COSINE))`, then upserting vectors from a 1,536-dimension model. What happens?",
      options: [
        "The upsert is rejected, because the vectors do not match the declared size",
        "The vectors are truncated to their first 384 numbers and stored without error",
        "The collection grows to 1,536 dimensions automatically on the first upsert",
        "The vectors are stored, but every query against them returns a score of zero",
      ],
      correctAnswer: 0,
      explanation:
        "A collection's vector size is fixed when it is created; vectors of a different length fail validation and must go into a new collection.",
    },
    {
      prompt:
        "Each hit from the vector store returns only an id and a score, so the API then fetches every chunk's text from another database. What is the cost of this design?",
      options: [
        "Scores become uncalibrated, because ids are hashed differently in each store",
        "The ANN index cannot apply filters, because filters need the text to be present",
        "Ranking changes, because the second database returns chunks in insertion order",
        "Every query pays an extra round trip and the two stores can drift out of sync",
      ],
      correctAnswer: 3,
      explanation:
        "Storing text and metadata as payload avoids a second lookup per query and keeps the shown text consistent with what was indexed.",
    },
  ],
];

export default quiz;
