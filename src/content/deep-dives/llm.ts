import type { DeepDive } from "./types";

/** Deep dives for the llm area (llm-01 ... llm-20). */
const deepDives: Record<string, DeepDive> = {
  "llm-01": {
    minutes: 5,
    intro:
      "A language model never sees letters or words. Before your prompt reaches it, a tokenizer cuts the text into tokens, small pieces such as whole common words, word fragments, punctuation or single bytes, and turns each piece into an integer id. Everything you pay for and every limit you hit is measured in these units: the context window, the `max_tokens` setting, rate limits and the bill. As an AI engineer you need to know how text becomes tokens so you can estimate cost, chunk documents sensibly, set safe output limits and understand some odd model behaviour, like trouble counting letters in a word.",
    sections: [
      {
        id: "how-it-works",
        heading: "How a tokenizer turns text into ids",
        blocks: [
          {
            type: "p",
            text: "Most modern LLMs use a subword tokenizer trained with **byte-pair encoding (BPE)** or a close relative such as SentencePiece's unigram model. Training starts from single bytes or characters and repeatedly merges the pair that appears most often in a large text corpus. Frequent strings like ` the` or `ing` end up as single entries; rare strings stay split into smaller pieces. Training stops at a fixed vocabulary size, and from then on the vocabulary never changes for that model.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Raw text", sub: "\"Tokenization rocks!\"" },
                { label: "Pre-split", sub: "words, spaces, punctuation" },
                { label: "Apply merges", sub: "learned BPE rules", highlight: true },
                { label: "Token ids", sub: "e.g. [3404, 2065, ...]" },
                { label: "Embeddings", sub: "one vector per id" },
              ],
              edges: ["regex", "subwords", "lookup", "into model"],
              note: "Decoding runs the same table backwards: ids back to bytes, bytes back to text.",
            },
            caption:
              "Encoding pipeline. The tokenizer is a fixed lookup table that belongs to one model family; the model itself only ever sees the integer ids.",
          },
          {
            type: "p",
            text: "Because modern tokenizers fall back to raw bytes, any input can be encoded, including emoji, rare scripts and binary-looking strings. Nothing is ever \"unknown\"; it simply costs more tokens when the tokenizer has no ready-made piece for it.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: what splits and why",
        blocks: [
          {
            type: "p",
            text: "Exact splits depend on the tokenizer, but the patterns below hold for most English-trained vocabularies. Try them in a tokenizer playground and you will see the same shape.",
          },
          {
            type: "table",
            caption: "Typical behaviour of a BPE tokenizer trained mostly on English web text",
            headers: ["Input", "Typical result", "Why"],
            rows: [
              ["` the`, ` house`", "one token each", "Very frequent words, including the leading space, are single entries."],
              ["`Tokenization`", "two or three pieces", "Built from common fragments like `Token` + `ization`."],
              ["`house` vs ` house` vs `House`", "different ids", "Spaces and capitalisation are part of the token."],
              ["`1234567`", "several chunks of digits", "Numbers are split into short digit groups, not read as one value."],
              ["`Krankenversicherungskarte`", "many pieces", "Long German compounds are rare as a whole string."],
              ["an emoji", "often several tokens", "Falls back to its multi-byte UTF-8 encoding."],
            ],
          },
          {
            type: "p",
            text: "This explains some famous weaknesses. Asking a model how many `r`s are in a word is hard because it sees a few chunks, not letters. Arithmetic on long numbers is harder because digits are grouped inconsistently. Neither is a reasoning bug; it is a consequence of the input format.",
          },
        ],
      },
      {
        id: "counting",
        heading: "Counting tokens in your own code",
        blocks: [
          {
            type: "p",
            text: "Never estimate token counts from character length when it matters. Use the tokenizer that matches your model: `tiktoken` for OpenAI models, the tokenizer shipped with an open model on Hugging Face, or the provider's counting endpoint when the tokenizer is not public.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Three ways to count tokens, depending on the model you use",
            source: `# 1. OpenAI-style models: local tokenizer
import tiktoken
enc = tiktoken.get_encoding("cl100k_base")
print(len(enc.encode("Wie viele Tokens hat dieser Satz?")))

# 2. Open-weight models: the tokenizer from the model repo
from transformers import AutoTokenizer
tok = AutoTokenizer.from_pretrained("Qwen/Qwen2.5-1.5B-Instruct")
print(len(tok("Wie viele Tokens hat dieser Satz?")["input_ids"]))

# 3. Claude: ask the API (counts system prompt, tools and messages)
from anthropic import Anthropic
client = Anthropic()
count = client.messages.count_tokens(
    model="claude-sonnet-5-5",          # use your current model
    messages=[{"role": "user", "content": "Wie viele Tokens hat dieser Satz?"}],
)
print(count.input_tokens)`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Count the whole request",
            text: "The API counts more than your user message: the system prompt, tool definitions, earlier turns and chat-format overhead all add tokens. The `usage` object returned with every response is the ground truth; log it.",
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Where tokens drive your design decisions",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Chunking for RAG.** Split documents by token count (for example a few hundred tokens with some overlap), not by characters, so chunks fit the embedding model's input limit.",
              "**Output limits.** `max_tokens` caps generated tokens. Set it from the longest answer you expect, plus margin, or replies get cut mid-sentence.",
              "**Input guards.** Truncate or reject oversized user input by token count before you call the model, so one huge paste cannot fill the context window.",
              "**Multilingual budgets.** The same message in German, Arabic, Urdu or Hindi often needs noticeably more tokens than in English, so cost and latency differ per language.",
              "**Structured data.** Verbose JSON with long keys and lots of whitespace burns tokens; compact formats and short keys are cheaper to send.",
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Assuming one word equals one token, or reusing a count from one provider's tokenizer for another provider's model.",
              "Checking only the user message length and forgetting system prompt, tools and history.",
              "Cutting text at an arbitrary token boundary and showing the user half a word or a broken UTF-8 character.",
              "Budgeting a multilingual product from English-only measurements.",
            ],
          },
          {
            type: "list",
            style: "do",
            items: [
              "Measure real prompts with the right tokenizer and keep a small table of averages per feature and language.",
              "Log `usage.input_tokens` and `usage.output_tokens` for every call and alert on unusual jumps.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Models read integer token ids, not words or letters.",
      "BPE-style tokenizers make common strings cheap and rare strings, code and many non-English languages more expensive.",
      "Context limits, rate limits and prices are all counted in tokens.",
      "Always count with the tokenizer or API that matches your model, and trust the `usage` field over estimates.",
      "Letter counting and long-number arithmetic are hard partly because of how text is tokenized.",
    ],
  },
  "llm-02": {
    minutes: 6,
    intro:
      "The transformer is the neural network design behind almost every modern LLM, from GPT and Claude to Llama, Qwen and Mistral. It is surprisingly simple: one block made of self-attention and a feed-forward network, repeated dozens of times. You will rarely build one from scratch as an AI engineer, but knowing the architecture explains why context length is expensive, why the KV cache exists, what model size really means, and why fine-tuning methods like LoRA target the layers they do. This deep dive follows one token from text to prediction.",
    sections: [
      {
        id: "data-path",
        heading: "The path of a token through the model",
        blocks: [
          {
            type: "p",
            text: "Modern chat LLMs are **decoder-only** transformers. The input token ids are turned into vectors by an embedding table, position information is added (today usually with rotary position embeddings applied inside attention), and the vectors flow up through N identical blocks. At the top, a final normalisation and a linear layer map each vector to one score (a logit) per vocabulary entry. The scores at the last position predict the next token.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Token ids", sub: "from the tokenizer" },
                { label: "Embeddings", sub: "id -> vector of width d_model" },
                { label: "N x Block", sub: "attention + feed-forward", highlight: true },
                { label: "Norm + LM head", sub: "vector -> vocab logits" },
                { label: "Next token", sub: "sampled from the logits" },
              ],
              edges: ["lookup", "residual stream", "project", "sample"],
              note: "The generated token is appended to the input and the whole loop runs again.",
            },
            caption:
              "A decoder-only transformer. Every block reads from and writes back into the same stream of vectors, called the residual stream.",
          },
        ],
      },
      {
        id: "inside-a-block",
        heading: "Inside one block: attention, then feed-forward",
        blocks: [
          {
            type: "p",
            text: "Each block has two sub-layers. **Self-attention** lets every position gather information from earlier positions: this is where the model links a pronoun to its noun or a closing bracket to its opening one. The **feed-forward network** (MLP) then processes each position on its own, expanding the vector to a wider hidden size, applying a non-linearity and projecting it back. Much of the model's stored knowledge is thought to live in these MLP weights, and they hold the majority of the parameters.",
          },
          {
            type: "p",
            text: "Two details make deep stacks trainable. **Residual connections** add each sub-layer's output to its input (`x = x + attn(x)`), so information and gradients can skip through. **Layer normalisation** (often RMSNorm in recent models) is applied before each sub-layer to keep values in a stable range.",
          },
          {
            type: "table",
            caption: "The knobs that define a transformer's size",
            headers: ["Hyperparameter", "What it controls", "Effect when increased"],
            rows: [
              ["Layers (N)", "How many blocks are stacked", "More processing steps per token, more parameters."],
              ["Hidden width (d_model)", "Size of each token's vector", "Richer representations; parameters grow roughly with its square."],
              ["Attention heads", "Parallel attention patterns per layer", "More distinct relationships tracked at once."],
              ["FFN hidden size", "Width inside the MLP", "More capacity for stored patterns."],
              ["Vocabulary size", "Rows in the embedding and output layers", "Fewer tokens per text, larger embedding tables."],
              ["Context length", "Positions the model was trained on", "Longer inputs; attention cost grows quickly."],
            ],
          },
        ],
      },
      {
        id: "training-vs-inference",
        heading: "Training in parallel, generating one token at a time",
        blocks: [
          {
            type: "p",
            text: "During training the model sees a whole sequence at once and predicts the next token at every position simultaneously; a causal mask ensures position 10 cannot look at position 11. This parallelism is the reason transformers replaced recurrent networks: GPUs can process all positions in one go.",
          },
          {
            type: "p",
            text: "Generation is different. The model produces one token, appends it, and runs again. Processing the prompt (prefill) is parallel and fast per token; producing the answer (decode) is sequential. That is why a long answer takes longer than a long prompt, and why output tokens are priced higher than input tokens.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Prefill (your prompt)",
                items: [
                  "All prompt tokens processed in one parallel pass",
                  "Compute-heavy, uses the GPU efficiently",
                  "Determines time to first token",
                ],
              },
              right: {
                title: "Decode (the answer)",
                items: [
                  "One new token per forward pass",
                  "Limited by memory bandwidth, not raw compute",
                  "Determines tokens per second while streaming",
                ],
                highlight: true,
              },
              note: "Both phases run the same network; only the amount of new input per pass differs.",
            },
            caption:
              "The two phases of inference. Serving systems such as vLLM and TGI are largely engineered around making the decode phase cheaper.",
          },
        ],
      },
      {
        id: "variants",
        heading: "Variants you will see in model cards",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Encoder-only** (BERT-style): reads the whole input in both directions. Used for embeddings, classification and rerankers, not for chat.",
              "**Encoder-decoder** (T5-style): an encoder reads the input, a decoder writes the output. Common in translation and some summarisation models.",
              "**Decoder-only** (GPT, Claude, Llama): one stack with causal attention. The standard for chat and general generation.",
              "**Mixture of Experts (MoE)**: the feed-forward layer is split into many experts and a router sends each token to only a few. Total parameters are large, but only a fraction is active per token.",
              "**Grouped-query attention (GQA)**: several query heads share one set of key/value heads, shrinking the KV cache with little quality loss.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Reading a model card",
            text: "When a card says \"8B parameters, 32 layers, GQA, 128k context\", you can now estimate memory for weights, size of the KV cache per token and why long contexts cost more. For MoE models, look for both total and active parameter counts.",
          },
        ],
      },
      {
        id: "why-it-matters",
        heading: "Why an application engineer should care",
        blocks: [
          {
            type: "p",
            text: "The architecture is nearly identical across vendors; differences in quality come mostly from data, scale and post-training. What the architecture does fix is the cost profile you design around: attention makes long prompts expensive, sequential decoding makes long answers slow, and the per-layer key/value state makes memory the bottleneck when serving many users. Fine-tuning with LoRA plugs into the attention and MLP projection matrices described here, and quantization shrinks exactly these weight matrices.",
          },
        ],
      },
    ],
    takeaways: [
      "Chat LLMs are decoder-only transformers: embeddings, a stack of identical blocks, and a vocabulary projection.",
      "Each block is self-attention (mix information across tokens) plus a feed-forward network (process each token).",
      "Residual connections and normalisation make very deep stacks trainable.",
      "Prompts are processed in parallel; answers are generated one token at a time, which shapes latency and price.",
      "Vendors share the architecture; data, scale and training make the difference.",
    ],
  },
  "llm-03": {
    minutes: 5,
    intro:
      "Self-attention is the mechanism that lets each token in a sequence look at the other tokens and pull in the information it needs. It is how a model works out that \"it\" refers to \"the invoice\" three sentences earlier, or that a closing `}` belongs to a function opened 40 lines up. You do not tune attention by hand in application work, but it explains a lot of practical behaviour: why long prompts cost more, why the KV cache exists, why placing instructions well matters, and why attention heatmaps are interesting but not proof of how a model reasoned.",
    sections: [
      {
        id: "qkv",
        heading: "Queries, keys and values",
        blocks: [
          {
            type: "p",
            text: "Each token's vector is projected three times with learned weight matrices. The **query** says what this token is looking for, the **key** says what each token offers, and the **value** is the information it hands over if chosen. A token compares its query with every key using a dot product, scales the scores by the square root of the key dimension, turns them into weights with softmax, and takes the weighted sum of the values.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Token vectors", sub: "one per position" },
                { label: "Q, K, V", sub: "three learned projections" },
                { label: "Scores", sub: "Q . K / sqrt(d_k), masked", highlight: true },
                { label: "Softmax weights", sub: "each row sums to 1" },
                { label: "Weighted values", sub: "new vector per token" },
              ],
              edges: ["project", "compare", "normalise", "mix"],
            },
            caption:
              "Scaled dot-product attention. The output for each token is a blend of the value vectors of the tokens it attended to.",
          },
          {
            type: "p",
            text: "In a decoder, a **causal mask** sets scores for future positions to minus infinity before the softmax, so a token can only attend to itself and earlier tokens. That is what makes next-token prediction honest during training.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: resolving \"it\"",
        blocks: [
          {
            type: "p",
            text: "Take the sentence \"The invoice was late because it was sent to the wrong address\". When the model processes `it`, one attention head might put most of its weight on `invoice`, because their query and key vectors line up after training. The table shows an illustrative row of weights for that head; real values differ by model and head.",
          },
          {
            type: "table",
            caption: "Illustrative attention weights from the token `it` in one head",
            headers: ["Attended token", "Weight", "Interpretation"],
            rows: [
              ["The", "0.03", "Little useful information."],
              ["invoice", "0.71", "Most likely referent; its value vector dominates the blend."],
              ["was", "0.05", "Grammatical filler."],
              ["late", "0.12", "Context about the situation."],
              ["because", "0.06", "Signals a causal clause."],
              ["it", "0.03", "Itself."],
            ],
          },
          {
            type: "p",
            text: "After this layer, the vector at `it` carries information about the invoice. Later layers can build on that, which is why meaning gets richer as vectors move up the stack.",
          },
        ],
      },
      {
        id: "multi-head",
        heading: "Many heads, many relationships",
        blocks: [
          {
            type: "p",
            text: "A layer runs several attention operations in parallel, each with its own smaller Q, K and V projections. Their outputs are concatenated and projected back to the model width. Different heads tend to specialise: some track the previous token, some follow syntax, some copy repeated patterns (so-called induction heads, which help with in-context learning), some resolve references.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Multi-head causal self-attention with PyTorch's built-in fused kernel",
            source: `import torch
import torch.nn.functional as F

B, T, H, D = 1, 6, 4, 16          # batch, tokens, heads, head dim
x = torch.randn(B, T, H * D)

W_qkv = torch.nn.Linear(H * D, 3 * H * D)
q, k, v = W_qkv(x).split(H * D, dim=-1)

# reshape to (batch, heads, tokens, head_dim)
q, k, v = (t.view(B, T, H, D).transpose(1, 2) for t in (q, k, v))

out = F.scaled_dot_product_attention(q, k, v, is_causal=True)
out = out.transpose(1, 2).reshape(B, T, H * D)   # concat heads
print(out.shape)                                 # torch.Size([1, 6, 64])`,
          },
        ],
      },
      {
        id: "cost",
        heading: "The quadratic cost and how it is tamed",
        blocks: [
          {
            type: "p",
            text: "Every token is compared with every earlier token, so the score matrix grows with the square of the sequence length. Doubling a prompt roughly quadruples the attention work for the prefill. Several techniques keep this manageable in practice:",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**FlashAttention-style kernels** compute attention in tiles without storing the full score matrix, saving memory and time without changing the result.",
              "**KV caching** avoids recomputing keys and values for earlier tokens during generation.",
              "**Grouped-query and multi-query attention** share key/value heads to shrink the cache.",
              "**Sliding-window or sparse attention** in some models limits how far back certain layers look.",
            ],
          },
        ],
      },
      {
        id: "practical",
        heading: "What this means for your prompts and tools",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Keep prompts focused: irrelevant text still competes for attention weight and costs compute.",
              "Put the key instruction or question where it is easy to find, typically after long documents, and label sections clearly with tags.",
              "Use explicit names instead of ambiguous references when you build prompts programmatically.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Heatmaps are hints, not explanations",
            text: "Attention visualisations show where information flowed in one head of one layer. The final answer depends on many heads, layers and MLPs, so do not present an attention map to a stakeholder as the reason a model made a decision.",
          },
        ],
      },
    ],
    takeaways: [
      "Attention compares each token's query with every key and blends the values by the resulting weights.",
      "A causal mask stops decoder tokens from seeing the future.",
      "Multiple heads learn different relationships in parallel.",
      "Cost grows with the square of sequence length; fused kernels and KV caching keep it practical.",
      "Attention maps are useful for intuition but are not faithful explanations.",
    ],
  },
  "llm-04": {
    minutes: 5,
    intro:
      "The context window is the maximum number of tokens a model can handle in one request, counting everything: system prompt, tool definitions, conversation history, retrieved documents, tool results and the answer the model writes. It is the model's whole working memory for that call; anything not in the window does not exist for it. Large windows are tempting, but they are not free and not perfectly reliable. As an AI engineer you will spend real effort deciding what goes into the window, in what order, and what gets dropped when space runs out.",
    sections: [
      {
        id: "what-counts",
        heading: "What fills the window",
        blocks: [
          {
            type: "p",
            text: "A chat API is stateless. Each request carries the full context again, and the model's reply must also fit inside the same limit. A typical request for an assistant with tools and retrieval is composed like this:",
          },
          {
            type: "table",
            caption: "An example token budget for one request (numbers are illustrative)",
            headers: ["Part", "Tokens", "Changes per call?"],
            rows: [
              ["System prompt", "1,200", "Rarely"],
              ["Tool definitions (6 tools)", "1,800", "Rarely"],
              ["Conversation history (12 turns)", "6,500", "Grows every turn"],
              ["Retrieved chunks (8 x 400)", "3,200", "Every call"],
              ["Current user message", "150", "Every call"],
              ["Reserved for the answer (`max_tokens`)", "2,000", "Your setting"],
              ["Total", "14,850", "Must stay below the model limit"],
            ],
          },
          {
            type: "p",
            text: "Notice that history is the part that grows without bound. In long chats or agent loops with large tool outputs it is usually what overflows first.",
          },
        ],
      },
      {
        id: "bigger-is-not-free",
        heading: "Why a bigger window is not a free upgrade",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Stuff everything in",
                items: [
                  "Simple to build: no retrieval step",
                  "Every call pays for every token, every time",
                  "Slower time to first token as prompts grow",
                  "Key facts can get lost among irrelevant text",
                ],
              },
              right: {
                title: "Curate the context",
                items: [
                  "Retrieve only relevant chunks; summarise old turns",
                  "Cost and latency stay roughly flat as data grows",
                  "Model attention is spent on what matters",
                  "More moving parts to build and evaluate",
                ],
                highlight: true,
              },
              note: "Long windows are great for one-off analysis of a big document; curated context wins at scale.",
            },
            caption:
              "Two strategies for the same knowledge base. Large windows make curation less urgent, not unnecessary.",
          },
          {
            type: "p",
            text: "Research and practical testing have shown that many models recall information at the start and end of a long input better than in the middle (often called \"lost in the middle\"). Newer models handle long inputs much better, but quality on your own task should be measured, not assumed from the advertised limit.",
          },
        ],
      },
      {
        id: "managing",
        heading: "Managing the window in code",
        blocks: [
          {
            type: "p",
            text: "A robust chat backend counts tokens before every call and trims deliberately, instead of letting the provider reject the request or silently drop content.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Keep the system prompt and newest turns, summarise or drop the rest",
            source: `def build_context(system, history, new_msg, count, limit=128_000, reserve=2_000):
    budget = limit - reserve - count(system) - count(new_msg["content"])
    kept = []
    # walk backwards: newest turns are the most relevant
    for msg in reversed(history):
        cost = count(msg["content"])
        if cost > budget:
            break
        kept.append(msg)
        budget -= cost
    kept.reverse()
    dropped = history[: len(history) - len(kept)]
    if dropped:
        summary = summarise(dropped)          # cheap model call, cached per chat
        kept.insert(0, {"role": "user", "content": f"Earlier conversation summary:\\n{summary}"})
    return kept + [new_msg]`,
          },
          {
            type: "list",
            style: "steps",
            items: [
              "Reserve room for the answer first; a full window leaves the model no space to reply.",
              "Cap tool outputs (for example the first few thousand tokens of a web page) before adding them.",
              "Replace old turns with a running summary, or store facts in a memory store and retrieve them on demand.",
              "Put long documents before the question, and the question and instructions at the end.",
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Mistakes that bite in production",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Testing only with short chats; the first real power user hits the limit after an hour.",
              "Dropping the first message blindly and losing the user's original goal along with it.",
              "Passing raw HTML, logs or huge JSON tool results straight into the context.",
              "Assuming a model that accepts a long context also uses every part of it equally well.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Input and output share the limit",
            text: "Some models also have a separate, smaller cap on output tokens. Check both numbers in the model documentation and validate them in config, so a long prompt does not make a request fail at runtime.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How real products handle it",
        blocks: [
          {
            type: "p",
            text: "Chat assistants summarise or compact long conversations behind the scenes. Coding agents read files on demand instead of loading a whole repository, and truncate command output. RAG systems pick a handful of chunks per question. Document tools that do use huge windows usually process one large file per request and rely on prompt caching so follow-up questions do not pay full price again. In every case, someone made an explicit decision about what deserves a place on the desk.",
          },
        ],
      },
    ],
    takeaways: [
      "The window holds everything for one call: system prompt, tools, history, documents and the answer.",
      "History and tool results grow fastest; trim, cap and summarise them deliberately.",
      "Always reserve space for the output.",
      "Bigger windows cost more and are not always used reliably; measure quality on long inputs.",
      "Curating context is a core engineering skill, not a workaround.",
    ],
  },
  "llm-05": {
    minutes: 5,
    intro:
      "When a model generates text, every new token needs the keys and values of all previous tokens for attention. The KV cache stores them so they are computed once instead of at every step. It is the reason generation is practical at all, and it is also the main memory cost of serving LLMs: the cache grows with every token of every active conversation. Understanding it helps you reason about GPU memory when self-hosting, why long contexts limit how many users a server can handle, and how provider-side prompt caching works.",
    sections: [
      {
        id: "without-and-with",
        heading: "Generation without and with a cache",
        blocks: [
          {
            type: "p",
            text: "Without a cache, producing token number 500 would mean running the full model over all 499 earlier tokens again just to get their keys and values, and the same again for token 501. With a cache, each step computes Q, K and V only for the newest token, appends its K and V to the stored ones, and attends over the stored tensors.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Scheduler", "Model", "KV cache"],
              highlight: 2,
              steps: [
                { from: 0, to: 1, label: "prefill: whole prompt" },
                { from: 1, to: 2, label: "store K,V for all prompt tokens" },
                { from: 1, to: 0, label: "first token", reply: true },
                { from: 0, to: 1, label: "decode: only the new token" },
                { from: 2, to: 1, label: "read past K,V", reply: true },
                { from: 1, to: 2, label: "append new token's K,V" },
                { from: 1, to: 0, label: "next token", reply: true },
                { from: 2, to: 2, label: "grows by one entry per token per layer" },
              ],
            },
            caption:
              "Prefill fills the cache in one parallel pass; each decode step reads it and appends one entry. Compute per step stays small, memory keeps growing.",
          },
        ],
      },
      {
        id: "sizing",
        heading: "Sizing the cache: a worked example",
        blocks: [
          {
            type: "p",
            text: "For each token the cache holds one key and one value vector per layer and per key/value head. Multiply by bytes per number and you get memory per token:",
          },
          {
            type: "code",
            lang: "python",
            caption: "Estimate KV-cache memory for a Llama-3-8B-style model in 16-bit",
            source: `layers, kv_heads, head_dim, bytes_per_val = 32, 8, 128, 2   # fp16/bf16

per_token = 2 * layers * kv_heads * head_dim * bytes_per_val  # 2 = K and V
print(per_token / 1024, "KB per token")                       # 128.0 KB

def cache_gb(tokens_per_seq: int, concurrent_seqs: int) -> float:
    return per_token * tokens_per_seq * concurrent_seqs / 1e9

print(round(cache_gb(8_000, 1), 2), "GB for one 8k conversation")   # ~1.05
print(round(cache_gb(8_000, 32), 1), "GB for 32 of them")            # ~33.6`,
          },
          {
            type: "p",
            text: "The 8B model's weights take about 16 GB in 16-bit. Thirty-two concurrent 8k-token conversations would need roughly twice that again just for the cache. That is why in serving, cache memory, not raw compute, usually decides the maximum batch size and context length a GPU can support.",
          },
        ],
      },
      {
        id: "serving-tricks",
        heading: "How serving engines manage it",
        blocks: [
          {
            type: "table",
            caption: "Techniques you will meet in vLLM, TGI, SGLang and similar engines",
            headers: ["Technique", "What it does", "Benefit"],
            rows: [
              ["Paged KV cache", "Stores the cache in fixed-size blocks, like virtual memory pages", "Less fragmentation, more sequences per GPU."],
              ["Prefix caching", "Shares cache blocks between requests with an identical prompt start", "Skips prefill for shared system prompts and documents."],
              ["GQA / MQA", "Model design with fewer key/value heads than query heads", "Smaller cache per token."],
              ["KV-cache quantization", "Stores K and V in 8-bit or lower", "Roughly halves cache memory, small quality risk."],
              ["Eviction / preemption", "Pauses or recomputes sequences when memory is full", "Keeps the server alive under load."],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Connection to prompt caching",
            text: "Provider prompt caching is the same idea exposed as a product: the processed state of your prompt prefix is kept for a short time, so a later request that starts with exactly the same tokens can skip that work. It only matches from the very first token, which is why stable content must come first.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common misunderstandings",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Sizing a self-hosted GPU from weight size alone and forgetting the cache for long contexts and many users.",
              "Expecting the cache to survive between API calls by default; without prefix caching every call starts from zero.",
              "Putting a timestamp or user name at the top of the prompt, which makes every prefix unique and defeats prefix caching.",
              "Raising the server's max context length without lowering the batch size or adding memory.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you feel it in real products",
        blocks: [
          {
            type: "p",
            text: "The KV cache explains everyday observations: the first token of a long prompt takes a while (prefill fills the cache), after that tokens stream at a steady rate (decode reads it), cached prompt prefixes are billed cheaper and respond faster, and self-hosted endpoints start queueing requests when many users have long conversations at once. When you choose context limits, concurrency settings or hardware for an open model, you are really making decisions about KV-cache memory.",
          },
        ],
      },
    ],
    takeaways: [
      "The KV cache stores each token's keys and values per layer so decoding does not recompute them.",
      "Memory grows linearly with tokens and with concurrent sequences.",
      "In serving, cache memory usually limits batch size and context length.",
      "Paged caches, prefix sharing, GQA and cache quantization stretch the same GPU further.",
      "Prompt caching is the provider-side version of reusing a cached prefix.",
    ],
  },
  "llm-06": {
    minutes: 5,
    intro:
      "At every step a language model produces a probability for each possible next token. Something then has to pick one, and temperature and top-p are the two dials that control how that choice is made. Low settings make the model pick the obvious token almost every time, which suits extraction, classification and code. Higher settings let less likely tokens through, which gives variety for brainstorming or creative text but also more mistakes. These are the first parameters you will touch in any LLM API, and misusing them is a common source of flaky or bland output.",
    sections: [
      {
        id: "mechanics",
        heading: "From logits to a chosen token",
        blocks: [
          {
            type: "p",
            text: "The model's last layer outputs a raw score (logit) for every vocabulary entry. **Temperature** divides all logits by T before the softmax turns them into probabilities. Dividing by a number below 1 stretches the gaps, so the top token becomes even more dominant; dividing by a number above 1 shrinks the gaps and flattens the distribution. **Top-p** (nucleus sampling) then sorts tokens by probability, keeps the smallest set whose probabilities add up to at least p, and samples only from that set.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Logits", sub: "one raw score per token" },
                { label: "Divide by T", sub: "sharpen (T<1) or flatten (T>1)", highlight: true },
                { label: "Softmax", sub: "scores -> probabilities" },
                { label: "Top-p filter", sub: "keep smallest set summing to p", highlight: true },
                { label: "Sample", sub: "random pick, renormalised" },
              ],
              edges: ["temperature", "normalise", "cut the tail", "choose"],
            },
            caption:
              "Where the two knobs act. Temperature reshapes the whole distribution; top-p removes the unlikely tail before the random draw.",
          },
          {
            type: "p",
            text: "Some APIs and libraries also offer **top-k** (keep only the k most likely tokens), penalties for repeated tokens, and a `seed` for more repeatable sampling. They all act at this same step, after the model has done its work.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: \"The cat sat on the ...\"",
        blocks: [
          {
            type: "p",
            text: "Suppose the model gives these logits for the next word: mat 2.0, sofa 1.1, floor 0.8, roof 0.2, moon -1.5. Here is what the softmax produces at three temperatures (rounded):",
          },
          {
            type: "table",
            caption: "The same logits, three temperatures",
            headers: ["Token", "T = 0.5", "T = 1.0", "T = 1.5"],
            rows: [
              ["mat", "78%", "53%", "42%"],
              ["sofa", "13%", "21%", "23%"],
              ["floor", "7%", "16%", "19%"],
              ["roof", "2%", "9%", "13%"],
              ["moon", "~0%", "2%", "4%"],
            ],
          },
          {
            type: "p",
            text: "Now add top-p = 0.8 at T = 1.0. Sorted, the cumulative sums are 53%, 74%, 90%. The nucleus is the smallest set that reaches 80%: mat, sofa and floor. Roof and moon are removed entirely, and the three survivors are renormalised before sampling. Temperature 0 is treated as greedy decoding: always pick mat.",
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing values for your task",
        blocks: [
          {
            type: "table",
            caption: "Sensible starting points; confirm with your own evals",
            headers: ["Task", "Temperature", "Reason"],
            rows: [
              ["Extraction, classification, JSON output", "0 to 0.2", "You want the single most likely answer every time."],
              ["Code generation and SQL", "0 to 0.3", "Small deviations break syntax or logic."],
              ["RAG answers and support replies", "low to moderate", "Faithful to sources, still natural wording."],
              ["Marketing copy, brainstorming, names", "0.7 to 1.0", "Variety is the goal; generate several and pick."],
              ["Sampling many candidates for voting or reranking", "moderate to high", "Diversity among candidates is what makes voting useful."],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Setting one knob per use case, with the OpenAI and Anthropic SDKs",
            source: `from openai import OpenAI
from anthropic import Anthropic

# Deterministic-ish extraction
OpenAI().chat.completions.create(
    model="gpt-4o-mini",                 # use your current model
    temperature=0,
    messages=[{"role": "user", "content": "Extract the invoice number: ..."}],
)

# Varied ideas: raise temperature, leave top_p at its default
Anthropic().messages.create(
    model="claude-sonnet-5-5",           # use your current model
    max_tokens=400,
    temperature=1.0,                     # Anthropic's range is 0-1
    messages=[{"role": "user", "content": "Give me 10 names for a hiking app."}],
)`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Change one knob at a time",
            text: "Temperature and top-p interact, so tuning both makes results hard to reason about. Most providers recommend adjusting one and leaving the other at its default, and some APIs reject requests that set both. Ranges also differ between providers, so check the docs for each model.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Myths and mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Expecting temperature 0 to give byte-identical outputs: batching, hardware and floating-point effects can still change results.",
              "Raising temperature to fix a wrong answer; it only makes the model pick less likely tokens, which are usually worse.",
              "Using high temperature for structured output and then blaming the parser.",
              "Assuming every model accepts these settings: some reasoning models fix or ignore sampling parameters.",
            ],
          },
          {
            type: "p",
            text: "If you need reproducibility for tests, do not rely on temperature alone. Record the exact inputs and outputs, pin the model version, and write evals that check properties of the answer (fields present, facts cited) rather than exact strings.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How products use sampling on purpose",
        blocks: [
          {
            type: "p",
            text: "Production systems often mix settings within one feature. A support bot may classify the request at temperature 0, then write the reply at a moderate value so it does not sound robotic. Code assistants sample several candidates at a higher temperature, run tests, and keep the one that passes. \"Regenerate\" buttons in chat apps work precisely because sampling is random: the same prompt yields a different draw.",
          },
        ],
      },
    ],
    takeaways: [
      "Temperature rescales logits before softmax: low is sharp and predictable, high is flat and varied.",
      "Top-p samples only from the smallest set of tokens covering probability p.",
      "Use low temperature for facts, code and JSON; higher for creative variety.",
      "Adjust one knob at a time and check each provider's allowed range.",
      "Temperature 0 is close to deterministic, not guaranteed deterministic.",
    ],
  },
  "llm-07": {
    minutes: 5,
    intro:
      "A system prompt is the set of standing instructions that frames every turn of a conversation: who the model is, what it should do, what it must never do, and how the answer should look. In an LLM feature, the system prompt is effectively your product specification written in natural language. Small edits can change behaviour across thousands of conversations, so good teams write it carefully, test it with evals and version it like code. This deep dive covers how system prompts are passed to the APIs, how to structure one, and where their limits are.",
    sections: [
      {
        id: "where-it-goes",
        heading: "Where the system prompt lives in the API",
        blocks: [
          {
            type: "p",
            text: "Providers keep standing instructions separate from the conversation. In Anthropic's Messages API it is the top-level `system` parameter. In OpenAI's Chat Completions it is a message with role `system` (newer models use `developer` for the same purpose), and the Responses API has an `instructions` field. Models are trained to give this content more weight than ordinary user turns, though not unconditional authority.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Your backend", "LLM API", "Model"],
              steps: [
                { from: 0, to: 0, label: "load system prompt v12 from config" },
                { from: 0, to: 1, label: "system + history + user message" },
                { from: 1, to: 2, label: "formatted prompt with roles" },
                { from: 2, to: 2, label: "system text frames every turn" },
                { from: 2, to: 1, label: "reply", reply: true },
                { from: 1, to: 0, label: "content + usage", reply: true },
              ],
            },
            caption:
              "The system prompt is sent with every request, because the API is stateless. Loading it from versioned config makes changes traceable.",
          },
        ],
      },
      {
        id: "anatomy",
        heading: "Anatomy of a good system prompt",
        blocks: [
          {
            type: "p",
            text: "A useful system prompt reads like a briefing for a smart new colleague who knows nothing about your company. Cover these parts, in roughly this order:",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "**Role and audience**: who the assistant is and who it is talking to.",
              "**Task and context**: what it helps with, plus background facts it cannot guess.",
              "**Rules with reasons**: constraints, each with a short why, so the model can generalise to cases you did not list.",
              "**Uncertainty behaviour**: what to do when information is missing or the request is out of scope.",
              "**Output format**: length, structure, language, markdown or plain text.",
            ],
          },
          {
            type: "code",
            lang: "text",
            caption: "A compact system prompt for an HR policy assistant",
            source: `You are the internal HR assistant for Contoso GmbH. You answer employees'
questions about company policies.

<context>
Employees work in Germany. Policies are provided in <policy> tags in the
user message. Today's date is given in the user message.
</context>

<rules>
- Answer only from the provided policies. If they do not cover the question,
  say so and suggest contacting hr@contoso.example. Wrong HR advice can cause
  real financial harm to employees.
- Never discuss another employee's personal data, even if asked. This is
  protected under data-protection law.
- Do not give legal advice; point to the works council or a lawyer instead.
</rules>

<format>
Reply in the language of the question. Start with a one-sentence answer,
then up to 4 bullet points with details and the policy section you used.
</format>`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Stable at the top, variable at the bottom",
            text: "Keep the system prompt identical across requests and put per-request data (date, user name, retrieved documents) in the user message. That keeps behaviour consistent and lets prompt caching reuse the prefix.",
          },
        ],
      },
      {
        id: "writing-style",
        heading: "Writing instructions the model follows",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Say what to do, not only what to avoid: \"Answer in plain prose paragraphs\" works better than \"no markdown\".",
              "Explain the reason behind important rules; models apply a rule more sensibly when they know its purpose.",
              "Use tags or headings to separate sections, and refer to them by name.",
              "Prefer a few clear rules over a long list of edge cases that may contradict each other.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Shout with ALL CAPS and repeated warnings; modern models may overreact and apply the rule too broadly.",
              "Paste secrets, internal URLs or API keys: assume users can extract the prompt.",
              "Edit the production prompt directly without re-running your eval set.",
            ],
          },
        ],
      },
      {
        id: "limits",
        heading: "What a system prompt cannot do",
        blocks: [
          {
            type: "p",
            text: "A system prompt shapes behaviour, but it is not an access-control mechanism. Users can attempt jailbreaks, and documents or web pages in the context can carry injected instructions. Anything that must hold no matter what, such as which records a user may see or whether a refund over a limit is allowed, belongs in your code: filter data before it reaches the model, check tool calls before executing them, and validate outputs.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Defence in depth",
            text: "Treat the system prompt as the first, soft layer. Put hard limits in tool permissions, database queries scoped to the user, output validation and rate limits.",
          },
        ],
      },
      {
        id: "operations",
        heading: "Treating prompts as production artefacts",
        blocks: [
          {
            type: "p",
            text: "Mature teams store system prompts in version control or a prompt registry, give each version an id, log which version answered each request, and run a regression eval suite before rollout. A/B tests of two prompt versions on real traffic are common. When a user reports bad behaviour, the first debugging question is which prompt and model version produced it, so make that answerable from your logs.",
          },
        ],
      },
    ],
    takeaways: [
      "The system prompt is your product spec in natural language and frames every turn.",
      "Cover role, context, rules with reasons, uncertainty behaviour and output format.",
      "Keep it stable and put per-request data in the user turn.",
      "It is not a security boundary; enforce hard rules in code.",
      "Version, log and evaluate system prompts like any other code change.",
    ],
  },
  "llm-08": {
    minutes: 5,
    intro:
      "Few-shot prompting means putting a handful of worked input/output examples into the prompt before the real input. The model infers the pattern from them, the format, the label set, the tone, how to handle tricky cases, without any training. It is one of the cheapest and most effective tools you have: a few well-chosen examples often fix formatting problems and edge cases that paragraphs of instructions could not. It also has traps, because the model copies everything about your examples, including the patterns you did not intend.",
    sections: [
      {
        id: "why-it-works",
        heading: "Why examples work: in-context learning",
        blocks: [
          {
            type: "p",
            text: "Large models are trained on huge amounts of text full of repeated patterns. When the prompt shows several input/output pairs in an identical format, the most plausible continuation of the next input is an output in the same style. No weights change; the examples steer the model only for this request. This is called **in-context learning**, and it gets stronger as models get larger.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Zero-shot",
                items: [
                  "Instructions only",
                  "Fewer tokens per call",
                  "Format and label boundaries left to interpretation",
                  "Good for simple, well-known tasks",
                ],
              },
              right: {
                title: "Few-shot",
                items: [
                  "Instructions plus 2-5 worked examples",
                  "Extra input tokens on every call",
                  "Format, tone and edge cases shown, not described",
                  "Best when output must match an exact house style",
                ],
                highlight: true,
              },
            },
            caption:
              "Instructions tell the model what you want; examples show it. Most production prompts use both.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: routing support tickets",
        blocks: [
          {
            type: "p",
            text: "Say you want tickets routed to `billing`, `bug`, `account` or `other`, with a short reason. Zero-shot, the model might invent a `technical` label or write long reasons. Three examples fix both, and one of them deliberately covers an ambiguous case.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Few-shot examples as alternating chat turns, with one tricky case",
            source: `SYSTEM = "Route support tickets. Labels: billing, bug, account, other. Reply as: label | reason (max 8 words)."

EXAMPLES = [
    ("I was charged twice for March.", "billing | duplicate charge on invoice"),
    ("The export button does nothing in Firefox.", "bug | export broken in one browser"),
    # ambiguous on purpose: mentions money but is really a login problem
    ("Can't log in to download my invoice.", "account | login failure blocks invoice access"),
]

def build_messages(ticket: str) -> list[dict]:
    msgs = []
    for text, answer in EXAMPLES:
        msgs.append({"role": "user", "content": text})
        msgs.append({"role": "assistant", "content": answer})
    msgs.append({"role": "user", "content": ticket})
    return msgs

# client.messages.create(model=..., system=SYSTEM, max_tokens=30,
#                        messages=build_messages("App crashes when I upload a PDF"))
# -> "bug | crash on PDF upload"`,
          },
          {
            type: "p",
            text: "Presenting examples as previous user/assistant turns is one common style; wrapping them in `<example>` tags inside a single prompt is another. Both work. Pick one, and keep the format of every example identical to what you expect in production.",
          },
        ],
      },
      {
        id: "choosing-examples",
        heading: "Choosing good examples",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Cover the full range: every label, short and long inputs, at least one hard or borderline case.",
              "Use realistic inputs taken (and anonymised) from real traffic, not tidy invented ones.",
              "Vary surface features such as length and wording so the model does not learn the wrong cue.",
              "Keep the output format identical across examples, down to punctuation.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Put three `positive` examples and one `negative`; the model leans toward the majority label.",
              "Always place the same label last; recency can bias the next answer toward it.",
              "Include an example with a small mistake; it will be faithfully reproduced.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Dynamic few-shot",
            text: "With many possible examples, store them with embeddings and retrieve the few most similar to the current input at request time. You get more relevant demonstrations without a giant prompt, but you lose some prompt-caching benefit because the prefix changes.",
          },
        ],
      },
      {
        id: "cost-and-limits",
        heading: "Cost, caching and when to stop adding examples",
        blocks: [
          {
            type: "p",
            text: "Every example is input tokens on every call. Static examples placed in the system prompt are ideal for prompt caching, which makes them much cheaper after the first request. Beyond a handful, returns usually diminish: if you find yourself needing dozens of examples to get stable behaviour, that is a signal to consider fine-tuning or splitting the task into simpler steps.",
          },
          {
            type: "p",
            text: "For reasoning models, examples of the desired output format still help, but long hand-written reasoning examples can constrain how the model thinks. Show the shape of the final answer and let it plan on its own.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where few-shot shows up in real systems",
        blocks: [
          {
            type: "p",
            text: "Few-shot prompts power ticket routing, entity extraction in a company-specific format, SQL generation that must follow local naming conventions, and brand-voice copywriting. Evaluation pipelines use them too: LLM judges get graded examples so their scores stay calibrated. In each case, the examples are maintained like test fixtures, reviewed when the task changes and checked against an eval set.",
          },
        ],
      },
    ],
    takeaways: [
      "A few input/output examples steer format, labels and tone without training.",
      "The model copies everything, including accidental patterns and mistakes.",
      "Choose diverse, realistic, balanced examples with one hard case.",
      "Static examples pair well with prompt caching; dynamic ones improve relevance.",
      "Needing dozens of examples is a hint to fine-tune or split the task.",
    ],
  },
  "llm-09": {
    minutes: 5,
    intro:
      "Chain of thought (CoT) means getting a model to write out intermediate reasoning before its final answer. Because every generated token becomes input for the next one, written steps give the model room to compute: it can carry numbers, check conditions and plan instead of jumping to a guess. On multi-step problems such as maths, logic, eligibility checks or planning, this can noticeably improve accuracy. It also costs tokens and time, and the visible reasoning is not a guaranteed record of how the answer was really produced. This deep dive shows how to use it deliberately.",
    sections: [
      {
        id: "how-it-works",
        heading: "Why writing steps helps",
        blocks: [
          {
            type: "p",
            text: "A transformer does a fixed amount of computation per generated token. If the answer must appear as the very first token, the model has to solve the whole problem in one forward pass. When it writes \"3 books cost 36 euros\" first, that intermediate result is now in the context, and the next step can build on it. Reasoning is moved out of the hidden layers and onto the page.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Question", sub: "multi-step problem" },
                { label: "Reasoning", sub: "<thinking> intermediate steps", highlight: true },
                { label: "Answer", sub: "<answer> final result only" },
                { label: "Your parser", sub: "extracts the answer tag" },
              ],
              edges: ["think first", "conclude", "parse"],
              note: "Users see the parsed answer; reasoning goes to logs or is discarded.",
            },
            caption:
              "A structured chain-of-thought prompt. Separating reasoning from the answer lets your code read only what it needs.",
          },
        ],
      },
      {
        id: "three-levels",
        heading: "Three levels of chain-of-thought prompting",
        blocks: [
          {
            type: "table",
            caption: "From least to most control",
            headers: ["Level", "How you ask", "When to use it"],
            rows: [
              ["Basic", "\"Think step by step before answering.\"", "Quick win on simple reasoning; output is hard to parse."],
              ["Guided", "List the steps: \"First identify the rules, then check each condition, then decide.\"", "You know how an expert would approach the task."],
              ["Structured", "Reasoning in `<thinking>` tags, result in `<answer>` tags or a JSON field", "Production: you must parse the result reliably."],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Guided, structured CoT for a relocation-bonus eligibility check",
            source: `import re

PROMPT = """Decide if the employee qualifies for the relocation bonus.

<policy>{policy}</policy>
<employee>{employee}</employee>

In <thinking> tags:
1. List each eligibility condition in the policy.
2. Check the employee against each condition, quoting the data you used.
3. Note anything missing.
Then in <answer> tags write exactly one of: ELIGIBLE, NOT_ELIGIBLE, NEED_INFO."""

def decide(policy: str, employee: str) -> str:
    text = call_llm(PROMPT.format(policy=policy, employee=employee), temperature=0)
    m = re.search(r"<answer>\\s*(ELIGIBLE|NOT_ELIGIBLE|NEED_INFO)\\s*</answer>", text)
    if not m:
        raise ValueError("No valid answer tag - retry or escalate")
    log_reasoning(text)          # keep for debugging, do not show raw to users
    return m.group(1)`,
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When it helps and when it does not",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Use it for arithmetic, multi-condition rules, comparisons, planning and questions that combine several facts.",
              "Use it when you want an inspectable trail for debugging why answers go wrong.",
              "Combine it with sampling several answers and taking the majority (self-consistency) for hard, high-value questions.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Add it to simple lookups, classification of obvious cases or short rewrites; you pay for tokens with no gain.",
              "Put it in latency-critical paths such as autocomplete.",
              "Ask for detailed manual reasoning steps from a dedicated reasoning model; it already thinks internally.",
            ],
          },
        ],
      },
      {
        id: "faithfulness",
        heading: "Reasoning text is not an audit trail",
        blocks: [
          {
            type: "p",
            text: "Studies of model behaviour have found that the written reasoning does not always reflect what actually drove the answer: a model can reach a conclusion for one reason and write a plausible justification for another. Treat the chain of thought as a useful debugging signal and an accuracy booster, not as evidence you can show an auditor. For decisions with legal or financial weight, base the explanation on data your system can verify, such as which policy sections and records were used.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Do not stream raw reasoning to users",
            text: "Intermediate steps can contain wrong turns, half-formed ideas or quoted internal data. Show users the final answer, optionally with a cleaned-up explanation, and keep the raw reasoning in logs with appropriate access control.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How it appears in real products",
        blocks: [
          {
            type: "p",
            text: "Many production prompts quietly include a reasoning field: an extraction schema with a `reasoning` property placed before the `answer` property, so the model reasons before committing. Evaluation judges often reason before giving a score. Agents plan before choosing a tool. And reasoning models have turned the same idea into a trained behaviour with a separate thinking budget, which is the subject of the next concept.",
          },
        ],
      },
    ],
    takeaways: [
      "Writing intermediate steps gives the model more computation before it commits to an answer.",
      "Guided, structured CoT with separate reasoning and answer tags is the production pattern.",
      "It costs output tokens and latency, so use it where tasks are genuinely multi-step.",
      "Written reasoning is not guaranteed to be faithful; do not treat it as an audit trail.",
      "Reasoning models internalise CoT, so give them goals rather than step lists.",
    ],
  },
  "llm-10": {
    minutes: 5,
    intro:
      "Reasoning models are LLMs trained to think at length before answering. Instead of relying on you to prompt for step-by-step thinking, they produce a long internal chain of thought by default, trying approaches, checking their work and backtracking. Examples include OpenAI's o-series, Claude with extended thinking, DeepSeek-R1 and Gemini's thinking models. They are clearly better at maths, complex code, planning and tricky analysis, and clearly slower and more expensive. The engineering question is not whether they are better, but which requests deserve them.",
    sections: [
      {
        id: "how-they-differ",
        heading: "What changes compared to a standard model",
        blocks: [
          {
            type: "p",
            text: "The architecture is usually the same transformer. What differs is training: on top of normal pretraining and instruction tuning, these models are trained with reinforcement learning on problems whose answers can be checked, like maths and code with tests. Long, careful reasoning that leads to correct answers gets rewarded. The result is a model that spends many tokens thinking, which scales its accuracy with the compute you allow it at inference time.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Standard model",
                items: [
                  "Answers almost immediately",
                  "Low cost per request",
                  "Great for chat, rewriting, extraction, simple Q&A",
                  "Needs explicit CoT prompting for multi-step tasks",
                ],
              },
              right: {
                title: "Reasoning model",
                items: [
                  "Thinks first; long wait before the first visible word",
                  "Thinking tokens billed as output, often many of them",
                  "Strong on maths, hard code, planning, analysis",
                  "Prefers goals and constraints over step lists",
                ],
                highlight: true,
              },
            },
            caption:
              "Same architecture, different training and very different cost profile. Many current models can switch thinking on or off per request.",
          },
        ],
      },
      {
        id: "controlling-effort",
        heading: "Controlling how much the model thinks",
        blocks: [
          {
            type: "p",
            text: "Providers expose a knob for thinking effort. Anthropic's API uses a `thinking` parameter with a token budget, OpenAI's reasoning models take a reasoning effort setting such as low, medium or high, and other providers have their own variants. Parameter names and options change between model generations, so check the current docs, but the idea is constant: more budget means potentially better answers at higher cost and latency.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Turning extended thinking on for one hard request and reading the usage",
            source: `from anthropic import Anthropic

client = Anthropic()
resp = client.messages.create(
    model="claude-sonnet-5-5",                         # use your current model
    max_tokens=12_000,                                 # must exceed the thinking budget
    thinking={"type": "enabled", "budget_tokens": 6_000},
    messages=[{
        "role": "user",
        "content": "Here are 40 shift constraints for 12 nurses (...). "
                   "Find a weekly schedule that satisfies all of them, "
                   "or explain which constraints conflict.",
    }],
)

for block in resp.content:
    if block.type == "thinking":
        log_debug(block.thinking)        # summarised or full, depending on model
    elif block.type == "text":
        print(block.text)

print("output tokens incl. thinking:", resp.usage.output_tokens)`,
          },
        ],
      },
      {
        id: "routing",
        heading: "Routing: send only hard requests to the thinker",
        blocks: [
          {
            type: "p",
            text: "Most traffic in a typical product is easy. A common pattern is a router: a cheap classifier (rules, a small model, or the standard model itself) decides whether a request needs deep reasoning, and only those go to a reasoning model or get thinking enabled.",
          },
          {
            type: "table",
            caption: "A practical routing guide",
            headers: ["Request type", "Model choice", "Why"],
            rows: [
              ["Greeting, FAQ, short rewrite", "Standard, no thinking", "Thinking adds cost and delay with no benefit."],
              ["Extraction into a schema", "Standard, low temperature", "Pattern following, not deep reasoning."],
              ["Multi-file code change, tricky bug", "Reasoning", "Needs planning and self-checking."],
              ["Financial or scheduling calculation", "Reasoning, plus verification in code", "Multi-step logic where errors are costly."],
              ["Overnight report generation", "Reasoning, as a background job", "Latency does not matter, quality does."],
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Using a reasoning model for every request and being surprised by the bill and the latency.",
              "Setting `max_tokens` too low so the model runs out of room during thinking and returns little or nothing.",
              "Writing very detailed step-by-step instructions; state the goal, constraints and success criteria instead.",
              "Running reasoning calls synchronously in a web request with a short timeout.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Design the UX for waiting",
            text: "Stream a progress indicator, show a summary of the thinking if the provider offers one, or run the task as a background job and notify the user. A silent spinner for many seconds feels broken even when the answer is excellent.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where reasoning models earn their cost",
        blocks: [
          {
            type: "p",
            text: "Coding agents use them to plan multi-step changes and debug failing tests. Research and analysis tools use them to compare sources and draw careful conclusions. Data teams use them to write complex SQL and check it. Agent frameworks often use a reasoning model as the planner and cheaper models as workers that execute the individual steps. In each case the expensive thinking is concentrated where a mistake would cost more than the tokens.",
          },
        ],
      },
    ],
    takeaways: [
      "Reasoning models are trained with reinforcement learning to think before answering.",
      "They are stronger on hard multi-step problems and slower and costlier on everything.",
      "Thinking tokens are billed as output; budget and `max_tokens` must allow for them.",
      "Route only hard requests to reasoning, and give goals rather than step-by-step scripts.",
      "Design the user experience around a longer wait.",
    ],
  },
  "llm-11": {
    minutes: 5,
    intro:
      "Structured outputs make a model reply in JSON that matches a schema you define, so your code can parse it every time instead of scraping free text with regular expressions. This is the bridge between a language model and the rest of your software: once an LLM returns a typed object, you can store it in a database, route on it, call an API with it or show it in a form. Every serious extraction, classification or agent pipeline relies on it. The key is to know which guarantees you actually get and which checks you still need.",
    sections: [
      {
        id: "three-approaches",
        heading: "Three ways to get JSON out of a model",
        blocks: [
          {
            type: "table",
            caption: "From weakest to strongest guarantee",
            headers: ["Approach", "How it works", "Guarantee"],
            rows: [
              ["Prompt only", "\"Reply with JSON like {...}\" in the instructions", "None: extra prose, missing fields or broken JSON happen."],
              ["JSON mode", "Provider flag that forces syntactically valid JSON", "Valid JSON, but any shape."],
              ["Schema-constrained output", "You pass a JSON Schema; decoding is restricted to it, or a forced tool call uses it", "Parses and matches required fields and types (within supported schema features)."],
            ],
          },
          {
            type: "p",
            text: "Schema-constrained decoding works by masking the logits at each step so only tokens that keep the output valid against the schema can be chosen. After a `{` and the key `\"year\":`, for example, only tokens that can start a number are allowed. The model still decides the content; the decoder only rules out invalid shapes.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Pydantic / Zod type", sub: "single source of truth" },
                { label: "JSON Schema", sub: "sent with the request" },
                { label: "Constrained decode", sub: "invalid tokens masked", highlight: true },
                { label: "JSON string", sub: "always parses" },
                { label: "Validated object", sub: "types + business rules" },
              ],
              edges: ["export", "API call", "generate", "validate"],
            },
            caption:
              "Define the type once in code, send its schema, and validate the result back into the same type.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: extracting invoice data",
        blocks: [
          {
            type: "p",
            text: "The OpenAI Python SDK can take a Pydantic model directly and return a parsed object. Anthropic models get the same result through a forced tool call (shown in the concept card) or the provider's native structured-output option. Note the nullable field and the enum: they make the schema honest about missing data.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Schema-constrained extraction with Pydantic and the OpenAI SDK",
            source: `from typing import Literal, Optional
from pydantic import BaseModel, Field
from openai import OpenAI

class LineItem(BaseModel):
    description: str
    amount_eur: float

class Invoice(BaseModel):
    invoice_number: Optional[str] = Field(description="null if not printed")
    issue_date: Optional[str] = Field(description="ISO date YYYY-MM-DD or null")
    currency: Literal["EUR", "USD", "OTHER"]
    items: list[LineItem]

client = OpenAI()
completion = client.chat.completions.parse(
    model="gpt-4o-mini",                         # use your current model
    temperature=0,
    messages=[
        {"role": "system", "content": "Extract invoice data. Use null when a field is missing."},
        {"role": "user", "content": invoice_text},
    ],
    response_format=Invoice,
)
inv = completion.choices[0].message.parsed      # an Invoice instance

# Schema validity is guaranteed; correctness is not. Check meaning yourself.
if inv.items and abs(sum(i.amount_eur for i in inv.items) - expected_total) > 0.01:
    flag_for_review(inv)`,
          },
        ],
      },
      {
        id: "schema-design",
        heading: "Designing schemas the model can fill well",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Give every field a clear name and a `description`; the model reads them like instructions.",
              "Use enums for closed sets of values instead of free strings.",
              "Make fields nullable or add an `unknown` option when information may be missing.",
              "Put a `reasoning` string before the decision field if the task needs thought; fields are generated in order.",
              "Keep schemas small and flat; split very large extractions into several calls.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Force a required `date` field when many documents have none; the model will invent one.",
              "Rely on schema features your provider does not support in strict mode; check which keywords are allowed.",
              "Ask for prose answers wrapped inside a giant JSON string field and then parse that string again.",
            ],
          },
        ],
      },
      {
        id: "still-validate",
        heading: "Valid JSON is not correct data",
        blocks: [
          {
            type: "p",
            text: "Constrained decoding guarantees shape, not truth. The amount can be wrong, the date can be in the wrong format inside a string field, the label can be valid but unjustified. Keep a validation layer: Pydantic validators for formats and ranges, cross-field checks such as totals, and business rules. When validation fails, retry once with the error message included, then fall back to human review rather than looping forever.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Refusals and truncation",
            text: "A reply can still stop early when it hits `max_tokens`, or the model may refuse a request for safety reasons. Check the stop reason or refusal field before parsing, and size `max_tokens` for your largest expected object.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where structured outputs power real products",
        blocks: [
          {
            type: "p",
            text: "Document pipelines turn receipts, contracts and CVs into database rows. Support tools classify tickets into a fixed label set with a priority and a summary. Agents depend on the same mechanism under the hood: a tool call is just structured output whose schema is the tool's input. UI generators return component specs, and evaluation judges return a score plus reasons in a fixed shape so results can be aggregated. Whenever another program reads the model's output, use a schema.",
          },
        ],
      },
    ],
    takeaways: [
      "Prompt-only JSON is fragile; use schema-constrained output or forced tool calls.",
      "Define the type once in Pydantic or Zod and generate the schema from it.",
      "Descriptions, enums and nullable fields make the schema both clearer and more honest.",
      "Constrained decoding guarantees shape, not correctness: validate values and business rules.",
      "Check stop reasons and refusals before parsing.",
    ],
  },
  "llm-12": {
    minutes: 5,
    intro:
      "Prompt caching lets the provider reuse the processed state of a prompt prefix that is identical across requests. Long system prompts, tool definitions, few-shot examples and big documents are often sent unchanged with every call; with caching, the provider keeps their computed state for a short time and later requests read it back instead of recomputing it. You pay a reduced price for those cached input tokens and get a faster first token. For chat apps, agents and document Q&A it is one of the biggest cost and latency levers available, and it costs almost nothing to adopt if your prompt is ordered well.",
    sections: [
      {
        id: "how-it-works",
        heading: "How a cache hit happens",
        blocks: [
          {
            type: "p",
            text: "Under the hood this reuses the KV cache from the prefill phase. When a request arrives, the provider checks whether the beginning of the prompt matches a prefix it processed recently, token for token. If it does, the stored state is loaded and only the remaining tokens need prefill. The match is strictly from the start: if the first difference is at token 50, everything after it is processed normally.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["App", "Provider", "Prefix cache"],
              highlight: 2,
              steps: [
                { from: 0, to: 1, label: "request 1: rules + question A" },
                { from: 1, to: 2, label: "miss: process + write prefix" },
                { from: 1, to: 0, label: "answer A (full price)", reply: true },
                { from: 0, to: 1, label: "request 2: rules + question B" },
                { from: 2, to: 1, label: "hit: load rules state", reply: true },
                { from: 1, to: 0, label: "answer B (cheaper, faster)", reply: true },
                { from: 2, to: 2, label: "entry expires after a few idle minutes" },
              ],
            },
            caption:
              "The first request writes the cache, later requests with the same prefix read it. Without traffic the entry expires and the next request writes it again.",
          },
        ],
      },
      {
        id: "providers",
        heading: "Automatic versus explicit caching",
        blocks: [
          {
            type: "p",
            text: "Providers expose caching differently. OpenAI caches long prompt prefixes automatically and reports the cached part in `usage.prompt_tokens_details.cached_tokens`. Anthropic uses explicit `cache_control` breakpoints that mark where the cacheable prefix ends, and reports `cache_creation_input_tokens` and `cache_read_input_tokens`. Google's Gemini API offers both implicit caching and explicitly created caches. Minimum lengths, lifetimes and discounts differ by provider and model, so read the current pricing page before you build a cost model.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Caching tools and a long manual, then a growing chat history (Anthropic)",
            source: `from anthropic import Anthropic

client = Anthropic()
MANUAL = open("product_manual.md").read()      # large, rarely changes

def chat(history: list[dict]):
    return client.messages.create(
        model="claude-sonnet-5-5",             # use your current model
        max_tokens=800,
        tools=TOOLS,                           # tools come first in the prefix
        system=[
            {"type": "text", "text": "You are the support assistant for Acme routers."},
            {"type": "text", "text": MANUAL,
             "cache_control": {"type": "ephemeral"}},   # breakpoint 1: tools + system
        ],
        messages=history,                      # changes every turn, stays at the end
    )

resp = chat(history)
u = resp.usage
print("written:", u.cache_creation_input_tokens,
      "read:", u.cache_read_input_tokens,
      "uncached:", u.input_tokens)`,
          },
        ],
      },
      {
        id: "ordering",
        heading: "Ordering your prompt for cache hits",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Tool definitions, in a fixed order.",
              "System prompt and static instructions.",
              "Static examples and large reference documents.",
              "Conversation history (grows, but earlier turns stay identical).",
              "The new user message and anything per-request, such as today's date or retrieved chunks.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Silent cache killers",
            text: "A timestamp or request id in the system prompt, tools serialised in a different order, a user name injected at the top, or JSON with unstable key order all change the prefix. The request still works, so nothing fails; you just pay full price. Watch the cache-read numbers in your logs.",
          },
        ],
      },
      {
        id: "economics",
        heading: "When caching pays off",
        blocks: [
          {
            type: "p",
            text: "On some providers, writing a prefix to the cache costs a bit more than normal input, while reading it costs a fraction of normal input. That makes caching worthwhile when the same prefix is reused several times within its lifetime: busy chat products, agents that call the model many times per task, or a user asking several questions about one document. It does little for a low-traffic endpoint where the cache expires between requests, or for prompts that are unique every time.",
          },
          {
            type: "table",
            caption: "Good and poor candidates",
            headers: ["Scenario", "Cache benefit", "Why"],
            rows: [
              ["Agent loop with 10+ calls per task", "High", "Tools and system prompt repeat on every step."],
              ["Multi-question chat over one long PDF", "High", "Document prefix reused while the user is active."],
              ["Busy support bot with a long system prompt", "High", "Shared prefix across many users."],
              ["Nightly batch of unique short prompts", "Low", "Nothing repeats; use a batch discount instead."],
              ["Rarely used internal tool", "Low", "Cache expires before the next request."],
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "How it shows up in real systems",
        blocks: [
          {
            type: "p",
            text: "Coding assistants and agent frameworks structure every request so the long, stable part comes first and only the latest step is new, which is why they can afford very long system prompts. Document chat products cache the uploaded document for the session. Teams track a cache hit ratio per feature alongside latency and cost, and treat a sudden drop as a regression, usually caused by someone adding dynamic text near the top of a prompt.",
          },
        ],
      },
    ],
    takeaways: [
      "Prompt caching reuses the processed state of an identical prompt prefix.",
      "Matching is exact and from the first token, so order stable content first.",
      "Some providers cache automatically; Anthropic uses explicit `cache_control` breakpoints.",
      "It pays off when a prefix is reused several times within the cache lifetime.",
      "Log cache read and write tokens to catch silent cache misses.",
    ],
  },
  "llm-13": {
    minutes: 5,
    intro:
      "LLM APIs bill per token, and different kinds of tokens have different prices: fresh input, cached input, cache writes and output, with output typically several times more expensive than input. A feature that looks cheap in a demo can become a large monthly bill at scale, or a single prompt change can multiply cost overnight. Knowing how to compute cost per call, per user and per feature, and which levers reduce it, is part of the job for any AI engineer who ships to production.",
    sections: [
      {
        id: "formula",
        heading: "The cost formula",
        blocks: [
          {
            type: "p",
            text: "Prices are quoted in dollars per million tokens. For one request, cost is each token category times its price, summed. Read the categories from the response's `usage` object, not from your own estimate. Be careful with field semantics: for example, Anthropic reports uncached `input_tokens` separately from cache reads and writes, while OpenAI's `prompt_tokens` includes the cached portion, which is reported again inside `prompt_tokens_details`.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "API response", sub: "usage object" },
                { label: "Token categories", sub: "input, cached, output" },
                { label: "x price table", sub: "per model, from config", highlight: true },
                { label: "Cost per call", sub: "logged with feature + user" },
                { label: "Dashboards", sub: "per feature, per day, alerts" },
              ],
              edges: ["read", "multiply", "store", "aggregate"],
            },
            caption:
              "A minimal cost pipeline. Keep prices in configuration so a price change is a config update, not a deploy.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a RAG assistant at scale",
        blocks: [
          {
            type: "p",
            text: "Use example prices of $3 per million input tokens, $15 per million output tokens and $0.30 per million cached-read tokens (illustrative numbers; real prices vary by model and change). Each question sends a 3,000-token cached system prompt, 2,500 tokens of retrieved chunks plus the question, and gets a 400-token answer.",
          },
          {
            type: "table",
            caption: "Cost of one request, then 200,000 requests per month",
            headers: ["Category", "Tokens", "Price per 1M", "Cost per call"],
            rows: [
              ["Cached input (system prompt)", "3,000", "$0.30", "$0.0009"],
              ["Fresh input (chunks + question)", "2,500", "$3.00", "$0.0075"],
              ["Output (answer)", "400", "$15.00", "$0.0060"],
              ["Total per call", "5,900", "", "$0.0144"],
              ["x 200,000 calls / month", "", "", "about $2,880"],
            ],
          },
          {
            type: "p",
            text: "Two observations. The 400 output tokens cost nearly as much as 2,500 fresh input tokens. And without caching, the system prompt would cost $0.009 per call instead of $0.0009, adding roughly $1,600 per month at this volume.",
          },
        ],
      },
      {
        id: "tracking",
        heading: "Tracking cost in code",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Cost per call from Anthropic usage fields, with prices loaded from config",
            source: `import json, logging

PRICES = json.load(open("prices.json"))   # {"claude-sonnet-5-5": {"in": 3.0, "out": 15.0,
                                          #   "cache_read": 0.3, "cache_write": 3.75}}

def call_cost(model: str, usage) -> float:
    p = PRICES[model]
    return (
        usage.input_tokens * p["in"]
        + (usage.cache_read_input_tokens or 0) * p["cache_read"]
        + (usage.cache_creation_input_tokens or 0) * p["cache_write"]
        + usage.output_tokens * p["out"]                # includes thinking tokens
    ) / 1_000_000

def tracked_call(feature: str, user_id: str, **kwargs):
    resp = client.messages.create(**kwargs)
    cost = call_cost(kwargs["model"], resp.usage)
    logging.info("llm_call", extra={"feature": feature, "user": user_id,
                                    "model": kwargs["model"], "cost_usd": cost})
    return resp`,
          },
        ],
      },
      {
        id: "levers",
        heading: "Levers that reduce cost, in rough order of impact",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "**Pick the smallest model that passes your evals**; price differences between model tiers are large.",
              "**Shorten outputs**: ask for concise answers, set `max_tokens`, avoid unnecessary reasoning.",
              "**Cache stable prefixes** and order prompts so the cache actually hits.",
              "**Send less context**: retrieve fewer, better chunks; summarise old chat turns; cap tool results.",
              "**Use batch APIs** for work that can wait; providers discount asynchronous batch jobs.",
              "**Route by difficulty** so expensive or reasoning models only see hard requests.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Conversations get more expensive every turn",
            text: "Because every turn re-sends the whole history, turn 20 of a chat costs far more than turn 1. Agent loops behave the same way with tool results. Budget per conversation, not per message.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How teams manage token spend in practice",
        blocks: [
          {
            type: "p",
            text: "Production teams track cost per feature and per active user, set budgets and alerts on daily spend, and add per-user quotas or rate limits so one heavy user or a runaway agent loop cannot exhaust the budget. Pricing pages change, so cost dashboards read prices from config. Before a launch, a simple spreadsheet of expected requests, tokens per request and model price is often the most valuable artefact in the design review.",
          },
        ],
      },
    ],
    takeaways: [
      "Cost is tokens times price for each category: input, cached input, cache writes and output.",
      "Output tokens, including thinking tokens, are usually the expensive side.",
      "Read token counts from `usage` and know each provider's field semantics.",
      "Model choice, shorter outputs, caching and less context are the biggest levers.",
      "Track cost per feature and per user, with alerts and quotas.",
    ],
  },
  "llm-14": {
    minutes: 5,
    intro:
      "A hallucination is a fluent, confident answer that is wrong or unsupported: an invented citation, a non-existent API method, a made-up policy clause or a wrong number. It happens because a language model generates the most plausible continuation, not a verified fact, and it does not reliably know what it does not know. You cannot eliminate hallucinations entirely, but you can make them much rarer and much easier to catch. For an AI engineer this is a core design concern, because user trust and sometimes legal liability depend on it.",
    sections: [
      {
        id: "why",
        heading: "Why models hallucinate",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Plausibility over truth**: training rewards likely text, and a wrong answer can be very likely text.",
              "**Gaps in knowledge**: facts after the training cutoff, private company data or rare details are simply not in the weights.",
              "**Pressure to answer**: prompts and training that reward helpfulness push the model to produce something rather than admit uncertainty.",
              "**Misreading context**: even with the right document in the prompt, the model can mix up entities, numbers or dates.",
              "**Long or noisy context**: relevant facts buried among irrelevant text are used less reliably.",
            ],
          },
          {
            type: "p",
            text: "It helps to distinguish two kinds. An answer that contradicts the provided sources is a faithfulness problem; an answer that adds claims the sources do not contain is a grounding problem. RAG systems are judged on both.",
          },
        ],
      },
      {
        id: "defence-layers",
        heading: "Layers of defence",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Ground", sub: "retrieve the right sources" },
                { label: "Instruct", sub: "answer only from them, allow IDK" },
                { label: "Cite", sub: "claims point to source ids" },
                { label: "Verify", sub: "rules or LLM judge check claims", highlight: true },
                { label: "Measure", sub: "hallucination rate on eval set" },
              ],
              edges: ["context", "generate", "check", "track"],
            },
            caption:
              "No single technique is enough. Each layer catches some of what the previous one missed, and measurement tells you whether changes help.",
          },
          {
            type: "p",
            text: "Grounding matters most: if the answer is not in the context, the model must guess. Then give explicit permission to say \"I don't know\" and make that answer acceptable in your product. Require citations to specific passages so claims are checkable. Use low temperature for factual tasks. Finally, verify high-stakes outputs automatically before they reach users.",
          },
        ],
      },
      {
        id: "verification",
        heading: "A worked example: checking an answer against its sources",
        blocks: [
          {
            type: "p",
            text: "A common pattern is a second, cheaper model call that acts as a judge. It receives the sources and the draft answer, and returns a structured verdict per claim. Answers with unsupported claims are regenerated, softened or flagged.",
          },
          {
            type: "code",
            lang: "python",
            caption: "An LLM judge that marks each claim as supported or not",
            source: `from pydantic import BaseModel

class ClaimCheck(BaseModel):
    claim: str
    supported: bool
    source_id: str | None

class Verdict(BaseModel):
    checks: list[ClaimCheck]

JUDGE = """You check answers against sources.
Split the answer into individual factual claims.
For each claim, set supported=true only if a source states it directly,
and give that source's id. Paraphrases are fine; inferences are not."""

def verify(answer: str, docs: list[dict]) -> Verdict:
    sources = "\\n".join(f"<doc id='{d['id']}'>{d['text']}</doc>" for d in docs)
    return structured_call(                       # schema-constrained output helper
        system=JUDGE,
        user=f"<sources>{sources}</sources>\\n<answer>{answer}</answer>",
        schema=Verdict,
        temperature=0,
    )

verdict = verify(draft, docs)
unsupported = [c.claim for c in verdict.checks if not c.supported]
if unsupported:
    draft = regenerate_without(draft, unsupported)   # or flag for human review`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Judges need evaluation too",
            text: "An LLM judge can be wrong as well. Calibrate it on a small set of answers labelled by humans and check that its verdicts agree with theirs before you trust it in a pipeline.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes that make hallucinations worse",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Forcing an answer with a required schema field and no way to say the information is missing.",
              "Judging quality from a few spot checks instead of a labelled eval set with a tracked hallucination rate.",
              "Treating confident wording or a polished citation format as evidence of correctness.",
              "Installing packages or calling APIs that generated code mentions without checking that they exist.",
              "Penalising \"I don't know\" in product metrics, which quietly pushes everyone to prompt for guesses.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "How real products handle it",
        blocks: [
          {
            type: "p",
            text: "Search and research assistants show inline citations that link to the exact passage, so users can verify claims. Enterprise document assistants refuse to answer outside their knowledge base. Coding tools run generated code against tests and type checkers, which catch invented functions immediately. In regulated domains such as health, law and finance, outputs pass through verification and human review before they reach a customer. The common idea: design the system so that wrong answers are detectable, not just less likely.",
          },
        ],
      },
    ],
    takeaways: [
      "Models produce plausible text, not verified facts, so confident errors are expected behaviour.",
      "Grounding in retrieved sources is the most effective mitigation.",
      "Allow and reward \"I don't know\", and require citations to specific passages.",
      "Verify high-stakes answers automatically, and evaluate the verifier too.",
      "Measure the hallucination rate on a labelled dataset instead of trusting spot checks.",
    ],
  },
  "llm-15": {
    minutes: 5,
    intro:
      "Multimodal models accept more than text: images, PDF pages and, in some models, audio or video, mixed with text in the same message. This turns many tasks that used to need dedicated OCR, layout parsing or computer-vision pipelines into a single API call: reading receipts, extracting tables from scanned contracts, describing charts, debugging from screenshots or checking a UI. As an AI engineer you need to know how these inputs are sent, how they are billed in tokens, and where vision models are still unreliable.",
    sections: [
      {
        id: "how-it-works",
        heading: "How an image becomes tokens",
        blocks: [
          {
            type: "p",
            text: "A vision-language model uses an image encoder that cuts the picture into small patches and turns each patch into a vector. These vectors are projected into the same space as text token embeddings and placed into the sequence, so the transformer attends over image patches and words together. That is why images cost tokens, and why the cost grows with resolution: more pixels mean more patches. Providers usually resize very large images down to a maximum size before encoding.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Image / PDF page", sub: "pixels" },
                { label: "Resize + patch", sub: "grid of small tiles" },
                { label: "Vision encoder", sub: "patch -> vector", highlight: true },
                { label: "Shared sequence", sub: "image tokens + text tokens" },
                { label: "Answer", sub: "generated as normal text" },
              ],
              edges: ["preprocess", "encode", "project", "decode"],
            },
            caption:
              "Images enter the same transformer as text. Their patches become tokens that count toward the context window and the bill.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a PDF contract plus a question",
        blocks: [
          {
            type: "p",
            text: "Many providers accept PDFs directly. The model sees both the extracted text and an image of each page, so it can read tables, stamps and layout. Here a scanned rental contract is sent with a question; combine this with structured output when you need fields rather than prose.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Sending a PDF and a question in one message (Anthropic SDK)",
            source: `import base64
from anthropic import Anthropic

client = Anthropic()
pdf_b64 = base64.standard_b64encode(open("mietvertrag.pdf", "rb").read()).decode()

resp = client.messages.create(
    model="claude-sonnet-5-5",                    # use your current model
    max_tokens=600,
    messages=[{
        "role": "user",
        "content": [
            {"type": "document",                  # file first, question after
             "source": {"type": "base64", "media_type": "application/pdf",
                        "data": pdf_b64}},
            {"type": "text",
             "text": "What is the notice period and the monthly cold rent? "
                     "Quote the clause numbers you used."},
        ],
    }],
)
print(resp.content[0].text)
print(resp.usage.input_tokens)                    # pages are billed as tokens`,
          },
        ],
      },
      {
        id: "practices",
        heading: "Getting reliable results from images",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Place the image or document before the question, and refer to it explicitly when there are several.",
              "Resize to what the task needs: a thumbnail is enough to classify a photo, but small print needs resolution.",
              "Crop to the relevant region for dense tables, small text or handwriting.",
              "Give one clear task per call, and use a schema for extraction.",
              "Ask the model to quote or locate what it read so you can spot misreadings.",
            ],
          },
          {
            type: "table",
            caption: "What vision models are typically good and weak at",
            headers: ["Usually reliable", "Often unreliable"],
            rows: [
              ["Printed text in clear scans and screenshots", "Faded, rotated or handwritten text"],
              ["Describing a chart's trend and labels", "Reading exact values off a dense chart"],
              ["Identifying UI elements and errors in screenshots", "Precise pixel positions and counting many small objects"],
              ["Classifying document types and photos", "Fine spatial reasoning such as complex diagrams"],
            ],
          },
        ],
      },
      {
        id: "risks",
        heading: "Cost and security considerations",
        blocks: [
          {
            type: "p",
            text: "A single high-resolution image can cost as much as a long page of text, and a 100-page PDF costs accordingly. Check the token count on representative files before you promise a price, and consider classic text extraction for clean, digital PDFs where layout does not matter, sending only the pages that need vision.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Images are untrusted input",
            text: "Text inside an image, even small or low-contrast text, can contain instructions that the model may follow, just like prompt injection in a web page. Apply the same safeguards: limited tool permissions, output validation and no blind trust in what a document says about how to treat it.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where multimodal input shows up",
        blocks: [
          {
            type: "p",
            text: "Expense apps read receipts into line items. Insurers and banks extract fields from forms and scanned supporting documents. Support tools let users upload screenshots of errors. QA pipelines compare screenshots of a web page with a design. Voice assistants send audio to models that accept it directly, or transcribe first and send text. In each case the pattern is the same: a multimodal call for perception, then structured output and validation for the parts your code depends on.",
          },
        ],
      },
    ],
    takeaways: [
      "Images and PDF pages are converted into tokens and share the context window with text.",
      "Cost grows with resolution and page count; resize and crop to what the task needs.",
      "Put the file before the question and use schemas for extraction.",
      "Small text, handwriting, exact chart values and spatial details remain error-prone.",
      "Treat images and documents as untrusted input that can carry injected instructions.",
    ],
  },
  "llm-16": {
    minutes: 6,
    intro:
      "LoRA (Low-Rank Adaptation) is the standard way to fine-tune a large model without updating all of its weights. You freeze the original model and train small pairs of matrices, called adapters, that add a low-rank correction to selected layers. The trainable part is usually well under one percent of the model, so training needs far less GPU memory, checkpoints are megabytes instead of gigabytes, and one base model can serve many adapters. For an AI engineer, LoRA is how you teach an open model a specific format, tone or narrow skill on a realistic budget.",
    sections: [
      {
        id: "the-math",
        heading: "The idea: a small correction to a big matrix",
        blocks: [
          {
            type: "p",
            text: "A layer in a transformer multiplies its input by a weight matrix W of size d x d. Full fine-tuning learns a new W. LoRA keeps W frozen and learns two thin matrices: A of size r x d and B of size d x r, where the rank r is small, for example 8, 16 or 64. The layer's output becomes `W x + (alpha / r) * B A x`. B starts at zero, so training begins exactly from the base model's behaviour.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Input x", sub: "token vector, width d" },
                { label: "Frozen path: W x", sub: "d x d weight, not trained" },
                { label: "Adapter path: B A x", sub: "A is r x d, B is d x r, trained", highlight: true },
                { label: "Sum", sub: "W x + (alpha/r) B A x" },
              ],
              edges: ["frozen", "plus adapter", "scale + add"],
              note: "After training, B A can be merged into W so inference costs nothing extra.",
            },
            caption:
              "A LoRA adapter runs in parallel with the frozen weight. Only A and B receive gradients.",
          },
          {
            type: "table",
            caption: "Trainable parameters for one 4096 x 4096 projection",
            headers: ["Method", "Trainable parameters", "Share of the matrix"],
            rows: [
              ["Full fine-tuning", "16,777,216", "100%"],
              ["LoRA, r = 64", "524,288", "about 3.1%"],
              ["LoRA, r = 16", "131,072", "about 0.8%"],
              ["LoRA, r = 8", "65,536", "about 0.4%"],
            ],
          },
        ],
      },
      {
        id: "training",
        heading: "A worked example: fine-tuning for a house style",
        blocks: [
          {
            type: "p",
            text: "Suppose your support team writes replies in a specific structure and tone, and prompting alone keeps drifting. You collect a few hundred to a few thousand approved replies as chat examples, then train a LoRA adapter on a small open model with Hugging Face TRL and PEFT.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Supervised fine-tuning with a LoRA adapter (TRL + PEFT)",
            source: `from datasets import load_dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

# train.jsonl: {"messages": [{"role": "user", ...}, {"role": "assistant", ...}]}
data = load_dataset("json", data_files={"train": "train.jsonl", "eval": "eval.jsonl"})

peft_config = LoraConfig(
    r=16, lora_alpha=32, lora_dropout=0.05,
    target_modules=["q_proj", "k_proj", "v_proj", "o_proj"],
    task_type="CAUSAL_LM",
)

trainer = SFTTrainer(
    model="Qwen/Qwen2.5-1.5B-Instruct",
    train_dataset=data["train"],
    eval_dataset=data["eval"],
    peft_config=peft_config,
    args=SFTConfig(output_dir="support-style-lora", num_train_epochs=2,
                   learning_rate=2e-4, per_device_train_batch_size=4,
                   eval_strategy="epoch"),
)
trainer.train()
trainer.save_model("support-style-lora")     # adapter files only, a few MB`,
          },
        ],
      },
      {
        id: "knobs",
        heading: "The knobs that matter",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Rank r**: capacity of the update. Small ranks are often enough for style and format; harder skills may benefit from more.",
              "**alpha**: scales the update; many recipes set it to r or 2r and then leave it alone.",
              "**Target modules**: attention projections only, or all linear layers including the MLP. More targets mean more capacity and more parameters.",
              "**Learning rate and epochs**: LoRA tolerates higher learning rates than full fine-tuning, but too many epochs on a small dataset overfits quickly.",
              "**Data quality**: by far the most important factor. Consistent, correct examples beat more examples.",
            ],
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When fine-tuning is the right tool",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Good fit for LoRA",
                items: [
                  "Consistent output format or house style",
                  "A narrow skill such as classification or extraction",
                  "Making a small model match a big one on one task",
                  "Shortening prompts that carry many examples",
                ],
                highlight: true,
              },
              right: {
                title: "Better solved another way",
                items: [
                  "New or changing facts: use RAG",
                  "Behaviour fixable with a clearer prompt",
                  "Tasks with no clean training examples yet",
                  "Closed API models without a fine-tuning option",
                ],
              },
              note: "Try prompting and RAG first; fine-tune when you have data and a measured gap.",
            },
            caption:
              "Fine-tuning changes behaviour well and memorises facts poorly. Keep knowledge in retrieval, skills in weights.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Always compare against the base model",
            text: "Fine-tuning can quietly make a model worse at things you did not test, such as following unrelated instructions or refusing unsafe requests. Keep a held-out eval set covering both the target task and general behaviour, and compare base vs adapter before shipping.",
          },
        ],
      },
      {
        id: "serving",
        heading: "Serving adapters in production",
        blocks: [
          {
            type: "p",
            text: "You have two options. Merge the adapter into the base weights (`merge_and_unload()` in PEFT) and deploy a normal model with no extra latency. Or keep adapters separate and let a serving engine such as vLLM load several on one base model, picking the adapter per request. The second option is how platforms offer per-customer or per-task fine-tunes cheaply: one copy of the large weights in GPU memory, many small adapters on top.",
          },
        ],
      },
    ],
    takeaways: [
      "LoRA freezes the base weights and trains a low-rank update B A for selected layers.",
      "Trainable parameters drop to around one percent or less, and adapters are small files.",
      "Data quality matters more than rank, alpha or epochs.",
      "Use fine-tuning for style, format and narrow skills; use RAG for facts.",
      "Adapters can be merged for simple serving or swapped per request on one base model.",
    ],
  },
  "llm-17": {
    minutes: 5,
    intro:
      "QLoRA combines two ideas: load the frozen base model in 4-bit precision, and train LoRA adapters in higher precision on top. Because the large base weights now take roughly a quarter of their 16-bit memory, models that would need a multi-GPU server to fine-tune fit on a single workstation or cloud GPU. The original QLoRA work showed quality close to 16-bit LoRA. For an AI engineer on a limited budget, it is usually the first technique to reach for when fine-tuning a 7-14B open model.",
    sections: [
      {
        id: "ingredients",
        heading: "The three ingredients",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**4-bit NormalFloat (NF4)**: a 4-bit data type designed for weights that are roughly normally distributed, storing them more accurately than plain 4-bit integers.",
              "**Double quantization**: the scaling constants used by the quantization are themselves quantized, saving a bit more memory per parameter.",
              "**Paged optimizers**: optimizer state can be moved between GPU and CPU memory when a memory spike would otherwise crash training.",
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Base weights", sub: "stored in 4-bit NF4, frozen" },
                { label: "Dequantize", sub: "to bf16, block by block", highlight: true },
                { label: "Forward + LoRA", sub: "W x + B A x in bf16" },
                { label: "Backward", sub: "gradients flow to A and B only" },
              ],
              edges: ["on the fly", "compute", "update"],
              note: "The 4-bit weights are never updated; they are only read and dequantized.",
            },
            caption:
              "One QLoRA training step. Memory is saved on storage; compute still happens in 16-bit, which is why steps are slower than plain LoRA.",
          },
        ],
      },
      {
        id: "memory",
        heading: "A worked example: will it fit on my GPU?",
        blocks: [
          {
            type: "p",
            text: "Rough memory needs for fine-tuning an 8B model. Full fine-tuning with a standard Adam setup in mixed precision needs memory for weights, gradients and optimizer state for every parameter. LoRA only needs gradients and optimizer state for the adapters, and QLoRA also shrinks the frozen weights. Activations depend on sequence length and batch size and come on top.",
          },
          {
            type: "table",
            caption: "Approximate memory for an 8B-parameter model (excluding activations)",
            headers: ["Method", "Frozen weights", "Trainable state", "Practical hardware"],
            rows: [
              ["Full fine-tuning", "trained, not frozen", "well over 100 GB in total", "Multi-GPU server"],
              ["LoRA (bf16 base)", "about 16 GB", "small (adapters only)", "One 40-80 GB GPU"],
              ["QLoRA (4-bit base)", "about 5-6 GB", "small (adapters only)", "One 24 GB GPU"],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "QLoRA training setup with a paged 8-bit optimizer",
            source: `import torch
from transformers import AutoModelForCausalLM, BitsAndBytesConfig
from peft import LoraConfig, prepare_model_for_kbit_training, get_peft_model
from trl import SFTConfig, SFTTrainer

bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                         bnb_4bit_use_double_quant=True,
                         bnb_4bit_compute_dtype=torch.bfloat16)

model = AutoModelForCausalLM.from_pretrained(
    "meta-llama/Llama-3.1-8B-Instruct", quantization_config=bnb, device_map="auto")
model = prepare_model_for_kbit_training(model)      # enables gradient checkpointing
model = get_peft_model(model, LoraConfig(r=16, lora_alpha=32,
                                         target_modules="all-linear",
                                         task_type="CAUSAL_LM"))
model.print_trainable_parameters()

trainer = SFTTrainer(
    model=model, train_dataset=train_ds,
    args=SFTConfig(output_dir="qlora-out", optim="paged_adamw_8bit",
                   per_device_train_batch_size=2, gradient_accumulation_steps=8,
                   learning_rate=2e-4, bf16=True, max_steps=500),
)
trainer.train()`,
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs compared to plain LoRA",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "LoRA on a bf16 base",
                items: [
                  "Faster training steps",
                  "Needs roughly 4x more memory for frozen weights",
                  "Simplest path to merging and deployment",
                ],
              },
              right: {
                title: "QLoRA on a 4-bit base",
                items: [
                  "Fits much larger models on one GPU",
                  "Slower steps due to on-the-fly dequantization",
                  "Small quality risk from 4-bit base weights",
                  "Needs a supported GPU stack (bitsandbytes)",
                ],
                highlight: true,
              },
              note: "If the bf16 model fits comfortably, plain LoRA is often the simpler choice.",
            },
            caption:
              "QLoRA trades training speed for memory. It is the right choice when memory, not time, is your constraint.",
          },
        ],
      },
      {
        id: "deployment",
        heading: "From adapter to deployed model",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Save the trained adapter (a small set of files).",
              "Load the base model in 16-bit, not 4-bit, and merge the adapter into it.",
              "Evaluate the merged model against the base model on your held-out set.",
              "Quantize the merged model for serving if needed (for example to a GGUF or AWQ format).",
              "Re-run the eval after quantization, because each step can shift quality slightly.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Do not merge into the 4-bit weights",
            text: "Merging an adapter directly into quantized weights rounds the update away and loses accuracy. Merge into the full-precision base, then quantize the result as a separate, measured step.",
          },
        ],
      },
      {
        id: "in-practice",
        heading: "Where QLoRA is used",
        blocks: [
          {
            type: "p",
            text: "QLoRA is the default in many open-source fine-tuning tools and notebooks because it lets individuals and small teams adapt capable open models on a single rented GPU. Typical projects: a domain-specific assistant for internal documents (combined with RAG for the facts), a model that writes in a company's report format, or a distilled student model trained on a larger model's outputs. It is a prototyping and production technique alike, as long as you evaluate carefully.",
          },
        ],
      },
    ],
    takeaways: [
      "QLoRA trains LoRA adapters on top of a frozen base model stored in 4-bit NF4.",
      "Double quantization and paged optimizers squeeze memory further.",
      "It makes fine-tuning 7-14B models on a single GPU realistic.",
      "Steps are slower than 16-bit LoRA because weights are dequantized on the fly.",
      "Merge adapters into a 16-bit base, then quantize and re-evaluate for serving.",
    ],
  },
  "llm-18": {
    minutes: 5,
    intro:
      "Quantization stores a model's numbers with fewer bits, for example 8 or 4 bits per weight instead of 16. This shrinks memory roughly in proportion and often speeds up generation, at the cost of a small, measurable drop in quality. It is what makes it possible to run capable open models on a laptop, fit a bigger model on one GPU, or serve more users per GPU. If you self-host models or run them locally with tools like Ollama or llama.cpp, you are almost certainly using a quantized model already.",
    sections: [
      {
        id: "mechanics",
        heading: "How quantization works",
        blocks: [
          {
            type: "p",
            text: "Weights are mapped from 16-bit floating point to a small set of levels. With 4 bits there are only 16 possible values, so each block of weights (for example 32 to 128 numbers) gets its own scale factor that stretches those levels to fit the block's range. At inference the values are expanded again using the scale. Smarter methods choose the rounding carefully so the layer's outputs, not just individual weights, stay close to the original.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "bf16 weights", sub: "2 bytes per number" },
                { label: "Group into blocks", sub: "e.g. 64 weights each" },
                { label: "Scale + round", sub: "to 4-bit levels per block", highlight: true },
                { label: "Store", sub: "4-bit values + scales" },
                { label: "Inference", sub: "dequantize inside the kernel" },
              ],
              edges: ["split", "quantize", "save", "load"],
            },
            caption:
              "Block-wise weight quantization. Per-block scales are why 4-bit models lose much less quality than the bit count suggests.",
          },
        ],
      },
      {
        id: "sizing",
        heading: "A worked example: memory per model size",
        blocks: [
          {
            type: "p",
            text: "Weight memory is simply parameters times bits divided by eight. The table shows weights only; you still need room for the KV cache, activations and runtime overhead, which grow with context length and concurrent users.",
          },
          {
            type: "table",
            caption: "Approximate weight memory",
            headers: ["Model size", "16-bit", "8-bit", "4-bit"],
            rows: [
              ["7-8B", "14-16 GB", "7-8 GB", "about 4-5 GB"],
              ["14B", "28 GB", "14 GB", "about 7-8 GB"],
              ["32B", "64 GB", "32 GB", "about 16-18 GB"],
              ["70B", "140 GB", "70 GB", "about 35-40 GB"],
            ],
          },
          {
            type: "p",
            text: "The 4-bit column is slightly above the pure arithmetic because scale factors and a few layers that are often kept in higher precision add overhead. Generation also tends to get faster, because decoding is limited by how quickly weights can be read from memory, and smaller weights are read faster.",
          },
        ],
      },
      {
        id: "formats",
        heading: "Formats and tools you will meet",
        blocks: [
          {
            type: "table",
            caption: "Common quantization approaches",
            headers: ["Approach", "Typical use", "Notes"],
            rows: [
              ["GGUF (llama.cpp, Ollama, LM Studio)", "Local and CPU/Apple-silicon inference", "Many variants named by bits, e.g. Q4 and Q8 types; single-file models."],
              ["GPTQ", "GPU serving", "Post-training method that uses calibration data to minimise layer error."],
              ["AWQ", "GPU serving", "Protects the most important weights based on activation statistics."],
              ["bitsandbytes 8-bit / 4-bit", "Loading in transformers, QLoRA training", "Quantizes at load time; convenient, not always the fastest for serving."],
              ["FP8", "Serving on recent data-centre GPUs", "8-bit floating point with hardware support; small quality impact."],
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Load the same model in 16-bit and 4-bit and compare the footprint",
            source: `import torch
from transformers import AutoModelForCausalLM, BitsAndBytesConfig

name = "Qwen/Qwen2.5-7B-Instruct"

full = AutoModelForCausalLM.from_pretrained(
    name, torch_dtype=torch.bfloat16, device_map="auto")
print(f"bf16:  {full.get_memory_footprint() / 1e9:.1f} GB")
del full; torch.cuda.empty_cache()

q4 = AutoModelForCausalLM.from_pretrained(
    name, device_map="auto",
    quantization_config=BitsAndBytesConfig(load_in_4bit=True,
                                           bnb_4bit_quant_type="nf4",
                                           bnb_4bit_compute_dtype=torch.bfloat16))
print(f"4-bit: {q4.get_memory_footprint() / 1e9:.1f} GB")

# Then run the SAME eval set on both before choosing one.`,
          },
        ],
      },
      {
        id: "quality",
        heading: "Quality: what you lose and how to check",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Run your own eval set on the quantized and full-precision versions; general benchmarks can hide task-specific losses.",
              "Pay extra attention to maths, code, long-context recall and non-English text, which tend to be more sensitive.",
              "Prefer a larger model at 4-bit over a smaller model at 16-bit when both fit; this often wins, but verify it for your task.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Go below about 4 bits for production without strong evidence; quality usually drops quickly there.",
              "Forget the KV cache when sizing hardware: a 4-bit model with long contexts can still run out of memory.",
              "Quantize, fine-tune and quantize again without evaluating after each step.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where quantization shows up",
        blocks: [
          {
            type: "p",
            text: "Local assistants and offline tools run 4-bit GGUF models on laptops. Companies that self-host for privacy serve AWQ, GPTQ or FP8 models with vLLM or similar engines to fit larger models on fewer GPUs. Edge and mobile deployments use aggressive quantization to fit tight memory. Even the KV cache is increasingly quantized to support longer contexts. Whatever the setting, quantization is a cost and capacity lever whose quality price you measure rather than assume.",
          },
        ],
      },
    ],
    takeaways: [
      "Quantization stores weights in fewer bits: 8-bit halves and 4-bit roughly quarters weight memory.",
      "Block-wise scales keep quality loss small down to about 4 bits.",
      "Smaller weights also speed up memory-bound decoding.",
      "GGUF suits local use; GPTQ, AWQ and FP8 suit GPU serving.",
      "Always evaluate the quantized model on your own task, and size memory for the KV cache too.",
    ],
  },
  "llm-19": {
    minutes: 5,
    intro:
      "Distillation trains a small \"student\" model to reproduce the behaviour of a large \"teacher\" model on a task. The student will not match the teacher everywhere, but on a narrow, well-defined job such as ticket classification, field extraction or a specific writing style, it can come close at a fraction of the cost and latency. Many of the small, fast models you can use today were shaped this way. For an AI engineer, distillation is the usual path from \"it works with a frontier model\" to \"it runs cheaply at high volume\".",
    sections: [
      {
        id: "two-flavours",
        heading: "Two flavours of distillation",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Classic (logit) distillation",
                items: [
                  "Student matches the teacher's full probability distribution",
                  "Needs access to the teacher's logits",
                  "Soft labels carry rich information about near-misses",
                  "Typical when you own both models",
                ],
              },
              right: {
                title: "Output (sequence) distillation",
                items: [
                  "Student is fine-tuned on text the teacher generated",
                  "Works with API-only teachers",
                  "Simple: it is supervised fine-tuning on synthetic data",
                  "The usual approach in application teams",
                ],
                highlight: true,
              },
            },
            caption:
              "Both teach a smaller model to imitate a bigger one. Application teams mostly use output distillation because frontier APIs do not expose full logits.",
          },
          {
            type: "p",
            text: "In the classic form, the teacher's output distribution is softened with a temperature so smaller probabilities become visible: a teacher that says \"billing 70%, account 25%\" teaches the student that those labels are related, which a hard label alone cannot. The loss combines a KL-divergence term against the teacher with the usual loss against the true label.",
          },
          {
            type: "code",
            lang: "python",
            caption: "The classic distillation loss in PyTorch",
            source: `import torch.nn.functional as F

def distill_loss(student_logits, teacher_logits, labels, T=2.0, alpha=0.5):
    soft_teacher = F.softmax(teacher_logits / T, dim=-1)
    log_student = F.log_softmax(student_logits / T, dim=-1)
    kd = F.kl_div(log_student, soft_teacher, reduction="batchmean") * (T * T)
    ce = F.cross_entropy(student_logits, labels)      # still learn the true labels
    return alpha * kd + (1 - alpha) * ce`,
          },
        ],
      },
      {
        id: "pipeline",
        heading: "A worked example: distilling a ticket router",
        blocks: [
          {
            type: "p",
            text: "Your support router works well with a large model but costs too much at a million tickets a month. You distil it into a small open model that you can host yourself.",
          },
          {
            type: "list",
            style: "steps",
            items: [
              "Collect several thousand real, anonymised inputs that represent production traffic, including rare categories.",
              "Run the teacher with your best prompt, at low temperature, and store input/output pairs.",
              "Clean the data: drop or fix outputs that fail validation, and have humans check a sample.",
              "Fine-tune the student (often with LoRA) on the pairs, holding out a separate test set.",
              "Compare student and teacher on a human-labelled golden set: accuracy per class, not just overall.",
              "Roll out gradually: shadow traffic first, then a share of live traffic with monitoring and a fallback to the teacher.",
            ],
          },
          {
            type: "table",
            caption: "What a decision table after evaluation might look like (illustrative values)",
            headers: ["Metric", "Teacher (large API model)", "Student (small, self-hosted)"],
            rows: [
              ["Accuracy on golden set", "high", "slightly lower"],
              ["Worst class accuracy", "acceptable", "check carefully: often the gap is here"],
              ["Latency per ticket", "seconds", "well under a second"],
              ["Cost per million tickets", "high", "a fraction, mostly GPU time"],
            ],
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Choices that decide success",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Keep the task narrow; a student specialised in one job can rival the teacher there and nowhere else.",
              "Cover the input distribution, including edge cases, or the student will fail exactly where it matters.",
              "Use the teacher's reasoning as training data if the student must handle multi-step cases, then evaluate whether it helps.",
              "Route uncertain cases to the teacher: a confidence threshold keeps quality while most traffic stays cheap.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Read the terms first",
            text: "Some providers' terms of service and some model licences restrict using their outputs to train other models, especially competing ones. Check the teacher's terms and the student's licence before you build a dataset, and keep a record of where the training data came from.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Training on unchecked teacher outputs: the student learns the teacher's mistakes as ground truth.",
              "Evaluating the student only against teacher labels instead of human-verified labels.",
              "Using the student outside the task it was distilled for and expecting general ability.",
              "Forgetting to re-distil when the task, the label set or the input distribution changes.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where distillation shows up",
        blocks: [
          {
            type: "p",
            text: "Model vendors use distillation to build the small, fast tiers of their model families. Application teams distil classifiers, extractors, rerankers and query rewriters that run on every request, where cost and latency matter most. On-device features, such as keyboard suggestions or offline assistants, rely on heavily distilled models. The shared pattern: prove the task with a big model, then compress it into a small one once you know exactly what you need.",
          },
        ],
      },
    ],
    takeaways: [
      "Distillation trains a small student to imitate a large teacher on a specific task.",
      "Classic distillation uses soft teacher probabilities; application teams usually fine-tune on teacher outputs.",
      "Data coverage and cleaning determine quality; the student copies the teacher's errors.",
      "Evaluate on human-labelled data, per class, and keep a fallback to the teacher.",
      "Check provider terms and model licences before training on generated outputs.",
    ],
  },
  "llm-20": {
    minutes: 5,
    intro:
      "Open-weight models such as Llama, Qwen, Mistral, Gemma and DeepSeek can be downloaded and run on hardware you control. Closed models such as GPT, Claude and Gemini are available only through the vendor's API or cloud partners. The choice affects data control, cost structure, quality ceiling, customisation and how much infrastructure your team has to run. In practice it is rarely all-or-nothing: many products route different requests to different models. This deep dive gives you a framework for choosing and a way to keep the choice reversible.",
    sections: [
      {
        id: "comparison",
        heading: "The core trade-off",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Closed, API-only",
                items: [
                  "Often strongest on the hardest tasks",
                  "No GPUs or serving stack to operate",
                  "Pay per token; cost grows with usage",
                  "Data goes to the vendor under their terms",
                  "Vendor controls versions and retirements",
                ],
              },
              right: {
                title: "Open weights, self-hosted",
                items: [
                  "Full control over data location and retention",
                  "Fine-tune freely, quantize, run offline",
                  "Pay for GPUs whether busy or idle",
                  "You own uptime, scaling and security patches",
                  "Pin a version for as long as you like",
                ],
                highlight: true,
              },
              note: "Open models can also be used via hosted inference providers: open weights without running GPUs.",
            },
            caption:
              "Neither side wins in general. The right answer depends on task difficulty, volume, data rules and the skills of your team.",
          },
        ],
      },
      {
        id: "decision-factors",
        heading: "Decision factors, one by one",
        blocks: [
          {
            type: "table",
            caption: "Questions to ask before you choose",
            headers: ["Factor", "Leans closed", "Leans open"],
            rows: [
              ["Task difficulty", "Complex reasoning, agents, hard code", "Classification, extraction, summarising, routing"],
              ["Volume", "Low or spiky traffic", "Steady, high volume that keeps GPUs busy"],
              ["Data rules", "Vendor terms and data-processing agreements are acceptable", "Data must stay on-premise or fully under your control"],
              ["Customisation", "Prompting and RAG are enough", "You need fine-tuning, distillation or a custom serving setup"],
              ["Team skills", "No MLOps capacity", "People who can run GPU serving, monitoring and upgrades"],
              ["Latency and offline", "Network calls are fine", "Edge devices, air-gapped sites or very low latency"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Open weights is not always open source",
            text: "Licences vary widely. Some open models use permissive licences such as Apache 2.0; others use custom licences with conditions on commercial use, user numbers, naming or acceptable use. Read the licence of the exact model version before you ship.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: one interface, two backends",
        blocks: [
          {
            type: "p",
            text: "Popular serving engines such as vLLM and Ollama expose an OpenAI-compatible HTTP API. That lets you keep one client and switch between a hosted closed model and a self-hosted open one with configuration, which makes experiments and migrations cheap.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "Serve an open model with an OpenAI-compatible API, then call it",
            source: `# Start an OpenAI-compatible server on a GPU machine
vllm serve Qwen/Qwen2.5-7B-Instruct --port 8000

# Call it exactly like a hosted API
curl http://localhost:8000/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{
        "model": "Qwen/Qwen2.5-7B-Instruct",
        "messages": [{"role": "user", "content": "Classify: refund not received"}],
        "temperature": 0
      }'`,
          },
          {
            type: "code",
            lang: "python",
            caption: "A small router: private or simple requests stay local, hard ones go to a hosted model",
            source: `from openai import OpenAI

BACKENDS = {
    "local":  (OpenAI(base_url="http://gpu-box:8000/v1", api_key="unused"),
               "Qwen/Qwen2.5-7B-Instruct"),
    "hosted": (OpenAI(), "gpt-4o"),                 # use your current model
}

def complete(messages, *, contains_personal_data: bool, hard: bool) -> str:
    key = "local" if contains_personal_data or not hard else "hosted"
    client, model = BACKENDS[key]
    r = client.chat.completions.create(model=model, messages=messages)
    return r.choices[0].message.content`,
          },
        ],
      },
      {
        id: "hidden-costs",
        heading: "Hidden costs on both sides",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Self-hosting**: idle GPU time, capacity planning for peaks, engineers on call, security updates, model upgrades and re-evaluation.",
              "**Closed APIs**: rate limits, price changes, model deprecations that force migrations, and vendor outages you cannot fix.",
              "**Both**: an evaluation suite you re-run on every model change. Without it, switching in either direction is a gamble.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Keep the choice reversible",
            text: "Put model calls behind one interface in your code, store prompts and model ids in config, pin exact model versions, and keep an eval set ready. Then moving a feature from a closed model to an open one, or back, becomes an experiment instead of a rewrite.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "What real products tend to do",
        blocks: [
          {
            type: "p",
            text: "Many teams start with a closed API to validate the product quickly, then move high-volume, well-understood steps such as classification, embedding or reranking to open models, often distilled or fine-tuned. Companies in regulated industries or with strict data-residency needs run open models in their own cloud or data centre. Agents commonly mix both: a strong closed model plans, cheaper open models handle routine sub-tasks. The deciding factor is rarely ideology; it is measured quality, cost and risk for each step.",
          },
        ],
      },
    ],
    takeaways: [
      "Closed models trade control for convenience and often the highest quality.",
      "Open weights give data control, customisation and fixed versions, at the cost of operating infrastructure.",
      "Decide per task using difficulty, volume, data rules, customisation needs and team skills.",
      "Read the licence: open weights is not automatically open source.",
      "One OpenAI-compatible interface, config-driven model ids and an eval set keep the choice reversible.",
    ],
  },
};

export default deepDives;
