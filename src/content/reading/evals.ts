import type { ReadingList } from "./index";

/** Further reading for area: evals. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "evals-01": [
    {
      kind: "docs",
      label: "Working with evals",
      url: "https://developers.openai.com/api/docs/guides/evals",
    },
    {
      kind: "article",
      label: "Your AI Product Needs Evals",
      url: "https://hamel.dev/blog/posts/evals/",
    },
    {
      kind: "article",
      label: "Golden dataset evaluation: build and maintain LLM test sets",
      url: "https://langfuse.com/resources/engineering/golden-dataset-evaluation",
    },
  ],
  "evals-02": [
    {
      kind: "geeksforgeeks",
      label: "ML Diagnostics",
      url: "https://www.geeksforgeeks.org/machine-learning/ml-diagnostics/",
    },
    {
      kind: "docs",
      label: "Evaluation concepts",
      url: "https://docs.langchain.com/langsmith/evaluation-concepts",
    },
    {
      kind: "article",
      label: "Evals: Doing Error Analysis Before Writing Tests",
      url: "https://hamel.dev/notes/llm/officehours/erroranalysis.html",
    },
    {
      kind: "article",
      label: "Task-Specific LLM Evals that Do & Don't Work",
      url: "https://eugeneyan.com/writing/evals",
    },
  ],
  "evals-03": [
    {
      kind: "geeksforgeeks",
      label: "LLM as a judge",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/llm-as-a-judge/",
    },
    {
      kind: "docs",
      label: "LLM-as-a-Judge",
      url: "https://langfuse.com/docs/evaluation/evaluation-methods/llm-as-a-judge",
    },
    {
      kind: "article",
      label: "Using LLM-as-a-Judge For Evaluation: A Complete Guide",
      url: "https://hamel.dev/blog/posts/llm-judge/",
    },
    {
      kind: "paper",
      label: "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena",
      url: "https://arxiv.org/abs/2306.05685",
    },
  ],
  "evals-04": [
    {
      kind: "docs",
      label: "How to run a pairwise evaluation",
      url: "https://docs.langchain.com/langsmith/evaluate-pairwise",
    },
    {
      kind: "article",
      label: "Evaluating the Effectiveness of LLM-Evaluators (aka LLM-as-Judge)",
      url: "https://eugeneyan.com/writing/llm-evaluators",
    },
    {
      kind: "paper",
      label: "Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference",
      url: "https://arxiv.org/abs/2403.04132",
    },
  ],
  "evals-05": [
    {
      kind: "docs",
      label: "Define success criteria and build evaluations",
      url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests",
    },
    {
      kind: "docs",
      label: "Rubric-Based Evaluation",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/rubrics_based/",
    },
    {
      kind: "article",
      label: "Using LLM-as-a-judge for an automated and versatile evaluation",
      url: "https://huggingface.co/learn/cookbook/llm_judge",
    },
    {
      kind: "paper",
      label: "Prometheus: Inducing Fine-grained Evaluation Capability in Language Models",
      url: "https://arxiv.org/abs/2310.08491",
    },
  ],
  "evals-06": [
    {
      kind: "geeksforgeeks",
      label: "RAGAS",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/ragas/",
    },
    {
      kind: "docs",
      label: "Faithfulness",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/",
    },
    {
      kind: "article",
      label: "RAG Evaluation: Don't let customers tell you first",
      url: "https://www.pinecone.io/learn/series/vector-databases-in-production-for-busy-engineers/rag-evaluation/",
    },
    {
      kind: "paper",
      label: "Ragas: Automated Evaluation of Retrieval Augmented Generation",
      url: "https://arxiv.org/abs/2309.15217",
    },
  ],
  "evals-07": [
    {
      kind: "geeksforgeeks",
      label: "Evaluation Metrics for Retrieval-Augmented Generation (RAG) Systems",
      url: "https://www.geeksforgeeks.org/nlp/evaluation-metrics-for-retrieval-augmented-generation-rag-systems/",
    },
    {
      kind: "docs",
      label: "Response Relevancy",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/answer_relevance/",
    },
    {
      kind: "article",
      label: "An Overview on RAG Evaluation",
      url: "https://weaviate.io/blog/rag-evaluation",
    },
    {
      kind: "paper",
      label: "ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems",
      url: "https://arxiv.org/abs/2311.09476",
    },
  ],
  "evals-08": [
    {
      kind: "geeksforgeeks",
      label: "Offline Evaluation Metrics in Information Retrieval",
      url: "https://www.geeksforgeeks.org/machine-learning/offline-evaluation-metrics-in-information-retrieval/",
    },
    {
      kind: "docs",
      label: "Context Precision",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/",
    },
    {
      kind: "article",
      label: "Evaluation Measures in Information Retrieval",
      url: "https://www.pinecone.io/learn/offline-evaluation/",
    },
  ],
  "evals-09": [
    {
      kind: "docs",
      label: "Agentic or Tool use",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/agents/",
    },
    {
      kind: "article",
      label: "Evals API Use-case - Tools Evaluation",
      url: "https://developers.openai.com/cookbook/examples/evaluation/use-cases/tools-evaluation",
    },
    {
      kind: "article",
      label: "Writing effective tools for AI agents",
      url: "https://www.anthropic.com/research/writing-tools-for-agents",
    },
    {
      kind: "paper",
      label: "Gorilla: Large Language Model Connected with Massive APIs",
      url: "https://arxiv.org/abs/2305.15334",
    },
  ],
  "evals-10": [
    {
      kind: "geeksforgeeks",
      label: "Testing an AI Agent Application",
      url: "https://www.geeksforgeeks.org/software-testing/testing-an-ai-agent-application/",
    },
    {
      kind: "docs",
      label: "How to evaluate an application's intermediate steps",
      url: "https://docs.langchain.com/langsmith/evaluate-on-intermediate-steps",
    },
    {
      kind: "article",
      label: "Demystifying evals for AI agents",
      url: "https://www.anthropic.com/research/demystifying-evals-for-ai-agents",
    },
    {
      kind: "paper",
      label: "AgentBench: Evaluating LLMs as Agents",
      url: "https://arxiv.org/abs/2308.03688",
    },
  ],
  "evals-11": [
    {
      kind: "geeksforgeeks",
      label: "Automated Regression Testing",
      url: "https://www.geeksforgeeks.org/software-testing/what-is-automated-regression-testing-importance-required-tools-and-best-practices/",
    },
    {
      kind: "docs",
      label: "CI/CD Integration for LLM Eval and Security",
      url: "https://www.promptfoo.dev/docs/integrations/ci-cd/",
    },
    {
      kind: "docs",
      label: "GitHub Actions documentation",
      url: "https://docs.github.com/en/actions",
    },
    {
      kind: "article",
      label: "Q: How are evaluations used differently in CI/CD vs. monitoring production?",
      url: "https://hamel.dev/blog/posts/evals-faq/how-are-evaluations-used-differently-in-cicd-vs-monitoring-production.html",
    },
  ],
  "evals-12": [
    {
      kind: "geeksforgeeks",
      label: "A/B Testing Framework",
      url: "https://www.geeksforgeeks.org/software-testing/a-b-testing-framework/",
    },
    {
      kind: "docs",
      label: "A/B Testing",
      url: "https://langfuse.com/docs/prompt-management/features/a-b-testing",
    },
    {
      kind: "article",
      label: "How Not To Run an A/B Test",
      url: "https://www.evanmiller.org/how-not-to-run-an-ab-test.html",
    },
  ],
  "evals-13": [
    {
      kind: "geeksforgeeks",
      label: "Human evaluation strategies",
      url: "https://www.geeksforgeeks.org/data-science/human-evaluation-strategies/",
    },
    {
      kind: "docs",
      label: "Annotation Queues",
      url: "https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues",
    },
    {
      kind: "article",
      label: "An LLM-as-Judge Won't Save The Product - Fixing Your Process Will",
      url: "https://eugeneyan.com/writing/eval-process",
    },
    {
      kind: "paper",
      label:
        "Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences",
      url: "https://arxiv.org/abs/2404.12272",
    },
  ],
  "evals-14": [
    {
      kind: "geeksforgeeks",
      label: "Synthetic Data Generation",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/synthetic-data-generation/",
    },
    {
      kind: "docs",
      label: "Testset Generation for RAG",
      url: "https://docs.ragas.io/en/stable/getstarted/rag_testset_generation/",
    },
    {
      kind: "article",
      label: "Using LLMs for Synthetic Data Generation: The Definitive Guide",
      url: "https://www.confident-ai.com/blog/the-definitive-guide-to-synthetic-data-generation-using-llms",
    },
    {
      kind: "paper",
      label: "Self-Instruct: Aligning Language Models with Self-Generated Instructions",
      url: "https://arxiv.org/abs/2212.10560",
    },
  ],
  "evals-15": [
    {
      kind: "geeksforgeeks",
      label: "Tracing and Profiling Techniques for Distributed Systems",
      url: "https://www.geeksforgeeks.org/system-design/tracing-and-profiling-techniques-for-distributed-systems/",
    },
    {
      kind: "docs",
      label: "LLM Observability & Application Tracing (Open Source)",
      url: "https://langfuse.com/docs/observability/overview",
    },
    {
      kind: "docs",
      label: "Traces",
      url: "https://opentelemetry.io/docs/concepts/signals/traces/",
    },
    {
      kind: "article",
      label: "Domain-Oriented Observability",
      url: "https://martinfowler.com/articles/domain-oriented-observability.html",
    },
  ],
  "evals-16": [
    {
      kind: "docs",
      label: "Open Source AI Engineering Platform",
      url: "https://langfuse.com/docs",
    },
    {
      kind: "docs",
      label: "Open Source Prompt Management",
      url: "https://langfuse.com/docs/prompt-management/overview",
    },
    {
      kind: "article",
      label: "Langfuse and Hugging Face: 5 Ways to use them Together",
      url: "https://huggingface.co/blog/MJannik/hugging-face-and-langfuse",
    },
  ],
  "evals-17": [
    {
      kind: "docs",
      label: "Gen AI",
      url: "https://opentelemetry.io/docs/specs/semconv/registry/attributes/gen-ai/",
    },
    {
      kind: "docs",
      label: "OpenTelemetry (OTEL) for LLM Observability",
      url: "https://langfuse.com/integrations/native/opentelemetry",
    },
    {
      kind: "article",
      label: "An Introduction to Observability for LLM-based applications using OpenTelemetry",
      url: "https://opentelemetry.io/blog/2024/llm-observability/",
    },
  ],
  "evals-18": [
    {
      kind: "geeksforgeeks",
      label: "Long-Tail Latency Problem in Microservices",
      url: "https://www.geeksforgeeks.org/system-design/long-tail-latency-problem-in-microservices/",
    },
    {
      kind: "docs",
      label: "Service Level Objectives",
      url: "https://sre.google/sre-book/service-level-objectives/",
    },
    {
      kind: "docs",
      label: "Histograms and summaries",
      url: "https://prometheus.io/docs/practices/histograms/",
    },
    {
      kind: "article",
      label: "The Tail at Scale",
      url: "https://research.google/pubs/the-tail-at-scale/",
    },
  ],
  "evals-19": [
    {
      kind: "docs",
      label: "Token & Cost Tracking",
      url: "https://langfuse.com/docs/observability/features/token-and-cost-tracking",
    },
    {
      kind: "docs",
      label: "Token counting",
      url: "https://platform.claude.com/docs/en/build-with-claude/token-counting",
    },
    {
      kind: "article",
      label: "Building LLM applications for production",
      url: "https://huyenchip.com/2023/04/11/llm-engineering.html",
    },
  ],
  "evals-20": [
    {
      kind: "geeksforgeeks",
      label: "Human-in-the-Loop (HITL)",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/human-in-the-loop-hitl-decision-making/",
    },
    {
      kind: "docs",
      label: "User Feedback",
      url: "https://langfuse.com/docs/observability/features/user-feedback",
    },
    {
      kind: "article",
      label: "Patterns for Building LLM-based Systems & Products",
      url: "https://eugeneyan.com/writing/llm-patterns",
    },
  ],
};

export default reading;
