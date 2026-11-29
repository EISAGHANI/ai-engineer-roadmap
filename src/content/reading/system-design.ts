import type { ReadingList } from "./index";

/** Further reading for area: system-design. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "system-design-01": [
    {
      kind: "docs",
      label: "Choosing the right model",
      url: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model",
    },
    {
      kind: "article",
      label: "RouteLLM: An Open-Source Framework for Cost-Effective LLM Routing",
      url: "https://www.lmsys.org/blog/2024-07-01-routellm/",
    },
    {
      kind: "paper",
      label: "RouteLLM: Learning to Route LLMs with Preference Data",
      url: "https://arxiv.org/abs/2406.18665",
    },
  ],
  "system-design-02": [
    {
      kind: "geeksforgeeks",
      label: "Failover Mechanisms in System Design",
      url: "https://www.geeksforgeeks.org/system-design/failover-mechanisms-in-system-design/",
    },
    {
      kind: "docs",
      label: "Reliability - Retries, Fallbacks",
      url: "https://docs.litellm.ai/docs/completion/reliable_completions",
    },
    {
      kind: "article",
      label: "Circuit Breaker",
      url: "https://martinfowler.com/bliki/CircuitBreaker.html",
    },
  ],
  "system-design-03": [
    {
      kind: "docs",
      label: "Cache LLM Responses",
      url: "https://redis.io/docs/latest/develop/ai/redisvl/user_guide/how_to_guides/llmcache/",
    },
    {
      kind: "article",
      label: "What is semantic caching? Guide to faster, smarter LLM apps",
      url: "https://redis.io/blog/what-is-semantic-caching/",
    },
    {
      kind: "paper",
      label: "GPT Semantic Cache: Reducing LLM Costs and Latency via Semantic Embedding Caching",
      url: "https://arxiv.org/abs/2411.05276",
    },
  ],
  "system-design-04": [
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
      label: "Prompt Caching 101",
      url: "https://developers.openai.com/cookbook/examples/prompt_caching101",
    },
  ],
  "system-design-05": [
    {
      kind: "geeksforgeeks",
      label: "Tokens and Context Windows in LLMs",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/tokens-and-context-windows-in-llms/",
    },
    {
      kind: "docs",
      label: "Token counting",
      url: "https://platform.claude.com/docs/en/build-with-claude/token-counting",
    },
    {
      kind: "docs",
      label: "Budgets, Rate Limits",
      url: "https://docs.litellm.ai/docs/proxy/users",
    },
    {
      kind: "docs",
      label: "OWASP LLM10: 2025 Unbounded Consumption",
      url: "https://genai.owasp.org/llmrisk/llm102025-unbounded-consumption/",
    },
  ],
  "system-design-06": [
    {
      kind: "geeksforgeeks",
      label: "What is Server-Sent Events in HTML5 ?",
      url: "https://www.geeksforgeeks.org/html/what-is-server-sent-events-in-html5/",
    },
    {
      kind: "docs",
      label: "Streaming messages",
      url: "https://platform.claude.com/docs/en/build-with-claude/streaming",
    },
    {
      kind: "docs",
      label: "Using server-sent events",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events",
    },
  ],
  "system-design-07": [
    { kind: "docs", label: "Metrics", url: "https://docs.vllm.ai/en/latest/design/metrics/" },
    {
      kind: "article",
      label: "LLM Inference Performance Engineering Best Practices",
      url: "https://www.databricks.com/blog/llm-inference-performance-engineering-best-practices",
    },
    {
      kind: "article",
      label: "AI model performance metrics explained",
      url: "https://www.baseten.co/blog/ai-model-performance-metrics-explained/",
    },
  ],
  "system-design-08": [
    {
      kind: "geeksforgeeks",
      label: "Latency and Throughput",
      url: "https://www.geeksforgeeks.org/system-design/latency-in-system-design/",
    },
    {
      kind: "docs",
      label: "Optimization and Tuning",
      url: "https://docs.vllm.ai/en/latest/configuration/optimization/",
    },
    {
      kind: "article",
      label: "LLM Engineer's Almanac - Workloads",
      url: "https://modal.com/llm-almanac/workloads",
    },
    {
      kind: "paper",
      label: "Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve",
      url: "https://arxiv.org/abs/2403.02310",
    },
  ],
  "system-design-09": [
    {
      kind: "geeksforgeeks",
      label: "What is vLLM?",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-is-vllm/",
    },
    {
      kind: "docs",
      label: "Quickstart",
      url: "https://docs.vllm.ai/en/latest/getting_started/quickstart/",
    },
    {
      kind: "docs",
      label: "Online Serving",
      url: "https://docs.vllm.ai/en/latest/serving/online_serving/",
    },
    {
      kind: "article",
      label: "Meet vLLM: For faster, more efficient LLM inference and serving",
      url: "https://www.redhat.com/en/blog/meet-vllm-faster-more-efficient-llm-inference-and-serving",
    },
  ],
  "system-design-10": [
    {
      kind: "docs",
      label: "Continuous batching",
      url: "https://huggingface.co/docs/transformers/en/continuous_batching",
    },
    {
      kind: "article",
      label: "Achieve 23x LLM Inference Throughput & Reduce p50 Latency",
      url: "https://www.anyscale.com/blog/continuous-batching-llm-inference",
    },
    {
      kind: "article",
      label: "Continuous batching from first principles",
      url: "https://huggingface.co/blog/continuous_batching",
    },
  ],
  "system-design-11": [
    {
      kind: "docs",
      label: "Paged Attention",
      url: "https://docs.vllm.ai/en/latest/design/paged_attention/",
    },
    {
      kind: "article",
      label: "vLLM: Easy, Fast, and Cheap LLM Serving with PagedAttention",
      url: "https://vllm.ai/blog/2023-06-20-vllm",
    },
    {
      kind: "paper",
      label: "Efficient Memory Management for Large Language Model Serving with PagedAttention",
      url: "https://arxiv.org/abs/2309.06180",
    },
  ],
  "system-design-12": [
    {
      kind: "docs",
      label: "Speculative Decoding",
      url: "https://docs.vllm.ai/en/latest/features/speculative_decoding/",
    },
    {
      kind: "article",
      label: "Looking back at speculative decoding",
      url: "https://research.google/blog/looking-back-at-speculative-decoding/",
    },
    {
      kind: "paper",
      label: "Fast Inference from Transformers via Speculative Decoding",
      url: "https://arxiv.org/abs/2211.17192",
    },
  ],
  "system-design-13": [
    {
      kind: "docs",
      label: "Benchmark CLI",
      url: "https://docs.vllm.ai/en/latest/benchmarking/cli/",
    },
    {
      kind: "article",
      label: "Where to run your inference workloads",
      url: "https://www.baseten.co/resources/guide/choosing-a-hosting-option-for-ai-model-inference/",
    },
    {
      kind: "article",
      label: "Cut coding agent costs by 90%: Secure LLM serving with Ray + vLLM on Anyscale",
      url: "https://www.anyscale.com/blog/run-coding-agents-on-your-own-gpus",
    },
  ],
  "system-design-14": [
    {
      kind: "geeksforgeeks",
      label: "What is the difference between batch processing and real-time processing?",
      url: "https://www.geeksforgeeks.org/data-engineering/what-is-the-difference-between-batch-processing-and-real-time-processing/",
    },
    {
      kind: "docs",
      label: "Batch processing",
      url: "https://platform.claude.com/docs/en/build-with-claude/batch-processing",
    },
    {
      kind: "docs",
      label: "Batch API",
      url: "https://developers.openai.com/api/docs/guides/batch",
    },
    {
      kind: "article",
      label: "Batch processing with the Batch API",
      url: "https://developers.openai.com/cookbook/examples/batch_processing",
    },
  ],
  "system-design-15": [
    {
      kind: "geeksforgeeks",
      label: "Task Queues - System Design",
      url: "https://www.geeksforgeeks.org/system-design/task-queues-system-design/",
    },
    { kind: "docs", label: "Temporal Workflow", url: "https://docs.temporal.io/workflows" },
    {
      kind: "docs",
      label: "Introduction to Celery",
      url: "https://docs.celeryq.dev/en/stable/getting-started/introduction.html",
    },
  ],
  "system-design-16": [
    {
      kind: "geeksforgeeks",
      label: "Rate Limiting Algorithms - System Design",
      url: "https://www.geeksforgeeks.org/system-design/rate-limiting-algorithms-system-design/",
    },
    {
      kind: "docs",
      label: "Rate limits",
      url: "https://platform.claude.com/docs/en/api/rate-limits",
    },
    {
      kind: "article",
      label: "How to handle rate limits",
      url: "https://developers.openai.com/cookbook/examples/how_to_handle_rate_limits",
    },
    {
      kind: "article",
      label: "Exponential Backoff and Jitter",
      url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/",
    },
  ],
  "system-design-17": [
    {
      kind: "geeksforgeeks",
      label: "Multi-Tenancy Architecture - System Design",
      url: "https://www.geeksforgeeks.org/system-design/multi-tenancy-architecture-system-design/",
    },
    {
      kind: "docs",
      label: "Row Security Policies",
      url: "https://www.postgresql.org/docs/current/ddl-rowsecurity.html",
    },
    {
      kind: "docs",
      label: "Implement multitenancy",
      url: "https://docs.pinecone.io/guides/data/implement-multitenancy",
    },
    {
      kind: "article",
      label: "Multi-Tenancy in Vector Databases",
      url: "https://www.pinecone.io/learn/series/vector-databases-in-production-for-busy-engineers/vector-database-multi-tenancy/",
    },
  ],
  "system-design-18": [
    {
      kind: "geeksforgeeks",
      label: "RAG Vs Fine-Tuning for Enhancing LLM Performance",
      url: "https://www.geeksforgeeks.org/nlp/rag-vs-fine-tuning-for-enhancing-llm-performance/",
    },
    {
      kind: "docs",
      label: "Model optimization",
      url: "https://developers.openai.com/api/docs/guides/model-optimization",
    },
    {
      kind: "article",
      label: "Fine Tuning Is For Form, Not Facts",
      url: "https://www.anyscale.com/blog/fine-tuning-is-for-form-not-facts",
    },
    {
      kind: "paper",
      label: "Fine-Tuning or Retrieval? Comparing Knowledge Injection in LLMs",
      url: "https://arxiv.org/abs/2312.05934",
    },
  ],
  "system-design-19": [
    {
      kind: "geeksforgeeks",
      label: "Context Management for Developers",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/context-management-for-developers/",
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
  "system-design-20": [
    {
      kind: "docs",
      label: "Pricing",
      url: "https://platform.claude.com/docs/en/about-claude/pricing",
    },
    {
      kind: "article",
      label: "Building A Generative AI Platform",
      url: "https://huyenchip.com/2024/07/25/genai-platform.html",
    },
    {
      kind: "article",
      label: "Patterns for Building LLM-based Systems & Products",
      url: "https://eugeneyan.com/writing/llm-patterns",
    },
    {
      kind: "paper",
      label:
        "FrugalGPT: How to Use Large Language Models While Reducing Cost and Improving Performance",
      url: "https://arxiv.org/abs/2305.05176",
    },
  ],
};

export default reading;
