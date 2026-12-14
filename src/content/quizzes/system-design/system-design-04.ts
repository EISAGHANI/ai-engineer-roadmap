import type { CustomQuiz } from "../types";

/**
 * Prefix Caching (system-design-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-04 deep dive (what gets cached, cache-friendly ordering, handbook cost example,
 * cache-hit tracking, why caches stop hitting), Anthropic Claude Docs (Prompt caching), vLLM docs.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why does changing a single token near the start of a prompt invalidate the prefix cache for everything after it?",
      options: [
        "Each later token's keys and values are computed from all tokens before it, so they all change",
        "Providers hash the whole prompt as one key, so any edit anywhere produces a different hash",
        "The tokenizer re-splits the entire prompt whenever one token changes, shifting every boundary",
        "Caches are stored per conversation, and an edit near the start opens a brand-new conversation",
      ],
      correctAnswer: 0,
      explanation:
        "The KV vectors for token 500 depend on tokens 1 to 499, so a cached block is reusable only if everything before it is byte-identical; that is why it is a prefix cache.",
    },
    {
      prompt:
        "A 50,000-token handbook is sent with 20,000 questions a day. Normal input costs $3/M tokens, cache writes $3.75/M and cache reads $0.30/M. If 200 requests write the cache and the rest read it, what is the daily handbook cost?",
      options: ["$297", "$300", "≈ $335", "$1,050"],
      correctAnswer: 2,
      explanation:
        "Writes: 200 × 50k = 10M tokens × $3.75 = $37.50. Reads: 19,800 × 50k = 990M × $0.30 = $297. Total ≈ $335, versus $3,000 without caching.",
    },
    {
      prompt: "Which prompt layout gives the most cache hits across many users of a document assistant?",
      options: [
        "Current time and user name, then system instructions, tools, document and the new question",
        "System instructions, tool definitions, the document, chat history, then the new message",
        "Retrieved chunks first, then system instructions and tools, then the new user message",
        "The new user message first, so the model reads the question before the long document",
      ],
      correctAnswer: 1,
      explanation:
        "Stable content first, variable content last: everything identical across requests forms a reusable prefix, and only the tail changes per request.",
    },
    {
      prompt: "A prefix-cache hit on a long system prompt mainly improves which two things?",
      options: [
        "Time per output token and the price of output tokens, since generation reuses past work",
        "Answer accuracy and hallucination rate, since the model has seen the prompt before",
        "Rate-limit headroom and context-window size, since cached tokens no longer count at all",
        "Time to first token and input cost, since the prefill of the shared prefix is skipped",
      ],
      correctAnswer: 3,
      explanation:
        "Caching reuses the prefill computation for the prefix, cutting TTFT and the price of cached input tokens; output tokens are still generated one by one at full price.",
    },
    {
      prompt:
        'A call sends `system=[{"text": "You answer handbook questions."}, {"text": HANDBOOK, "cache_control": {"type": "ephemeral"}}]` and `messages=[{"role": "user", "content": question}]`. What is cached for reuse?',
      options: [
        "The instruction and the handbook, i.e. everything up to the cache_control breakpoint",
        "Only the handbook block, while the short instruction before it is recomputed each time",
        "The whole request including the question, so repeated questions are answered instantly",
        "The model's final answer, so later calls with the same handbook skip generation",
      ],
      correctAnswer: 0,
      explanation:
        "The breakpoint marks the end of the cacheable prefix, which includes everything before it; the user's question comes after and is processed fresh each time.",
    },
  ],
  [
    {
      prompt:
        "A chat app re-summarises all older turns on every request to save tokens. Why does this hurt prefix caching?",
      options: [
        "Summaries are tokenized with a different vocabulary, so they cannot be cached at all",
        "Providers refuse to cache any prompt that contains assistant-written summary text",
        "Summaries make the prompt shorter than the minimum length that providers will cache",
        "Rewriting early context changes the prefix every turn, whereas pure appends reuse it",
      ],
      correctAnswer: 3,
      explanation:
        "If you only append, the whole earlier conversation is a reusable prefix; editing old turns breaks that, so compact history in larger, infrequent steps.",
    },
    {
      prompt:
        "A RAG prompt is built as: retrieved chunks, then 4,000 tokens of fixed instructions and tool definitions, then the question. How do you get cache hits?",
      options: [
        "Cache the retrieved chunks, since they are the largest part of every prompt",
        "Move the fixed instructions and tools before the chunks, which vary per query",
        "Sort the chunks alphabetically so that they appear in a stable order each time",
        "Raise the cache lifetime so that each chunk set stays cached for a whole day",
      ],
      correctAnswer: 1,
      explanation:
        "Chunks differ per question, so placing them first makes every prefix unique; with the fixed part first, at least the instructions and tools cache.",
    },
    {
      prompt:
        "An internal tool sends the same 30k-token prefix about once every two hours. Why might prompt caching not pay off here?",
      options: [
        "Prefixes over 20k tokens are too large for providers to store in their caches",
        "Infrequent requests are always routed to a different region with a cold cache",
        "Entries expire between requests, so each call pays the write premium and misses",
        "Caching only works for system prompts, while this prefix is a user message",
      ],
      correctAnswer: 2,
      explanation:
        "Caches expire after a period without use, and writing to the cache can cost more than a normal request, so low-traffic features may pay extra without ever reading.",
    },
    {
      prompt:
        "A self-hosted model runs on eight vLLM replicas behind a random load balancer, and the prefix-cache hit rate is low. What change helps most?",
      options: [
        "Route requests that share a prefix to the same replica, e.g. by hashing the prefix",
        "Lower the KV cache size on each replica so that cached blocks are evicted sooner",
        "Add more replicas so each one receives fewer requests and has less to cache",
        "Disable chunked prefill, which splits prompts and prevents block reuse entirely",
      ],
      correctAnswer: 0,
      explanation:
        "Each replica has its own KV cache; random spreading means a prefix is often cached on another replica, so prefix-aware routing concentrates reuse.",
    },
    {
      prompt: "How does vLLM's automatic prefix caching detect that part of a new request can be reused?",
      options: [
        "It asks the client to mark the cacheable end of the prompt with an explicit breakpoint",
        "It compares the new prompt's embedding with recent prompts and reuses the closest one",
        "It hashes fixed-size blocks of tokens, and reuses KV blocks whose hash chain matches",
        "It caches complete responses, keyed by the exact text of the final user message",
      ],
      correctAnswer: 2,
      explanation:
        "vLLM hashes token blocks (each hash covering the tokens before it), so identical leading blocks map to KV blocks already in memory.",
    },
  ],
  [
    {
      prompt:
        "After a deploy, the cached-token share on a feature's dashboard drops from 85% to nearly 0%. What is the most likely cause?",
      options: [
        "The provider lowered the price of cached tokens, so usage fields now report them as fresh",
        "Someone put per-request data such as a timestamp or request id near the start of the prompt",
        "Traffic doubled, so the cache filled up and began evicting the shared prefix immediately",
        "The model now generates longer answers, which pushes the prefix out of the context window",
      ],
      correctAnswer: 1,
      explanation:
        "A value that changes per request above the stable part makes every prefix unique; this is the classic silent cause of a cache-hit cliff.",
    },
    {
      prompt:
        "Tool definitions are built from a Python dict and serialised with json.dumps on every request. Why can this quietly reduce cache hits?",
      options: [
        "json.dumps adds a random nonce to each output so that requests can be deduplicated",
        "Tool definitions are never cacheable, because the provider validates them each time",
        "Serialised JSON uses more tokens than YAML, so the prefix exceeds the cache minimum",
        "If key order or formatting differs between builds, the bytes and the prefix differ",
      ],
      correctAnswer: 3,
      explanation:
        "Prefix caching needs byte-for-byte identity; deterministic serialisation (stable key order, fixed formatting) keeps the tools part of the prefix reusable.",
    },
    {
      prompt: "What is a key safety difference between prefix caching and semantic caching?",
      options: [
        "The model still writes a fresh answer, so it cannot serve another question's reply",
        "Prefix caching needs a tuned similarity threshold, while semantic caching needs none",
        "Semantic caching reuses KV blocks, so it cannot return an answer to a different question",
        "Prefix caching stores final answers, so it must be scoped per tenant to avoid leaks",
      ],
      correctAnswer: 0,
      explanation:
        "Prefix caching only reuses the input computation for identical tokens; the model still reads the question and answers it, so there are no wrong 'hits' as in semantic caching.",
    },
    {
      prompt:
        "A response reports cache_read_input_tokens = 45,000, cache_creation_input_tokens = 0 and input_tokens (fresh) = 5,000. What is the cached share of the input?",
      options: ["100%", "11%", "90%", "45%"],
      correctAnswer: 2,
      explanation: "Total input = 45,000 + 0 + 5,000 = 50,000; cached share = 45,000 / 50,000 = 90%.",
    },
    {
      prompt:
        "The handbook used as a cached prefix is edited this morning. What happens to the next request?",
      options: [
        "It keeps reading the old cached handbook until the cache entry's lifetime expires",
        "It fails with an error until someone manually purges the provider's prompt cache",
        "It reuses the cached blocks for unchanged paragraphs that appear after the edit",
        "The changed bytes form a new prefix, so it misses and writes a fresh cache entry",
      ],
      correctAnswer: 3,
      explanation:
        "The cache is keyed on the exact tokens, so new content simply misses and is cached anew; blocks after the edit cannot be reused because their KV depends on the edited text.",
    },
  ],
];

export default quiz;
