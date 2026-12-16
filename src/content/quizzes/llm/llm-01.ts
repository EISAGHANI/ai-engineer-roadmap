import type { CustomQuiz } from "../types";

/**
 * Tokenization (llm-01): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Tokenization concept and deep dive, OpenAI tokenizer docs (tiktoken),
 * Sennrich et al., 2016 (Neural Machine Translation of Rare Words with Subword Units, BPE).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "How does byte-pair encoding (BPE) build a tokenizer's vocabulary during training?",
      options: [
        "It assigns every dictionary word one id and maps all unseen words to a shared unknown token",
        "It clusters word embeddings with k-means and keeps one representative string per cluster",
        "It repeatedly merges the most frequent adjacent pair of symbols until a target vocabulary size",
        "It splits text into fixed four-character windows so that every token covers the same length",
      ],
      correctAnswer: 2,
      explanation:
        "BPE starts from bytes or characters and greedily merges the most frequent adjacent pair, so common strings become single tokens and rare ones stay split.",
    },
    {
      prompt:
        "A model confidently answers that 'strawberry' contains two letter r's. What is the most likely tokenization-related cause?",
      options: [
        "The model sees a few subword chunks as integer ids, not the individual letters inside them",
        "The tokenizer lowercases all input, which merges repeated letters into a single character",
        "Letters that repeat inside a word are dropped by the tokenizer to save vocabulary space",
        "Spelling questions are routed to a smaller character model that has a lower accuracy",
      ],
      correctAnswer: 0,
      explanation:
        "The model receives ids for chunks like 'straw' and 'berry'; the letters inside each chunk are not directly visible, so counting them is unreliable.",
    },
    {
      prompt:
        "A user message contains an emoji and a word in a script that is rare in the tokenizer's training data. What does a modern byte-level BPE tokenizer do with them?",
      options: [
        "It replaces both with an <unk> token, so the model never sees their content",
        "It rejects the request with an encoding error until the input is converted to ASCII",
        "It transliterates them into the closest Latin characters before applying merges",
        "It falls back to their UTF-8 bytes, encoding each as several smaller tokens",
      ],
      correctAnswer: 3,
      explanation:
        "Byte fallback means nothing is unknown: text without a ready-made piece is split into byte-level tokens, so it is representable but costs more tokens.",
    },
    {
      prompt:
        "Using the rule of thumb of about 0.75 English words per token, roughly how many tokens is a 3,000-word English report?",
      options: ["2,250 tokens", "4,000 tokens", "3,000 tokens", "12,000 tokens"],
      correctAnswer: 1,
      explanation:
        "Tokens ≈ words ÷ 0.75 = 3,000 ÷ 0.75 = 4,000. It is only an estimate; measure real counts with the model's own tokenizer.",
    },
    {
      prompt: "Why do 'house', ' house' (with a leading space) and 'House' usually map to three different token ids?",
      options: [
        "The tokenizer appends a random salt to each occurrence so ids stay unique per request",
        "Ids are assigned by position in the prompt, so the same word gets a new id each time",
        "Leading spaces and capitalisation are part of the token string the vocabulary stores",
        "Only the first occurrence of a word is tokenized; later copies use reserved alias ids",
      ],
      correctAnswer: 2,
      explanation:
        "BPE vocabularies store exact byte strings, so whitespace and case variants are separate entries with separate ids.",
    },
  ],
  [
    {
      prompt:
        "A developer budgets a Claude-based feature by counting tokens with tiktoken's cl100k_base encoding, then finds the bills do not match the estimate. What is the core mistake?",
      options: [
        "tiktoken only counts output tokens, so every input token was missing from the estimate",
        "cl100k_base counts characters, not tokens, so the estimate was about four times too high",
        "Claude bills by words rather than tokens, so any tokenizer-based estimate will drift",
        "Token counts are tokenizer-specific; another vendor's encoding does not match this model",
      ],
      correctAnswer: 3,
      explanation:
        "Each model family has its own vocabulary, so counts are not portable; use the matching tokenizer or the provider's counting endpoint and the usage field.",
    },
    {
      prompt:
        "You launch an English-measured chatbot in Hindi and German. Per-conversation cost and latency rise noticeably. What is the most likely explanation?",
      options: [
        "The same meaning needs more tokens in those languages with an English-heavy vocabulary",
        "Providers charge a per-language surcharge that is applied to every non-English request",
        "Non-English requests are translated to English server-side, doubling every round-trip",
        "Models refuse to cache prompts in non-Latin scripts, so prefill always runs from zero",
      ],
      correctAnswer: 0,
      explanation:
        "BPE trained mostly on English text compresses English well and splits other languages into more pieces, so budget per language from real measurements.",
    },
    {
      prompt: "When chunking documents for a RAG pipeline, why should you split by token count rather than by character count?",
      options: [
        "Character-based splits cannot handle punctuation, so sentences get merged into one chunk",
        "Chunks must fit the embedding model's input limit, which is measured in tokens",
        "Vector databases reject chunks unless their length is a power of two in tokens",
        "Token-based splits guarantee that every chunk contains exactly one complete topic",
      ],
      correctAnswer: 1,
      explanation:
        "Embedding and context limits are counted in tokens, and characters per token vary by language and content, so character splits can silently overflow.",
    },
    {
      prompt:
        "You send 500 records per request as pretty-printed JSON with long keys like \"customer_account_identifier\". Which change cuts input tokens most without losing data?",
      options: [
        "Wrap the JSON in triple backticks so it is tokenized as a single code token",
        "Base64-encode the JSON so the tokenizer can process it as one compact string",
        "Use compact JSON with short keys, or a table format, to drop repeated keys and spaces",
        "Convert all values to uppercase, since capital letters are cheaper to tokenize",
      ],
      correctAnswer: 2,
      explanation:
        "Repeated long keys and indentation whitespace are tokenized on every record; compact formats remove that overhead. Base64 typically inflates token counts.",
    },
    {
      prompt:
        "Your app lets users paste text before it calls the model. Which guard best prevents one huge paste from filling the context window?",
      options: [
        "Set max_tokens to a small value so the model reads less of the user's input",
        "Count the paste's tokens and truncate or reject it before calling the model",
        "Raise the temperature so the model skims long inputs instead of reading them",
        "Strip all whitespace from the paste, which removes most of its token count",
      ],
      correctAnswer: 1,
      explanation:
        "max_tokens limits output only; an input guard measured in tokens is what stops an oversized prompt before it costs money or fails.",
    },
  ],
  [
    {
      prompt:
        "Your code checks that the user message is under 3,000 tokens, yet requests still exceed the context limit. What did the check most likely leave out?",
      options: [
        "Output tokens are counted twice, once while generating and again in the final usage",
        "The tokenizer used at request time adds a fixed 50% safety margin to every message",
        "Whitespace is only tokenized server-side, so local counts always come out too low",
        "The system prompt, tool definitions and earlier turns that are sent with every call",
      ],
      correctAnswer: 3,
      explanation:
        "The whole request counts: system prompt, tools, history and chat-format overhead. The usage object returned by the API is the ground truth.",
    },
    {
      prompt:
        "A UI shows a 'preview' by decoding the first 20 token ids of a model's output. Users sometimes see garbled symbols at the end. Why?",
      options: [
        "The cut can fall inside a multi-byte character, leaving an incomplete UTF-8 sequence",
        "Decoding token ids is lossy, so roughly one token in twenty decodes to the wrong text",
        "The preview runs a different tokenizer from the model and mixes up neighbouring ids",
        "Short previews are always decoded as Latin-1, which cannot represent most symbols",
      ],
      correctAnswer: 0,
      explanation:
        "With byte fallback, one character such as an emoji may span several tokens; cutting between them leaves partial bytes that render as replacement symbols.",
    },
    {
      prompt:
        "A summary endpoint returns text that often stops mid-sentence, and the response reports that generation ended because of the length limit. What is the fix?",
      options: [
        "Shorten the system prompt, since long prompts make the model stop generating early",
        "Lower the temperature so the model finishes its sentences in fewer tokens",
        "Raise max_tokens to cover the longest expected answer plus a safety margin",
        "Switch to a tokenizer with a larger vocabulary so the summary fits in the cap",
      ],
      correctAnswer: 2,
      explanation:
        "max_tokens caps generated tokens; when it is hit the reply is cut off. Size it from the longest answer you expect, plus margin.",
    },
    {
      prompt: "Why are LLMs relatively unreliable at exact arithmetic on long numbers such as 8,347,291 × 6?",
      options: [
        "Numbers are stripped from prompts before tokenization and restored only after decoding",
        "Long digit strings split into inconsistent chunks, so place value is not clearly visible",
        "All numbers share one token id, so the model cannot tell different values apart",
        "Tokenizers round every number to three significant figures to keep vocabularies small",
      ],
      correctAnswer: 1,
      explanation:
        "Digits are grouped into short, sometimes uneven chunks, so the model does not see aligned place values; it is a consequence of the input format.",
    },
    {
      prompt: "A model team doubles its tokenizer's vocabulary size. What is the main trade-off?",
      options: [
        "Every text needs more tokens, but the embedding table becomes much smaller",
        "Context windows double automatically, but the model can no longer read code",
        "Attention becomes linear in sequence length, but sampling becomes slower",
        "Texts need fewer tokens, but the embedding and output layers grow larger",
      ],
      correctAnswer: 3,
      explanation:
        "More vocabulary entries let common strings become single tokens, but each entry adds a row to the embedding table and the output projection.",
    },
  ],
];

export default quiz;
