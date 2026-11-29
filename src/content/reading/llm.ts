import type { ReadingList } from "./index";

/** Further reading for area: llm. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "llm-01": [
    {
      kind: "geeksforgeeks",
      label: "Byte-Pair Encoding (BPE) in NLP",
      url: "https://www.geeksforgeeks.org/nlp/byte-pair-encoding-bpe-in-nlp/",
    },
    {
      kind: "docs",
      label: "Tokenization algorithms",
      url: "https://huggingface.co/docs/transformers/tokenizer_summary",
    },
    {
      kind: "article",
      label: "Byte-Pair Encoding tokenization",
      url: "https://huggingface.co/learn/llm-course/chapter6/5",
    },
    {
      kind: "paper",
      label: "Neural Machine Translation of Rare Words with Subword Units",
      url: "https://arxiv.org/abs/1508.07909",
    },
  ],
  "llm-02": [
    {
      kind: "geeksforgeeks",
      label: "Architecture and Working of Transformers in Deep Learning",
      url: "https://www.geeksforgeeks.org/deep-learning/architecture-and-working-of-transformers-in-deep-learning/",
    },
    {
      kind: "docs",
      label: "Transformer",
      url: "https://docs.pytorch.org/docs/2.15/generated/torch.nn.Transformer.html",
    },
    {
      kind: "article",
      label: "The Transformer Family Version 2.0",
      url: "https://lilianweng.github.io/posts/2023-01-27-the-transformer-family-v2/",
    },
    { kind: "paper", label: "Attention Is All You Need", url: "https://arxiv.org/abs/1706.03762" },
  ],
  "llm-03": [
    {
      kind: "geeksforgeeks",
      label: "Self-Attention in NLP",
      url: "https://www.geeksforgeeks.org/nlp/self-attention-in-nlp/",
    },
    {
      kind: "docs",
      label: "torch.nn.functional.scaled_dot_product_attention",
      url: "https://docs.pytorch.org/docs/2.15/generated/torch.nn.functional.scaled_dot_product_attention.html",
    },
    {
      kind: "article",
      label: "The Illustrated Transformer",
      url: "https://jalammar.github.io/illustrated-transformer/",
    },
    {
      kind: "paper",
      label: "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness",
      url: "https://arxiv.org/abs/2205.14135",
    },
  ],
  "llm-04": [
    {
      kind: "geeksforgeeks",
      label: "Tokens and Context Windows in LLMs",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/tokens-and-context-windows-in-llms/",
    },
    {
      kind: "docs",
      label: "Context windows",
      url: "https://platform.claude.com/docs/en/build-with-claude/context-windows",
    },
    {
      kind: "article",
      label: "Effective context engineering for AI agents",
      url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    },
    {
      kind: "paper",
      label: "Lost in the Middle: How Language Models Use Long Contexts",
      url: "https://arxiv.org/abs/2307.03172",
    },
  ],
  "llm-05": [
    {
      kind: "docs",
      label: "Cache strategies",
      url: "https://huggingface.co/docs/transformers/kv_cache",
    },
    {
      kind: "article",
      label: "Understanding and Coding the KV Cache in LLMs from Scratch",
      url: "https://magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms",
    },
    {
      kind: "paper",
      label: "Efficient Memory Management for Large Language Model Serving with PagedAttention",
      url: "https://arxiv.org/abs/2309.06180",
    },
  ],
  "llm-06": [
    {
      kind: "geeksforgeeks",
      label: "LLM Parameters",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-are-llm-parameters/",
    },
    {
      kind: "docs",
      label: "Generation strategies",
      url: "https://huggingface.co/docs/transformers/generation_strategies",
    },
    {
      kind: "article",
      label:
        "How to generate text: using different decoding methods for language generation with Transformers",
      url: "https://huggingface.co/blog/how-to-generate",
    },
    {
      kind: "paper",
      label: "The Curious Case of Neural Text Degeneration",
      url: "https://arxiv.org/abs/1904.09751",
    },
  ],
  "llm-07": [
    {
      kind: "docs",
      label: "Prompting best practices",
      url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices",
    },
    {
      kind: "article",
      label: "Q: What should go in the system prompt vs. the user prompt?",
      url: "https://hamel.dev/blog/posts/evals-faq/what-should-go-in-the-system-prompt-vs-the-user-prompt.html",
    },
    {
      kind: "paper",
      label: "The Instruction Hierarchy: Training LLMs to Prioritize Privileged Instructions",
      url: "https://arxiv.org/abs/2404.13208",
    },
  ],
  "llm-08": [
    {
      kind: "geeksforgeeks",
      label: "Few Shot Prompting",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/few-shot-prompting/",
    },
    {
      kind: "docs",
      label: "Prompt engineering",
      url: "https://developers.openai.com/api/docs/guides/prompt-engineering",
    },
    {
      kind: "article",
      label: "Prompt Engineering",
      url: "https://lilianweng.github.io/posts/2023-03-15-prompt-engineering/",
    },
    {
      kind: "paper",
      label: "Language Models are Few-Shot Learners",
      url: "https://arxiv.org/abs/2005.14165",
    },
  ],
  "llm-09": [
    {
      kind: "geeksforgeeks",
      label: "Chain of Thought Prompting",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-is-chain-of-thought-prompting/",
    },
    {
      kind: "docs",
      label: "Prompt engineering overview",
      url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview",
    },
    {
      kind: "article",
      label: "Language Models Perform Reasoning via Chain of Thought",
      url: "https://research.google/blog/language-models-perform-reasoning-via-chain-of-thought/",
    },
    {
      kind: "paper",
      label: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models",
      url: "https://arxiv.org/abs/2201.11903",
    },
  ],
  "llm-10": [
    {
      kind: "geeksforgeeks",
      label: "Understanding Thinking in AI",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/understanding-thinking-in-ai/",
    },
    {
      kind: "docs",
      label: "Extended thinking",
      url: "https://platform.claude.com/docs/en/build-with-claude/extended-thinking",
    },
    {
      kind: "article",
      label: "Understanding Reasoning LLMs",
      url: "https://magazine.sebastianraschka.com/p/understanding-reasoning-llms",
    },
    {
      kind: "paper",
      label: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning",
      url: "https://arxiv.org/abs/2501.12948",
    },
  ],
  "llm-11": [
    {
      kind: "docs",
      label: "Structured outputs",
      url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs",
    },
    {
      kind: "docs",
      label: "Structured model outputs",
      url: "https://developers.openai.com/api/docs/guides/structured-outputs",
    },
    {
      kind: "article",
      label: "Introducing Structured Outputs in the API",
      url: "https://openai.com/index/introducing-structured-outputs-in-the-api/",
    },
    {
      kind: "paper",
      label: "Efficient Guided Generation for Large Language Models",
      url: "https://arxiv.org/abs/2307.09702",
    },
  ],
  "llm-12": [
    {
      kind: "docs",
      label: "Prompt caching",
      url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching",
    },
    {
      kind: "docs",
      label: "Automatic Prefix Caching",
      url: "https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/",
    },
    {
      kind: "article",
      label: "Prompt Caching 201",
      url: "https://developers.openai.com/cookbook/examples/prompt_caching_201",
    },
  ],
  "llm-13": [
    {
      kind: "docs",
      label: "Pricing",
      url: "https://platform.claude.com/docs/en/about-claude/pricing",
    },
    {
      kind: "docs",
      label: "Token & Cost Tracking",
      url: "https://langfuse.com/docs/observability/features/token-and-cost-tracking",
    },
    {
      kind: "article",
      label: "How to count tokens with Tiktoken",
      url: "https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken",
    },
  ],
  "llm-14": [
    {
      kind: "geeksforgeeks",
      label: "AI Hallucinations",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/hallucination/",
    },
    {
      kind: "docs",
      label: "Reduce hallucinations",
      url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations",
    },
    {
      kind: "article",
      label: "Extrinsic Hallucinations in LLMs",
      url: "https://lilianweng.github.io/posts/2024-07-07-hallucination/",
    },
    {
      kind: "paper",
      label:
        "A Survey on Hallucination in Large Language Models: Principles, Taxonomy, Challenges, and Open Questions",
      url: "https://arxiv.org/abs/2311.05232",
    },
  ],
  "llm-15": [
    {
      kind: "geeksforgeeks",
      label: "Multimodal Large Language Models",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/multimodal-large-language-models/",
    },
    {
      kind: "docs",
      label: "Vision",
      url: "https://platform.claude.com/docs/en/build-with-claude/vision",
    },
    {
      kind: "article",
      label: "Vision Language Models Explained",
      url: "https://huggingface.co/blog/vlms",
    },
    { kind: "paper", label: "Visual Instruction Tuning", url: "https://arxiv.org/abs/2304.08485" },
  ],
  "llm-16": [
    {
      kind: "geeksforgeeks",
      label: "Fine-Tuning using LoRA and QLoRA",
      url: "https://www.geeksforgeeks.org/deep-learning/fine-tuning-using-lora-and-qlora/",
    },
    {
      kind: "docs",
      label: "LoRA",
      url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora",
    },
    {
      kind: "article",
      label: "Practical Tips for Finetuning LLMs Using LoRA (Low-Rank Adaptation)",
      url: "https://magazine.sebastianraschka.com/p/practical-tips-for-finetuning-llms",
    },
    {
      kind: "paper",
      label: "LoRA: Low-Rank Adaptation of Large Language Models",
      url: "https://arxiv.org/abs/2106.09685",
    },
  ],
  "llm-17": [
    {
      kind: "geeksforgeeks",
      label: "QLoRA (Quantized Low-Rank Adapter)",
      url: "https://www.geeksforgeeks.org/deep-learning/qlora-quantized-low-rank-adapter/",
    },
    {
      kind: "docs",
      label: "Bitsandbytes",
      url: "https://huggingface.co/docs/transformers/main/en/quantization/bitsandbytes",
    },
    {
      kind: "article",
      label: "Making LLMs even more accessible with bitsandbytes, 4-bit quantization and QLoRA",
      url: "https://huggingface.co/blog/4bit-transformers-bitsandbytes",
    },
    {
      kind: "paper",
      label: "QLoRA: Efficient Finetuning of Quantized LLMs",
      url: "https://arxiv.org/abs/2305.14314",
    },
  ],
  "llm-18": [
    {
      kind: "geeksforgeeks",
      label: "What is Quantization",
      url: "https://www.geeksforgeeks.org/deep-learning/quantization-in-deep-learning/",
    },
    {
      kind: "docs",
      label: "Quantization",
      url: "https://docs.vllm.ai/en/latest/features/quantization/",
    },
    {
      kind: "article",
      label: "A Visual Guide to Quantization",
      url: "https://newsletter.maartengrootendorst.com/p/a-visual-guide-to-quantization",
    },
    {
      kind: "paper",
      label: "AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration",
      url: "https://arxiv.org/abs/2306.00978",
    },
  ],
  "llm-19": [
    {
      kind: "geeksforgeeks",
      label: "What is LLM Distillation?",
      url: "https://www.geeksforgeeks.org/nlp/what-is-llm-distillation/",
    },
    {
      kind: "docs",
      label: "Generalized Knowledge Distillation Trainer",
      url: "https://huggingface.co/docs/trl/gkd_trainer",
    },
    {
      kind: "article",
      label: "Everything You Need to Know about Knowledge Distillation",
      url: "https://huggingface.co/blog/Kseniase/kd",
    },
    {
      kind: "paper",
      label: "Distilling the Knowledge in a Neural Network",
      url: "https://arxiv.org/abs/1503.02531",
    },
  ],
  "llm-20": [
    {
      kind: "geeksforgeeks",
      label: "Open-Source LLMs",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/top-10-open-source-llm-models/",
    },
    { kind: "docs", label: "Ollama documentation", url: "https://docs.ollama.com/" },
    {
      kind: "article",
      label: "What is an Open-Weight Model?",
      url: "https://hai.stanford.edu/ai-definitions/what-is-an-open-weight-model",
    },
    { kind: "paper", label: "The Llama 3 Herd of Models", url: "https://arxiv.org/abs/2407.21783" },
  ],
};

export default reading;
