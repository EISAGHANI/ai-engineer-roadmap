import type { CustomQuiz } from "../types";

/**
 * HNSW Indexes (rag-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the rag-06 concept card and deep dive, Malkov and Yashunin, 2016 (HNSW, arXiv:1603.09320),
 * pgvector and hnswlib documentation on m, ef_construction and ef_search.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "How are vectors distributed across the layers of an HNSW graph?",
      options: [
        "Vectors are sorted by norm, and the longest vectors are placed in the top layer",
        "Each layer stores a different slice of the dimensions, from coarse to fine",
        "All nodes are in layer 0; each gets a random top layer, so upper layers are sparse",
        "Every node appears in every layer, but upper layers keep only its shortest links",
      ],
      correctAnswer: 2,
      explanation:
        "Each node draws a random maximum layer with exponentially decreasing probability, so upper layers hold few nodes linked over long distances, like motorways.",
    },
    {
      prompt: "What does an HNSW search do after entering the graph at the top layer?",
      options: [
        "Hops greedily toward the query per layer, then explores ef_search candidates in layer 0",
        "Scans every node of the top layer exactly, then picks one cluster in layer 0 to scan",
        "Follows random links in every layer and keeps the k closest nodes it happens to visit",
        "Compares the query with all centroids, then searches the nearest few inverted lists",
      ],
      correctAnswer: 0,
      explanation:
        "Upper layers narrow the region with greedy moves to closer neighbours; the dense bottom layer is explored with a candidate list of size ef_search. Centroids describe IVF, not HNSW.",
    },
    {
      prompt: "Recall is a little too low in production. Which HNSW parameter can you raise without rebuilding the index?",
      options: ["m", "ef_search", "ef_construction", "max_elements"],
      correctAnswer: 1,
      explanation:
        "ef_search is a query-time setting; m and ef_construction shape the graph at build time and require a rebuild to change.",
    },
    {
      prompt: "Why does HNSW search time grow only slowly as a collection grows from 1 million to 100 million vectors?",
      options: [
        "The index compresses vectors more aggressively as more of them are inserted",
        "Search stops after a fixed time budget and returns whatever it has found so far",
        "New vectors are added only to layer 0, so the upper layers never change size",
        "Each layer narrows the region, so the number of hops grows roughly with log N",
      ],
      correctAnswer: 3,
      explanation:
        "The hierarchy acts like a skip list in space: long jumps first, short steps later, giving roughly logarithmic search cost.",
    },
    {
      prompt: "Why must `ef_search` be at least as large as k, the number of results you ask for?",
      options: [
        "Because ef_search sets the number of layers, and each layer yields one result",
        "Because a smaller ef_search makes the search exact, which is too slow for large k",
        "Because the bottom-layer candidate list holds ef_search entries, capping the results",
        "Because k is rounded up to the nearest multiple of ef_search before the search",
      ],
      correctAnswer: 2,
      explanation:
        "The search returns the best k from its ef_search-sized candidate list; if that list is smaller than k, you get fewer results than requested.",
    },
  ],
  [
    {
      prompt: "Which property most clearly separates HNSW from IVF-style indexes such as IVFFlat?",
      options: [
        "HNSW needs a training pass on sample data before any vectors can be inserted",
        "HNSW accepts inserts without training but uses more memory for its graph links",
        "HNSW is exact, while IVF indexes return approximate nearest neighbours",
        "HNSW only supports cosine distance, while IVF supports every distance metric",
      ],
      correctAnswer: 1,
      explanation:
        "IVF clusters vectors and needs representative training data; HNSW builds incrementally with excellent recall but stores vectors plus neighbour links, so it is memory-hungry.",
    },
    {
      prompt: "You are tuning a new HNSW index for a recall target within a latency budget. What is the recommended order?",
      options: [
        "Raise m and ef_construction to the maximum first, then lower them until it is fast",
        "Lower ef_search below k first, then add replicas until recall meets the target",
        "Keep defaults forever, because HNSW recall cannot be measured on real queries",
        "Raise ef_search until recall plateaus or latency hits the budget, then raise m",
      ],
      correctAnswer: 3,
      explanation:
        "ef_search is cheap to change and needs no rebuild; only if it cannot reach the target do you rebuild with a larger m or ef_construction.",
    },
    {
      prompt:
        "A team benchmarks HNSW settings on random Gaussian vectors and ships them for real text embeddings. Why might the measured recall not hold?",
      options: [
        "Real embeddings are clustered, so the graph and recall behave differently on them",
        "Random vectors are always normalised, while text embeddings never are",
        "HNSW parameters only apply to the dimension they were benchmarked at",
        "Random data makes HNSW exact, so any recall measured on it is 1.0",
      ],
      correctAnswer: 0,
      explanation:
        "Recall depends on the data distribution; test on your own embeddings and a sample of real queries against brute-force results.",
    },
    {
      prompt:
        "An index holds 1,000,000 vectors of 768 float32 values. Assume each node stores 32 neighbour ids of 4 bytes in layer 0. Roughly how big are the vectors and the layer-0 links?",
      options: [
        "Vectors ≈ 768 MB, links ≈ 32 MB",
        "Vectors ≈ 3.1 GB, links ≈ 1.3 GB",
        "Vectors ≈ 3.1 GB, links ≈ 128 MB",
        "Vectors ≈ 12.3 GB, links ≈ 128 MB",
      ],
      correctAnswer: 2,
      explanation:
        "Vectors: 1,000,000 × 768 × 4 B ≈ 3.07 GB. Links: 1,000,000 × 32 × 4 B = 128 MB. The vectors dominate, which is why halfvec or quantisation help most.",
    },
    {
      prompt:
        "An IVF index was trained on English prose. Six months later most new documents are source code, and recall has dropped. Why would HNSW suffer less here?",
      options: [
        "HNSW stores code in a separate layer, so it never mixes it with the prose",
        "HNSW links each new vector to its neighbours, with no centroids to go stale",
        "HNSW re-embeds all vectors nightly, so it always matches the current corpus",
        "HNSW rejects vectors that differ too much from the training distribution",
      ],
      correctAnswer: 1,
      explanation:
        "IVF's clusters come from training data and stop fitting when the data drifts; HNSW inserts each vector into the graph directly, with no training step.",
    },
  ],
  [
    {
      prompt:
        "Latency is fine in staging but very high in production, where the HNSW index is larger than available RAM. What is happening?",
      options: [
        "Production queries use more dimensions, so each distance takes longer",
        "The index switches to exact search when it detects memory pressure",
        "Each node's links are recomputed on the fly when they are not cached",
        "Graph hops become random disk reads once the index no longer fits in RAM",
      ],
      correctAnswer: 3,
      explanation:
        "HNSW traversal jumps between nodes unpredictably; from memory that is fast, but from disk each hop can cost a random read.",
    },
    {
      prompt:
        "A collection with heavy daily churn (many deletes and re-inserts) slowly loses recall over months. What is the usual remedy?",
      options: [
        "Periodically rebuild the index, since deleted nodes degrade the graph",
        "Lower ef_search, since deleted nodes make the candidate list too long",
        "Switch to cosine distance, since L2 graphs cannot handle deletions",
        "Increase k, since deleted nodes only hide results at the top of the list",
      ],
      correctAnswer: 0,
      explanation:
        "Most implementations mark nodes as deleted rather than repairing links, so the graph's navigability decays; scheduled rebuilds restore it.",
    },
    {
      prompt:
        "A query asks for 10 results with a filter that matches 0.5% of vectors, using ef_search = 40. It often returns only 0-2 rows. What is the cause?",
      options: [
        "HNSW cannot evaluate filters, so it returns random rows that pass by chance",
        "The filter is applied before the graph is built, so most nodes have no links",
        "Few of the 40 candidates pass so selective a filter, leaving almost no results",
        "The ef_search value of 40 is too high, so the search times out before finishing",
      ],
      correctAnswer: 2,
      explanation:
        "If filtering happens on the candidate list, about 0.5% of 40 survive; raise ef_search, use filter-aware or iterative search, or partition the data.",
    },
    {
      prompt:
        "At ef_search = 100, recall@10 is 0.98. Raising it to 1,000 gives 0.99 but triples p95 latency. What does this tell you?",
      options: [
        "The index is corrupted, because recall should reach 1.0 at that setting",
        "Recall has hit diminishing returns; a value near the knee is the better choice",
        "The graph has too many layers, so extra breadth only adds wasted hops",
        "ef_search above 100 switches the index to brute force, which explains it",
      ],
      correctAnswer: 1,
      explanation:
        "ef_search trades latency for recall with diminishing returns; pick the smallest value that meets your recall target within the latency budget.",
    },
    {
      prompt:
        "After a re-ingestion, a rebuilt HNSW index has noticeably worse recall than the old one, though the data is the same. What is the most likely oversight?",
      options: [
        "The rebuild used default m and ef_construction instead of the tuned values",
        "The new index was built on more vectors, which always lowers HNSW recall",
        "The vectors were inserted in a different order, which HNSW cannot handle",
        "The rebuild normalised the vectors, which removes information from the graph",
      ],
      correctAnswer: 0,
      explanation:
        "Build parameters live in the index definition; record the tuned values with your migrations so every rebuild uses them.",
    },
  ],
];

export default quiz;
