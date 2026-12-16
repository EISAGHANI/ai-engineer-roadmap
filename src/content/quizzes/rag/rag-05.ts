import type { CustomQuiz } from "../types";

/**
 * pgvector (rag-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-05 concept card and deep dive, the pgvector README (operators, HNSW, iterative scans),
 * and PostgreSQL documentation (EXPLAIN, maintenance_work_mem).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "An HNSW index was created with `vector_cosine_ops`. Which ORDER BY expression lets a nearest-neighbour query use it?",
      options: [
        "ORDER BY embedding <-> $1, the L2 distance operator",
        "ORDER BY embedding <=> $1, the cosine distance operator",
        "ORDER BY embedding <#> $1, the inner product operator",
        "ORDER BY 1 - (embedding <=> $1) DESC, the similarity",
      ],
      correctAnswer: 1,
      explanation:
        "Each operator class pairs with one operator: vector_cosine_ops with <=>, vector_l2_ops with <->, vector_ip_ops with <#>. Sorting by a derived expression also bypasses the index.",
    },
    {
      prompt: "Why does pgvector's `<#>` operator return the negative inner product rather than the inner product?",
      options: [
        "Postgres index scans order ascending, so negating puts the largest products first",
        "Inner products of normalised vectors are always negative in pgvector's internal encoding",
        "The sign flip converts the inner product into a proper cosine distance in [0, 2]",
        "Negative values compress better on disk, which halves the size of the HNSW index",
      ],
      correctAnswer: 0,
      explanation:
        "Index-backed ORDER BY works on ascending order, so pgvector negates the inner product: the smallest value is then the most similar vector.",
    },
    {
      prompt:
        "What is the main engineering benefit of keeping embeddings in Postgres with pgvector instead of a separate vector store?",
      options: [
        "pgvector computes exact distances on every query, so recall is always 100%",
        "Postgres automatically re-embeds rows when the embedding model is upgraded",
        "Vectors sit next to app data, so joins, filters, transactions and backups just work",
        "pgvector shards vectors across nodes by default, so it scales without any tuning",
      ],
      correctAnswer: 2,
      explanation:
        "One database means one backup, one access-control model and SQL joins or filters in the same query, with no second system to keep in sync.",
    },
    {
      prompt:
        "The `chunks` table has `document_id bigint REFERENCES documents(id) ON DELETE CASCADE`. What happens when a document row is deleted?",
      options: [
        "Its chunks remain searchable until the HNSW index is rebuilt overnight",
        "The delete fails until every chunk is removed by a separate nightly cleanup job",
        "Its chunks are marked inactive but still returned by similarity queries",
        "Its chunks are deleted in the same transaction, so search stops seeing them",
      ],
      correctAnswer: 3,
      explanation:
        "The foreign-key cascade removes dependent chunk rows atomically with the document, so the index never serves retired content.",
    },
    {
      prompt:
        "Which query can use an HNSW index on `embedding vector_cosine_ops` to find nearest neighbours?",
      options: [
        "SELECT id FROM chunks ORDER BY embedding <=> $1 LIMIT 5",
        "SELECT id FROM chunks WHERE embedding <=> $1 < 0.3 ORDER BY id",
        "SELECT id FROM chunks ORDER BY created_at DESC, embedding <=> $1",
        "SELECT id, MIN(embedding <=> $1) FROM chunks GROUP BY id LIMIT 5",
      ],
      correctAnswer: 0,
      explanation:
        "pgvector's ANN indexes serve the shape ORDER BY embedding <op> value LIMIT k; distance in WHERE, secondary sort keys or aggregates force a full scan.",
    },
  ],
  [
    {
      prompt: "Which situation is the strongest signal to move from pgvector to a dedicated vector engine?",
      options: [
        "Your search needs joins with the users, teams and permissions tables",
        "You store around 3 million vectors on a single Postgres server",
        "You want vector updates and document writes in one transaction",
        "You need hundreds of millions of vectors with built-in sharding",
      ],
      correctAnswer: 3,
      explanation:
        "pgvector shines up to millions of vectors next to app data; very large scale, sharding needs or search load starving OLTP favour a dedicated engine.",
    },
    {
      prompt:
        "You store 2,000,000 vectors of 1,536 dimensions. Raw vector storage is 4 bytes per value with `vector` and 2 bytes with `halfvec`. How much do you save with halfvec?",
      options: ["About 3.1 GB", "About 12.3 GB", "About 6.1 GB", "About 1.5 GB"],
      correctAnswer: 2,
      explanation:
        "vector: 2,000,000 × 1,536 × 4 B ≈ 12.3 GB; halfvec: × 2 B ≈ 6.1 GB; the saving is about 6.1 GB, before index overhead.",
    },
    {
      prompt:
        "You need to load 5 million existing chunks into a new pgvector table with an HNSW index. What is the faster order of operations?",
      options: [
        "Create the HNSW index first so every row is placed in the graph as it arrives",
        "Bulk-load all rows first, then build the HNSW index on the full table",
        "Load rows in random order, since HNSW builds best from shuffled input",
        "Create an IVFFlat index first, then convert it to HNSW after loading",
      ],
      correctAnswer: 1,
      explanation:
        "Building the index once on a full table is faster than inserting each row into an already-indexed table, which updates the graph row by row.",
    },
    {
      prompt:
        "An ingestion worker opens a transaction, inserts a document, calls an external embedding API for each chunk, and then commits. Why is this a problem?",
      options: [
        "Slow network calls keep the transaction and its connection open for a long time",
        "Postgres rejects vector values that were computed while a transaction was open",
        "The HNSW index ignores rows inserted inside explicit multi-statement transactions",
        "Embedding APIs refuse requests that come from inside a database transaction",
      ],
      correctAnswer: 0,
      explanation:
        "Long transactions hold locks and pooled connections while waiting on the network; compute embeddings first, then write in a short transaction.",
    },
    {
      prompt:
        "The API should return 'higher is better' similarity, while SQL sorts by `embedding <=> $1`. Which SELECT expression gives cosine similarity?",
      options: [
        "embedding <#> $1 AS similarity",
        "embedding <-> $1 AS similarity",
        "1 - (embedding <=> $1) AS similarity",
        "-(embedding <=> $1) AS similarity",
      ],
      correctAnswer: 2,
      explanation:
        "<=> is cosine distance, defined as 1 − cosine similarity, so 1 − distance converts it back; sort by the raw distance so the index is still used.",
    },
  ],
  [
    {
      prompt:
        "A query filters `WHERE tenant_id = 42 ... ORDER BY embedding <=> $1 LIMIT 10` and returns only 2 rows, though tenant 42 has thousands of chunks. What is going on?",
      options: [
        "The tenant's chunks were embedded with another model, so they have no distance",
        "LIMIT is applied before ORDER BY when an HNSW index is present on the table",
        "The HNSW scan collects ef_search candidates first, and the filter discards most",
        "Postgres caps vector queries at the number of rows that fit in one data page",
      ],
      correctAnswer: 2,
      explanation:
        "The index walk returns a fixed candidate set that is then filtered; for a selective filter, raise hnsw.ef_search, enable iterative index scans or use partial indexes.",
    },
    {
      prompt:
        "Search on a 4-million-row table takes seconds. `EXPLAIN ANALYZE` shows a Seq Scan and no HNSW index. What should you check first?",
      options: [
        "Whether the vectors were normalised, since HNSW skips unnormalised rows",
        "Whether the operator and query shape match the index's operator class",
        "Whether shared_buffers is larger than the table, or Postgres skips indexes",
        "Whether the table has a primary key, which HNSW needs to store neighbours",
      ],
      correctAnswer: 1,
      explanation:
        "A mismatched operator (for example <-> against vector_cosine_ops) or a query not shaped as ORDER BY … LIMIT makes the planner fall back to scanning every row.",
    },
    {
      prompt: "Building an HNSW index on 10 million rows is extremely slow, and logs show the build spilling to disk. Which setting helps most?",
      options: [
        "Lower hnsw.ef_search, so each insert visits fewer neighbours in the graph",
        "Raise work_mem for the session, so sort operations stay in memory",
        "Set m = 2, so each node keeps the minimum possible number of links",
        "Raise maintenance_work_mem, so the graph can be built in memory",
      ],
      correctAnswer: 3,
      explanation:
        "Index builds use maintenance_work_mem; when the graph does not fit, the build spills and slows sharply. ef_search affects queries, not builds.",
    },
    {
      prompt:
        "Query latency is fine at night but spikes under daytime load, and the HNSW index is now larger than the server's available memory. What is the likely cause?",
      options: [
        "Graph traversal reads pages from disk once the index no longer fits in RAM",
        "Postgres disables HNSW during peak hours to protect transactional workloads",
        "Daytime queries are longer, so each embedding has more dimensions to compare",
        "The index switches to exact search automatically when traffic grows",
      ],
      correctAnswer: 0,
      explanation:
        "HNSW does random hops through the graph; when it no longer fits in shared_buffers and the OS cache, each hop may hit disk. Add memory or use halfvec.",
    },
    {
      prompt:
        "What does `CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops) WHERE tenant_id = 42;` achieve?",
      options: [
        "It forces every query to filter on tenant 42 unless a different index is named",
        "It stores tenant 42's vectors twice, once in the table and once in the graph",
        "It builds one shared graph but sorts tenant 42's vectors to the front of it",
        "It builds a graph of tenant 42's rows only, so its filtered queries stay full",
      ],
      correctAnswer: 3,
      explanation:
        "A partial index contains only rows matching its WHERE clause, so a query filtered to that tenant searches a graph of its own chunks instead of discarding others.",
    },
  ],
];

export default quiz;
