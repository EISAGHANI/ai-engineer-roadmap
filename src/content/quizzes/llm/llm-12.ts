import type { CustomQuiz } from "../types";

/**
 * Prompt Caching (llm-12): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Prompt Caching concept and deep dive, Anthropic Claude Docs (Prompt caching),
 * OpenAI docs (Prompt caching).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What does a provider actually reuse when a request hits the prompt cache?",
      options: [
        "The final answer from an earlier request whose prompt was identical",
        "The processed state of an identical prompt prefix from a recent request",
        "The tokenized ids of the prompt, which lets it skip only the tokenizer step",
        "A compressed summary of the earlier prompt written by a smaller model",
      ],
      correctAnswer: 1,
      explanation:
        "The cache holds the prefill state (keys and values) of the prefix, so only the remaining tokens need processing; the answer is still generated fresh.",
    },
    {
      prompt:
        "A 10,000-token prompt matches a recently cached prompt token for token, except that token 50 differs. In principle, how much of the new prompt can be served from the cache?",
      options: [
        "Everything except token 50, which is the only token that is recomputed",
        "All tokens after position 50, since only the tail of a prompt is cached",
        "At most the tokens before position 50; everything after it is recomputed",
        "All 10,000 tokens, since 99% of the prompt still matches the cached copy",
      ],
      correctAnswer: 2,
      explanation:
        "Matching is strictly from the start; because each token's cached state depends on all earlier tokens, the first difference ends the reusable prefix.",
    },
    {
      prompt:
        "A request sends tools, then a system block with a short instruction, then a long manual marked with cache_control: {type: 'ephemeral'}, then the chat messages. Which part is cacheable?",
      options: [
        "Only the manual, since cache_control applies to that single marked block",
        "Only the chat messages, since they come after the breakpoint",
        "Only the tools, since they are always cached on their own",
        "Everything up to and including the manual: tools, instruction and manual",
      ],
      correctAnswer: 3,
      explanation:
        "A cache_control breakpoint marks where the cacheable prefix ends; everything before it in prompt order, including tools, is part of that prefix.",
    },
    {
      prompt: "Which ordering of prompt parts gives the best chance of cache hits?",
      options: [
        "Tools, system prompt, static documents, chat history, then the new message",
        "New message, chat history, system prompt, then tools and documents last",
        "System prompt, new message, static documents, then tools and history",
        "Static documents, new message, tools, chat history, then system prompt",
      ],
      correctAnswer: 0,
      explanation: "Stable content first and per-request content last keeps the longest possible prefix identical across requests.",
    },
    {
      prompt:
        "Your logs show cache_creation_input_tokens of about 8,000 on every request and cache_read_input_tokens always 0. What does that mean?",
      options: [
        "The cache works as intended: creation tokens are the ones read back",
        "Each request writes the prefix again but never reuses it: no hits",
        "The provider has disabled caching because the prefix is far too long to store",
        "Caching only begins after 100 writes, so reads will appear later",
      ],
      correctAnswer: 1,
      explanation:
        "Writes without reads mean the prefix differs each time or expires between requests; you pay the write premium without any benefit.",
    },
  ],
  [
    {
      prompt:
        "A 3,000-token system prompt is sent on 200,000 calls a month. Input costs $3 per million tokens and cached reads $0.30 per million. Ignoring writes, how much does caching it save per month?",
      options: ["$162", "$1,800", "$16,200", "$1,620"],
      correctAnswer: 3,
      explanation:
        "600M tokens: uncached 600 × $3 = $1,800, cached 600 × $0.30 = $180; the saving is $1,800 − $180 = $1,620.",
    },
    {
      prompt: "Which workload benefits most from prompt caching?",
      options: [
        "A nightly batch of thousands of unique, short prompts with no shared text",
        "A rarely used internal tool that receives a request about once a day",
        "An agent loop making 15 calls per task with the same tools and system prompt",
        "A one-off script that summarises a single document exactly once",
      ],
      correctAnswer: 2,
      explanation:
        "The same long prefix repeats on every step of the loop within the cache lifetime; the other workloads have nothing to reuse.",
    },
    {
      prompt:
        "An internal tool with a long cached system prompt gets one request roughly every hour. Its cost barely changed after enabling caching. Why?",
      options: [
        "The cache entry expires between requests, so most calls write it again",
        "Caching only applies to output tokens, which this tool rarely produces",
        "The system prompt is too long to be cached, so caching was ignored",
        "Cached tokens are billed at the full input price during working hours",
      ],
      correctAnswer: 0,
      explanation:
        "Caches expire after minutes without use; low-traffic endpoints rarely hit them, and writes can cost more than normal input.",
    },
    {
      prompt: "A user asks ten questions about one 50-page PDF in a chat. How should the prompt be arranged to benefit from caching?",
      options: [
        "Put each question first and the PDF after it, so the question is read sooner",
        "Put the PDF in a stable prefix before the questions and conversation turns",
        "Send only the pages relevant to each question, so the prefix changes each time",
        "Upload the PDF once and omit it from later requests, since the API remembers it",
      ],
      correctAnswer: 1,
      explanation:
        "With the document early and unchanged, every later question reuses its cached state while the user is active.",
    },
    {
      prompt:
        "A team inserts retrieved RAG chunks at the top of the system prompt, ahead of 4,000 tokens of fixed instructions. Cache reads are near zero. What is the fix?",
      options: [
        "Increase the number of chunks so the cache sees more repeated text",
        "Switch to a model with a larger context window to fit both parts",
        "Ask the model to ignore the chunks while it reads the instructions",
        "Move the fixed instructions first and put the chunks after them",
      ],
      correctAnswer: 3,
      explanation:
        "Per-request content at the top makes every prefix unique; placing the stable instructions first lets them be cached.",
    },
  ],
  [
    {
      prompt:
        "A developer adds 'Request id: {uuid}' as the first line of the system prompt for debugging. Nothing errors, but costs rise. What happened?",
      options: [
        "The uuid pushed the prompt past the context window, adding retries",
        "Every prefix is now unique, so the cache misses silently on each call",
        "Request ids are billed as output tokens, which are more expensive",
        "The provider deduplicates requests by id, so it stopped batching them",
      ],
      correctAnswer: 1,
      explanation:
        "A cache miss is not an error; the request just pays full price. Per-request data belongs at the end, and cache-read metrics catch the regression.",
    },
    {
      prompt:
        "Tool definitions are built by iterating over a set of tool names, so their order varies between requests. What is the effect on caching?",
      options: [
        "None, since providers sort tools alphabetically before caching them",
        "The model refuses requests whose tools are not in a stable order",
        "Different orders produce different prefixes, so the cache often misses",
        "Only the first tool is cached, so the order of the rest does not matter",
      ],
      correctAnswer: 2,
      explanation: "Tools come first in the prefix, so any reordering changes the prompt from the start; serialise them in a fixed order.",
    },
    {
      prompt: "A product manager expects prompt caching to return instant, stored answers to repeated FAQ questions. Why is that expectation wrong?",
      options: [
        "It skips reprocessing the prefix, but the model still generates a fresh answer",
        "Cached answers are returned, but only after the cache has been warmed up",
        "Stored answers are returned only when the temperature is set to exactly 0",
        "Answer caching works, but only for questions shorter than 1,024 tokens each",
      ],
      correctAnswer: 0,
      explanation:
        "Prompt caching saves prefill work and cost on input; output is generated and billed every time. Response caching is a separate application-level feature.",
    },
    {
      prompt: "A dashboard shows a feature's cache hit ratio dropping from 85% to 5% overnight, with no traffic change. What is the most likely cause?",
      options: [
        "The provider raised its prices, which disables caching for older accounts",
        "Users started asking longer questions, which overflowed the cache size",
        "The model's temperature was raised, which invalidates cached prefixes",
        "A recent change added dynamic text near the top of the prompt",
      ],
      correctAnswer: 3,
      explanation:
        "Sudden drops are usually regressions such as a timestamp, user name or reordered content added early in the prompt; check the latest prompt diff.",
    },
    {
      prompt: "Why can a multi-turn chat benefit from caching even though its history grows with every turn?",
      options: [
        "Providers cache only the newest turn, so growth does not affect the hit rate",
        "History is compressed by the API into a fixed size before caching it",
        "Earlier turns stay identical and new ones are appended at the end",
        "Chat history is never billed, so only the system prompt is cached",
      ],
      correctAnswer: 2,
      explanation:
        "Each request starts with the previous request's exact content, so the prefix up to the last turn can be read from the cache.",
    },
  ],
];

export default quiz;
