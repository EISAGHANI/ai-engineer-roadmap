import type { CustomQuiz } from "../types";

/**
 * Token Pricing (llm-13): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Token Pricing concept and deep dive, Anthropic Claude Docs (Pricing, usage fields),
 * OpenAI docs (usage object, Batch API). All prices in the questions are illustrative givens.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Input costs $3 and output $15 per million tokens. A call uses 2,000 input tokens and 500 output tokens, with no caching. What does it cost?",
      options: ["$0.0060", "$0.0075", "$0.0135", "$0.0375"],
      correctAnswer: 2,
      explanation: "2,000 × $3/1M = $0.006 and 500 × $15/1M = $0.0075; together $0.0135 per call.",
    },
    {
      prompt: "Why are output tokens typically priced several times higher than input tokens?",
      options: [
        "Output is generated one token per forward pass, while input is processed in parallel",
        "Output tokens come from a larger vocabulary, so each one carries more information",
        "Output tokens are stored permanently by the provider for model training purposes",
        "Output tokens pass a separate safety model, which doubles the compute per token",
      ],
      correctAnswer: 0,
      explanation:
        "Prefill handles the whole prompt in one parallel pass, while decoding needs a sequential pass per token, which uses the GPU far less efficiently.",
    },
    {
      prompt: "A reasoning model returns a 150-token answer, but the bill shows 4,000 output tokens for the call. Why?",
      options: [
        "The provider rounds output up to the nearest 4,000-token billing block",
        "The answer was re-tokenized with a different tokenizer for billing",
        "Input tokens are moved into the output count when caching is enabled",
        "The model's thinking tokens are billed as output on top of the answer",
      ],
      correctAnswer: 3,
      explanation: "Reasoning or thinking tokens are generated output and billed at the output price, even when they are not shown.",
    },
    {
      prompt:
        "A cost script bills OpenAI's prompt_tokens at the full input price and then also bills prompt_tokens_details.cached_tokens at the cached price. What is wrong?",
      options: [
        "Cached tokens are free on all providers, so they should not be billed",
        "prompt_tokens already includes the cached part, so it is counted twice",
        "cached_tokens refers to output tokens, so it belongs to the output price",
        "Nothing, since every provider reports cached tokens in a separate total",
      ],
      correctAnswer: 1,
      explanation:
        "Field semantics differ: OpenAI's prompt_tokens includes cached tokens, while Anthropic reports uncached input_tokens separately. Know each provider's fields.",
    },
    {
      prompt: "Why should model prices live in configuration rather than as constants in your cost-tracking code?",
      options: [
        "Prices differ per model and change, so updates should not need a deploy",
        "Constants in code are billed by providers as additional input tokens",
        "Configuration files are encrypted, which hides prices from attackers",
        "Providers require that prices be read from a file at request time",
      ],
      correctAnswer: 0,
      explanation: "Keeping prices in config makes a price change or a new model a configuration update rather than a code change.",
    },
  ],
  [
    {
      prompt:
        "Prices: input $3, output $15, cached reads $0.30 per million tokens. Each call has 3,000 cached system tokens, 2,500 fresh input tokens and a 400-token answer. What do 200,000 calls cost?",
      options: ["$1,800", "$2,880", "$4,500", "$28,800"],
      correctAnswer: 1,
      explanation:
        "Per call: $0.0009 + $0.0075 + $0.006 = $0.0144; × 200,000 = $2,880. Without caching it would be $0.0225 per call, or $4,500.",
    },
    {
      prompt:
        "A support classifier uses a large frontier model to pick one of five labels. A much smaller model passes the same eval set. What is usually the biggest cost lever here?",
      options: [
        "Raise the temperature so the large model answers in fewer tokens",
        "Add few-shot examples so the large model needs fewer retries",
        "Move to the smaller model, since price gaps between tiers are large",
        "Keep the large model but log every call at a more detailed level",
      ],
      correctAnswer: 2,
      explanation: "Picking the smallest model that passes your evals typically saves more than any prompt tweak, as model-tier prices differ widely.",
    },
    {
      prompt: "A nightly job summarises 100,000 documents, and results are needed by the next morning. Which option cuts cost without changing quality?",
      options: [
        "Use the provider's batch API, which discounts asynchronous jobs",
        "Send all documents in one request to share a single system prompt",
        "Use a reasoning model so each document needs fewer output tokens",
        "Stream the responses, since streamed tokens are billed at a discount",
      ],
      correctAnswer: 0,
      explanation: "Providers discount batch jobs that can wait; streaming changes delivery, not price.",
    },
    {
      prompt:
        "A chat has a 1,000-token system prompt, and each completed turn adds 300 tokens of history. Ignoring the new message itself, how many input tokens does turn 21 send?",
      options: ["1,300", "6,300", "21,000", "7,000"],
      correctAnswer: 3,
      explanation: "Twenty earlier turns × 300 = 6,000 tokens of history, plus the 1,000-token system prompt, gives 7,000 input tokens.",
    },
    {
      prompt: "A RAG feature sends 12 retrieved chunks of 500 tokens per question, though answers rarely use more than 3. What is the cost-focused fix?",
      options: [
        "Shorten the system prompt, since it is the only part billed at full price",
        "Retrieve fewer, better chunks, for example with a reranker before the call",
        "Raise max_tokens, so the model can summarise all chunks in one answer",
        "Send chunks as images, since image inputs are billed at a lower rate",
      ],
      correctAnswer: 1,
      explanation: "Sending less context is a major lever; reranking to the few relevant chunks cuts input tokens and often improves answers.",
    },
  ],
  [
    {
      prompt: "A small prompt change ships on Friday. By Monday the daily LLM bill has tripled, and nobody noticed. What would have caught it early?",
      options: [
        "A larger context window, so extra tokens would not have been billed",
        "Checking the provider's pricing page every morning before standup",
        "Lowering the temperature, which keeps token counts stable over time",
        "Logging cost per call by feature, with alerts on daily spend spikes",
      ],
      correctAnswer: 3,
      explanation: "One prompt change can multiply cost overnight; per-feature cost from the usage object plus spend alerts surfaces it within hours.",
    },
    {
      prompt: "A single user's script triggers an agent loop that makes thousands of calls in an hour. Which safeguard limits the damage?",
      options: [
        "Prompt caching, since it makes repeated agent calls nearly free",
        "Per-user quotas or rate limits on requests or token spend",
        "A lower max_tokens on the final answer of each agent run",
        "A shorter system prompt, so each call costs fewer tokens",
      ],
      correctAnswer: 1,
      explanation:
        "Quotas and rate limits cap what one user or runaway loop can spend; the other options only shave cost per call.",
    },
    {
      prompt: "A team budgets its chatbot using the cost of a typical first message. Real spend ends up several times higher. What did the estimate miss?",
      options: [
        "Later turns re-send the growing history, so they cost more than the first",
        "First messages are discounted by providers as a free trial for new users",
        "Output tokens are only billed from the second turn of a conversation",
        "System prompts are billed once per session, but at the output price",
      ],
      correctAnswer: 0,
      explanation: "Each turn includes all previous messages, so cost per message rises; budget per conversation, not per message.",
    },
    {
      prompt:
        "Before launch you expect 1 million requests a month, each with 1,000 input and 200 output tokens. Input costs $1 and output $5 per million tokens. What is the monthly estimate?",
      options: ["$1,200", "$6,000", "$2,000", "$1,000"],
      correctAnswer: 2,
      explanation: "Input: 1B tokens × $1/M = $1,000. Output: 200M tokens × $5/M = $1,000. Total $2,000 a month.",
    },
    {
      prompt:
        "Input costs $3 and output $15 per million tokens. You can cut a 1,500-token prompt by 300 tokens, or cut 800-token answers to 300 tokens. Per million calls, which saves more?",
      options: [
        "Cutting the prompt: it saves $4,500, three times the answer change",
        "Both save the same amount, since tokens cost the same in either direction",
        "Cutting the prompt: input is billed on every call, output only sometimes",
        "Cutting the answers: $7,500 versus $900 for the prompt change",
      ],
      correctAnswer: 3,
      explanation: "Prompt: 300 tokens × 1M calls = 300M × $3/M = $900. Answers: 500 × 1M = 500M × $15/M = $7,500. Output is the expensive side.",
    },
  ],
];

export default quiz;
