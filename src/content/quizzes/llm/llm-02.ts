import type { CustomQuiz } from "../types";

/**
 * Transformer Architecture (llm-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Transformer Architecture concept and deep dive,
 * Vaswani et al., 2017 (Attention Is All You Need, arXiv:1706.03762), Jay Alammar (The Illustrated Transformer).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Each block of a decoder-only transformer has two sub-layers. How do their jobs differ?",
      options: [
        "Attention stores the model's facts; the feed-forward layer then decides which tokens to look at next",
        "Attention mixes information across positions; the feed-forward layer processes each position alone",
        "Attention runs only during training; the feed-forward layer runs only during generation",
        "Attention converts ids to vectors; the feed-forward layer converts vectors back into tokens",
      ],
      correctAnswer: 1,
      explanation:
        "Self-attention lets each position gather information from earlier positions; the MLP then transforms each position's vector independently.",
    },
    {
      prompt:
        "In the block code `x = x + self.attn(self.ln1(x))` followed by `x = x + self.ffn(self.ln2(x))`, what does the `x + ...` pattern provide?",
      options: [
        "A causal mask that stops each position from reading tokens that come after it",
        "A positional signal that tells the block where each token sits in the input sequence",
        "A dropout step that randomly removes half the features to prevent overfitting",
        "Residual connections, so information and gradients can skip past each sub-layer",
      ],
      correctAnswer: 3,
      explanation:
        "Adding each sub-layer's output to its input forms the residual stream; it keeps gradients flowing and makes stacks of dozens of blocks trainable.",
    },
    {
      prompt: "In a decoder-only LLM, where do the scores used to pick the next token come from?",
      options: [
        "A final norm and a linear layer map the last position's vector to one logit per vocabulary entry",
        "The attention weights of the last layer are read directly as probabilities over the vocabulary",
        "The embedding of the first prompt token is compared by cosine similarity against every token",
        "Each block votes for one token, and the token with the most votes across blocks is chosen",
      ],
      correctAnswer: 0,
      explanation:
        "The top of the stack projects each position's vector onto the vocabulary (the LM head); the logits at the last position predict the next token.",
    },
    {
      prompt:
        "A block has d_model = 4,096 and a feed-forward hidden size of 4 × d_model, made of two linear layers. Ignoring biases, roughly how many parameters does that feed-forward network hold?",
      options: ["16.8 million", "67 million", "134 million", "268 million"],
      correctAnswer: 2,
      explanation:
        "Two matrices of 4,096 × 16,384 = 2 × 67.1M ≈ 134M parameters, about twice the 4 × 4,096² ≈ 67M in the attention projections.",
    },
    {
      prompt: "During training, how does a decoder-only transformer learn from a 1,000-token sequence in one forward pass?",
      options: [
        "It predicts only the final token, then repeats the pass 999 times with shorter prefixes",
        "It reads the sequence in both directions and predicts randomly masked tokens in the middle",
        "It processes tokens one at a time, passing a hidden state forward like a recurrent network",
        "It predicts the next token at every position at once, with a causal mask hiding later tokens",
      ],
      correctAnswer: 3,
      explanation:
        "Teacher forcing plus a causal mask lets all positions be trained in parallel, which is why transformers train so efficiently on GPUs.",
    },
  ],
  [
    {
      prompt:
        "Processing a 2,000-token prompt takes well under a second, but generating a 2,000-token answer on the same model takes much longer. Why?",
      options: [
        "Output tokens use a larger vocabulary, so each one needs a bigger softmax",
        "Prompt tokens run in one parallel pass; output tokens need one pass each",
        "Generated tokens are re-tokenized and checked by a safety model in between",
        "The model switches to a slower high-precision mode whenever it is writing",
      ],
      correctAnswer: 1,
      explanation:
        "Prefill handles all prompt tokens in parallel, while decoding is sequential: each new token requires another forward pass that depends on the previous one.",
    },
    {
      prompt: "Why is the decode phase usually limited by GPU memory bandwidth rather than raw compute?",
      options: [
        "Each step reads all the weights and cached state to compute just one new token per sequence",
        "Decoding runs in fp32 while prefill runs in fp16, so every decode step moves twice the data",
        "Sampling requires copying the whole vocabulary to CPU memory after every generated token",
        "The causal mask must be rebuilt from scratch in GPU memory before each new token is produced",
      ],
      correctAnswer: 0,
      explanation:
        "Little arithmetic is done per byte loaded when only one token per sequence is processed, so moving weights and KV cache dominates the time.",
    },
    {
      prompt:
        "A Mixture-of-Experts model has 47B total parameters but routes each token through experts totalling about 13B active parameters. What does that imply when self-hosting it?",
      options: [
        "It needs memory for only the 13B active weights, but computes like a 47B dense model",
        "It needs memory and compute of a 13B model, since inactive experts are never loaded",
        "It needs memory for all 47B weights, while compute per token is closer to a 13B model",
        "It needs memory and compute of a 47B model, since routing activates every expert",
      ],
      correctAnswer: 2,
      explanation:
        "All experts must be resident because any token may route to any of them, but each token only runs through the few selected experts.",
    },
    {
      prompt:
        "You need a model that turns documents into vectors for semantic search and reranks results, not a chatbot. Which architecture family is the usual fit?",
      options: [
        "Decoder-only, because causal attention produces the best whole-document embeddings",
        "Mixture of Experts, because its router naturally groups documents by their topic",
        "Encoder-decoder, because only translation-style models can produce fixed vectors",
        "Encoder-only (BERT-style), which reads the full input in both directions at once",
      ],
      correctAnswer: 3,
      explanation:
        "Bidirectional encoders see the whole input at every position, which suits embeddings, classification and rerankers rather than generation.",
    },
    {
      prompt:
        "A model has 32 query heads per layer and uses grouped-query attention with 8 key/value heads. Compared with standard multi-head attention, how large is its KV cache per token?",
      options: ["One quarter as large", "One half as large", "Exactly the same size", "Four times as large"],
      correctAnswer: 0,
      explanation:
        "The cache stores keys and values per KV head: 8 heads instead of 32 means 8/32 = 1/4 of the cache, while all 32 query heads are kept.",
    },
  ],
  [
    {
      prompt:
        "A team decides between two vendors' chat models by comparing their published architecture diagrams. Why is this a weak basis for the decision?",
      options: [
        "Diagrams omit the tokenizer, and the tokenizer alone determines most answer quality",
        "Architectures are nearly identical; quality differences come from data, scale and training",
        "Vendors publish encoder diagrams, while the deployed models are actually decoder-only",
        "Architecture fixes latency only, while quality is set entirely by the sampling settings",
      ],
      correctAnswer: 1,
      explanation:
        "Most chat LLMs share the decoder-only design; evaluate them on your own task, since data, scale and post-training drive the differences.",
    },
    {
      prompt:
        "While training a small decoder-only model from scratch, training loss drops close to zero within minutes, yet generation is gibberish. Which bug best explains this?",
      options: [
        "The learning rate is too low, so the model memorises the first batch and stops",
        "The vocabulary is too small, so every target token is trivially easy to predict",
        "The causal mask is missing, so each position can see the token it must predict",
        "Layer norm is placed before each sub-layer, which leaks labels into the inputs",
      ],
      correctAnswer: 2,
      explanation:
        "Without the mask, attention can read the next token directly, so the training task is trivial and the model never learns real next-token prediction.",
    },
    {
      prompt:
        "A model card lists '8B parameters, 32 layers, GQA, 128k context'. Roughly how much memory do the weights alone need when loaded in 16-bit (bf16)?",
      options: ["8 GB", "32 GB", "4 GB", "16 GB"],
      correctAnswer: 3,
      explanation:
        "16-bit weights take 2 bytes each: 8 × 10⁹ × 2 bytes ≈ 16 GB, before adding KV cache and runtime overhead.",
    },
    {
      prompt:
        "Which parts of a transformer block hold the large weight matrices that LoRA adapters and weight quantization mainly act on?",
      options: [
        "The linear projections in attention (Q, K, V, output) and in the feed-forward layers",
        "The layer-norm scale vectors, which hold most of the parameters in each block",
        "The positional encodings, which are stored as one large matrix per attention head",
        "The softmax tables inside attention, which store a learned weight for each pair",
      ],
      correctAnswer: 0,
      explanation:
        "Nearly all parameters sit in the attention and MLP projection matrices, so these are what adapters attach to and what quantization shrinks.",
    },
    {
      prompt: "What was the key practical advantage that let transformers replace recurrent networks for language modelling?",
      options: [
        "They need no training data, because attention weights are computed rather than learned",
        "Their attention cost grows linearly with length, unlike the quadratic cost of an RNN",
        "They process all positions of a training sequence in parallel instead of step by step",
        "They keep a fixed-size memory, so they never need more compute for longer documents",
      ],
      correctAnswer: 2,
      explanation:
        "RNNs must step through tokens one by one; transformers compute every position at once in training, which uses GPUs efficiently and enables scale.",
    },
  ],
];

export default quiz;
