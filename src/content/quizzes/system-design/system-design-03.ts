import type { CustomQuiz } from "../types";

/**
 * Semantic Caching (system-design-03): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-03 deep dive (hit path, threshold sweep, scoping keys, guards, when it pays off),
 * Redis docs (RedisVL LLM cache).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What happens on the hit path of a semantic cache for an incoming question?",
      options: [
        "The question is hashed, and the stored answer is returned only if the hash matches byte for byte",
        "It is embedded, matched to the nearest cached question in scope, and served if above a threshold",
        "The LLM drafts an answer, which is compared with cached answers and replaced by the closest one",
        "It is sent to the model with the cached answers in the prompt so the model can choose one to reuse",
      ],
      correctAnswer: 1,
      explanation:
        "The cache is a small vector index: embed, nearest-neighbour search filtered by tenant and prompt version, and return the stored answer if the score clears the threshold, skipping the LLM.",
    },
    {
      prompt: "Compared with an exact-match cache, what does a semantic cache gain and what does it risk?",
      options: [
        "It gains lower storage costs, but risks evicting popular entries more often under load",
        "It gains exact reproducibility, but risks missing questions that differ only in spelling",
        "It gains freshness, because entries update themselves whenever the source documents change",
        "It catches paraphrases, but can return a wrong answer for questions that look alike yet differ",
      ],
      correctAnswer: 3,
      explanation:
        "Matching by meaning catches 'forgot my password' vs 'reset password', but similar-looking questions with different dates, names or negations can wrongly hit.",
    },
    {
      prompt:
        "A threshold sweep on labelled question pairs gives (hit rate / wrong-answer hits): 0.85 → 38% / 4.1%, 0.90 → 27% / 1.2%, 0.93 → 19% / 0.3%, 0.97 → 6% / 0.0%. Which threshold is the reasonable choice for a customer-support FAQ bot?",
      options: ["0.93", "0.85", "0.90", "0.97"],
      correctAnswer: 0,
      explanation:
        "0.93 keeps wrong-answer hits near zero (0.3%) while still hitting 19% of traffic; 0.85 and 0.90 serve too many wrong answers, and 0.97 barely hits at all.",
    },
    {
      prompt:
        "'Cancel my order' and 'don't cancel my order' score 0.95 similarity, above your 0.93 threshold. What cheap guard addresses this class of error?",
      options: [
        "Raise the threshold to 0.99 for every request so that only identical questions can hit",
        "Store answers under the hash of the answer text, so that opposite answers never collide",
        "Refuse a hit when negation words, numbers, dates or names differ between the two questions",
        "Embed questions with a larger model, since bigger embeddings always separate negations",
      ],
      correctAnswer: 2,
      explanation:
        "Embeddings often miss negations and differing entities; a simple check on negation words and extracted entities rejects these hits without destroying the hit rate.",
    },
    {
      prompt:
        'A cache lookup uses `filter={"tenant": tenant, "prompt_version": "v14"}`. Why include prompt_version in the filter?',
      options: [
        "Vector stores need at least two filter fields before they can use an index for search",
        "Shipping a new prompt bumps the version, so old answers become invisible without a bulk delete",
        "It lets one tenant read another tenant's answers when both are using the same prompt version",
        "The embedding model uses the prompt version as a seed, so vectors are only comparable within it",
      ],
      correctAnswer: 1,
      explanation:
        "A cached answer is valid only in the context that produced it; versioning the prompt (and documents) in the key retires stale entries safely when you change either.",
    },
  ],
  [
    {
      prompt: "Which workload is the best fit for a semantic cache?",
      options: [
        "A public documentation bot where many users ask the same few questions",
        "A banking assistant that answers questions about each user's balance",
        "A multi-turn coding chat where each reply depends on earlier messages",
        "A story generator where users expect a fresh, different tale each time",
      ],
      correctAnswer: 0,
      explanation:
        "Semantic caching pays off for repetitive, non-personal, context-free questions; personal, conversational or creative traffic needs a fresh answer.",
    },
    {
      prompt:
        "Each request first does an embedding plus vector search costing $0.0001. An LLM call costs $0.01. With a 20% hit rate, what is the expected cost per request?",
      options: ["$0.0080", "$0.0101", "$0.0081", "$0.0021"],
      correctAnswer: 2,
      explanation:
        "Every request pays $0.0001 for the lookup, and the 80% that miss also pay $0.01: 0.0001 + 0.8 × 0.01 = $0.0081, about 19% below $0.01.",
    },
    {
      prompt:
        "After launching a semantic cache on a chat assistant, the hit rate is 2% and median latency went up slightly. What is the most likely explanation?",
      options: [
        "The threshold is too low, so the cache is serving many wrong answers to users",
        "The vector index is full, so every lookup now triggers a slow eviction routine",
        "The embedding model shares the LLM's rate limit, so LLM calls are being throttled",
        "Every miss pays for an embedding and a search, and almost every request misses",
      ],
      correctAnswer: 3,
      explanation:
        "A cache adds work on every miss; with a tiny hit rate it costs more latency and money than it saves, so measure hit rate and miss overhead before declaring a win.",
    },
    {
      prompt:
        "Some teams cache the retrieved chunks for a question instead of the final answer. Why is that safer?",
      options: [
        "Chunks are smaller than answers, so the cache can hold far more of them in memory",
        "A wrong hit only changes the evidence, and the answer is still generated fresh",
        "Retrieved chunks never go stale, because documents are immutable once indexed",
        "Chunk caches do not need a similarity threshold, so they cannot return wrong hits",
      ],
      correctAnswer: 1,
      explanation:
        "Caching an intermediate result keeps much of the saving while the model still reads the actual question, so a near-miss does not produce a confidently wrong final answer.",
    },
    {
      prompt:
        "A team pre-fills the semantic cache with reviewed answers to its top 100 questions. What does this achieve beyond a normal cache?",
      options: [
        "It removes the need for a similarity threshold, since reviewed entries are always correct",
        "It lets the cache be shared across all tenants without any risk of leaking private data",
        "It trains the embedding model on those questions, so it ranks them higher in later searches",
        "Hits serve approved text instead of whatever the model happened to say the first time",
      ],
      correctAnswer: 3,
      explanation:
        "Seeding with reviewed answers makes the most frequent hits both cheap and vetted; the threshold and guards are still needed to decide what counts as the same question.",
    },
  ],
  [
    {
      prompt:
        "A B2B assistant uses one semantic cache for all customers. Company A asks about 'our Q3 revenue'; minutes later Company B asks the same. What goes wrong?",
      options: [
        "Company B gets Company A's cached answer, leaking private data across tenants",
        "Company B gets a cache miss, because the questions came from different IPs",
        "Both answers are merged by the cache into an average of the two companies",
        "Nothing, because the LLM rewrites cached answers for each requesting tenant",
      ],
      correctAnswer: 0,
      explanation:
        "Identical questions from different tenants match perfectly; without the tenant in the filter, the cache serves one customer's private answer to another.",
    },
    {
      prompt:
        "The pricing page changed yesterday, but the FAQ bot still quotes the old prices. What cache design would have prevented this?",
      options: [
        "A higher similarity threshold, so price questions no longer match cached entries",
        "A larger embedding model, so price questions map to more precise vectors",
        "Document versions in the cache key plus TTLs, cleared or bumped on re-ingestion",
        "Caching only answers that the model generated at temperature zero",
      ],
      correctAnswer: 2,
      explanation:
        "Cached answers go stale when sources change; expire entries with a TTL and include the document version so re-ingestion makes old answers invisible.",
    },
    {
      prompt:
        "To raise the hit rate, someone lowers the threshold from 0.93 to 0.85. The sweep showed wrong-answer hits rising from 0.3% to 4.1%. What is the real effect?",
      options: [
        "Costs fall with no downside, because users rephrase whenever an answer looks wrong",
        "Latency rises, because lower thresholds make every vector search scan more entries",
        "Nothing changes in quality, since the LLM double-checks every cached answer anyway",
        "About one in 25 cache hits now gives a user an answer to a different question",
      ],
      correctAnswer: 3,
      explanation:
        "At 4.1% wrong-answer hits, roughly 1 in 25 hits is wrong; the threshold trades hit rate against correctness and should be set to keep false hits near zero.",
    },
    {
      prompt: "Why is it good practice to add an exact-match cache before (or alongside) a semantic one?",
      options: [
        "Exact-match caches also catch paraphrases, so the semantic layer is just a fallback",
        "It has no false hits, is nearly free, and repeated identical questions are common",
        "Semantic caches cannot store answers until an exact-match cache has approved them",
        "Exact matching needs no tenant scoping, so it can safely be shared across users",
      ],
      correctAnswer: 1,
      explanation:
        "Many repeated questions are byte-identical; an exact cache catches them with zero risk of wrong hits, leaving the riskier semantic layer for true paraphrases.",
    },
    {
      prompt: "How can a team estimate the false-hit rate of a semantic cache once it is in production?",
      options: [
        "Compute it from the average similarity score of hits, which equals the precision",
        "Read it from the vector store's recall metric, which counts mismatched answers",
        "Sample hits for human review and track user feedback such as thumbs-down on hits",
        "Assume it is zero, because every hit already cleared the similarity threshold",
      ],
      correctAnswer: 2,
      explanation:
        "A similarity score is not a correctness label; sampled review and user feedback on cache hits are how you measure whether served answers actually fit the question.",
    },
  ],
];

export default quiz;
