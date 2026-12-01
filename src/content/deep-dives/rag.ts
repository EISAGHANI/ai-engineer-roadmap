import type { DeepDive } from "./types";

/** RAG area: compact deep dives shown on each concept page. */
const deepDives: Record<string, DeepDive> = {
  "rag-01": {
    minutes: 5,
    intro:
      "An embedding is a fixed-length list of numbers that an embedding model produces for a piece of text. The model is trained so that texts with similar meaning get vectors that point in similar directions, even when they share no words. That single property powers semantic search, retrieval-augmented generation, deduplication, clustering and recommendation. As an AI engineer you will pick an embedding model, decide what text to feed it, store millions of vectors and live with that choice for a long time, because every vector in your index is tied to the exact model that made it. This page shows how embeddings are produced, how to use them well and where they quietly fail.",
    sections: [
      {
        id: "how-it-works",
        heading: "From text to a point in space",
        blocks: [
          {
            type: "p",
            text: "An embedding model is a neural network, usually a transformer encoder, that reads tokens and outputs one vector per input. Internally it produces a vector per token; a pooling step (mean pooling or a special token) squeezes those into one vector for the whole text. The output length is fixed by the model: a small open model may give 384 numbers, large hosted models give 1,536 or 3,072. Each number on its own means nothing you can name; only the position of the whole vector relative to other vectors matters.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Text", sub: "\"How do I care for a puppy?\"" },
                { label: "Tokenizer", sub: "words to token ids" },
                { label: "Encoder model", sub: "one vector per token", highlight: true },
                { label: "Pooling", sub: "average into one vector" },
                { label: "Embedding", sub: "e.g. 384 floats, normalised" },
              ],
              edges: ["split", "encode", "pool", "normalise"],
            },
            caption:
              "Every text, whether a five-word query or a 500-token chunk, comes out as a vector of the same length. That is what makes any two texts comparable.",
          },
          {
            type: "p",
            text: "Training is what gives the space its shape. Modern embedding models are trained contrastively on huge sets of related pairs (a question and its answer, a title and its article): the loss pulls matching pairs together and pushes unrelated texts apart. So \"near\" in the space means \"the kind of texts that were paired in training\", which is usually, but not always, what your users mean by similar.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example with a hosted model",
        blocks: [
          {
            type: "p",
            text: "The concept card used an open sentence-transformers model. Here is the same idea with a hosted API, batching inputs and keeping the vectors next to their ids. Batching matters: one request with many texts is far cheaper in latency than many requests with one text each.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Embed a batch of chunks with the OpenAI SDK",
            source: `from openai import OpenAI
import numpy as np

client = OpenAI()  # reads OPENAI_API_KEY

chunks = {
    "c1": "Puppies need four small meals a day until about three months old.",
    "c2": "Our refund policy allows returns within 30 days of delivery.",
    "c3": "Young dogs should not go on long runs while their joints develop.",
}

resp = client.embeddings.create(
    model="text-embedding-3-small",
    input=list(chunks.values()),
)
vectors = np.array([d.embedding for d in resp.data])   # shape (3, 1536)
ids = list(chunks)

query = client.embeddings.create(
    model="text-embedding-3-small", input=["feeding a puppy"]
).data[0].embedding

scores = vectors @ np.array(query)   # these vectors come back unit-length
for i in np.argsort(-scores):
    print(ids[i], round(float(scores[i]), 3))   # c1 first, c2 last`,
          },
          {
            type: "p",
            text: "Notice that the query and the documents go through the same model. Some open models also expect a prefix such as `query: ` or `passage: ` (the E5 family, for example) or a separate query instruction; leaving it out silently lowers quality, so read the model card.",
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing and configuring a model",
        blocks: [
          {
            type: "table",
            caption: "The knobs that actually matter when you pick a model",
            headers: ["Choice", "What it affects", "How to decide"],
            rows: [
              ["Dimensions", "Storage, RAM and search speed", "Smaller is cheaper; some APIs let you shorten vectors with a `dimensions` parameter."],
              ["Max input length", "How long a chunk can be before it is truncated", "Keep chunks well under the limit; truncation is usually silent."],
              ["Language coverage", "Quality for non-English text", "Use a multilingual model if your users or documents mix languages."],
              ["Domain", "Legal, medical, code, product catalogues", "Test on your own queries; general models may blur domain jargon."],
              ["Hosting", "Latency, cost, data privacy", "Hosted API for speed of setup; local model when data must stay in-house."],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Build a tiny eval before you pick",
            text: "Write 30 or more real questions, mark which chunks answer them, and compute Recall@k for two or three candidate models. An afternoon of this beats any leaderboard, because it measures your documents and your users' wording.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Where embeddings quietly fail",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Mixing models in one index.** Vectors from two models live in unrelated spaces; similarity between them is noise. Version the model name with every vector.",
              "**Trusting them with exact tokens.** Order numbers, error codes and rare surnames are often blurred together. Add keyword search.",
              "**Expecting negation or logic.** \"Hotels that allow dogs\" and \"hotels that do not allow dogs\" usually land very close together.",
              "**Embedding whole documents.** A 40-page PDF squeezed into one vector becomes an average of everything and matches nothing well.",
            ],
          },
          {
            type: "p",
            text: "Plan for re-embedding from day one. Keep the original text of every chunk, store the model name and version with each vector, and make your indexing job idempotent so you can rebuild a whole collection in the background and switch over when it is ready.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Embeddings in real AI products",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**RAG chatbots** embed every chunk once at ingestion and each user question at query time.",
              "**Support tools** embed incoming tickets to find similar solved tickets and suggest answers.",
              "**Deduplication** flags near-identical documents or FAQ entries by very high similarity.",
              "**Routing and classification** compare a message to a few labelled example vectors to choose a handler.",
              "**Memory for agents** stores past facts as vectors and recalls the relevant ones in later sessions.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "An embedding is a fixed-length vector whose position encodes meaning learned from paired training data.",
      "Always embed queries and documents with the same model, including any required prefixes.",
      "Choose a model by testing on your own questions, not by leaderboard rank alone.",
      "Embeddings blur exact identifiers and negation; pair them with keyword search.",
      "Store the model version and original text so you can re-embed everything later.",
    ],
  },

  "rag-02": {
    minutes: 4,
    intro:
      "Cosine similarity is the score that answers \"how much do these two vectors point the same way?\". It is the default comparison for text embeddings, it sits inside every vector database query you will write, and it is often the number you are tempted to show users or to threshold on. Understanding what it measures, how it relates to dot product and Euclidean distance, and why its absolute values are slippery will save you from subtle ranking bugs and from thresholds that work in a demo and fail in production.",
    sections: [
      {
        id: "the-math",
        heading: "What the formula really measures",
        blocks: [
          {
            type: "p",
            text: "Cosine similarity is `a·b / (|a| |b|)`: the dot product of two vectors divided by the product of their lengths. Dividing by the lengths removes magnitude, so only the angle between the vectors is left. A score of 1 means the same direction, 0 means perpendicular, and -1 means opposite. With text embeddings you rarely see negative values in practice, and most scores between unrelated texts still sit above zero.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Cosine similarity",
                items: [
                  "Compares direction only",
                  "Range -1 to 1; higher is more similar",
                  "Ignores vector length",
                  "Default for most text embedding models",
                ],
                highlight: true,
              },
              right: {
                title: "Euclidean (L2) distance",
                items: [
                  "Compares absolute position",
                  "Range 0 to infinity; lower is more similar",
                  "Sensitive to vector length",
                  "Same ranking as cosine once vectors are unit length",
                ],
              },
              note: "For normalised vectors: L2 distance squared = 2 - 2 x cosine, so both rank results identically.",
            },
            caption:
              "Two ways to compare vectors. Once every vector has length 1, cosine, dot product and L2 distance all give the same nearest neighbours.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: normalise once, then use the dot product",
        blocks: [
          {
            type: "p",
            text: "Computing norms for every comparison is wasted work. The standard trick is to normalise each vector to unit length when you store it. After that, cosine similarity is just the dot product, which hardware and vector indexes compute very fast, and a whole query against a matrix is one matrix multiplication.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Normalise at indexing time; score a query against all rows at once",
            source: `import numpy as np

def normalise(m: np.ndarray) -> np.ndarray:
    norms = np.linalg.norm(m, axis=-1, keepdims=True)
    return m / np.clip(norms, 1e-12, None)    # avoid division by zero

docs = normalise(np.array([
    [0.9, 0.1, 0.0],    # horses
    [2.0, 0.3, 0.1],    # horses, longer vector
    [0.0, 0.2, 0.9],    # taxes
]))
query = normalise(np.array([1.0, 0.2, 0.0]))

scores = docs @ query                  # cosine similarity for every doc
top = np.argsort(-scores)[:2]
print(top, scores[top].round(3))       # both horse docs, nearly tied

cos_distance = 1 - scores              # what pgvector's <=> returns`,
          },
          {
            type: "p",
            text: "Watch the naming in your tools. pgvector's `<=>` returns cosine **distance** (smaller is closer). Qdrant with `Distance.COSINE` returns a **similarity** score (larger is closer). Mixing the two up flips your ranking or your threshold.",
          },
        ],
      },
      {
        id: "thresholds",
        heading: "Why raw scores are slippery",
        blocks: [
          {
            type: "p",
            text: "Every embedding model has its own score distribution. One model may give unrelated pairs around 0.1 and good matches around 0.5; another compresses everything into 0.7 to 0.9. Scores also shift with text length and topic density. So \"0.8 means relevant\" is not a property of cosine similarity; it is a property of one model on one dataset.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Rank by similarity and take the top k; that is robust across models.",
              "If you need a cut-off (for example to say \"I found nothing\"), pick it from a labelled sample and re-check it when the model changes.",
              "Prefer a reranker's score for relevance decisions; it is trained to judge a query and a passage together.",
              "Log the scores of real queries so you can see the distribution before choosing thresholds.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Using inner product on vectors that are not normalised and expecting cosine behaviour: longer vectors win unfairly.",
              "Creating an index with one metric (say L2) and querying with another operator: the index may not be used at all.",
              "Showing raw scores to users as percentages of relevance. They are not probabilities.",
              "Comparing scores across collections built with different models.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you meet it in real systems",
        blocks: [
          {
            type: "p",
            text: "Every semantic search box, every \"similar articles\" widget and every first-stage RAG retriever ranks by cosine similarity or its normalised twin, the dot product. You will also use it offline: to detect near-duplicate chunks before indexing, to cluster user questions for analytics, and to measure how far a rewritten query drifted from the original.",
          },
        ],
      },
    ],
    takeaways: [
      "Cosine similarity compares direction and ignores length; 1 is the same direction.",
      "Normalise vectors once and the dot product equals cosine similarity.",
      "Know whether your tool returns a similarity or a distance.",
      "Score values are model-specific; rank by them, and calibrate any threshold on labelled data.",
    ],
  },

  "rag-03": {
    minutes: 5,
    intro:
      "Chunking decides what a single retrievable unit of your knowledge looks like. Before anything is embedded, every document is cut into pieces, and those pieces are what search returns and what the LLM finally reads. Get it wrong and nothing downstream can fix it: a great embedding model cannot match a chunk that was cut in half, and a great reranker cannot rescue an answer that lives across two chunks. This page covers the main splitting strategies, how size and overlap trade off, and how to enrich chunks so they stay meaningful on their own.",
    sections: [
      {
        id: "strategies",
        heading: "The main strategies",
        blocks: [
          {
            type: "table",
            caption: "From simplest to most structure-aware",
            headers: ["Strategy", "How it splits", "Good for", "Watch out for"],
            rows: [
              ["Fixed size", "Every N tokens, with overlap", "Uniform plain text, quick baselines", "Cuts sentences, tables and lists in half"],
              ["Recursive", "Tries headings, then paragraphs, then sentences until pieces fit", "Most prose: docs, articles, policies", "Still blind to tables and code"],
              ["Structure-aware", "Along document structure: headings, sections, Markdown or HTML elements", "Manuals, wikis, contracts, parsed PDFs", "Very uneven chunk sizes; merge tiny sections"],
              ["Semantic", "Starts a new chunk where embedding similarity between sentences drops", "Long unstructured text such as transcripts", "Slower, harder to predict and debug"],
              ["Domain-specific", "By function or class for code, by row group for tables, by Q&A pair for FAQs", "Code, spreadsheets, FAQs", "Needs custom logic per format"],
            ],
          },
          {
            type: "p",
            text: "In practice most teams start with recursive splitting on Markdown produced by a good parser, then add special handling for the formats that break it, usually tables and code.",
          },
        ],
      },
      {
        id: "size-overlap",
        heading: "Size and overlap: the core trade-off",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Small chunks",
                items: [
                  "Precise embeddings: one idea per vector",
                  "More chunks fit into the prompt",
                  "Lose surrounding context and definitions",
                  "Answers spread across several chunks",
                ],
              },
              right: {
                title: "Large chunks",
                items: [
                  "Keep context, tables and arguments together",
                  "Embedding becomes an average of many topics",
                  "Fewer fit in the prompt; more irrelevant text",
                  "Higher token cost per answer",
                ],
              },
              note: "Parent-child chunking lets you search small and answer big.",
            },
            caption:
              "Chunk size trades retrieval precision against context. There is no universal winner, which is why you measure a few sizes on your own questions.",
          },
          {
            type: "p",
            text: "Overlap repeats the end of one chunk at the start of the next so that an idea straddling the border appears whole in at least one chunk. A modest overlap helps; a large one mostly duplicates content, inflates the index and makes near-identical chunks crowd the top results.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: heading-aware chunks with metadata",
        blocks: [
          {
            type: "p",
            text: "A chunk such as \"It must be submitted within 14 days.\" is useless alone. The fix is to split along headings and carry the heading path with every chunk, both in the text you embed and as metadata.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Split Markdown by headings, then size-limit each section",
            source: `from langchain_text_splitters import (
    MarkdownHeaderTextSplitter, RecursiveCharacterTextSplitter)

md = open("travel_policy.md").read()

by_heading = MarkdownHeaderTextSplitter(
    headers_to_split_on=[("#", "h1"), ("##", "h2"), ("###", "h3")]
).split_text(md)

sizer = RecursiveCharacterTextSplitter(chunk_size=1200, chunk_overlap=150)
chunks = sizer.split_documents(by_heading)

records = []
for i, c in enumerate(chunks):
    path = " > ".join(c.metadata[h] for h in ("h1", "h2", "h3") if h in c.metadata)
    records.append({
        "id": f"travel_policy#{i}",
        "embed_text": f"{path}\\n\\n{c.page_content}",  # heading helps matching
        "text": c.page_content,                        # shown to the LLM and user
        "meta": {"doc": "travel_policy.md", "section": path},
    })

print(records[3]["embed_text"][:120])
# Travel Policy > Expenses > Deadlines
#
# Receipts must be submitted within 14 days ...`,
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common chunking mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Chunking raw PDF text with broken reading order, then blaming the embedding model.",
              "Splitting tables row by row so the column headers end up in a different chunk.",
              "Measuring chunk size in characters for a model whose limit is in tokens, then hitting silent truncation.",
              "Generating chunk ids from list position only, so every re-ingest invalidates your eval labels.",
              "Never looking at the chunks. Print twenty random ones and read them before tuning anything else.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Tune with a metric, not a hunch",
            text: "Rebuild the index for two or three chunk sizes and compare Recall@k on the same golden question set. Keep everything else fixed so the difference you see comes from chunking.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How it shows up in real products",
        blocks: [
          {
            type: "p",
            text: "Document assistants usually chunk by section so citations can say \"Handbook, section 4.2, page 17\". Code assistants split by function or class so a retrieved chunk compiles in the reader's head. Support bots often treat each FAQ entry or help article section as one chunk, because that is already the unit of an answer. Mature pipelines store chunks with a content hash so that only changed sections get re-embedded when a document is updated.",
          },
        ],
      },
    ],
    takeaways: [
      "Chunking defines what retrieval can return; mistakes here cap quality everywhere downstream.",
      "Recursive or structure-aware splitting beats blind fixed-size cuts for most documents.",
      "Carry the heading path and document title with every chunk.",
      "Keep overlap modest and give chunks stable ids.",
      "Pick the size by comparing Recall@k on your own questions.",
    ],
  },

  "rag-04": {
    minutes: 5,
    intro:
      "A vector database stores embeddings together with their ids, text and metadata, and answers one question very fast: which stored vectors are nearest to this query vector? Comparing a query with every vector works for thousands of items but not for tens of millions, so these systems build approximate indexes and add the features production needs: filtering, updates, replication, multi-tenancy and often hybrid keyword search. As an AI engineer you will choose one, design its schema and keep it in sync with your source data, which is more of the job than the nearest-neighbour maths.",
    sections: [
      {
        id: "how-it-works",
        heading: "What happens inside a query",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Query vector", sub: "embedded user question" },
                { label: "Filter", sub: "tenant, date, document type" },
                { label: "ANN index", sub: "HNSW or IVF: visit a few candidates", highlight: true },
                { label: "Score and sort", sub: "cosine / dot / L2" },
                { label: "Top k + payload", sub: "ids, text, metadata" },
              ],
              edges: ["restrict", "search", "rank", "return"],
            },
            caption:
              "A vector query is a filtered approximate nearest-neighbour search. The payload (text and metadata) comes back with each hit so you can build a prompt and show sources.",
          },
          {
            type: "p",
            text: "The key word is approximate. An ANN index looks at only a small part of the collection, so it is fast, but it can miss a true neighbour. Every engine exposes parameters that trade speed for recall, and you should measure recall against an exact search on a sample whenever you change them.",
          },
        ],
      },
      {
        id: "data-model",
        heading: "Designing the collection",
        blocks: [
          {
            type: "p",
            text: "Treat a collection like a table you will query for years. Each point needs a stable id you can derive from the source (document id plus chunk number or content hash), the vector, the text you will show, and the metadata you will filter on. Index the payload fields you filter on, or filtered queries slow down sharply as the collection grows.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A Qdrant collection with payload indexes and an idempotent upsert",
            source: `import uuid
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, PointStruct, VectorParams

client = QdrantClient(url="http://localhost:6333")

client.create_collection(
    "kb_chunks",
    vectors_config=VectorParams(size=1536, distance=Distance.COSINE),
)
client.create_payload_index("kb_chunks", field_name="tenant_id", field_schema="keyword")
client.create_payload_index("kb_chunks", field_name="doc_type", field_schema="keyword")

def point_id(doc_id: str, chunk_no: int) -> str:
    # Same chunk -> same id, so re-ingesting overwrites instead of duplicating
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"{doc_id}#{chunk_no}"))

client.upsert("kb_chunks", points=[
    PointStruct(
        id=point_id("handbook-v3", 12),
        vector=embed(chunk_text),
        payload={"tenant_id": "acme", "doc_type": "policy",
                 "doc_id": "handbook-v3", "page": 17,
                 "text": chunk_text, "embed_model": "text-embedding-3-small"},
    ),
])`,
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing an engine",
        blocks: [
          {
            type: "table",
            caption: "Questions that decide the choice more than benchmarks do",
            headers: ["Question", "Leans towards"],
            rows: [
              ["Do you already run Postgres and have up to a few million vectors?", "pgvector: one system, SQL joins, existing backups"],
              ["Do you need heavy filtering, multi-tenancy and very large scale?", "A dedicated engine such as Qdrant, Weaviate or Milvus"],
              ["Do you want zero operations and accept a managed service?", "A hosted offering such as Pinecone or a cloud version of the above"],
              ["Is it a prototype or a notebook?", "Chroma or an in-memory mode"],
              ["Do you need strong keyword search too?", "An engine with built-in hybrid search, or Elasticsearch/OpenSearch alongside"],
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Operational pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Treating the vector store as the source of truth. Keep originals elsewhere so you can rebuild.",
              "Forgetting deletes: when a document is removed or replaced, its old chunks must go too, or users get answers from retired policies.",
              "Storing only vectors and ids, then needing a second lookup for every hit to show text.",
              "Changing the embedding model in place instead of building a new collection and switching an alias.",
              "Skipping backups because \"it is only an index\"; re-embedding millions of chunks costs time and money.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "A typical RAG backend has an ingestion worker that parses, chunks, embeds and upserts, and a query API that embeds the question, runs a filtered search and passes the hits to the LLM. Multi-tenant SaaS products add a tenant field to every point (or a collection per large tenant) and enforce it in code on every query. Recommendation and \"related items\" features reuse the same store with item vectors instead of chunk vectors.",
          },
        ],
      },
    ],
    takeaways: [
      "A vector database is a filtered approximate nearest-neighbour search plus payload storage.",
      "Design stable, derivable point ids so re-ingestion is idempotent.",
      "Index the metadata fields you filter on.",
      "Choose by scale, filtering, operations and existing stack; pgvector covers many apps.",
      "Keep originals elsewhere and plan for deletes and model changes.",
    ],
  },

  "rag-05": {
    minutes: 5,
    intro:
      "pgvector turns PostgreSQL into a capable vector store. It adds a `vector` column type, distance operators and approximate indexes, so embeddings live in the same rows as your users, documents and permissions. For many AI products that means no extra database to deploy, secure, back up and keep in sync, and the ability to combine similarity search with ordinary SQL filters and joins in one query. This page covers the schema, the operators, indexing, filtered queries and the tuning knobs you will actually touch.",
    sections: [
      {
        id: "building-blocks",
        heading: "The building blocks",
        blocks: [
          {
            type: "table",
            caption: "Distance operators and the index operator class that matches each",
            headers: ["Operator", "Meaning", "Index ops class", "Use when"],
            rows: [
              ["`<=>`", "Cosine distance (1 - cosine similarity)", "`vector_cosine_ops`", "Most text embeddings"],
              ["`<#>`", "Negative inner product", "`vector_ip_ops`", "Vectors already normalised; slightly faster"],
              ["`<->`", "Euclidean (L2) distance", "`vector_l2_ops`", "Models trained for L2, image features"],
            ],
          },
          {
            type: "p",
            text: "The operator in `ORDER BY` must match the operator class of the index, and the query must be shaped as `ORDER BY embedding <op> $1 LIMIT k`. If either is off, Postgres falls back to an exact scan: still correct, but slow on large tables. Indexes on the plain `vector` type have a dimension limit; the `halfvec` type stores half-precision floats, halves the memory and allows larger vectors.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: tenant-scoped search with a join",
        blocks: [
          {
            type: "code",
            lang: "sql",
            caption: "Schema, index and a filtered search that also returns document titles",
            source: `CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE documents (
  id         bigserial PRIMARY KEY,
  tenant_id  int  NOT NULL,
  title      text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE chunks (
  id          bigserial PRIMARY KEY,
  document_id bigint NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  tenant_id   int    NOT NULL,
  page        int,
  content     text   NOT NULL,
  embedding   vector(1536) NOT NULL
);

CREATE INDEX chunks_embedding_hnsw ON chunks
  USING hnsw (embedding vector_cosine_ops);
CREATE INDEX chunks_tenant ON chunks (tenant_id);

-- Top 5 chunks for one tenant, newest documents only, with titles
SET hnsw.ef_search = 80;
SELECT c.id, d.title, c.page, c.content,
       1 - (c.embedding <=> $1) AS similarity
FROM chunks c
JOIN documents d ON d.id = c.document_id
WHERE c.tenant_id = $2
  AND d.updated_at > now() - interval '1 year'
ORDER BY c.embedding <=> $1
LIMIT 5;`,
          },
          {
            type: "p",
            text: "Two things are worth noticing. `ON DELETE CASCADE` means deleting a document removes its chunks in the same transaction, so your index never serves retired content. And the similarity shown to the caller is computed as `1 - distance`, so the API returns \"higher is better\" while SQL sorts by distance.",
          },
        ],
      },
      {
        id: "filtering",
        heading: "Filters and approximate indexes",
        blocks: [
          {
            type: "p",
            text: "With an HNSW index, Postgres first walks the graph to collect `ef_search` candidates and then applies your `WHERE` clause. If the filter is very selective (one small tenant out of thousands), most candidates are discarded and you can get fewer than `LIMIT` rows back. Recent pgvector versions offer iterative index scans that keep searching until enough rows pass the filter; otherwise raise `ef_search`, use partial indexes per large tenant, or partition the table.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Check the plan",
            text: "Run `EXPLAIN ANALYZE` on your real query. If you do not see the HNSW index in the plan, the operator, the operator class or the query shape does not match, and you are scanning every row.",
          },
        ],
      },
      {
        id: "tuning",
        heading: "Tuning and operations",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Bulk-load rows first, then build the HNSW index; building on a full table is faster than inserting into an indexed one.",
              "Raise `maintenance_work_mem` for index builds so the graph fits in memory; builds that spill get much slower.",
              "Use `halfvec` if memory is tight and your recall tests show no meaningful loss.",
              "Keep the index in RAM: watch the index size against `shared_buffers` and the server's memory.",
              "Use a connection pooler and keep embedding calls outside database transactions.",
            ],
          },
        ],
      },
      {
        id: "when",
        heading: "When pgvector is enough, and when it is not",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "pgvector shines",
                items: [
                  "You already run Postgres",
                  "Up to millions of vectors on one server",
                  "Search mixes vectors with joins and permissions",
                  "You want transactions and one backup story",
                ],
                highlight: true,
              },
              right: {
                title: "Consider a dedicated engine",
                items: [
                  "Hundreds of millions of vectors or more",
                  "Heavy, highly selective filtering at scale",
                  "Need built-in sharding across many nodes",
                  "Search load would starve your OLTP workload",
                ],
              },
            },
            caption:
              "The decision is mostly about scale and operations. Many production RAG systems run happily on pgvector next to the application data.",
          },
        ],
      },
    ],
    takeaways: [
      "pgvector adds vector columns, distance operators and HNSW/IVFFlat indexes to Postgres.",
      "Match the operator to the index operator class, or the index is not used.",
      "Selective filters can return too few rows from an approximate index; plan for it.",
      "Foreign keys and transactions keep chunks in sync with their documents.",
      "Verify with `EXPLAIN ANALYZE` and recall tests, not assumptions.",
    ],
  },
  "rag-06": {
    minutes: 5,
    intro:
      "HNSW (Hierarchical Navigable Small World) is the index behind most fast vector searches today, from pgvector and Qdrant to Weaviate, Milvus and libraries like hnswlib and FAISS. Instead of comparing a query with every stored vector, it walks a layered graph of neighbours and checks only a small fraction of the collection, yet usually finds nearly all of the true nearest neighbours. You rarely implement it yourself, but you do choose its parameters, size its memory and debug its recall, so you need a clear mental model of what it does.",
    sections: [
      {
        id: "how-it-works",
        heading: "A layered graph you search from the top down",
        blocks: [
          {
            type: "p",
            text: "Every vector becomes a node in a graph and is linked to a handful of close neighbours. Each node is also randomly assigned a maximum layer: all nodes are in layer 0, fewer are in layer 1, very few in the top layers. The top layers therefore contain long-range links across the whole space, like motorways, while layer 0 is a dense web of local streets.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Entry point", sub: "fixed node in the top layer" },
                { label: "Top layer", sub: "few nodes, long jumps" },
                { label: "Middle layers", sub: "greedy move to closer nodes" },
                { label: "Layer 0", sub: "beam of ef_search candidates", highlight: true },
                { label: "Top k results", sub: "best k from the beam" },
              ],
              edges: ["greedy hop", "descend", "descend", "keep best"],
            },
            caption:
              "Search starts at a single entry point, hops greedily towards the query in sparse upper layers, then explores a wider beam in the dense bottom layer.",
          },
          {
            type: "p",
            text: "At each layer the search moves to whichever neighbour is closer to the query, until no neighbour improves. That node becomes the start for the next layer down. In layer 0 it keeps a candidate list of size `ef_search` instead of a single node, explores their neighbours, and finally returns the best k. Because each layer roughly narrows the region, search cost grows slowly with collection size.",
          },
        ],
      },
      {
        id: "parameters",
        heading: "The three parameters you tune",
        blocks: [
          {
            type: "table",
            caption: "Names differ slightly between engines, but the ideas are the same",
            headers: ["Parameter", "Set when", "Higher value means", "Cost"],
            rows: [
              ["`m`", "Building the index", "More links per node: better recall, more robust graph", "More memory and slower builds"],
              ["`ef_construction`", "Building the index", "Each new node looks harder for good neighbours", "Slower builds; no effect on query cost"],
              ["`ef_search` (or `ef`)", "Per query, at run time", "Wider beam: higher recall", "Slower queries"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Tune ef_search first",
            text: "It is the only knob you can change without rebuilding. Start with the engine defaults, measure recall, and raise `ef_search` until recall stops improving meaningfully or latency hits your budget. Only rebuild with a larger `m` if that is not enough. Note that `ef_search` must be at least k.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: measuring recall against exact search",
        blocks: [
          {
            type: "p",
            text: "Approximate means you must check. The standard test: take a sample of queries, compute the true top k by brute force, and compare with what the index returns at different `ef` values.",
          },
          {
            type: "code",
            lang: "python",
            caption: "hnswlib: recall@10 of the index versus brute force at several ef values",
            source: `import hnswlib
import numpy as np

rng = np.random.default_rng(0)
data = rng.normal(size=(100_000, 384)).astype("float32")
data /= np.linalg.norm(data, axis=1, keepdims=True)
queries = data[rng.choice(len(data), 200, replace=False)] + 0.05 * rng.normal(size=(200, 384))
queries = (queries / np.linalg.norm(queries, axis=1, keepdims=True)).astype("float32")

index = hnswlib.Index(space="cosine", dim=384)
index.init_index(max_elements=len(data), M=16, ef_construction=200)
index.add_items(data, np.arange(len(data)))

k = 10
exact = np.argsort(-(queries @ data.T), axis=1)[:, :k]     # ground truth

for ef in (10, 20, 50, 100, 200):
    index.set_ef(max(ef, k))
    labels, _ = index.knn_query(queries, k=k)
    recall = np.mean([len(set(a) & set(b)) / k for a, b in zip(labels, exact)])
    print(f"ef={ef:<4} recall@{k}={recall:.3f}")`,
          },
          {
            type: "p",
            text: "Run this kind of test on your real embeddings, not random data: real embeddings are clustered, and recall behaves differently on them. Then record the chosen settings with the index so a future rebuild uses the same values.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs against other index types",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "HNSW",
                items: [
                  "Excellent recall and low latency",
                  "Inserts work without retraining",
                  "Uses the most memory (vectors plus links)",
                  "Slow, memory-hungry builds on big sets",
                ],
                highlight: true,
              },
              right: {
                title: "IVF (e.g. IVFFlat)",
                items: [
                  "Clusters vectors, searches a few clusters",
                  "Smaller and faster to build",
                  "Needs training on representative data first",
                  "Recall drops if data drifts after training",
                ],
              },
              note: "Quantisation (scalar, product, binary) can shrink either index at some cost in recall.",
            },
            caption:
              "HNSW is the default when memory allows. IVF-style indexes and quantisation become attractive when the collection is very large or memory is tight.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Letting the index spill to disk on a busy server: random graph walks on disk are slow.",
              "Assuming deletes are free: most implementations mark nodes as deleted, and heavy churn degrades the graph until you rebuild.",
              "Combining a very selective filter with a small `ef_search` and wondering why results are missing.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "How it shows up in real systems",
        blocks: [
          {
            type: "p",
            text: "In a RAG product you mostly meet HNSW as a line in a migration (`USING hnsw`) or a collection config, plus an `ef_search` setting on the query path. Teams tune it once with a recall test, monitor p95 latency, and schedule rebuilds after large re-ingestions. When the index outgrows memory, they reach for half-precision or quantised vectors before adding hardware.",
          },
        ],
      },
    ],
    takeaways: [
      "HNSW searches a layered neighbour graph: long jumps on top, a careful beam at the bottom.",
      "`m` and `ef_construction` shape the graph at build time; `ef_search` trades speed for recall per query.",
      "Always measure recall against brute force on your real embeddings.",
      "It needs memory: keep the graph in RAM and plan rebuilds after heavy churn.",
    ],
  },

  "rag-07": {
    minutes: 4,
    intro:
      "Metadata filtering narrows a vector search with hard conditions on structured fields: only this tenant, only documents from 2025, only PDFs, only content this user may see. Similarity is fuzzy by nature and cannot enforce rules like \"current version only\" or \"not another customer's data\". Filters can. They also improve precision cheaply, because you remove whole groups of wrong candidates before ranking. This page covers which metadata to store, how filters interact with approximate indexes, and how to extract filters from a user's question safely.",
    sections: [
      {
        id: "what-to-store",
        heading: "What metadata to store with every chunk",
        blocks: [
          {
            type: "table",
            caption: "A practical starting schema",
            headers: ["Field", "Example", "Used for"],
            rows: [
              ["`tenant_id` / `org_id`", "`acme`", "Isolation between customers (mandatory in SaaS)"],
              ["`acl` / `allowed_groups`", "`[\"hr\", \"managers\"]`", "Per-user permissions"],
              ["`doc_id`, `version`, `is_current`", "`handbook`, `3`, `true`", "Deleting, replacing and hiding old versions"],
              ["`source` / `doc_type`", "`confluence`, `contract`", "Scoping a search to one source or type"],
              ["`published_at` / `updated_at`", "`2025-04-01`", "Recency filters and boosting"],
              ["`language`", "`de`", "Answering in the user's language from matching sources"],
              ["`page`, `section`", "`17`, `Expenses > Deadlines`", "Citations, not usually filters"],
            ],
          },
          {
            type: "p",
            text: "Decide on this schema before the first ingestion. Adding a field later means re-processing every document, and it is usually the permissions field that someone forgot.",
          },
        ],
      },
      {
        id: "pre-vs-post",
        heading: "Pre-filtering versus post-filtering",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Filter during the search",
                items: [
                  "Index only considers points that pass the filter",
                  "Always returns k results if k exist",
                  "Needs engine support and indexed fields",
                  "Used by Qdrant, Weaviate and others",
                ],
                highlight: true,
              },
              right: {
                title: "Filter after the search",
                items: [
                  "Take top N by similarity, then drop non-matches",
                  "Simple to implement anywhere",
                  "Selective filters can leave zero results",
                  "Must over-fetch N much larger than k",
                ],
              },
            },
            caption:
              "Where the filter is applied decides whether a selective filter returns a full page of results or an empty list.",
          },
          {
            type: "p",
            text: "Engines that filter inside the graph search keep the result count stable but can slow down when the filter is extremely selective; some switch to an exact scan over the few matching points in that case, which is actually ideal. Know which behaviour your engine has before you rely on it.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: filters extracted from the question",
        blocks: [
          {
            type: "p",
            text: "Users phrase filters in natural language: \"What changed in the travel policy since 2024?\" A small LLM call can turn that into structured filters, but treat its output like any untrusted input: validate it against an allow-list and always add the security filters yourself.",
          },
          {
            type: "code",
            lang: "python",
            caption: "LLM proposes filters, code validates them and adds tenant isolation",
            source: `from datetime import date
from pydantic import BaseModel, field_validator
from qdrant_client.models import DatetimeRange, FieldCondition, Filter, MatchValue

class SearchFilters(BaseModel):
    doc_type: str | None = None
    since: date | None = None

    @field_validator("doc_type")
    @classmethod
    def known_type(cls, v):
        if v is not None and v not in {"policy", "contract", "faq"}:
            return None              # ignore values we do not support
        return v

def build_filter(user, question: str) -> Filter:
    proposed = SearchFilters.model_validate_json(
        small_llm_json(f"Extract doc_type and since (ISO date) from: {question}"))
    must = [FieldCondition(key="tenant_id", match=MatchValue(value=user.tenant_id))]
    if proposed.doc_type:
        must.append(FieldCondition(key="doc_type", match=MatchValue(value=proposed.doc_type)))
    if proposed.since:
        must.append(FieldCondition(key="updated_at", range=DatetimeRange(gte=proposed.since)))
    return Filter(must=must)`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Security filters are not suggestions",
            text: "The tenant and permission conditions come from the authenticated session in your code, never from the model or the prompt. A prompt injection must not be able to widen what a user can retrieve.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Filtering on fields that have no payload index: fine in testing, slow at scale.",
              "Storing dates as free-form strings so range filters compare text instead of time.",
              "Forgetting to mark old versions as not current, so the bot quotes last year's policy.",
              "Applying an LLM-extracted filter without a fallback: if it returns nothing, retry without the optional filters.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Enterprise assistants combine a mandatory tenant filter, a permissions filter derived from the user's groups, and optional UI facets such as source and date. Search UIs often show those facets so users can narrow results themselves. Agents can expose filters as tool parameters, letting the model choose a date range while code still injects the security conditions.",
          },
        ],
      },
    ],
    takeaways: [
      "Filters enforce hard rules that similarity cannot: tenancy, permissions, versions, recency.",
      "Design the metadata schema before the first ingestion, including permissions.",
      "Prefer engines that filter during the search; post-filtering needs heavy over-fetching.",
      "Validate LLM-extracted filters and always inject security filters in code.",
    ],
  },

  "rag-08": {
    minutes: 5,
    intro:
      "BM25 is the classic keyword ranking function used by Elasticsearch, OpenSearch, Lucene and many other search engines. It scores documents by how often the query words appear in them, giving extra weight to rare words and correcting for document length. It needs no model and no GPU, it is explainable, and it is excellent at exactly what embeddings are weak at: product codes, error messages, names, legal references and jargon. In RAG systems it is rarely used alone, but leaving it out is one of the most common reasons a retriever misses obvious answers.",
    sections: [
      {
        id: "how-it-works",
        heading: "How BM25 scores a document",
        blocks: [
          {
            type: "p",
            text: "BM25 runs over an inverted index: a map from each term to the documents that contain it and how often. For each query term it multiplies two parts. The **IDF** part is large for rare terms and close to zero for words that appear everywhere. The **term frequency** part rises with the number of occurrences but saturates, so the tenth mention adds far less than the first. Length normalisation lowers the score of long documents, which would otherwise win simply by containing more words. The document score is the sum over query terms.",
          },
          {
            type: "table",
            caption: "The two parameters, usually left at their defaults",
            headers: ["Parameter", "Typical value", "Controls"],
            rows: [
              ["`k1`", "around 1.2", "How quickly repeated terms stop adding score (saturation)"],
              ["`b`", "around 0.75", "How strongly long documents are penalised (0 = not at all, 1 = fully)"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Query", sub: "\"XR-200 error E42\"" },
                { label: "Analyzer", sub: "tokenise, lowercase, maybe stem" },
                { label: "Inverted index", sub: "term -> docs + counts", highlight: true },
                { label: "Score per doc", sub: "sum of IDF x saturated TF" },
                { label: "Ranked list", sub: "top k document ids" },
              ],
              edges: ["terms", "look up", "score", "sort"],
            },
            caption:
              "Only documents that contain at least one query term are scored. That is why BM25 is fast and why it cannot find a document that uses different words.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: tokenisation decides what matches",
        blocks: [
          {
            type: "p",
            text: "The analyzer, which turns text into terms, matters as much as the formula. A naive split on spaces keeps `XR-200` but also keeps `XR-200,` with a comma as a different term; an aggressive analyzer may split it into `xr` and `200`, which then match every XR and every 200 in the corpus.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Same corpus, two tokenisers, different winners",
            source: `import re
from rank_bm25 import BM25Okapi

docs = [
    "Error E42 on the XR-200: check the lamp cable.",
    "XR-300 manual. Error codes E40 to E49 are explained on page 12.",
    "The 200 most common errors and how to fix them.",
]

def naive(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", text.lower())          # splits XR-200 into xr, 200

def keep_codes(text: str) -> list[str]:
    return re.findall(r"[a-z0-9]+(?:-[a-z0-9]+)*", text.lower())   # keeps xr-200

query = "XR-200 error E42"
for tok in (naive, keep_codes):
    bm25 = BM25Okapi([tok(d) for d in docs])
    scores = bm25.get_scores(tok(query))
    print(tok.__name__, [round(s, 2) for s in scores])`,
          },
          {
            type: "p",
            text: "Inspect how your analyzer handles the identifiers your users actually type: SKUs, version numbers, ticket ids, paragraph signs in legal text. Language-specific stemming helps prose (German compound words are a classic challenge) but can damage codes, so production systems often index the same text twice with different analyzers.",
          },
        ],
      },
      {
        id: "where-it-runs",
        heading: "Where to run it",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Elasticsearch / OpenSearch**: BM25 is the default similarity, with rich analyzers per language.",
              "**Vector databases with sparse vectors**: several engines store BM25-style sparse vectors next to dense ones for hybrid search.",
              "**Postgres**: built-in full-text search (`tsvector`, `ts_rank`) is keyword ranking but not BM25; extensions exist that add BM25.",
              "**In-process libraries** such as `rank_bm25` or `bm25s`: fine for prototypes and small corpora, but the index lives in memory and must be rebuilt on changes.",
            ],
          },
        ],
      },
      {
        id: "limits",
        heading: "Strengths and limits",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "BM25 is great at",
                items: [
                  "Exact identifiers, names and codes",
                  "Rare domain terms the embedder never saw",
                  "Explaining why a result matched",
                  "Cheap indexing with no model to host",
                ],
                highlight: true,
              },
              right: {
                title: "BM25 struggles with",
                items: [
                  "Synonyms and paraphrases (car vs automobile)",
                  "Questions phrased very differently from documents",
                  "Cross-language queries",
                  "Typos, unless you add fuzzy matching",
                ],
              },
            },
            caption:
              "The weaknesses of BM25 are the strengths of embeddings and the other way round, which is the whole argument for hybrid search.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Support and developer assistants depend on BM25 for error messages and stack-trace fragments. E-commerce assistants need it for model numbers. Legal and compliance tools need it for exact clause references. In nearly all of them it runs as one leg of a hybrid retriever, and its results are fused with vector results by rank, never by adding raw scores.",
          },
        ],
      },
    ],
    takeaways: [
      "BM25 sums, over query terms, rare-word weight times a saturating term frequency with length normalisation.",
      "The analyzer (tokenisation, stemming) decides what can match; test it on your identifiers.",
      "It excels at exact terms and fails on synonyms and paraphrases.",
      "Use it as one leg of hybrid search and fuse by rank.",
    ],
  },

  "rag-09": {
    minutes: 4,
    intro:
      "Hybrid search runs a keyword search and a vector search for the same query and merges the two ranked lists into one. Keyword search catches exact names and codes; vector search catches paraphrases and meaning. Together they find more of the right chunks than either alone on most real-world corpora, which is why hybrid retrieval is the usual default for production RAG. The interesting engineering is in how you merge: raw scores from the two systems are on different scales, so you need a fusion method that respects that.",
    sections: [
      {
        id: "pipeline",
        heading: "The pipeline",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "User query" },
                { label: "Two retrievers", sub: "BM25 and vector, in parallel" },
                { label: "Fusion", sub: "RRF or normalised weighted sum", highlight: true },
                { label: "Optional reranker", sub: "cross-encoder over the union" },
                { label: "Top k chunks", sub: "into the prompt" },
              ],
              edges: ["fan out", "merge", "re-score", "select"],
            },
            caption:
              "Each retriever returns its own top N (often 20 to 50). Fusion combines them, and a reranker can then sort the union precisely.",
          },
          {
            type: "p",
            text: "Run the two searches concurrently so hybrid search costs roughly the latency of the slower leg, not the sum. Retrieve more from each leg than you will finally use, because fusion and reranking need candidates to choose from.",
          },
        ],
      },
      {
        id: "fusion",
        heading: "Fusion methods compared",
        blocks: [
          {
            type: "table",
            caption: "Three common ways to merge ranked lists",
            headers: ["Method", "How it works", "Pros", "Cons"],
            rows: [
              ["Reciprocal Rank Fusion", "Each list adds `1 / (k + rank)` per document, k often 60", "No calibration; robust; simple", "Ignores how confident each retriever was"],
              ["Weighted score fusion", "Normalise scores per list (e.g. min-max), then `alpha * vec + (1 - alpha) * kw`", "Tunable balance; uses score gaps", "Normalisation is fragile; alpha needs tuning"],
              ["Rerank the union", "Send all candidates to a cross-encoder", "Usually the most accurate ordering", "Extra latency and cost"],
            ],
          },
          {
            type: "p",
            text: "RRF is a good default because it only uses positions. A document ranked 1st by keyword search and 3rd by vector search scores `1/61 + 1/63`; a document found by only one leg gets only one term. Documents that both retrievers like float to the top.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: hybrid search in one SQL query",
        blocks: [
          {
            type: "p",
            text: "If your chunks live in Postgres, you can run both legs and RRF in a single statement, using built-in full-text search for the keyword leg and pgvector for the vector leg.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "Postgres full-text + pgvector, fused with RRF (k = 60)",
            source: `WITH keyword AS (
  SELECT id, row_number() OVER (ORDER BY ts_rank_cd(tsv, q) DESC) AS rank
  FROM chunks, websearch_to_tsquery('english', $1) AS q
  WHERE tsv @@ q AND tenant_id = $3
  ORDER BY ts_rank_cd(tsv, q) DESC
  LIMIT 40
),
semantic AS (
  SELECT id, row_number() OVER (ORDER BY embedding <=> $2) AS rank
  FROM chunks
  WHERE tenant_id = $3
  ORDER BY embedding <=> $2
  LIMIT 40
)
SELECT c.id, c.content,
       COALESCE(1.0 / (60 + k.rank), 0) + COALESCE(1.0 / (60 + s.rank), 0) AS rrf
FROM keyword k
FULL OUTER JOIN semantic s USING (id)
JOIN chunks c ON c.id = COALESCE(k.id, s.id)
ORDER BY rrf DESC
LIMIT 8;`,
          },
          {
            type: "p",
            text: "Here `tsv` is a generated `tsvector` column with a GIN index, `$1` is the raw query text and `$2` its embedding. Dedicated engines such as Qdrant, Weaviate, Elasticsearch and OpenSearch offer built-in hybrid queries that do the same thing for you.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Adding a BM25 score (unbounded) to a cosine similarity (roughly 0 to 1): the keyword leg dominates by accident.",
              "Fetching only k from each leg: documents ranked 6th by both lists never get a chance.",
              "Assuming hybrid always helps. On some corpora one leg mostly adds noise; check Recall@k with and without it.",
              "Applying different filters to the two legs, so fused results leak content the other leg excluded.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Evaluate per query type",
            text: "Split your golden set into identifier-style questions and natural-language questions. You will often see vector search win the second group, keyword search win the first, and hybrid win overall.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Hybrid retrieval followed by a reranker is the common backbone of enterprise document assistants, support bots and code search tools. It is a cheap, low-risk upgrade over pure vector search and usually one of the first improvements teams ship after their initial RAG prototype.",
          },
        ],
      },
    ],
    takeaways: [
      "Hybrid search runs keyword and vector retrieval in parallel and fuses the ranked lists.",
      "Reciprocal Rank Fusion merges by position, so no score calibration is needed.",
      "Over-fetch from each leg and apply identical filters to both.",
      "Confirm the gain with Recall@k on your own questions.",
    ],
  },

  "rag-10": {
    minutes: 5,
    intro:
      "A reranker is a second, more careful model that re-orders the candidates your first-stage search returned. First-stage retrieval has to be fast over millions of chunks, so it compares precomputed vectors or keyword statistics. A reranker only sees a few dozen candidates, so it can afford to read the query and each passage together and judge relevance much more precisely. Because only the top handful of chunks reach the LLM, getting the order right has a direct effect on answer quality, cost and hallucinations.",
    sections: [
      {
        id: "bi-vs-cross",
        heading: "Why reading together beats comparing vectors",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Bi-encoder (retrieval)",
                items: [
                  "Query and passage embedded separately",
                  "Passage vectors computed once, ahead of time",
                  "Fast over millions of chunks",
                  "Misses fine interactions between words",
                ],
              },
              right: {
                title: "Cross-encoder (reranking)",
                items: [
                  "Query and passage read in one forward pass",
                  "Attention links every query word to the passage",
                  "Much more precise relevance judgement",
                  "Cost per pair: only feasible for a few dozen",
                ],
                highlight: true,
              },
            },
            caption:
              "Bi-encoders find candidates; cross-encoders judge them. That split is why retrieval is a two-stage process in most serious RAG systems.",
          },
          {
            type: "p",
            text: "A cross-encoder can notice that \"Can I bring my dog on the train?\" is answered by a passage about \"pets in carriages\" but not by one about \"dog-friendly hotels near the station\", even though both are close in embedding space. It outputs a relevance score per (query, passage) pair, which you sort by.",
          },
        ],
      },
      {
        id: "pipeline",
        heading: "Where it sits in the pipeline",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Hybrid search", sub: "fast, recall-oriented" },
                { label: "30-50 candidates" },
                { label: "Reranker", sub: "scores every (query, chunk) pair", highlight: true },
                { label: "Top 3-8 chunks", sub: "into the LLM prompt" },
              ],
              edges: ["retrieve", "re-score", "keep best"],
            },
            caption:
              "The first stage optimises recall (do we have the evidence somewhere in the list?), the reranker optimises precision at the top.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: rerank, then drop weak candidates",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Open cross-encoder reranking with a relevance floor",
            source: `from sentence_transformers import CrossEncoder

reranker = CrossEncoder("BAAI/bge-reranker-base", max_length=512)

def rerank(question: str, candidates: list[dict], keep: int = 5, floor: float | None = None):
    pairs = [(question, c["text"]) for c in candidates]
    scores = reranker.predict(pairs, batch_size=16)
    ranked = sorted(zip(scores, candidates), key=lambda p: p[0], reverse=True)
    if floor is not None:                       # calibrated on your own labelled data
        ranked = [p for p in ranked if p[0] >= floor]
    return [dict(c, rerank_score=float(s)) for s, c in ranked[:keep]]

candidates = hybrid_search("Can I bring my dog on the train?", limit=40)
top = rerank("Can I bring my dog on the train?", candidates, keep=5)
if not top:
    answer = "I could not find this in the documents."`,
          },
          {
            type: "p",
            text: "Hosted rerank APIs (for example from Cohere, Voyage AI or Jina) follow the same shape: send the query and a list of documents, receive indices with relevance scores. They remove the need to host a model on a GPU, at the price of a network hop and sending your text to another provider.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs and common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Reranking 200 candidates on a CPU in the request path. Latency grows linearly with candidates; batch, use a GPU or cut the list.",
              "Feeding chunks longer than the reranker's maximum length: the end is truncated and never judged.",
              "Expecting the reranker to fix poor recall. It can only reorder what the first stage found.",
              "Using an English-only reranker on German or mixed-language content without testing it.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Measure the right thing",
            text: "Rerankers change order, not coverage. Track MRR or nDCG@k before and after adding one, while keeping Recall@N of the candidate list fixed.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Most production RAG stacks you will see in job descriptions read like \"hybrid retrieval + reranker + LLM\". Rerank scores are also useful signals beyond ordering: products use them to decide when to answer \"not found\", to choose how many chunks to include, and to log weak retrievals for later review.",
          },
        ],
      },
    ],
    takeaways: [
      "A cross-encoder reranker reads query and passage together and judges relevance precisely.",
      "Retrieve broadly (tens of candidates), rerank, then keep only a few for the prompt.",
      "Latency grows with the number of candidates and their length.",
      "Rerankers improve order, not recall; evaluate with ranking metrics.",
    ],
  },
  "rag-11": {
    minutes: 5,
    intro:
      "Query rewriting transforms what the user typed into one or more better search queries before retrieval runs. Real user messages are short, ambiguous, full of typos and, in a chat, often depend on earlier turns: \"and what about the second one?\" cannot be searched as is. A small LLM call (or a few rules) can resolve references, expand abbreviations, split multi-part questions and produce paraphrases. It is one of the cheapest improvements you can make to a conversational RAG system, and one of the easiest to get subtly wrong.",
    sections: [
      {
        id: "techniques",
        heading: "The main rewriting techniques",
        blocks: [
          {
            type: "table",
            caption: "Pick the ones that fix the failures you actually see",
            headers: ["Technique", "Input", "Output"],
            rows: [
              ["Condense (standalone)", "History + \"does it work offline?\"", "\"Does the DocuMind desktop app work offline?\""],
              ["Expand", "\"PTO rules DE\"", "\"paid time off vacation policy Germany\""],
              ["Decompose", "\"Compare the 2024 and 2025 bonus schemes\"", "Two queries, one per year"],
              ["Multi-query", "\"laptop too hot\"", "3 paraphrases: overheating, fan noise, thermal throttling"],
              ["Step-back", "\"Why did invoice 4711 fail?\"", "Also search \"invoice validation failure reasons\""],
              ["Spell / normalise", "\"recieve refnd\"", "\"receive refund\""],
            ],
          },
        ],
      },
      {
        id: "flow",
        heading: "Where rewriting sits",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "User message", sub: "plus recent chat history" },
                { label: "Rewriter", sub: "small, fast LLM, strict format", highlight: true },
                { label: "1-3 queries", sub: "plus the original message" },
                { label: "Search each", sub: "hybrid, in parallel" },
                { label: "Fuse results", sub: "RRF, then rerank" },
              ],
              edges: ["rewrite", "fan out", "retrieve", "merge"],
            },
            caption:
              "The rewritten queries are only for retrieval. The final answer is still generated for the user's original message, with the chat history.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: a structured rewriter",
        blocks: [
          {
            type: "p",
            text: "Asking for structured output makes the rewriter predictable and easy to log. Here the model returns JSON with standalone queries and a flag for whether retrieval is needed at all (\"thanks!\" does not need a search).",
          },
          {
            type: "code",
            lang: "python",
            caption: "Rewrite with the Anthropic SDK, keep the original, fuse the results",
            source: `import json
import anthropic

client = anthropic.Anthropic()

SYSTEM = """You turn the user's latest message into search queries for a document index.
Resolve pronouns and references using the conversation. Keep product names, codes and
numbers exactly as written. Return JSON only:
{"needs_search": true|false, "queries": ["...", "..."]}  (at most 3 queries)"""

def rewrite(history: list[dict], message: str) -> dict:
    convo = "\\n".join(f"{m['role']}: {m['content']}" for m in history[-6:])
    reply = client.messages.create(
        model=SMALL_MODEL,            # a fast, inexpensive model is enough here
        max_tokens=300,
        system=SYSTEM,
        messages=[{"role": "user",
                   "content": f"Conversation:\\n{convo}\\n\\nLatest message: {message}"}],
    )
    try:
        return json.loads(reply.content[0].text)
    except json.JSONDecodeError:
        return {"needs_search": True, "queries": []}   # fall back to the raw message

plan = rewrite(history, "does it also work offline?")
if plan["needs_search"]:
    queries = [message] + plan["queries"]               # always keep the original
    results = rrf([hybrid_search(q, limit=30) for q in queries])
    log.info("rewrite", extra={"original": message, "queries": plan["queries"]})`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Ways rewriting goes wrong",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "**Drift**: the rewriter \"improves\" the question into a different one, for example turning \"cancel my order\" into \"return policy\".",
              "**Paraphrasing identifiers away**: `ERR_CONN_RESET` becomes \"connection error\" and keyword search loses its best signal.",
              "**Injecting assumptions**: adding a year, a product or a country the user never mentioned.",
              "**Latency creep**: a large model for rewriting can add more delay than retrieval itself.",
              "**Too many paraphrases**: each one costs a search, and near-duplicates add little.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Evaluate it like any other component",
            text: "Run your golden question set with and without rewriting and compare Recall@k. For conversational RAG, include multi-turn test cases, because single-turn tests hide most of the benefit.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Almost every chat-style RAG product condenses follow-up questions into standalone queries; frameworks such as LangChain and LlamaIndex ship helpers for it. Search-heavy assistants add multi-query expansion for short or vague inputs, and agentic systems take it further by letting the model write new queries after seeing the first results.",
          },
        ],
      },
    ],
    takeaways: [
      "Rewriting turns messy, context-dependent messages into standalone search queries.",
      "Condensing follow-ups gives the biggest wins in conversational RAG.",
      "Keep the original query and preserve exact identifiers.",
      "Use a small model with structured output, and log both versions.",
      "Measure it on multi-turn test cases.",
    ],
  },

  "rag-12": {
    minutes: 4,
    intro:
      "HyDE, short for Hypothetical Document Embeddings, flips the usual retrieval input. Instead of embedding the user's short question, you ask an LLM to write a plausible answer passage first, embed that passage, and search with it. A question and its answer look different; two answer-like passages look alike. So the fake answer often lands closer to the real documents than the question would. It is a small trick with real benefits for vague or short queries, and a clear risk when the model's guess points the wrong way.",
    sections: [
      {
        id: "why-it-works",
        heading: "Why a made-up answer can find real documents",
        blocks: [
          {
            type: "p",
            text: "Your index is full of documentation, reports and articles: declarative text written in the domain's vocabulary. User questions are short and interrogative, often in everyday words. Embedding models do bridge that gap, but imperfectly. The hypothetical passage is written in the style and vocabulary of an answer, mentions related terms the user did not type, and is long enough to carry a clear topic. Even if some facts in it are wrong, its overall position in embedding space tends to be near the right neighbourhood.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["App", "LLM", "Vector index"],
              steps: [
                { from: 0, to: 1, label: "write a short answer" },
                { from: 1, to: 0, label: "hypothetical passage", reply: true },
                { from: 0, to: 0, label: "embed the passage, not the question" },
                { from: 0, to: 2, label: "nearest neighbours of passage" },
                { from: 2, to: 0, label: "real chunks", reply: true },
                { from: 0, to: 1, label: "answer using real chunks only" },
              ],
            },
            caption:
              "Two LLM calls: one cheap guess for searching, one grounded answer. The guess is thrown away after retrieval.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: HyDE as an extra leg, not a replacement",
        blocks: [
          {
            type: "p",
            text: "The safest pattern keeps the original query in play. Search with the question and with the hypothetical passage, then fuse the rankings. If the guess is good, its results reinforce the right chunks; if it is bad, the original query still contributes.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Original query + HyDE passage, fused with RRF",
            source: `HYDE_PROMPT = """Write a short, factual-sounding paragraph (80-120 words) that could
appear in our internal IT documentation and answers the question below.
Do not mention that it is hypothetical.

Question: {question}"""

def hyde_hybrid_search(question: str, k: int = 8) -> list[dict]:
    passage = small_llm(HYDE_PROMPT.format(question=question), temperature=0.3)

    by_question = vector_search(embed(question), limit=40)
    by_passage = vector_search(embed(passage), limit=40)
    by_keywords = bm25_search(question, limit=40)      # exact terms from the user

    fused = rrf([by_question, by_passage, by_keywords])
    return fused[:k]

chunks = hyde_hybrid_search("vpn keeps dropping on hotel wifi")
answer = llm_answer(question="vpn keeps dropping on hotel wifi", context=chunks)`,
          },
          {
            type: "p",
            text: "Notice the prompt names the type of document you expect (internal IT documentation). That steers the hypothetical passage towards the vocabulary of your corpus rather than a generic web answer.",
          },
        ],
      },
      {
        id: "when",
        heading: "When to use it",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "HyDE tends to help",
                items: [
                  "Short or vague questions",
                  "Everyday wording against technical documents",
                  "No labelled data to fine-tune an embedder",
                  "Topics the LLM knows reasonably well",
                ],
                highlight: true,
              },
              right: {
                title: "HyDE tends to hurt",
                items: [
                  "Exact lookups: ids, names, error codes",
                  "Private facts the LLM cannot guess",
                  "Strict latency budgets",
                  "Questions with a false premise",
                ],
              },
            },
            caption:
              "HyDE helps when the model's general knowledge points in the right direction, and hurts when the answer depends on facts only your documents contain.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Showing the hypothetical passage to the user or putting it in the answer prompt: it is unverified text.",
              "Using it for every query. Route by query type, or measure that it helps across the whole golden set.",
              "Generating long passages: they cost latency and spread the embedding over too many topics.",
              "Forgetting that the guess can encode the model's bias, such as assuming the most common product version.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Latency adds up",
            text: "HyDE puts a full generation in front of retrieval. With a small model and a short passage it is usually acceptable; with a large model it can double the time to first token.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "HyDE is most often found as an option in retrieval frameworks and in research-style assistants where latency matters less than finding the right material. In latency-sensitive chat products it is usually reserved for a fallback path, triggered when the first retrieval returns weak rerank scores.",
          },
        ],
      },
    ],
    takeaways: [
      "HyDE embeds an LLM-written hypothetical answer and searches with it.",
      "Answer-like text often matches documents better than a short question.",
      "Fuse it with the original query and keyword search instead of replacing them.",
      "Never use the hypothetical text as evidence or show it to users.",
    ],
  },

  "rag-13": {
    minutes: 5,
    intro:
      "Contextual retrieval fixes a weakness that every chunking strategy shares: once a chunk is cut out of its document, it can lose the information that made it findable. \"Revenue grew by 3% over the previous quarter\" does not say which company or which quarter. Anthropic described the technique in 2024: before indexing, an LLM reads the whole document and writes a short, chunk-specific context that is prepended to the chunk, and both the embedding and the BM25 index are built from the enriched text. It costs one LLM call per chunk at ingestion time and can sharply reduce retrieval failures.",
    sections: [
      {
        id: "problem",
        heading: "The problem: chunks lose their context",
        blocks: [
          {
            type: "table",
            caption: "Chunks that are true but unsearchable on their own",
            headers: ["Chunk as stored", "What is missing", "Contextualised version starts with"],
            rows: [
              ["\"It grew by 3% over the previous quarter.\"", "Which company, which metric, which quarter", "\"From ACME's Q2 2025 report, on revenue: ...\""],
              ["\"The deadline is 14 days.\"", "Deadline for what, under which policy", "\"From the travel policy, section on expense receipts: ...\""],
              ["\"Set it to false to disable retries.\"", "Which setting, which component", "\"From the HTTP client config docs, about `retry.enabled`: ...\""],
            ],
          },
          {
            type: "p",
            text: "Adding the heading path (see chunking) solves part of this. Contextual retrieval goes further, because the LLM can pull in facts from anywhere in the document, such as the company name on the cover page or a definition three sections earlier.",
          },
        ],
      },
      {
        id: "pipeline",
        heading: "The ingestion pipeline",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Full document", sub: "cached in the prompt once" },
                { label: "Chunk", sub: "one of many" },
                { label: "LLM writes context", sub: "1-2 sentences, chunk-specific", highlight: true },
                { label: "Context + chunk", sub: "the enriched text" },
                { label: "Index twice", sub: "embedding and BM25" },
              ],
              edges: ["for each", "situate", "prepend", "index"],
            },
            caption:
              "The enriched text is used for search only. The original chunk text is what you show to the LLM at answer time and to users in citations.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example with prompt caching",
        blocks: [
          {
            type: "p",
            text: "The expensive part is that every call includes the full document. Prompt caching makes this affordable: mark the document block as cacheable, and every call for the next chunk reuses it at a reduced price and latency instead of processing it again.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Anthropic SDK: cache the document, generate context per chunk",
            source: `import anthropic

client = anthropic.Anthropic()

def situate(document: str, chunk: str) -> str:
    reply = client.messages.create(
        model=SMALL_MODEL,
        max_tokens=150,
        system=[{
            "type": "text",
            "text": f"<document>\\n{document}\\n</document>",
            "cache_control": {"type": "ephemeral"},     # reused for every chunk
        }],
        messages=[{"role": "user", "content": (
            f"<chunk>\\n{chunk}\\n</chunk>\\n"
            "Write 1-2 sentences that situate this chunk within the document "
            "to improve search retrieval. Answer only with those sentences.")}],
    )
    return reply.content[0].text.strip()

for c in chunks:
    context = situate(full_text, c.text)
    enriched = f"{context}\\n\\n{c.text}"
    index.upsert(id=c.id,
                 vector=embed(enriched),          # dense leg
                 bm25_text=enriched,              # keyword leg
                 payload={"text": c.text, "context": context, "doc_id": c.doc_id})`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Check caching works",
            text: "The cached prefix must be identical across calls and long enough to qualify for caching. Inspect the usage fields in the responses: cache reads should appear from the second chunk onwards. If they do not, you are paying full price for the document on every chunk.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs and maintenance",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Ingestion cost and time** grow with the number of chunks; for very large corpora, run it as a batch job and prioritise high-traffic documents.",
              "**Very long documents** may not fit in one prompt; pass the relevant section plus a document summary instead.",
              "**Updates**: when a document changes, its contexts can change too, even for chunks whose text did not. Re-run the whole document.",
              "**Quality control**: sample the generated contexts by eye. A wrong context (wrong company, wrong year) makes a chunk findable for the wrong questions.",
              "**Combine it**: Anthropic reported the best results when contextual embeddings, contextual BM25 and a reranker were used together.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Contextual retrieval pays off most on corpora of many similar documents: quarterly reports, contracts from many customers, versioned manuals, meeting notes. There, near-identical chunks from different documents are otherwise indistinguishable. Teams usually introduce it after hybrid search and reranking are in place and evaluation shows that remaining failures are chunks that were \"right but anonymous\".",
          },
        ],
      },
    ],
    takeaways: [
      "Chunks cut from documents often lose the facts that make them findable.",
      "An LLM writes a short, chunk-specific context that is prepended before indexing.",
      "Index the enriched text for both embeddings and BM25; show the original text.",
      "Prompt caching of the full document keeps per-chunk calls affordable.",
      "Re-run it for the whole document whenever the document changes.",
    ],
  },

  "rag-14": {
    minutes: 4,
    intro:
      "Parent-child chunking, also called small-to-big retrieval, separates two jobs that a single chunk size does badly at once: matching and answering. Small chunks match a question precisely because each one is about one thing. Large sections give the LLM enough surrounding context to answer correctly. So you index small child chunks, each pointing to a larger parent, search over the children, and send the parents to the model. It is a simple data-modelling change that often fixes answers that are \"almost right but missing the condition in the next paragraph\".",
    sections: [
      {
        id: "how-it-works",
        heading: "Match small, answer big",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Question" },
                { label: "Search children", sub: "~100-300 tokens each, precise", highlight: true },
                { label: "Map to parents", sub: "via parent_id, de-duplicate" },
                { label: "Load parents", sub: "sections of ~1,000-2,000 tokens" },
                { label: "LLM answer", sub: "with full surrounding context" },
              ],
              edges: ["top 10", "group", "fetch", "generate"],
            },
            caption:
              "Children are only search keys. Parents are what the model reads. Several matching children of the same parent collapse into one parent.",
          },
          {
            type: "p",
            text: "Parents are natural units of meaning: a section under a heading, a page, a whole FAQ answer, a function with its docstring. Children are sentences or short paragraphs inside them. Only children need embeddings; parents can live in any key-value store or database table.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: tables and a retrieval query",
        blocks: [
          {
            type: "code",
            lang: "sql",
            caption: "Postgres + pgvector: children are searched, parents are returned",
            source: `CREATE TABLE sections (            -- parents
  id       bigserial PRIMARY KEY,
  doc_id   text NOT NULL,
  heading  text NOT NULL,
  content  text NOT NULL            -- the full section
);

CREATE TABLE section_children (    -- children
  id         bigserial PRIMARY KEY,
  section_id bigint NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  content    text NOT NULL,         -- a few sentences
  embedding  vector(1024) NOT NULL
);
CREATE INDEX ON section_children USING hnsw (embedding vector_cosine_ops);

-- Best 3 distinct parents, ranked by their best-matching child
WITH hits AS (
  SELECT section_id, embedding <=> $1 AS dist
  FROM section_children
  ORDER BY embedding <=> $1
  LIMIT 20
)
SELECT s.id, s.heading, s.content, min(h.dist) AS best_dist, count(*) AS child_hits
FROM hits h
JOIN sections s ON s.id = h.section_id
GROUP BY s.id
ORDER BY best_dist
LIMIT 3;`,
          },
          {
            type: "p",
            text: "The `child_hits` count is a useful signal: a parent with several matching children is likely very relevant. Some systems blend it into the ranking; LlamaIndex's auto-merging retriever uses the same idea to decide when to swap children for their parent.",
          },
        ],
      },
      {
        id: "variants",
        heading: "Variants you will meet",
        blocks: [
          {
            type: "table",
            caption: "Same principle, different definitions of \"parent\"",
            headers: ["Variant", "Child", "What gets returned"],
            rows: [
              ["Parent document retriever", "Small chunk", "The larger chunk or whole document it came from"],
              ["Sentence window", "Single sentence", "That sentence plus N sentences before and after"],
              ["Auto-merging", "Leaf chunk in a hierarchy", "The parent node if enough of its children matched"],
              ["Summary-indexed", "An LLM summary of the section", "The full original section"],
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Unbounded parents: a 10,000-token \"section\" blows the context budget. Cap parent size and split huge sections.",
              "Forgetting to de-duplicate, so the same parent appears three times in the prompt.",
              "Letting one long parent with many children crowd out other relevant sections; limit to one slot per parent.",
              "Re-chunking children without updating parent ids, leaving orphans that point nowhere.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Count tokens, not chunks",
            text: "Fill the context by a token budget: add parents in rank order until the budget is reached, then stop. That keeps cost predictable regardless of section sizes.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Policy and handbook assistants use it so that an answer about a rule includes its exceptions. Code assistants match on a few lines and return the whole function or class. Contract tools match a clause and return the full article with its definitions. In each case, the user sees a citation to the parent section, which is also the most natural unit for people to read.",
          },
        ],
      },
    ],
    takeaways: [
      "Index small children for precise matching; return their larger parents for answering.",
      "Children store a `parent_id`; parents need no embeddings.",
      "De-duplicate parents and fill the prompt by a token budget.",
      "Sentence-window and auto-merging retrieval are variations of the same idea.",
    ],
  },

  "rag-15": {
    minutes: 5,
    intro:
      "Document parsing is the unglamorous first step of every RAG pipeline: turning PDFs, Word files, slides, web pages and scans into clean text with structure. It decides whether headings are recognised, whether two-column layouts are read in the right order, whether tables survive as tables and whether page numbers are kept for citations. When a RAG system gives a wrong answer, the root cause is very often here, long before embeddings or prompts. As an AI engineer you choose the parser per document type, inspect its output and design the fallbacks.",
    sections: [
      {
        id: "pipeline",
        heading: "What a parsing pipeline produces",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Raw file", sub: "PDF, DOCX, HTML, scan" },
                { label: "Detect type", sub: "text layer? scanned? layout?" },
                { label: "Parse", sub: "text, layout, tables, OCR", highlight: true },
                { label: "Clean Markdown", sub: "headings, lists, tables" },
                { label: "Elements + meta", sub: "page, section, element type" },
              ],
              edges: ["inspect", "route", "convert", "annotate"],
            },
            caption:
              "The goal is not just text but structured text: Markdown with headings and tables, plus page numbers and element types you can carry into chunks.",
          },
          {
            type: "p",
            text: "PDFs are the hardest common case because they describe where glyphs go on a page, not what the text means. A parser must reconstruct reading order, decide what is a heading, join hyphenated words, drop repeated headers and footers, and rebuild tables from positioned text. Scanned PDFs have no text at all and need OCR.",
          },
        ],
      },
      {
        id: "tools",
        heading: "Choosing a parser",
        blocks: [
          {
            type: "table",
            caption: "Tool families and when they fit",
            headers: ["Family", "Examples", "Strengths", "Weaknesses"],
            rows: [
              ["Fast text extractors", "pypdf, PyMuPDF, pdfplumber", "Very fast, cheap, easy to run anywhere", "Weak on columns and tables; no OCR"],
              ["Layout-aware parsers", "Docling, Unstructured, Marker", "Reading order, headings, tables, OCR, Markdown output", "Slower; heavier dependencies; some need a GPU to be fast"],
              ["Office and web converters", "python-docx, BeautifulSoup, trafilatura", "Use real structure that already exists", "Boilerplate (menus, footers) must be removed"],
              ["Vision-language models", "Sending page images to a multimodal LLM", "Handles charts, forms and odd layouts", "Cost per page; can hallucinate or skip text"],
            ],
          },
          {
            type: "p",
            text: "A common production pattern is routing: use a fast extractor when a PDF has a clean text layer and simple layout, a layout-aware parser for complex documents, and a vision model only for the pages that still fail. Store which parser produced each document so you can re-parse selectively when you upgrade.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: parse, keep pages, sanity-check",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "PyMuPDF with a simple quality check that routes bad pages to a stronger parser",
            source: `import fitz  # PyMuPDF

def parse_pdf(path: str) -> list[dict]:
    pages = []
    with fitz.open(path) as pdf:
        for number, page in enumerate(pdf, start=1):
            text = page.get_text("text", sort=True)    # sort roughly by reading order
            pages.append({"page": number, "text": text, "parser": "pymupdf"})
    return pages

def looks_bad(text: str) -> bool:
    if len(text.strip()) < 40:                  # probably a scan or an image-only page
        return True
    letters = sum(ch.isalpha() for ch in text)
    return letters / max(len(text), 1) < 0.5    # mostly symbols: broken encoding

pages = parse_pdf("supplier_contract.pdf")
retry = [p["page"] for p in pages if looks_bad(p["text"])]
print(f"{len(retry)} of {len(pages)} pages need OCR or layout parsing: {retry}")
# Route those pages to Docling / OCR / a vision model, then merge the results,
# keeping the page number on every element for citations.`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Look at the output",
            text: "Open the parsed Markdown for ten representative documents next to the originals. Check a two-column page, a table, a page with footnotes and a scanned page. Ten minutes of reading catches problems no metric will show you.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "The classic failures",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Reading two-column layouts straight across, interleaving sentences from both columns.",
              "Flattening tables into a stream of numbers with no column headers.",
              "Keeping running headers, footers and page numbers inside the body text, where they break sentences.",
              "Losing page numbers, so citations can only point to the whole document.",
              "Ignoring images and charts entirely when the answer is in a chart caption or figure.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Enterprise document platforms run parsing as an asynchronous ingestion job with a status per document (queued, parsing, indexed, failed) and show failures to admins. They store the parsed Markdown alongside the original so chunking and embedding can be re-run without re-parsing. For finance, legal and insurance documents, table extraction quality is often the deciding factor between tools.",
          },
        ],
      },
    ],
    takeaways: [
      "Many RAG quality problems start with bad parsing, not with the model.",
      "Aim for structured Markdown with headings, tables and page numbers.",
      "Route documents: fast extractor first, layout parser or OCR for hard cases, vision models for what remains.",
      "Inspect parsed output by eye on representative documents.",
      "Store parsed results and the parser used, so you can re-parse selectively.",
    ],
  },
  "rag-16": {
    minutes: 5,
    intro:
      "Citations connect each claim in a generated answer to the source passages that support it. For users they turn \"trust me\" into \"check it yourself\": a click opens the page and the highlighted paragraph. For you they are an engineering tool: an answer sentence with no valid citation is a hallucination candidate you can detect, log or remove. Good citations need work at every layer: stable chunk ids at ingestion, a clear prompt format, validation after generation and a UI that links back to the original document.",
    sections: [
      {
        id: "end-to-end",
        heading: "Citations are an end-to-end feature",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Ingestion", sub: "chunk id, doc, page, offsets" },
                { label: "Prompt", sub: "numbered sources + citation rules" },
                { label: "LLM answer", sub: "sentences with [n] markers", highlight: true },
                { label: "Validation", sub: "ids exist, claims supported" },
                { label: "UI", sub: "clickable, opens page and span" },
              ],
              edges: ["retrieve", "generate", "check", "render"],
            },
            caption:
              "If any link in this chain is missing, citations become decorative: no page numbers at ingestion means no deep links, no validation means invented sources go unnoticed.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: prompt, parse and validate",
        blocks: [
          {
            type: "p",
            text: "Give each source a short local number in the prompt, keep a map from that number to the real chunk id, and parse the markers afterwards. Short numbers are easier for the model than long ids and easier for you to validate.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Number the sources, parse [n] markers per sentence, flag problems",
            source: `import re

def build_sources(chunks: list[dict]) -> tuple[str, dict[int, dict]]:
    mapping = {i: c for i, c in enumerate(chunks, start=1)}
    text = "\\n\\n".join(
        f'<source n="{i}" title="{c["title"]}" page="{c["page"]}">\\n{c["text"]}\\n</source>'
        for i, c in mapping.items())
    return text, mapping

RULES = """Answer only from the sources. End every sentence that states a fact with
the number of the single best supporting source, like [2]. If the sources do not
contain the answer, say so instead of guessing."""

sources, mapping = build_sources(chunks)
answer = llm(system=RULES, user=f"{sources}\\n\\nQuestion: {question}")

report = []
for sentence in re.split(r"(?<=[.!?])\\s+", answer.strip()):
    ids = [int(n) for n in re.findall(r"\\[(\\d+)\\]", sentence)]
    if not ids:
        report.append(("uncited", sentence))
    elif any(i not in mapping for i in ids):
        report.append(("invalid id", sentence))

links = {i: f"/docs/{c['doc_id']}?page={c['page']}#chunk-{c['chunk_id']}"
         for i, c in mapping.items()}`,
          },
          {
            type: "p",
            text: "Some model APIs offer native citations. Anthropic's Messages API, for example, can take documents as content blocks with citations enabled and returns answer text annotated with the exact quoted passages it relied on. That removes the parsing step and gives you character-level spans to highlight, so prefer it when your provider supports it.",
          },
        ],
      },
      {
        id: "faithfulness",
        heading: "Present is not the same as correct",
        blocks: [
          {
            type: "p",
            text: "A model can attach a real, valid source to a sentence that the source does not support, for example by citing the right document but stating the wrong number. Checking that ids exist catches invented sources; it does not catch wrong claims. For that you need a faithfulness check: does the cited passage entail the sentence?",
          },
          {
            type: "table",
            caption: "Levels of citation checking, from cheap to thorough",
            headers: ["Check", "Catches", "Cost"],
            rows: [
              ["Marker present per factual sentence", "Uncited claims", "Free (regex)"],
              ["Cited ids exist in the context", "Invented sources", "Free"],
              ["Quoted span appears verbatim in the source", "Fabricated quotes", "Cheap string match"],
              ["LLM or NLI model judges support", "Real source, wrong claim", "One extra model call per sentence or per answer"],
              ["Human review of a sample", "Subtle misreadings", "Expensive; use for evals"],
            ],
          },
        ],
      },
      {
        id: "design",
        heading: "Design choices and mistakes",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Cite at sentence or claim level, not one list of sources under the whole answer.",
              "Ask for the single best source per sentence; long chains like [1][2][4][5] usually mean hedging.",
              "Keep page numbers and section titles in chunk metadata so citations can deep-link.",
              "Deduplicate sources from the same page before showing them to users.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Using raw database ids in the prompt; they are long, and models copy them imperfectly.",
              "Showing citations that point to chunks the user is not allowed to open.",
              "Measuring only citation coverage; a fully cited wrong answer still scores 100%.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Search-style assistants show numbered footnotes that open a side panel with the highlighted passage. Enterprise tools for legal, healthcare and finance treat citations as a compliance requirement and log them with each answer. Teams also use citation data for analytics: which documents are cited most, which questions end with no supported answer, and which sources are never used and may be stale.",
          },
        ],
      },
    ],
    takeaways: [
      "Citations need stable ids, page metadata, a clear prompt format, validation and a UI.",
      "Number sources locally in the prompt and map back to real ids afterwards.",
      "Valid ids catch invented sources; faithfulness checks catch wrong claims.",
      "Prefer native citation features when your model API offers them.",
    ],
  },

  "rag-17": {
    minutes: 5,
    intro:
      "GraphRAG builds a knowledge graph from your documents, with entities as nodes and relationships as edges, and retrieves by following those connections. Plain chunk retrieval finds passages that look like the question; it struggles when the answer needs facts from several documents joined together (\"Which suppliers of our largest customer also had a quality incident last year?\") or a summary of a whole corpus (\"What are the main themes across all incident reports?\"). Graph-based retrieval targets exactly those questions, at the price of a much heavier indexing pipeline.",
    sections: [
      {
        id: "how-it-works",
        heading: "From text to a graph you can query",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Chunks" },
                { label: "LLM extraction", sub: "entities, relations, claims", highlight: true },
                { label: "Entity resolution", sub: "merge 'ACME' and 'Acme Corp'" },
                { label: "Graph store", sub: "nodes, edges, source chunk ids" },
                { label: "Communities", sub: "clusters + LLM summaries" },
              ],
              edges: ["extract", "deduplicate", "load", "summarise"],
            },
            caption:
              "Indexing is the expensive part. Every edge should keep a pointer to the chunk it came from, so graph answers can still cite real text.",
          },
          {
            type: "p",
            text: "Microsoft's GraphRAG adds a step that makes it distinctive: it detects communities (densely connected groups of entities) and has an LLM write a summary for each, at several levels of granularity. Its **local search** starts from entities mentioned in the question and gathers their neighbourhood plus related chunks. Its **global search** answers corpus-wide questions by combining the community summaries, something chunk retrieval cannot do because no single chunk contains the answer.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: a multi-hop question",
        blocks: [
          {
            type: "p",
            text: "Suppose three documents say: \"Ana Novak leads the payments team\", \"The payments team owns the billing-service\" and \"Incident 231 was caused by a timeout in billing-service\". The question \"Which incidents affected systems owned by Ana's team?\" has no single matching chunk. In a graph it is a two-hop path.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Neo4j: follow relationships, then fetch the supporting chunks for citations",
            source: `from neo4j import GraphDatabase

driver = GraphDatabase.driver("bolt://localhost:7687", auth=("neo4j", NEO4J_PASSWORD))

QUERY = """
MATCH (p:Person {name: $person})-[:LEADS]->(t:Team)-[:OWNS]->(s:System)
MATCH (i:Incident)-[r:AFFECTED]->(s)
RETURN t.name AS team, s.name AS system, i.id AS incident,
       r.source_chunk AS chunk_id
ORDER BY i.id
"""

with driver.session() as session:
    rows = session.run(QUERY, person="Ana Novak").data()

# [{'team': 'payments', 'system': 'billing-service',
#   'incident': 'INC-231', 'chunk_id': 'postmortems#14'}]

evidence = [load_chunk(r["chunk_id"]) for r in rows]     # real text for the prompt
answer = llm_answer(question, context=evidence, facts=rows)`,
          },
          {
            type: "p",
            text: "In practice you do not hand-write a Cypher query per question. Either the LLM generates the query from the graph schema (validate it and run it with read-only credentials), or you use entity linking to find start nodes and expand a fixed number of hops automatically.",
          },
        ],
      },
      {
        id: "when",
        heading: "When it is worth it",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Graph retrieval fits",
                items: [
                  "Multi-hop questions across documents",
                  "\"What are the themes across everything?\"",
                  "Domains built on relationships: org charts, supply chains",
                  "Investigations and due-diligence research",
                ],
                highlight: true,
              },
              right: {
                title: "Plain chunk RAG fits",
                items: [
                  "Single-fact lookups in one document",
                  "Fast-changing content that must be re-indexed often",
                  "Tight indexing budgets",
                  "Teams without capacity to maintain a graph",
                ],
              },
              note: "Many systems combine both: vector search for passages, graph for relationships.",
            },
            caption:
              "GraphRAG is a specialised tool. Use it when your evaluation shows failures that come from missing connections, not from poor chunk matching.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Skipping entity resolution: duplicate nodes split the graph and break multi-hop paths.",
              "Letting the extractor invent free-form relation types; define a small schema of allowed types.",
              "Running LLM-generated graph queries with write permissions.",
              "Forgetting provenance: graph facts without source chunk ids cannot be cited or corrected.",
              "Underestimating cost: extraction and community summaries need many LLM calls, repeated on updates.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Graph-based retrieval appears in research and intelligence tools, compliance and fraud investigations, enterprise knowledge assistants that answer \"who knows about X\" questions, and analytics over large sets of reports. Graph databases such as Neo4j offer integrations for LLM pipelines, and open-source implementations including Microsoft's GraphRAG make it easier to try on your own corpus before committing to it.",
          },
        ],
      },
    ],
    takeaways: [
      "GraphRAG extracts entities and relations into a graph and retrieves by traversing it.",
      "It targets multi-hop and corpus-wide questions that chunk similarity misses.",
      "Entity resolution, a fixed relation schema and provenance are essential.",
      "Indexing is expensive; combine it with vector retrieval and adopt it when evals justify it.",
    ],
  },

  "rag-18": {
    minutes: 5,
    intro:
      "Agentic RAG turns retrieval from a fixed step into a decision the model makes. Instead of always running one search before answering, an LLM agent gets search tools and decides whether to search, which tool to use, what query to send, whether the results are enough and what to look up next. This handles questions that a single lookup cannot: comparisons, multi-step research, ambiguous requests and questions that need both documents and live data. It also brings the classic agent problems: more calls, more latency, and behaviour that is harder to predict and test.",
    sections: [
      {
        id: "how-it-works",
        heading: "The loop",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["User", "Agent (LLM)", "Search tools"],
              highlight: 1,
              steps: [
                { from: 0, to: 1, label: "compare 2024 vs 2025 bonus" },
                { from: 1, to: 2, label: "search_docs(\"bonus policy 2024\")" },
                { from: 2, to: 1, label: "chunks from 2024 policy", reply: true },
                { from: 1, to: 2, label: "search_docs(\"bonus policy 2025\")" },
                { from: 2, to: 1, label: "chunks from 2025 policy", reply: true },
                { from: 1, to: 1, label: "enough evidence? yes, stop searching" },
                { from: 1, to: 0, label: "comparison with citations", reply: true },
              ],
            },
            caption:
              "The model plans its own searches, reads the results and decides when to stop. A fixed pipeline would have run one search with the whole question.",
          },
          {
            type: "p",
            text: "Under the hood this is ordinary tool use: you describe tools with a name, a description and a JSON schema for the input; the model returns a tool call; your code executes it and sends the result back; the loop repeats until the model answers without calling a tool or a limit is reached.",
          },
        ],
      },
      {
        id: "tools",
        heading: "Designing the tools",
        blocks: [
          {
            type: "table",
            caption: "A typical toolset for an agentic RAG assistant",
            headers: ["Tool", "Input", "Use"],
            rows: [
              ["`search_docs`", "`query`, optional `doc_type`, `since`", "Hybrid search over the knowledge base"],
              ["`read_document`", "`doc_id`, optional `section`", "Fetch a full section once a hit looks promising"],
              ["`query_database`", "A constrained, parameterised query", "Numbers that live in tables, not text"],
              ["`web_search`", "`query`", "Public or very recent information, if allowed"],
            ],
          },
          {
            type: "list",
            style: "do",
            items: [
              "Write tool descriptions for the model: say when to use the tool and when not to.",
              "Return compact results with ids, titles and short snippets; let the agent fetch more if needed.",
              "Enforce tenant and permission filters inside the tool, never as a parameter the model controls.",
              "Return helpful errors (\"no results; try broader terms\") instead of empty strings.",
            ],
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: guardrails around the loop",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Budgets for steps and tokens, deduplicated queries and a trace of every call",
            source: `MAX_STEPS, MAX_RESULT_TOKENS = 6, 12_000

def run_agent(question: str, user) -> str:
    messages = [{"role": "user", "content": question}]
    seen_queries: set[str] = set()
    spent = 0
    for step in range(MAX_STEPS):
        reply = llm(messages=messages, tools=TOOLS, system=AGENT_SYSTEM)
        messages.append({"role": "assistant", "content": reply.content})
        calls = [b for b in reply.content if b.type == "tool_use"]
        if not calls:
            return text_of(reply)                     # the agent chose to answer

        results = []
        for call in calls:
            q = call.input.get("query", "").strip().lower()
            if q and q in seen_queries:
                output = "You already ran this search. Use earlier results or change the query."
            else:
                seen_queries.add(q)
                output = run_tool(call.name, call.input, user=user)   # filters applied here
            spent += count_tokens(output)
            trace(step=step, tool=call.name, input=call.input, tokens=spent)
            results.append({"type": "tool_result", "tool_use_id": call.id, "content": output})
        messages.append({"role": "user", "content": results})

        if spent > MAX_RESULT_TOKENS:
            messages.append({"role": "user", "content": "Budget reached. Answer now with what you have."})
    return text_of(llm(messages=messages, system=AGENT_SYSTEM))   # final answer without tools`,
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Fixed RAG pipeline",
                items: [
                  "One retrieval, one generation",
                  "Predictable latency and cost",
                  "Easy to test component by component",
                  "Struggles with multi-step questions",
                ],
              },
              right: {
                title: "Agentic RAG",
                items: [
                  "Several searches, chosen by the model",
                  "Variable latency and cost per question",
                  "Needs evals on whole trajectories",
                  "Handles comparisons and research tasks",
                ],
                highlight: true,
              },
              note: "A router can send simple questions to the fixed pipeline and hard ones to the agent.",
            },
            caption:
              "Agentic retrieval buys flexibility with predictability. Most products use both, routed by question difficulty.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Retrieved text is untrusted input",
            text: "Documents and web pages the agent reads can contain instructions aimed at the model. Keep tools read-only where possible, require confirmation for actions with side effects, and never let retrieved text change which data a user may access.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Research assistants that browse and read many sources, coding agents that search a repository before editing, and enterprise copilots that combine document search with database lookups are all agentic RAG. Teams that run them in production rely on tracing tools to inspect each step, and on evaluation sets that check both the final answer and whether the agent searched sensibly.",
          },
        ],
      },
    ],
    takeaways: [
      "Agentic RAG gives search tools to an LLM that decides when and how to retrieve.",
      "It handles multi-step and comparison questions a single lookup misses.",
      "Put limits on steps and tokens, deduplicate searches and trace every call.",
      "Enforce permissions inside tools and treat retrieved text as untrusted.",
      "Route only hard questions to the agent to control cost and latency.",
    ],
  },

  "rag-19": {
    minutes: 4,
    intro:
      "Recall@k measures how much of the relevant evidence your retriever finds in its top k results. If a question has two chunks that contain the answer and one of them appears in the top 5, Recall@5 for that question is 0.5. It is the first number to track in a RAG system because it is an upper bound on what generation can achieve: the model cannot use a chunk it never sees. It is also cheap to compute, so you can run it on every change to chunking, embeddings, filters or fusion and know within minutes whether you made retrieval better or worse.",
    sections: [
      {
        id: "definition",
        heading: "The definition, precisely",
        blocks: [
          {
            type: "p",
            text: "For one query: Recall@k = (number of relevant items in the top k) / (total number of relevant items). Average it over all queries in your test set. Some teams use the simpler **hit rate@k** instead: 1 if at least one relevant item is in the top k, else 0. Hit rate is easier to label for and fine when one supporting chunk is enough; recall is stricter when answers need several pieces of evidence.",
          },
          {
            type: "table",
            caption: "One query, two relevant chunks (c12 and c40)",
            headers: ["Retrieved ranking", "Recall@3", "Recall@5", "Hit rate@3"],
            rows: [
              ["c40, c7, c12, c3, c9", "2/2 = 1.0", "2/2 = 1.0", "1"],
              ["c7, c3, c40, c9, c1", "1/2 = 0.5", "1/2 = 0.5", "1"],
              ["c7, c3, c9, c1, c12", "0/2 = 0.0", "1/2 = 0.5", "0"],
            ],
          },
        ],
      },
      {
        id: "golden-set",
        heading: "Building the golden set",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Collect questions", sub: "real logs, support tickets, experts" },
                { label: "Label evidence", sub: "which docs / passages answer each", highlight: true },
                { label: "Run retriever", sub: "same k as your prompt uses" },
                { label: "Score + compare", sub: "per change, per query type" },
              ],
              edges: ["for each", "search", "measure"],
            },
            caption:
              "Labelling is the expensive part and the valuable part. A few dozen carefully labelled questions are enough to catch most regressions.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Use real user wording where you can; questions written by the people who wrote the documents are too easy.",
              "Mix question types: exact identifiers, paraphrased questions, multi-part questions, questions with no answer.",
              "Label at document or passage level (document id plus page or heading), so re-chunking does not invalidate labels.",
              "LLM-generated questions from your chunks are a useful supplement, but review them; they tend to copy the chunk's wording.",
            ],
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: comparing two configurations",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Label-robust recall: a hit is a retrieved chunk from a relevant (doc, page)",
            source: `import json
from statistics import mean

golden = [json.loads(line) for line in open("golden.jsonl")]
# {"q": "How many days do I have to submit receipts?",
#  "relevant": [["travel_policy", 4]], "type": "paraphrase"}

def recall_at_k(results: list[dict], relevant: list[list], k: int) -> float:
    wanted = {tuple(r) for r in relevant}
    found = {(r["doc_id"], r["page"]) for r in results[:k]} & wanted
    return len(found) / len(wanted)

def evaluate(search, k: int = 5) -> dict[str, float]:
    by_type: dict[str, list[float]] = {}
    for item in golden:
        score = recall_at_k(search(item["q"], limit=k), item["relevant"], k)
        by_type.setdefault(item["type"], []).append(score)
    report = {t: round(mean(s), 3) for t, s in by_type.items()}
    report["all"] = round(mean(x for s in by_type.values() for x in s), 3)
    return report

print("vector only:", evaluate(vector_search))
print("hybrid     :", evaluate(hybrid_search))`,
          },
          {
            type: "p",
            text: "Report results per question type. An overall improvement can hide a regression on, for example, identifier questions, which may be exactly the ones your users complain about.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls when reading the number",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Choosing a k larger than what reaches the LLM. Recall@50 looks great but the prompt only holds 5 chunks.",
              "Ignoring order: Recall@k treats rank 1 and rank k the same. Pair it with MRR or nDCG.",
              "Tuning on the same small set until it is perfect; keep a held-out set to confirm.",
              "Leaving unanswerable questions out; you need them to test \"I don't know\" behaviour later.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Measure two k values",
            text: "Track recall at the candidate size (for example k = 40 before reranking) and at the prompt size (k = 5 after reranking). The first tells you if retrieval finds the evidence; the second tells you if it survives to the prompt.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Teams run retrieval evals in CI whenever ingestion or search code changes, and block merges on large regressions. Dashboards track recall per document source so that a broken parser for one source shows up quickly. When users report a bad answer, the question and its correct source are added to the golden set, which grows into the team's most valuable test asset.",
          },
        ],
      },
    ],
    takeaways: [
      "Recall@k is the share of relevant items found in the top k results.",
      "It caps answer quality: generation cannot use evidence that was not retrieved.",
      "Build a hand-labelled golden set with real questions and passage-level labels.",
      "Use the k that matches your prompt, and also check it before reranking.",
      "Pair it with ranking metrics, because recall ignores order.",
    ],
  },

  "rag-20": {
    minutes: 5,
    intro:
      "MRR and nDCG are ranking metrics: they reward a retriever for putting the right results near the top, not just somewhere in the list. That matters in RAG because only the first few chunks reach the LLM, models pay more attention to some positions than others, and every extra chunk costs tokens. Recall@k tells you whether the evidence is there; MRR and nDCG tell you whether it is where it counts. You use them to tune rerankers, fusion weights and query rewriting, where coverage stays the same but order changes.",
    sections: [
      {
        id: "mrr",
        heading: "MRR: how soon is the first good result?",
        blocks: [
          {
            type: "p",
            text: "For each query, the reciprocal rank is `1 / rank` of the first relevant result: 1 if it is first, 0.5 if second, 0.33 if third, and 0 if none appears within the cut-off. MRR is the mean over all queries. It fits tasks where one good hit is enough, such as finding the right FAQ answer or the right manual page. It ignores everything after the first relevant result.",
          },
          {
            type: "table",
            caption: "Three queries, MRR = (1 + 0.5 + 0) / 3 = 0.5",
            headers: ["Query", "Ranks of relevant results", "Reciprocal rank"],
            rows: [
              ["\"reset 2FA\"", "1", "1.0"],
              ["\"refund window\"", "2, 4", "0.5"],
              ["\"VAT on invoices\"", "none in top 10", "0.0"],
            ],
          },
        ],
      },
      {
        id: "ndcg",
        heading: "nDCG: graded relevance with a position discount",
        blocks: [
          {
            type: "p",
            text: "nDCG handles two things MRR cannot: several relevant results and degrees of relevance. Each result gets a gain (for example 3 = answers the question, 1 = related background, 0 = irrelevant). DCG@k adds the gains, dividing each by `log2(rank + 1)`, so later positions count less. nDCG divides that by the DCG of the ideal ordering, which gives a score from 0 to 1 that is comparable across queries with different numbers of relevant items.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Graded labels", sub: "gain per result: 0, 1, 2, 3" },
                { label: "DCG@k", sub: "sum of gain / log2(rank + 1)" },
                { label: "Ideal DCG@k", sub: "same gains, best possible order" },
                { label: "nDCG@k", sub: "DCG / ideal, from 0 to 1", highlight: true },
              ],
              edges: ["discount", "compare", "normalise"],
            },
            caption:
              "Normalising by the ideal ordering makes queries comparable: a perfect ranking scores 1 whether a query has one relevant chunk or five.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: did the reranker help?",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Same candidates, two orders: before and after reranking",
            source: `import math
from statistics import mean

def reciprocal_rank(ids: list[str], relevant: set[str], k: int = 10) -> float:
    for rank, doc_id in enumerate(ids[:k], start=1):
        if doc_id in relevant:
            return 1 / rank
    return 0.0

def ndcg(ids: list[str], gains: dict[str, int], k: int = 5) -> float:
    dcg = sum(gains.get(d, 0) / math.log2(r + 1) for r, d in enumerate(ids[:k], start=1))
    ideal = sorted(gains.values(), reverse=True)[:k]
    idcg = sum(g / math.log2(r + 1) for r, g in enumerate(ideal, start=1))
    return dcg / idcg if idcg else 0.0

# One labelled query: c4 fully answers (3), c9 is useful background (1)
gains = {"c4": 3, "c9": 1}
before = ["c2", "c9", "c7", "c4", "c1"]          # hybrid search order
after  = ["c4", "c9", "c2", "c7", "c1"]          # after the cross-encoder

for name, ids in (("before", before), ("after", after)):
    print(name,
          "RR =", round(reciprocal_rank(ids, set(gains)), 2),
          "nDCG@5 =", round(ndcg(ids, gains), 2))
# before RR = 0.5  nDCG@5 = 0.53
# after  RR = 1.0  nDCG@5 = 1.0

# Over a golden set: mean(...) of each metric, reported with k.`,
          },
          {
            type: "p",
            text: "Recall@5 is identical for both orders, because the same chunks are in the top 5. Only the ranking metrics show what the reranker achieved, which is exactly why you need them alongside recall.",
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing between them",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "MRR",
                items: [
                  "Only the first relevant result counts",
                  "Binary labels are enough",
                  "Easy to explain to stakeholders",
                  "Fits FAQ-style, single-answer search",
                ],
              },
              right: {
                title: "nDCG@k",
                items: [
                  "Every relevant result in the top k counts",
                  "Supports graded relevance",
                  "Penalises good results buried low",
                  "Fits answers built from several chunks",
                ],
                highlight: true,
              },
            },
            caption:
              "Most RAG teams report Recall@k for coverage plus one ranking metric. Pick MRR for single-answer lookups and nDCG when answers combine several chunks.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Reporting nDCG without its k; nDCG@5 and nDCG@10 are different numbers.",
              "Comparing scores computed on different golden sets or label schemes.",
              "Inventing graded labels inconsistently; write a short guideline for what 3, 2, 1 and 0 mean.",
              "Optimising ranking metrics while recall drops; check both together.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "In real AI products",
        blocks: [
          {
            type: "p",
            text: "Search and RAG teams use ranking metrics to decide between rerankers, to tune fusion weights and candidate counts, and to justify the latency a reranker adds. Evaluation libraries for retrieval and RAG compute them for you, but the labels and the choice of k remain your decisions, and they matter more than which library you use.",
          },
        ],
      },
    ],
    takeaways: [
      "MRR averages 1 / rank of the first relevant result; it suits single-answer lookups.",
      "nDCG@k uses graded relevance with a log position discount, normalised by the ideal order.",
      "Ranking metrics reveal reranker gains that Recall@k cannot see.",
      "Always report k and use consistent labelling guidelines.",
    ],
  },
};

export default deepDives;
