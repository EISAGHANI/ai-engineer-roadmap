import type { CustomQuiz } from "../types";

/**
 * KV Cache (llm-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's KV Cache concept and deep dive, Hugging Face Transformers docs (KV cache),
 * Kwon et al., 2023 (vLLM / PagedAttention, arXiv:2309.06180).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "During autoregressive decoding, why does the cache store keys and values for past tokens but not their queries?",
      options: [
        "Queries are recomputed from the logits, so storing them would give stale results",
        "Only the new token's query is needed; it attends over all past keys and values",
        "Queries are identical for every token in a layer, so one shared copy is enough",
        "Queries are kept in CPU memory instead, because they are read only once per step",
      ],
      correctAnswer: 1,
      explanation:
        "Each step asks 'what should the new token attend to?': that uses the new query against stored keys and mixes stored values. Old queries are never used again.",
    },
    {
      prompt: "With a KV cache enabled, what does the model compute at each decode step for a sequence that already has 499 tokens?",
      options: [
        "Q, K and V for all 500 tokens, then it discards the 499 older rows",
        "Only the attention weights, since the cached values already hold the output",
        "Q, K and V for the new token only, appending its K and V to the cache",
        "K and V for the new token only, reusing the previous token's query vector",
      ],
      correctAnswer: 2,
      explanation:
        "The cache holds K and V for the 499 earlier tokens; only the newest token is projected, and it attends over the stored tensors.",
    },
    {
      prompt:
        "A model has 40 layers, 8 key/value heads per layer and a head dimension of 128, with the cache stored in 16-bit (2 bytes). Using 2 × layers × kv_heads × head_dim × bytes, how much cache does one token need?",
      options: ["80 KB", "320 KB", "1.25 MB", "160 KB"],
      correctAnswer: 3,
      explanation:
        "2 × 40 × 8 × 128 × 2 = 163,840 bytes = 160 KB per token; the leading 2 accounts for storing both K and V.",
    },
    {
      prompt: "How does the KV cache's memory grow on a server handling many conversations?",
      options: [
        "Linearly with tokens per sequence and with the number of concurrent sequences",
        "Quadratically with tokens per sequence, but independently of concurrent users",
        "It stays constant, because the cache is shared by all conversations on a GPU",
        "Linearly with model parameters, but independently of each conversation's length",
      ],
      correctAnswer: 0,
      explanation:
        "Every token of every active sequence adds one K and V entry per layer, so memory scales with tokens × concurrent sequences.",
    },
    {
      prompt:
        "A user notices a pause before the first word of a reply to a long prompt, then a steady stream of tokens. How does the KV cache explain this?",
      options: [
        "The pause is the cache being copied to disk; streaming starts once the copy is done",
        "The pause is tokenization of the reply; streaming begins once all ids are ready",
        "The pause is prefill filling the cache; each later token reads it and appends one entry",
        "The pause is the model checking the prompt cache of other users before it starts",
      ],
      correctAnswer: 2,
      explanation:
        "Prefill processes the whole prompt and stores its K/V, which sets time to first token; decode steps then reuse the cache and run at a steady rate.",
    },
  ],
  [
    {
      prompt:
        "A model needs 128 KB of KV cache per token. You want 32 concurrent conversations of 8,000 tokens each. Roughly how much GPU memory does the cache need, on top of the weights?",
      options: ["4.2 GB", "16.8 GB", "33.6 GB", "67.1 GB"],
      correctAnswer: 2,
      explanation:
        "131,072 bytes × 8,000 tokens × 32 sequences ≈ 33.6 × 10⁹ bytes, about twice the 16 GB of 16-bit weights for an 8B model.",
    },
    {
      prompt:
        "A self-hosted GPU sits at modest compute utilisation, yet the server cannot accept more concurrent long conversations. What is usually the limiting resource?",
      options: [
        "Memory for the KV cache, which grows with every token of every active sequence",
        "CPU time for tokenization, which blocks the GPU until each prompt is encoded",
        "Network bandwidth, because every generated token is sent as its own request",
        "Disk throughput, because the weights are re-read from storage on each step",
      ],
      correctAnswer: 0,
      explanation:
        "In serving, cache memory rather than raw compute usually decides the maximum batch size and context length a GPU can support.",
    },
    {
      prompt: "What problem does a paged KV cache, as used by vLLM, primarily solve?",
      options: [
        "It compresses keys and values to 4 bits, so each token's cache entry is smaller",
        "It moves the whole cache to CPU RAM, so GPU memory is reserved for weights only",
        "It lets the model skip attention for older tokens once a page is full",
        "It stores the cache in fixed-size blocks, cutting fragmentation and wasted memory",
      ],
      correctAnswer: 3,
      explanation:
        "Allocating the cache in pages, like virtual memory, avoids reserving large contiguous regions per sequence, so more sequences fit on the same GPU.",
    },
    {
      prompt:
        "You switch the KV cache from 16-bit to 8-bit storage while keeping the model weights unchanged. What is the expected effect?",
      options: [
        "Weight memory halves, while the cache size stays exactly the same",
        "Cache memory roughly halves, with a small risk to output quality",
        "Cache memory halves, but every decode step needs twice the compute",
        "The context window doubles, because the model sees tokens at half size",
      ],
      correctAnswer: 1,
      explanation:
        "Each cached value takes 1 byte instead of 2, so the cache is about half the size; quality usually drops only slightly, but test it.",
    },
    {
      prompt:
        "An engineer raises a self-hosted server's maximum context from 8k to 32k tokens and leaves the batch size unchanged. Under load, requests start failing with out-of-memory errors. Why?",
      options: [
        "Weights are reloaded once per 8k tokens, so a 32k context loads them four times",
        "Each sequence may now hold four times more cache, so the same batch no longer fits",
        "Longer contexts switch attention into fp32, which doubles the weight memory used",
        "The tokenizer allocates one buffer per possible token, so memory grows with the limit",
      ],
      correctAnswer: 1,
      explanation:
        "Cache memory scales with tokens per sequence; quadrupling the allowed length means lowering the batch size or adding memory.",
    },
  ],
  [
    {
      prompt:
        "A chatbot puts the current timestamp and the user's name on the first line of its system prompt. Prefix caching barely ever hits. Why?",
      options: [
        "Caches are keyed by user id, so personalised system prompts are never stored at all",
        "Timestamps are tokenized differently each second, which corrupts the cache",
        "Prefix caching only works for prompts longer than the model's context window",
        "Every prompt now starts differently, and a cached prefix must match from token one",
      ],
      correctAnswer: 3,
      explanation:
        "A reusable prefix must be identical from the first token; per-request data belongs after the stable content, typically in the user message.",
    },
    {
      prompt:
        "Why must a cached prefix match from the very first token, rather than reusing any identical chunk found later in the prompt?",
      options: [
        "Each position's keys and values depend on every earlier token through causal attention",
        "Providers hash only the first 1,024 tokens, so later chunks cannot be looked up at all",
        "Positional encodings are added after caching, so later chunks would be stored twice",
        "Later chunks are compressed with a different codec that cannot be decompressed again",
      ],
      correctAnswer: 0,
      explanation:
        "From the first layer up, K/V at a position reflect all preceding tokens, so the same text after a different prefix has different cached states.",
    },
    {
      prompt:
        "A developer assumes a multi-turn chat API keeps each conversation's KV cache between calls. Without prefix caching, what actually happens on turn 10?",
      options: [
        "Only the newest user message is processed, since earlier turns stay on the server",
        "The full history is re-sent and processed again, so each turn costs more than the last",
        "The server reuses the cache for 24 hours, but bills the history at output-token rates",
        "Earlier turns are summarised automatically, so the cost of each turn stays constant",
      ],
      correctAnswer: 1,
      explanation:
        "Chat APIs are stateless; every call starts from zero and the growing history must be prefilled again unless a prefix cache can be reused.",
    },
    {
      prompt:
        "You size a GPU for a self-hosted 8B model using only its 16 GB of 16-bit weights, then plan 32 users with 8k-token chats. What did the sizing miss?",
      options: [
        "The tokenizer's vocabulary table, which needs as much memory as the weights",
        "The optimizer state, which inference keeps in memory for every active user",
        "The KV cache, which for this load can need about as much memory as twice the weights",
        "Gradient buffers, which every forward pass allocates even when training is off",
      ],
      correctAnswer: 2,
      explanation:
        "At about 128 KB per token, 32 × 8,000 tokens need around 33 GB of cache, roughly twice the weights; optimizer state and gradients exist only in training.",
    },
    {
      prompt: "Which model-design choice shrinks the KV cache per token without changing the number of query heads?",
      options: [
        "Increasing the number of layers so each layer stores smaller key vectors",
        "Raising the vocabulary size so prompts need fewer tokens in the cache",
        "Using a larger feed-forward hidden size so attention needs less memory",
        "Grouped-query attention, where several query heads share one K/V head",
      ],
      correctAnswer: 3,
      explanation:
        "The cache stores keys and values per KV head; GQA and MQA use fewer KV heads than query heads, shrinking the cache with little quality loss.",
    },
  ],
];

export default quiz;
