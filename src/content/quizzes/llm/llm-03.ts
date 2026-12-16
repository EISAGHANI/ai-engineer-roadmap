import type { CustomQuiz } from "../types";

/**
 * Self-Attention (llm-03): 15 hand-written questions in 3 sets of 5.
 * Sources: GeeksforGeeks (Self-Attention in NLP), Jay Alammar (The Illustrated Transformer),
 * Dao et al., 2022 (FlashAttention, arXiv:2205.14135).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In Scaled Dot-Product Attention, what is the primary mathematical purpose of dividing the dot product QKᵀ by √dₖ before applying the softmax function?",
      options: [
        "To reduce the time complexity of matrix multiplication from O(N²) to O(N log N)",
        "To prevent vanishing gradients in the softmax function",
        "To ensure that all attention weights are strictly negative before exponentiation",
        "To project the keys and queries into a higher-dimensional space",
      ],
      correctAnswer: 1,
      explanation:
        "Large dot products push softmax into saturated regions with near-zero gradients; scaling by 1/√dₖ restores unit variance.",
    },
    {
      prompt:
        "Suppose an input sequence of length N = 128 has model dimension d_model = 512, and a single attention head uses dₖ = dᵥ = 64. What are the dimensions of the raw attention score matrix QKᵀ?",
      options: ["128 × 64", "64 × 64", "128 × 128", "512 × 128"],
      correctAnswer: 2,
      explanation:
        "Q has shape (N × dₖ) = (128 × 64) and Kᵀ has shape (64 × 128), yielding an N × N (128 × 128) pairwise score matrix.",
    },
    {
      prompt:
        "In the multi-head attention layer of a standard Transformer, how are the output matrices Z₁, Z₂, …, Zₕ from the h parallel attention heads combined into the final layer output?",
      options: [
        "Concatenated along the feature dimension and multiplied by Wᴼ",
        "Element-wise averaged across all h heads without further projection",
        "Summed along the sequence dimension and passed through a softmax layer",
        "Stacked into a 3D tensor and reduced using max pooling",
      ],
      correctAnswer: 0,
      explanation: "Head outputs are concatenated to shape (N × h·dᵥ) and linearly projected back to d_model via Wᴼ.",
    },
    {
      prompt:
        "In a causal (masked) self-attention layer used in autoregressive LLMs, what value is added to the upper triangular entries (representing future tokens) of the scaled score matrix QKᵀ / √dₖ prior to the softmax operation?",
      options: ["0", "−1", "+∞", "−∞"],
      correctAnswer: 3,
      explanation: "Since exp(−∞) = 0, adding −∞ forces attention weights on future positions to exactly zero after softmax.",
    },
    {
      prompt:
        "Why does a standard Transformer architecture require Positional Encodings to be added to the input embeddings before the self-attention layers?",
      options: [
        "Self-attention cannot process sequences longer than d_model without them",
        "Positional encodings eliminate the need for Value (V) projection matrices",
        "Self-attention operations are inherently permutation-equivariant",
        "Matrix multiplication on GPUs requires sinusoidal inputs to remain numerically stable",
      ],
      correctAnswer: 2,
      explanation:
        "Without positional signals, self-attention treats tokens as an unordered set and cannot distinguish word order.",
    },
  ],
  [
    {
      prompt:
        "If the variance of each component of independent random vectors q and k (of dimension dₖ) is 1 with mean 0, what is the variance of their unscaled dot product q · k?",
      options: ["1", "dₖ", "√dₖ", "dₖ²"],
      correctAnswer: 1,
      explanation:
        "The sum of dₖ independent zero-mean unit-variance product terms has variance equal to dₖ (standard deviation √dₖ).",
    },
    {
      prompt:
        "Compared to Recurrent Neural Networks (RNNs), what is the maximum path length between any two token positions in a single self-attention layer for a sequence of length N?",
      options: ["O(1)", "O(log N)", "O(N)", "O(N²)"],
      correctAnswer: 0,
      explanation:
        "Every token attends directly to every other token in a single step, eliminating sequential recurrence bottlenecks.",
    },
    {
      prompt:
        "According to the FlashAttention paper (Dao et al., 2022), what is the primary performance bottleneck of standard self-attention implementations on modern GPUs?",
      options: [
        "Floating-point matrix multiplication throughput (FLOPs) on tensor cores",
        "CPU-to-GPU PCIe bandwidth during token embedding lookups",
        "Synchronization overhead across multi-node interconnects",
        "Memory reads and writes between HBM and on-chip SRAM",
      ],
      correctAnswer: 3,
      explanation:
        "Standard attention is memory-bound: repeatedly writing and reading the intermediate N × N matrix to slow HBM dominates runtime.",
    },
    {
      prompt:
        "How does FlashAttention avoid materializing the N × N attention matrix in High Bandwidth Memory (HBM) during the forward pass?",
      options: [
        "By tiling Q, K, V into blocks and fusing operations in SRAM",
        "By approximating the softmax matrix using random low-rank feature projections",
        "By dropping half of the attention heads dynamically during forward propagation",
        "By compressing the N × N matrix into 4-bit integers before writing to HBM",
      ],
      correctAnswer: 0,
      explanation:
        "Blocks of Q, K and V are loaded into fast on-chip SRAM, where attention scores, softmax and output updates are fused in one kernel.",
    },
    {
      prompt:
        "To compute exact softmax across tiled blocks without seeing the entire row of QKᵀ at once, what two running statistics does FlashAttention maintain for each row?",
      options: [
        "The running mean and running standard deviation",
        "The running minimum and running L2 norm",
        "The running maximum and running sum of exponentials",
        "The running median and cumulative dot product",
      ],
      correctAnswer: 2,
      explanation:
        "Online safe softmax tracks the row-wise max m and the normalization denominator l to rescale earlier block outputs exactly.",
    },
  ],
  [
    {
      prompt:
        "During the backward pass, how does FlashAttention achieve O(N) memory complexity with respect to sequence length N while still being faster than standard attention?",
      options: [
        "It offloads the N × N attention matrix to host CPU RAM during forward execution",
        "It recomputes the attention matrix in SRAM from saved softmax statistics",
        "It skips gradient computation for attention weights below a fixed threshold",
        "It uses sparse attention masks to store only O(N) non-zero entries in HBM",
      ],
      correctAnswer: 1,
      explanation:
        "Recomputing blocks on-chip trades extra cheap FLOPs for massively reduced HBM I/O, lowering both memory and wall-clock time.",
    },
    {
      prompt:
        "If N is the sequence length, d is the head dimension and M is the size of the GPU's on-chip SRAM, what is the asymptotic number of HBM accesses required by FlashAttention?",
      options: ["Θ(N² + Nd)", "Θ(N·d·M)", "Θ(N log N · M⁻¹)", "Θ(N² d² M⁻¹)"],
      correctAnswer: 3,
      explanation:
        "Dao et al. (Theorem 2) prove FlashAttention requires Θ(N² d² M⁻¹) HBM accesses, far fewer than Θ(Nd + N²) for typical d and M.",
    },
    {
      prompt:
        "In the Query-Key-Value (QKV) formulation of self-attention, what is the functional role of the Value (V) vectors once the attention weights have been computed?",
      options: [
        "They determine the pairwise similarity scores between every pair of tokens",
        "They provide the content aggregated via the attention weights",
        "They normalize the dot products to prevent numerical overflow in softmax",
        "They encode the absolute position of each token within the input sequence",
      ],
      correctAnswer: 1,
      explanation:
        "Queries and Keys compute compatibility weights; the output representation is the weighted sum of the Value vectors.",
    },
    {
      prompt:
        "What is the primary architectural advantage of using Multi-Head Attention instead of a single attention head with the same total parameter count?",
      options: [
        "It reduces the quadratic O(N²) attention complexity to linear O(N)",
        "It removes the need for residual connections and layer normalization",
        "It guarantees exact equivalence to a bidirectional recurrent neural network",
        "It allows the model to attend to different representation subspaces simultaneously",
      ],
      correctAnswer: 3,
      explanation:
        "Multiple smaller heads specialize in distinct syntactic, semantic and positional relationships in parallel.",
    },
    {
      prompt:
        "In a standard Transformer encoder block, what immediately follows the Multi-Head Self-Attention sub-layer before the data enters the position-wise Feed-Forward Network?",
      options: [
        "A residual connection followed by Layer Normalization",
        "A 1D convolutional filter followed by Batch Normalization",
        "A causal mask followed by a second softmax operation",
        "A max-pooling layer followed by Dropout",
      ],
      correctAnswer: 0,
      explanation:
        "The original Vaswani et al. Transformer wraps each sub-layer with Add & Norm: LayerNorm(x + Sublayer(x)).",
    },
  ],
];

export default quiz;
