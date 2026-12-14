import type { CustomQuiz } from "../types";

/**
 * SQL vs NoSQL (backend-08): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, PostgreSQL docs (Tutorial; JSON types; foreign keys).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Which statement best captures the core difference in how you design for a relational database versus most NoSQL stores?",
      options: [
        "SQL models the data and allows new questions later; NoSQL models known queries",
        "SQL models the queries up front; NoSQL models the data and allows any question",
        "SQL stores data on disk while NoSQL keeps every record in memory at all times",
        "SQL needs one server per table, while NoSQL keeps all tables on a single node",
      ],
      correctAnswer: 0,
      explanation:
        "Relational schemas describe the data and let you join and aggregate in new ways; most NoSQL stores are shaped around access patterns you know, so unplanned questions get expensive.",
    },
    {
      prompt:
        "A chat assistant has tenants, users, conversations and messages, plus per-message extras (tool calls, citations) whose shape changes often. You will need reports like 'tokens per tenant this month'. What is a good default?",
      options: [
        "A document store, nesting each tenant's whole history inside one document",
        "A key-value store, with one key per message and reports computed in Python",
        "A graph database, since messages and conversations form a set of edges",
        "Postgres tables for the relations, with a JSONB column for the extras",
      ],
      correctAnswer: 3,
      explanation:
        "The relations and reporting needs are relational, while JSONB gives document-style flexibility for fields that change often, all in one transactional database.",
    },
    {
      prompt:
        "Which data is the most natural fit for a key-value store such as Redis rather than your main relational database?",
      options: [
        "Invoices and credit balances that auditors must be able to reconcile",
        "Per-user rate-limit counters that expire after a minute",
        "Tenants, users and role assignments used in permission checks",
        "Documents and chunk metadata joined in analytics queries",
      ],
      correctAnswer: 1,
      explanation:
        "Ephemeral, keyed data such as counters, caches and sessions suits a fast key-value store; data that needs joins, constraints and durability belongs in the relational database.",
    },
    {
      prompt:
        "Charging credits must decrement a balance and insert a usage row together, and the balance must never go negative. Why does a relational database fit this well?",
      options: [
        "It stores numbers more compactly than document stores do",
        "It keeps every row in memory, so updates cannot be lost",
        "Multi-row transactions and CHECK constraints are enforced by the database",
        "It retries failed writes automatically until both of them succeed",
      ],
      correctAnswer: 2,
      explanation:
        "The database guarantees both writes commit or neither does, and constraints such as CHECK (credits >= 0) hold for every writer, not just well-behaved code.",
    },
    {
      prompt:
        "Many distributed NoSQL systems scale writes by partitioning data across nodes. What do they commonly give up in exchange?",
      options: [
        "The ability to store more than one field per record",
        "Transactions across partitions, or strong consistency on every read",
        "Durability, since partitioned data is never written to disk",
        "The ability to look up a single record by its primary key",
      ],
      correctAnswer: 1,
      explanation:
        "Spreading data over nodes makes cross-partition transactions costly, so many offer single-item or single-partition transactions or eventually consistent reads.",
    },
  ],
  [
    {
      prompt:
        "Two years into using a document store, a new field priority was added. Old documents lack it, and some have the typo prioirty. What would have prevented this class of bug?",
      options: [
        "Switching to a key-value store, which rejects documents with unknown keys",
        "Adding more replicas so that every document is copied at least three times",
        "Validating documents on write (e.g. with Pydantic) and versioning the format",
        "Storing every field as a string so that type mismatches cannot happen",
      ],
      correctAnswer: 2,
      explanation:
        "A schemaless store accepts any shape, so the schema lives in your code; validating on write and versioning documents keeps old and malformed shapes under control.",
    },
    {
      prompt:
        "A document store embeds the tenant's name in 10,000 document records. The tenant renames itself, and a week later some documents show the old name. What is the root issue?",
      options: [
        "Duplicated data drifted; one copy should be the source of truth",
        "The store's eventual consistency will fix the names within a month",
        "Document stores cannot update string fields after they are written",
        "The tenant name was too long to index, so some updates were skipped",
      ],
      correctAnswer: 0,
      explanation:
        "Denormalised copies must all be updated together, and partial updates leave them out of sync; decide which copy is the truth and derive the others from it.",
    },
    {
      prompt:
        "Your dedicated vector database becomes corrupted. In a well-designed AI backend, how do you recover?",
      options: [
        "Restore it from the cache, which holds every embedding as a backup",
        "Ask users to re-upload their documents so they can be re-embedded",
        "Accept the loss, since vector indexes are the only copy of chunk text",
        "Rebuild it from the chunks and files kept in Postgres and object storage",
      ],
      correctAnswer: 3,
      explanation:
        "Vector indexes and caches should be derived copies you can rebuild; the source of truth for files, chunks and metadata lives in Postgres and S3.",
    },
    {
      prompt:
        "A startup with 5,000 users plans to adopt a wide-column database 'because we'll need web scale'. What does the concept's guidance suggest?",
      options: [
        "Use it, since migrating later from Postgres is generally impossible",
        "Start with Postgres; it handles far more load than most products need",
        "Use both from day one and write every record to each of them",
        "Use SQLite in production, since it scales identically to Postgres",
      ],
      correctAnswer: 1,
      explanation:
        "Choosing a database for imagined scale adds complexity and loses joins and constraints; Postgres comfortably serves most products, and you can add specialised stores later.",
    },
    {
      prompt:
        "Users upload 40 MB PDFs that your RAG pipeline parses. Where should the original files live?",
      options: [
        "In a BYTEA column of the documents table, next to the metadata",
        "In Redis, so the parser can read them from memory quickly",
        "In a JSONB column, base64-encoded for easy transport",
        "In object storage such as S3, with the database storing the key",
      ],
      correctAnswer: 3,
      explanation:
        "Object storage is cheap and durable for large blobs, while the database keeps the small, queryable record that points to the object key.",
    },
  ],
  [
    {
      prompt:
        "Reading this query: SELECT t.name, count(*) AS docs FROM documents d JOIN tenants t ON t.id = d.tenant_id WHERE d.created_at > now() - interval '30 days' GROUP BY t.name ORDER BY docs DESC; What does it return?",
      options: [
        "Every tenant, including those with no documents, sorted by name",
        "Each tenant with documents in the last 30 days and its count, largest first",
        "The 30 most recent documents for each tenant, newest first",
        "One row with the total number of documents across all tenants",
      ],
      correctAnswer: 1,
      explanation:
        "The inner join keeps only tenants that have matching recent documents, GROUP BY counts them per tenant name, and ORDER BY docs DESC puts the largest first.",
    },
    {
      prompt:
        "documents has metadata JSONB DEFAULT '{}'. What is this column good for in an otherwise relational schema?",
      options: [
        "Replacing the primary key so documents can be looked up by any field",
        "Storing the core relations so foreign keys are no longer necessary",
        "Semi-structured fields that vary by source, still queryable with SQL",
        "Keeping embeddings, since JSONB arrays support nearest-neighbour search",
      ],
      correctAnswer: 2,
      explanation:
        "JSONB holds flexible, document-style attributes (source, page count, tags) inside a relational row, and Postgres can query and index them.",
    },
    {
      prompt:
        "A team picks a NoSQL store 'so we don't have to design a schema'. A year later, what has usually happened?",
      options: [
        "The schema now lives in application code that must handle every past shape",
        "The database inferred a schema automatically and enforces it on new writes",
        "The data has become fully relational, so joins work without any changes",
        "Nothing; schemaless stores never need to know what fields records contain",
      ],
      correctAnswer: 0,
      explanation:
        "Every reader still assumes a shape; without a database schema, that knowledge is scattered through the code, which must cope with all old variants.",
    },
    {
      prompt:
        "In a key-value store designed around user_id lookups, product asks for 'all users who signed up from Germany last week'. What typically happens?",
      options: [
        "The store answers instantly, since every attribute is indexed by default",
        "The store rejects the query because country is not a primary key",
        "The store converts the request into a SQL join behind the scenes",
        "It needs a full scan, or a secondary index you design up front",
      ],
      correctAnswer: 3,
      explanation:
        "Stores optimised for known access patterns make unplanned queries expensive; a new question needs a scan or a new index or table built for that pattern.",
    },
    {
      prompt:
        "documents.tenant_id is declared REFERENCES tenants(id) with no ON DELETE clause. What happens when you DELETE tenant 7 while documents still reference it?",
      options: [
        "The tenant is deleted and its documents are deleted with it",
        "The tenant is deleted and the documents' tenant_id becomes NULL",
        "The DELETE fails with a foreign-key violation",
        "The DELETE succeeds and the documents keep the stale id",
      ],
      correctAnswer: 2,
      explanation:
        "The default action (NO ACTION) refuses deletes that would leave orphans; cascading or nulling only happens if you declare ON DELETE CASCADE or SET NULL.",
    },
  ],
];

export default quiz;
