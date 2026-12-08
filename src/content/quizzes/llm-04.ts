import type { CustomQuiz } from "./types";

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
        "Because standard LLM chat APIs are stateless, which set of tokens must fit together inside a model's context window on every single request?",
      options: [
        "Only the latest user message and the newly generated assistant reply",
        "The system prompt and user messages, while tool schemas and tool outputs are billed outside the window",
        "The system prompt, tool definitions, conversation history, retrieved chunks, tool outputs and the generated reply",
        "Only the input prompt tokens, because generated output tokens are governed exclusively by a separate buffer",
      ],
      correctAnswer: 2,
      explanation:
        "Every input component re-sent on a stateless turn plus the tokens generated in the model's reply share the same active context window.",
    },
    {
      prompt:
        "A model has a 128,000-token context window and a 16,384-token maximum output limit. Your request sends 1,500 system tokens, 2,500 tool-schema tokens, 114,000 history and RAG tokens, and a 2,000-token user message. Why does setting max_tokens = 12,000 fail validation?",
      options: [
        "The 120,000 input tokens plus 12,000 reserved output tokens exceed the shared 128,000-token context window",
        "The 12,000 requested output tokens exceed the model's 16,384-token standalone output cap",
        "Tool-schema tokens count twice toward the context window whenever RAG chunks are attached",
        "System prompts and user messages cannot both be present when history exceeds 100,000 tokens",
      ],
      correctAnswer: 0,
      explanation:
        "Input tokens sum to 120,000, leaving only 8,000 tokens of headroom inside the shared 128,000-token window regardless of the 16,384 output cap.",
    },
    {
      prompt:
        "In a standard causal Transformer without linear-attention approximations, how does self-attention prefill compute scale when you double the input prompt length from N to 2N tokens?",
      options: [
        "It stays constant at O(1) because prefill processes all prompt tokens in parallel",
        "It increases by a factor of √2 due to the 1/√dₖ attention scaling term",
        "It doubles (2×) because each new token attends only to the immediately preceding token",
        "It quadruples (4×) due to O(N²) pairwise token-to-token attention, increasing time to first token",
      ],
      correctAnswer: 3,
      explanation:
        "Self-attention computes pairwise interactions across the prompt, so doubling input length from N to 2N quadruples prefill attention FLOPs.",
    },
    {
      prompt:
        "Why does an identical semantic payload often consume substantially more of the context window when written in non-English scripts or deeply nested, pretty-printed JSON rather than plain English prose?",
      options: [
        "Transformers pad every non-ASCII character and JSON brace to a fixed 32-token alignment boundary",
        "English-centric BPE tokenizers split rarer scripts into multi-byte subwords and spend extra tokens on repeated keys and whitespace",
        "Chat APIs automatically translate non-English text and JSON schemas into XML before counting tokens",
        "Tokenizers assign one token per character for English prose but two tokens per bit for UTF-8 sequences",
      ],
      correctAnswer: 1,
      explanation:
        "BPE vocabularies trained heavily on English compress common English words into single tokens, whereas rare scripts, punctuation and whitespace fragment into many pieces.",
    },
    {
      prompt:
        "According to Anthropic's Claude context-window documentation, how are extended thinking tokens accounted for across a multi-turn conversation?",
      options: [
        "Thinking tokens never count toward either the current turn's context window or max_tokens budget",
        "Every prior turn's full thinking block is permanently retained in input tokens, compounding quadratically every turn",
        "Current-turn thinking tokens count toward the active window, while prior-turn thinking blocks are stripped from later turns' effective context",
        "Thinking tokens are deducted solely from the system-prompt allocation and cannot exceed 1,024 tokens",
      ],
      correctAnswer: 2,
      explanation:
        "Active thinking consumes budget on the current turn, but stripping earlier thinking blocks prevents multi-turn reasoning traces from bloating subsequent prompts.",
    },
  ],
  [
    {
      prompt:
        "Which two benchmark tasks did Liu et al. (2023) use in 'Lost in the Middle' to measure how effectively language models utilize information across long contexts?",
      options: [
        "Next-sentence prediction on Wikipedia and byte-level machine translation",
        "Abstract arithmetic chain-of-thought and Python unit-test synthesis",
        "Single-sentence sentiment classification and masked-token cloze completion",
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
        "A monotonically decreasing exponential curve where only the first 512 tokens were recalled reliably",
        "A U-shaped accuracy curve with strong primacy and recency recall at the edges and a sharp drop in the middle",
        "An inverted-U curve peaking dead-center in the prompt where positional embeddings have minimum norm",
        "A uniform flat line up to the context limit followed by an abrupt cliff to zero accuracy",
      ],
      correctAnswer: 1,
      explanation:
        "Models consistently recalled facts best at the very beginning (primacy) and very end (recency) of the prompt while missing mid-context evidence.",
    },
    {
      prompt:
        "What surprising result did Liu et al. (2023) observe when comparing long-context multi-document QA against a closed-book baseline (answering with zero retrieved documents)?",
      options: [
        "When the gold document sat in the middle of 20+ documents, accuracy for some models fell below their zero-document closed-book score",
        "Adding any retrieved document—regardless of position—guaranteed at least a 25-percentage-point gain over closed-book QA",
        "Closed-book accuracy always exceeded oracle single-document QA whenever the prompt exceeded 4,000 tokens",
        "Models refused to output an answer whenever the gold document was placed in the final position",
      ],
      correctAnswer: 0,
      explanation:
        "Buried amid many distractors, a mid-prompt gold passage was utilized so poorly that models like GPT-3.5-Turbo underperformed answering from parametric memory alone.",
    },
    {
      prompt:
        "When evaluated within their trained sequence lengths, why were encoder-decoder models (such as Flan-T5-XXL and Flan-UL2) more robust to middle-position degradation than causal decoder-only models?",
      options: [
        "Encoder-decoder models dispense with self-attention entirely in favor of state-space convolutions",
        "Their decoders truncate the middle 50% of encoder hidden states before cross-attention runs",
        "Their bidirectional encoders let each document token attend to both preceding and succeeding context tokens",
        "They store input documents in an external vector database rather than inside the context window",
      ],
      correctAnswer: 2,
      explanation:
        "Bidirectional self-attention in the encoder contextualizes every token against future tokens, softening positional sensitivity across the prompt.",
    },
    {
      prompt:
        "What prompt-structuring intervention—termed 'query-aware contextualization' in Liu et al. (2023)—dramatically improved causal decoder-only performance on synthetic key-value retrieval?",
      options: [
        "Sorting all JSON keys alphabetically and padding every value to the exact same token length",
        "Placing the query both before and after the input data so causal attention encodes documents with the query already in view",
        "Repeating the entire block of retrieved documents three times back-to-back inside the user message",
        "Replacing natural-language queries with base64-encoded MD5 hashes of the target keys",
      ],
      correctAnswer: 1,
      explanation:
        "Because causal decoders only attend leftward, prepending the query lets document representations condition on what is being sought as they are processed.",
    },
  ],
  [
    {
      prompt:
        "In Anthropic's 'Effective Context Engineering for AI Agents', what do 'context rot' and the 'attention budget' describe?",
      options: [
        "Bit-flip corruption of GPU HBM weights when a server processes prompts near its thermal limit",
        "The automatic expiration of provider prompt-cache entries after five minutes of inactivity",
        "A hard billing quota that blocks API calls once cumulative monthly input tokens exceed a tier threshold",
        "Gradual recall and reasoning degradation as token count grows, because finite model attention is diluted by low-signal tokens",
      ],
      correctAnswer: 3,
      explanation:
        "Accuracy degrades smoothly well before the hard window cap, so engineers must curate the smallest set of high-signal tokens rather than treating context as free.",
    },
    {
      prompt:
        "What does Anthropic identify as the 'right altitude' when writing system prompts for long-horizon agents?",
      options: [
        "Specific enough heuristics to guide behavior clearly without brittle hardcoded if-else sprawl or vague platitudes, organized into tagged sections",
        "An exhaustive decision tree enumerating every conceivable edge case in tens of thousands of tokens",
        "A single one-sentence persona prompt that leaves all tool policies and constraints implicit",
        "Embedding raw few-shot transcripts of 50 complete agent trajectories directly inside the system prompt",
      ],
      correctAnswer: 0,
      explanation:
        "Right-altitude prompts avoid both fragile over-specification and under-specified ambiguity, using clear XML or Markdown boundaries to conserve attention.",
    },
    {
      prompt:
        "How does the 'just-in-time' (progressive disclosure) context strategy for AI agents differ from upfront context stuffing?",
      options: [
        "It pre-loads the entire codebase into the first user turn and disables all file-reading tools afterward",
        "It streams tokens to the user interface before running safety classifiers on the prompt",
        "It keeps lightweight identifiers like file paths or queries in context and fetches detailed data on demand via tools",
        "It re-trains LoRA adapters on every user message instead of passing conversation history",
      ],
      correctAnswer: 2,
      explanation:
        "Holding compact references (paths, globs, schema names) and pulling full contents only when needed keeps the baseline context lean and focused.",
    },
    {
      prompt:
        "Why is 'tool-result clearing' highlighted as one of the safest, highest-leverage forms of context editing in multi-step agent loops?",
      options: [
        "Removing tool schemas forces the model to hallucinate faster inline JSON without API round-trips",
        "Raw tool outputs like verbose JSON or logs bloat history, and once distilled by the agent the stale payloads add noise rather than signal",
        "Providers charge 10× higher per-token rates for tool-role messages than for user-role messages",
        "Causal self-attention mathematically prohibits attending across more than three tool-result blocks",
      ],
      correctAnswer: 1,
      explanation:
        "Deep in an execution loop, old bulky tool responses rarely need to be re-read verbatim, so pruning them reclaims massive token and attention headroom.",
    },
    {
      prompt:
        "Among Anthropic's three long-horizon agent patterns—compaction, structured note-taking and sub-agent architectures—what is the distinct mechanism of sub-agent architectures?",
      options: [
        "Summarizing the main thread in-place and restarting the same agent with the summary plus recent files",
        "Persisting a single agent's to-do list and findings to an external Markdown file on disk across resets",
        "Splitting one prompt evenly across four identical replicas to compute a majority-vote ensemble token by token",
        "Delegating focused exploration to isolated child context windows that return only a condensed 1,000–2,000-token synthesis to the coordinator",
      ],
      correctAnswer: 3,
      explanation:
        "Sub-agents absorb tens of thousands of noisy search or debugging tokens in separate windows so the lead agent's context receives only distilled findings.",
    },
  ],
];

export default quiz;
