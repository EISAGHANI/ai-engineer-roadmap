import type { ReadingList } from "./index";

/** Further reading for area: rag. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "rag-01": [
    {
      kind: "geeksforgeeks",
      label: "What is Text Embedding?",
      url: "https://www.geeksforgeeks.org/nlp/what-is-text-embedding/",
    },
    {
      kind: "docs",
      label: "Vector embeddings",
      url: "https://developers.openai.com/api/docs/guides/embeddings",
    },
    {
      kind: "article",
      label: "Embeddings: What they are and why they matter",
      url: "https://simonwillison.net/2023/Oct/23/embeddings/",
    },
    {
      kind: "paper",
      label: "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks",
      url: "https://arxiv.org/abs/1908.10084",
    },
  ],
  "rag-02": [
    {
      kind: "geeksforgeeks",
      label: "How to Calculate Cosine Similarity in Python?",
      url: "https://www.geeksforgeeks.org/python/how-to-calculate-cosine-similarity-in-python/",
    },
    {
      kind: "docs",
      label: "cosine_similarity",
      url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.pairwise.cosine_similarity.html",
    },
    {
      kind: "article",
      label: "Vector Similarity Explained",
      url: "https://www.pinecone.io/learn/vector-similarity/",
    },
  ],
  "rag-03": [
    {
      kind: "geeksforgeeks",
      label: "Chunking Strategies",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/chunking-strategies/",
    },
    {
      kind: "docs",
      label: "Chunk documents for retrieval",
      url: "https://docs.langchain.com/oss/python/langchain/chunking",
    },
    {
      kind: "article",
      label: "Chunking Strategies for LLM Applications",
      url: "https://www.pinecone.io/learn/chunking-strategies/",
    },
  ],
  "rag-04": [
    {
      kind: "geeksforgeeks",
      label: "What is a Vector Database?",
      url: "https://www.geeksforgeeks.org/data-science/what-is-a-vector-database/",
    },
    { kind: "docs", label: "Qdrant Documentation", url: "https://qdrant.tech/documentation/" },
    {
      kind: "article",
      label: "What is a Vector Database & How Does it Work? Use Cases + Examples",
      url: "https://www.pinecone.io/learn/vector-database/",
    },
  ],
  "rag-05": [
    {
      kind: "geeksforgeeks",
      label: "pgvector",
      url: "https://www.geeksforgeeks.org/data-science/pgvector/",
    },
    {
      kind: "docs",
      label: "pgvector: Open-source vector similarity search for Postgres",
      url: "https://github.com/pgvector/pgvector",
    },
    {
      kind: "article",
      label: "Storing OpenAI embeddings in Postgres with pgvector",
      url: "https://supabase.com/blog/openai-embeddings-postgres-vector",
    },
  ],
  "rag-06": [
    {
      kind: "docs",
      label: "Vector Indexing",
      url: "https://docs.weaviate.io/weaviate/concepts/vector-index",
    },
    {
      kind: "article",
      label: "Hierarchical Navigable Small Worlds (HNSW)",
      url: "https://www.pinecone.io/learn/series/faiss/hnsw/",
    },
    {
      kind: "paper",
      label:
        "Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs",
      url: "https://arxiv.org/abs/1603.09320",
    },
  ],
  "rag-07": [
    {
      kind: "geeksforgeeks",
      label: "Metadata Filtering in LangChain",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/metadata-filtering-in-langchain/",
    },
    {
      kind: "docs",
      label: "Filtering",
      url: "https://qdrant.tech/documentation/search/filtering/",
    },
    {
      kind: "article",
      label: "The Missing WHERE Clause in Vector Search",
      url: "https://www.pinecone.io/learn/vector-search-filtering/",
    },
  ],
  "rag-08": [
    {
      kind: "geeksforgeeks",
      label: "What is BM25 (Best Matching 25) Algorithm",
      url: "https://www.geeksforgeeks.org/nlp/what-is-bm25-best-matching-25-algorithm/",
    },
    { kind: "docs", label: "Keyword search", url: "https://docs.weaviate.io/weaviate/search/bm25" },
    {
      kind: "article",
      label: "Practical BM25 - Part 2: The BM25 Algorithm and its Variables",
      url: "https://www.elastic.co/blog/practical-bm25-part-2-the-bm25-algorithm-and-its-variables",
    },
  ],
  "rag-09": [
    {
      kind: "docs",
      label: "Hybrid search",
      url: "https://docs.weaviate.io/weaviate/search/hybrid",
    },
    {
      kind: "docs",
      label: "Hybrid Queries",
      url: "https://qdrant.tech/documentation/search/hybrid-queries/",
    },
    {
      kind: "article",
      label: "Hybrid Search Explained",
      url: "https://weaviate.io/blog/hybrid-search-explained",
    },
  ],
  "rag-10": [
    {
      kind: "geeksforgeeks",
      label: "Enhanced Document Retrieval with Cohere Rerank",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/enhanced-document-retrieval-with-cohere-rerank/",
    },
    {
      kind: "docs",
      label: "An Overview of Cohere's Rerank Model",
      url: "https://docs.cohere.com/docs/rerank-overview",
    },
    {
      kind: "article",
      label: "Rerankers and Two-Stage Retrieval",
      url: "https://www.pinecone.io/learn/series/rag/rerankers/",
    },
    {
      kind: "paper",
      label: "Passage Re-ranking with BERT",
      url: "https://arxiv.org/abs/1901.04085",
    },
  ],
  "rag-11": [
    {
      kind: "docs",
      label: "MultiQueryRetriever",
      url: "https://reference.langchain.com/python/langchain-classic/retrievers/multi_query/MultiQueryRetriever",
    },
    {
      kind: "article",
      label: "Query Transformations",
      url: "https://www.langchain.com/blog/query-transformations",
    },
    {
      kind: "paper",
      label: "Query Rewriting for Retrieval-Augmented Large Language Models",
      url: "https://arxiv.org/abs/2305.14283",
    },
  ],
  "rag-12": [
    {
      kind: "geeksforgeeks",
      label: "Introduction to Hypothetical Document Embeddings (HyDE)",
      url: "https://www.geeksforgeeks.org/data-science/hypothetical-document-embeddings-hyde-hyde/",
    },
    {
      kind: "docs",
      label: "HyDE Query Transform",
      url: "https://developers.llamaindex.ai/python/examples/query_transformations/hydequerytransformdemo/",
    },
    {
      kind: "article",
      label: "Optimizing Retrieval with HyDE",
      url: "https://haystack.deepset.ai/blog/optimizing-retrieval-with-hyde",
    },
    {
      kind: "paper",
      label: "Precise Zero-Shot Dense Retrieval without Relevance Labels",
      url: "https://arxiv.org/abs/2212.10496",
    },
  ],
  "rag-13": [
    {
      kind: "docs",
      label: "Enhancing RAG with contextual retrieval",
      url: "https://platform.claude.com/cookbook/capabilities-contextual-embeddings-guide",
    },
    {
      kind: "article",
      label: "Contextual retrieval in AI systems",
      url: "https://www.anthropic.com/research/contextual-retrieval",
    },
    {
      kind: "article",
      label: "Introducing Contextual Retrieval",
      url: "https://simonwillison.net/2024/Sep/20/introducing-contextual-retrieval/",
    },
  ],
  "rag-14": [
    {
      kind: "docs",
      label: "ParentDocumentRetriever",
      url: "https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever",
    },
    {
      kind: "docs",
      label: "Perform Parent Document Retrieval with MongoDB and LangChain",
      url: "https://www.mongodb.com/docs/atlas/ai-integrations/langchain/parent-document-retrieval/",
    },
    {
      kind: "article",
      label: "Chunking Strategies to Improve LLM RAG Pipeline Performance",
      url: "https://weaviate.io/blog/chunking-strategies-for-rag",
    },
  ],
  "rag-15": [
    {
      kind: "geeksforgeeks",
      label: "Python | Reading contents of PDF using OCR (Optical Character Recognition)",
      url: "https://www.geeksforgeeks.org/python/python-reading-contents-of-pdf-using-ocr-optical-character-recognition/",
    },
    {
      kind: "docs",
      label: "Docling document",
      url: "https://docling-project.github.io/docling/concepts/docling_document/",
    },
    {
      kind: "article",
      label: "PDF Parsing With LlamaParse: How-To Guide",
      url: "https://www.llamaindex.ai/blog/pdf-parsing-llamaparse",
    },
    { kind: "paper", label: "Docling Technical Report", url: "https://arxiv.org/abs/2408.09869" },
  ],
  "rag-16": [
    {
      kind: "docs",
      label: "Citations",
      url: "https://platform.claude.com/docs/en/build-with-claude/citations",
    },
    { kind: "docs", label: "RAG Citations", url: "https://docs.cohere.com/docs/rag-citations" },
    {
      kind: "article",
      label: "Anthropic's new Citations API",
      url: "https://simonwillison.net/2025/Jan/24/anthropics-new-citations-api/",
    },
    {
      kind: "paper",
      label: "Enabling Large Language Models to Generate Text with Citations",
      url: "https://arxiv.org/abs/2305.14627",
    },
  ],
  "rag-17": [
    {
      kind: "geeksforgeeks",
      label: "Knowledge Graphs for RAG",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/knowledge-graphs-for-rag/",
    },
    { kind: "docs", label: "Welcome - GraphRAG", url: "https://microsoft.github.io/graphrag/" },
    {
      kind: "article",
      label: "GraphRAG: Unlocking LLM discovery on narrative private data",
      url: "https://www.microsoft.com/en-us/research/blog/graphrag-unlocking-llm-discovery-on-narrative-private-data/",
    },
    {
      kind: "paper",
      label: "From Local to Global: A Graph RAG Approach to Query-Focused Summarization",
      url: "https://arxiv.org/abs/2404.16130",
    },
  ],
  "rag-18": [
    {
      kind: "geeksforgeeks",
      label: "Agentic RAG",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-is-agentic-rag/",
    },
    {
      kind: "docs",
      label: "Build a custom RAG agent with LangGraph",
      url: "https://docs.langchain.com/oss/python/langgraph/agentic-rag",
    },
    {
      kind: "article",
      label: "What Is Agentic RAG? From LLM RAG to AI Agents",
      url: "https://weaviate.io/blog/what-is-agentic-rag",
    },
    {
      kind: "paper",
      label: "Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection",
      url: "https://arxiv.org/abs/2310.11511",
    },
  ],
  "rag-19": [
    {
      kind: "geeksforgeeks",
      label: "Offline Evaluation Metrics in Information Retrieval",
      url: "https://www.geeksforgeeks.org/machine-learning/offline-evaluation-metrics-in-information-retrieval/",
    },
    {
      kind: "docs",
      label: "Context Recall",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/",
    },
    {
      kind: "article",
      label: "Precision and recall at K in ranking and recommendations",
      url: "https://www.evidentlyai.com/ranking-metrics/precision-recall-at-k",
    },
  ],
  "rag-20": [
    {
      kind: "geeksforgeeks",
      label: "Normalized Discounted Cumulative Gain - Multilabel Ranking Metrics",
      url: "https://www.geeksforgeeks.org/machine-learning/normalized-discounted-cumulative-gain-multilabel-ranking-metrics-ml/",
    },
    {
      kind: "docs",
      label: "ndcg_score",
      url: "https://scikit-learn.org/stable/modules/generated/sklearn.metrics.ndcg_score.html",
    },
    {
      kind: "article",
      label: "Mean Reciprocal Rank (MRR) explained",
      url: "https://www.evidentlyai.com/ranking-metrics/mean-reciprocal-rank-mrr",
    },
    {
      kind: "article",
      label: "Evaluation Measures in Information Retrieval",
      url: "https://www.pinecone.io/learn/offline-evaluation/",
    },
  ],
};

export default reading;
