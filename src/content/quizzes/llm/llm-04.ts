import type { CustomQuiz } from "../types";

/**
 * Context Windows (llm-04): 15 hand-written questions in 3 sets of 5.
 * Sources: GeeksforGeeks (Tokens and Context Windows in LLMs), Anthropic Claude Docs (Context Windows),
 * Liu et al., 2023 (Lost in the Middle, arXiv:2307.03172),
 * Anthropic Engineering (Effective Context Engineering for AI Agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Because standard LLM chat APIs are stateless, which tokens share the model's context window on every single request?",
      options: [
        "Only the newest user message and assistant reply, while prior turns live in server session RAM",
        "The system prompt and user messages, whereas tool schemas and tool outputs sit outside the limit",
        "System prompt, tool schemas, chat history, retrieved text, tool outputs and the generated reply",
        "Only input prompt tokens, because generated output tokens draw from a separate output buffer",
      ],
      correctAnswer: 2,
      explanation:
        "Every input component re-sent on a stateless turn plus the tokens generated in the model's reply share the same active context window.",
    },
    {
      prompt:
        "A model has a 128,000-token context window and a 16,384-token maximum output limit. Your request sends 1,500 system tokens, 2,500 tool-schema tokens, 114,000 history and RAG tokens, and a 2,000-token user message. Why does setting max_tokens = 12,000 fail validation?",
      options: [
        "120,000 input tokens plus 12,000 reserved output tokens exceed the 128,000-token window",
        "The requested 12,000 output tokens exceed the model's standalone 16,384-token output cap",
        "Tool-schema and system-prompt tokens are subtracted twice whenever RAG context is present",
        "Reserve output tokens must always be set to at least 25% of the total input prompt length",
      ],
      correctAnswer: 0,
      explanation:
        "Input tokens sum to 120,000, leaving only 8,000 tokens of headroom inside the shared 128,000-token window regardless of the 16,384 output cap.",
    },
    {
      prompt:
        "In a standard causal Transformer without linear-attention approximations, how does self-attention prefill compute scale when you double the input prompt length from N to 2N tokens?",
      options: [
        "It stays O(1) constant because GPU tensor cores evaluate all prompt tokens in one parallel step",
        "It scales by √2 because scaled dot-product attention divides pairwise logits by the factor √dₖ",
        "It doubles (2×) because each prompt token only computes attention against its immediate neighbor",
        "It quadruples (4×) due to O(N²) pairwise attention, raising latency to the first output token",
      ],
      correctAnswer: 3,
      explanation:
        "Self-attention computes pairwise interactions across the prompt, so doubling input length from N to 2N quadruples prefill attention FLOPs.",
    },
    {
      prompt:
        "Why does an identical semantic payload often consume substantially more of the context window when written in non-English scripts or pretty-printed JSON rather than plain English prose?",
      options: [
        "Transformers pad every non-ASCII code point and JSON delimiter to an 8-token alignment boundary",
        "English-centric BPE splits rare scripts into byte/subword fragments and tokenizes keys and whitespace",
        "Chat endpoints serialize non-English inputs and JSON payloads into escaped UTF-16 hex before BPE runs",
        "Subword vocabularies allocate fixed 4-token prefixes whenever indentation or Unicode blocks change",
      ],
      correctAnswer: 1,
      explanation:
        "BPE vocabularies trained heavily on English compress common English words into single tokens, whereas rare scripts, keys and whitespace fragment into many tokens.",
    },
    {
      prompt:
        "According to Anthropic's Claude context-window documentation, how do extended thinking blocks affect context-window usage across multi-turn conversations and tool-use loops?",
      options: [
        "Thinking tokens sit in an off-window scratchpad and never count toward max_tokens or active context limits",
        "Thinking blocks are always stripped before tool execution, even mid-turn when tool results are returned",
        "Thinking counts toward active limits; active tool loops keep it, while later turns strip or keep it by model",
        "Thinking tokens are deducted solely from a fixed 4,096-token system reserve independent of prompt length",
      ],
      correctAnswer: 2,
      explanation:
        "Current-turn thinking counts toward context and max_tokens, must stay intact across mid-turn tool loops, and on later turns is either auto-stripped (earlier models) or retained unless cleared via context editing (newer keep-all models).",
    },
  ],
  [
    {
      prompt:
        "Which two benchmark tasks did Liu et al. (2023) use in 'Lost in the Middle' to measure how effectively language models utilize information across long contexts?",
      options: [
        "Next-sentence prediction on Wikipedia articles and byte-level neural machine translation",
        "Multi-step symbolic arithmetic chain-of-thought and automated Python unit-test synthesis",
        "Single-sentence sentiment classification and masked-language-model cloze completion",
        "Multi-document question answering and synthetic JSON key-value retrieval",
      ],
      correctAnswer: 3,
      explanation:
        "Liu et al. controlled the exact position of the answer-bearing passage in multi-document QA and the target key in JSON key-value lookup.",
    },
    {
      prompt:
        "In Liu et al. (2023), what performance pattern emerged as the position of the relevant document or key-value pair was moved from the start to the end of a long input context?",
      options: [
        "A monotonic exponential decay where only tokens inside the initial 512 positions were recalled reliably",
        "A U-shaped curve with strong primacy and recency recall at the edges and sharp degradation mid-prompt",
        "An inverted-U curve peaking near the middle of the prompt where relative positional distances balance",
        "A flat plateau across the advertised window followed by an immediate cliff to zero past the limit",
      ],
      correctAnswer: 1,
      explanation:
        "Models consistently recalled facts best at the very beginning (primacy) and very end (recency) of the prompt while missing mid-context evidence.",
    },
    {
      prompt:
        "What result did Liu et al. (2023) observe when comparing 20-document long-context QA against a closed-book baseline (answering with zero retrieved documents)?",
      options: [
        "With the gold passage in the middle, some models scored below their zero-document closed-book baseline",
        "Adding a gold passage at any index always beat the closed-book baseline by at least 20 percentage points",
        "Closed-book accuracy exceeded oracle single-document QA whenever total input length passed 4,000 tokens",
        "Models only dropped below closed-book accuracy when the gold passage was placed in the very first slot",
      ],
      correctAnswer: 0,
      explanation:
        "Buried amid distractors, a mid-prompt gold passage was utilized so poorly that models like GPT-3.5-Turbo underperformed answering from parametric memory alone.",
    },
    {
      prompt:
        "When evaluated within their trained sequence lengths, why were encoder-decoder models (such as Flan-T5-XXL and Flan-UL2) more robust to middle-position degradation than causal decoder-only models?",
      options: [
        "Encoder-decoder architectures replace quadratic self-attention with position-invariant pooling layers",
        "Their cross-attention layers mask out the first and last deciles of encoder states during decoding",
        "Their bidirectional encoders let each document token attend to both past and future tokens",
        "They index retrieved passages in external key-value memory rather than concatenating them in context",
      ],
      correctAnswer: 2,
      explanation:
        "Bidirectional self-attention in the encoder contextualizes every token against both preceding and succeeding tokens, softening positional sensitivity.",
    },
    {
      prompt:
        "What prompt-structuring change—called 'query-aware contextualization' in Liu et al. (2023)—dramatically improved causal decoder-only recall on synthetic key-value retrieval?",
      options: [
        "Sorting all JSON keys lexicographically and padding every value string to an identical token count",
        "Placing the query both before and after the data so causal attention encodes items with the query in view",
        "Duplicating the entire retrieved key-value payload three times consecutively inside the user message",
        "Rewriting natural-language lookup keys into fixed-width hexadecimal hashes prior to tokenization",
      ],
      correctAnswer: 1,
      explanation:
        "Because causal decoders only attend leftward, prepending the query lets document representations condition on what is being sought as they are read.",
    },
  ],
  [
    {
      prompt:
        "In Anthropic's 'Effective Context Engineering for AI Agents', what do 'context rot' and the 'attention budget' describe?",
      options: [
        "Silent eviction of older KV-cache pages when GPU HBM utilization crosses a server threshold",
        "Automatic expiration of provider prompt-cache prefixes after five minutes of request inactivity",
        "Progressive quantization of middle-layer activations from BF16 to INT4 once prompts pass 100k tokens",
        "Gradual recall degradation as tokens grow, since finite attention is diluted by low-signal context",
      ],
      correctAnswer: 3,
      explanation:
        "Accuracy degrades smoothly well before the hard window cap, so engineers must curate the smallest set of high-signal tokens rather than treating context as free.",
    },
    {
      prompt:
        "What does Anthropic identify as the 'right altitude' when writing system prompts for long-horizon agents?",
      options: [
        "Clear heuristics organized in tagged sections, avoiding brittle if-else sprawl and vague platitudes",
        "An exhaustive rulebook enumerating every edge case in rigid conditional branches across 20k tokens",
        "A minimal one-line role statement that leaves tool conventions and constraints completely implicit",
        "Pasting dozens of full multi-turn agent transcripts verbatim into the system prompt as demonstrations",
      ],
      correctAnswer: 0,
      explanation:
        "Right-altitude prompts balance specificity and flexibility, using clear XML or Markdown sections without burning attention on brittle rule lists.",
    },
    {
      prompt:
        "How does the 'just-in-time' (progressive disclosure) context strategy for AI agents differ from upfront context stuffing?",
      options: [
        "It pre-loads every repository file into turn one and disables read tools for the rest of the run",
        "It streams partial assistant tokens to the client before evaluating tool-input JSON schemas",
        "It holds lightweight references like paths or queries and loads full data on demand via tools",
        "It fine-tunes per-session LoRA weights on retrieved chunks instead of placing text in the prompt",
      ],
      correctAnswer: 2,
      explanation:
        "Holding compact identifiers (file paths, globs, queries) and pulling full contents only when needed keeps the active context window lean and high-signal.",
    },
    {
      prompt:
        "Why is 'tool-result clearing' highlighted as one of the safest, highest-leverage forms of context editing in multi-step agent loops?",
      options: [
        "Stripping all tool schemas after turn one lets the model emit raw shell calls with lower latency",
        "Old raw tool outputs bloat history with stale noise once the agent has extracted the key takeaway",
        "Clearing only the latest tool result forces the agent to re-verify every external API call twice",
        "Provider APIs bill tool-result tokens at output-token rates on every subsequent turn unless deleted",
      ],
      correctAnswer: 1,
      explanation:
        "Deep in an agent loop, bulky historical JSON blobs or search logs rarely need to be re-read verbatim, so pruning them reclaims massive attention headroom.",
    },
    {
      prompt:
        "Among Anthropic's three long-horizon agent patterns—compaction, structured note-taking and sub-agent architectures—what distinguishes sub-agent architectures?",
      options: [
        "Summarizing the active chat in-place and restarting the same agent loop from that compressed state",
        "Writing milestones and to-dos to an external Markdown file on disk that persists across resets",
        "Running four identical prompts in parallel windows and selecting each next token by majority vote",
        "Running focused subtasks in isolated child windows that return condensed 1k–2k-token summaries",
      ],
      correctAnswer: 3,
      explanation:
        "Sub-agents absorb tens of thousands of noisy exploration tokens in separate context windows so the coordinator receives only a concise synthesis.",
    },
  ],
];

export default quiz;
