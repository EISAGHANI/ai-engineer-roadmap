import type { CustomQuiz } from "../types";

/**
 * Access Control in RAG (security-17): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (LLM08:2025 Vector and Embedding Weaknesses), Azure AI Search (Security Filter Pattern),
 * RAG with Access Control, The Right Approach to Authorization in RAG, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Documents in SharePoint have proper permissions, yet the new RAG assistant answers from files the user could never open. Why does RAG break permissions by default?",
      options: [
        "Embedding models strip metadata, so permissions cannot be stored with vectors",
        "SharePoint hides permissions from APIs, so no pipeline can read them at all",
        "Copying text into chunks and embeddings leaves the source's access rules behind",
        "LLMs ignore permission metadata in the prompt, so they leak restricted text",
      ],
      correctAnswer: 2,
      explanation:
        "The index is a flattened copy of the content; unless permission metadata travels with every chunk and is used in every query, anyone who can ask can reach everything.",
    },
    {
      prompt:
        "Why apply permission filters inside the vector search rather than fetching the top-k and removing restricted chunks afterwards?",
      options: [
        "Restricted text never leaves the index, so it cannot leak via logs or caches",
        "Post-filtering is not supported by any vector database available today",
        "Filtering inside the search makes embeddings smaller and so cheaper to store",
        "Pre-filtering lets the model see restricted chunks without quoting them",
      ],
      correctAnswer: 0,
      explanation:
        "Post-filtering loads restricted text first, where it may be logged, cached or traced; pre-filtering means it is never retrieved for this user.",
    },
    {
      prompt:
        "Search returns the top 10 chunks; the user may see only 3 of them. How many chunks reach the prompt with post-filtering, and with pre-filtering (assuming at least 10 allowed matches exist)?",
      options: [
        "10 with post-filtering, 3 with pre-filtering",
        "3 with post-filtering, 3 with pre-filtering",
        "7 with post-filtering, 10 with pre-filtering",
        "3 with post-filtering, 10 with pre-filtering",
      ],
      correctAnswer: 3,
      explanation:
        "Post-filtering removes 7 of the 10 hits, leaving 3; pre-filtering ranks only allowed chunks, so all 10 slots are filled. Post-filtering starves results.",
    },
    {
      prompt:
        "Why are group-based access lists on chunks usually preferred over per-user lists?",
      options: [
        "Group lists are encrypted, so users cannot see the document's audience",
        "Membership changes are made once in the directory, not on every chunk",
        "Per-user lists are not allowed by vector databases for privacy reasons",
        "Group lists make embeddings more accurate for that team's vocabulary",
      ],
      correctAnswer: 1,
      explanation:
        "When someone joins a team, updating their group membership grants access to all the team's chunks without rewriting each one's ACL.",
    },
    {
      prompt:
        "In the SQL example, $2 holds the user's groups for the filter allowed_groups && $2::text[]. Where must that value come from?",
      options: [
        "The user's question, parsed by the model each time",
        "A tool argument that the model fills in when needed",
        "The verified login session, resolved on the server",
        "A hidden field in the browser that the client sends",
      ],
      correctAnswer: 2,
      explanation:
        "Filter values from the prompt, a model-filled argument or the client can be manipulated; group and tenant must come from authenticated identity.",
    },
  ],
  [
    {
      prompt:
        "Permissions are synced from the source system using change notifications plus a periodic full reconciliation. Why both?",
      options: [
        "Notifications only cover new files, so deletions require reconciliation",
        "Notifications are fast but can be missed; reconciliation catches the gaps",
        "Reconciliation is needed to re-embed the text whenever permissions change",
        "Notifications are required by law, while reconciliation is for performance",
      ],
      correctAnswer: 1,
      explanation:
        "Event-driven sync keeps ACLs fresh within moments, and a full pass repairs anything lost to dropped events or outages, especially removals.",
    },
    {
      prompt:
        "For highly sensitive collections, the assistant re-checks access against the source system before showing each citation. What does this add?",
      options: [
        "Faster answers, because citations are served from cache",
        "Better ranking, because the source system reorders hits",
        "Smaller prompts, because citations replace chunk text",
        "A second check that catches stale ACLs in the index",
      ],
      correctAnswer: 3,
      explanation:
        "Belt and braces: even if the index's copy of the permissions is out of date, the live source system has the final say before anything is shown.",
    },
    {
      prompt:
        "How should a team test that its RAG access control works?",
      options: [
        "Test personas in different groups and tenants, asserted in CI",
        "Ask the model whether it would ever reveal restricted documents",
        "Check that the vector index has a tenant_id column on every row",
        "Run a load test and confirm latency stays under the target",
      ],
      correctAnswer: 0,
      explanation:
        "Create test users with different rights, ask the same questions, and assert each sees only what they should; run it on every change.",
    },
    {
      prompt:
        "With a very selective permission filter, a filtered approximate-nearest-neighbour search returns fewer than k results, although many allowed matches exist. What is a likely cause?",
      options: [
        "Selective filters make cosine similarity negative, so allowed chunks drop out",
        "The embedding model refuses to embed queries from users with few permissions",
        "The ANN index collects a limited candidate set, and the filter removes most",
        "Vector stores cap filtered searches at one result per group in the filter",
      ],
      correctAnswer: 2,
      explanation:
        "Depending on the store, filters may be applied to a bounded candidate list from the approximate index; check how your store handles filtered search so recall does not silently drop.",
    },
    {
      prompt:
        "When might separate indexes per tenant be worth their cost compared with one shared index filtered by tenant_id?",
      options: [
        "When tenants are small, since filtered search is slow on small indexes",
        "When stronger isolation is required, accepting more indexes to operate",
        "Always, since a shared index cannot be filtered by tenant at query time",
        "Never, since separate indexes give exactly the same isolation guarantees",
      ],
      correctAnswer: 1,
      explanation:
        "Physical separation removes the chance that a missing filter leaks across tenants, but multiplies indexes to build, monitor and migrate.",
    },
  ],
  [
    {
      prompt:
        "An engineer moved from the M&A team to support a month ago, but the assistant still answers her questions from M&A documents. What is the most likely cause?",
      options: [
        "The model memorised the M&A documents during training",
        "Her questions are phrased like an M&A team member's",
        "The vector index ranks recently viewed files higher",
        "Stale ACLs: her group change was never synced to the index",
      ],
      correctAnswer: 3,
      explanation:
        "Permissions change at the source; if the index's copy is not re-synced (and caches not invalidated), removed access lingers.",
    },
    {
      prompt:
        "Filters on chunks are correct, but users see content from restricted board minutes. The team finds a 'document summaries' collection built from all files. What went wrong?",
      options: [
        "Derived summaries were stored without the source document's ACL",
        "Summaries are shorter, so they always pass similarity thresholds",
        "The board minutes were too large to chunk, so they leaked whole",
        "The model inferred the minutes from other documents it was given",
      ],
      correctAnswer: 0,
      explanation:
        "Anything derived from a restricted document, such as summaries, cached answers or extracted facts, must inherit its permissions.",
    },
    {
      prompt:
        "A user's groups are ['employees', 'engineering']. A chunk has allowed_groups = ['finance', 'engineering']. With the filter allowed_groups && $2::text[], is the chunk eligible?",
      options: [
        "No, because the user is not in 'finance'",
        "Yes, because the arrays share 'engineering'",
        "No, because the arrays are not identical",
        "Yes, because every user is in 'employees'",
      ],
      correctAnswer: 1,
      explanation:
        "&& is the array overlap operator: a chunk is eligible when at least one of the user's groups appears in its allowed_groups.",
    },
    {
      prompt:
        "An ACL sync bug is found that may have exposed restricted chunks for two weeks. What record lets you tell which users actually received which chunks?",
      options: [
        "The vector index itself, which stores each chunk's readers",
        "The model provider's logs, which list documents it has read",
        "The ACL sync job's logs, which list each permission update",
        "Audit logs of retrieval with user and returned chunk ids",
      ],
      correctAnswer: 3,
      explanation:
        "Logging retrieval events with user and chunk ids turns 'who might have seen this' into a query, which you need for impact assessment and notification.",
    },
    {
      prompt:
        "The example recommends a GIN index on allowed_groups. Why?",
      options: [
        "So permission filtering stays fast as the table grows",
        "So the embeddings are recomputed whenever groups change",
        "So the similarity search ignores chunks from other tenants",
        "So the groups are encrypted at rest inside the database",
      ],
      correctAnswer: 0,
      explanation:
        "Filters run on every query; indexing the filter columns keeps pre-filtering cheap, so there is no performance excuse to post-filter.",
    },
  ],
];

export default quiz;
