import type { ReadingList } from "./index";

/** Further reading for area: security. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "security-01": [
    {
      kind: "geeksforgeeks",
      label: "Securing LLM Systems Against Prompt Injection",
      url: "https://www.geeksforgeeks.org/nlp/securing-llm-systems-against-prompt-injection/",
    },
    {
      kind: "docs",
      label: "LLM01:2025 Prompt Injection",
      url: "https://genai.owasp.org/llmrisk/llm01-prompt-injection/",
    },
    {
      kind: "article",
      label: "Prompt injection attacks against GPT-3",
      url: "https://simonwillison.net/2022/Sep/12/prompt-injection/",
    },
  ],
  "security-02": [
    {
      kind: "docs",
      label: "Defend against indirect prompt injection attacks",
      url: "https://learn.microsoft.com/en-us/security/zero-trust/sfi/defend-indirect-prompt-injection",
    },
    {
      kind: "article",
      label: "The Dual LLM pattern for building AI assistants that can resist prompt injection",
      url: "https://simonwillison.net/2023/Apr/25/dual-llm-pattern/",
    },
    {
      kind: "paper",
      label:
        "Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection",
      url: "https://arxiv.org/abs/2302.12173",
    },
  ],
  "security-03": [
    {
      kind: "geeksforgeeks",
      label: "AI jailbreaking",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/ai-jailbreak/",
    },
    {
      kind: "docs",
      label: "Mitigate jailbreaks and prompt injections",
      url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks",
    },
    {
      kind: "article",
      label: "Adversarial Attacks on LLMs",
      url: "https://lilianweng.github.io/posts/2023-10-25-adv-attack-llm/",
    },
    {
      kind: "paper",
      label: "Jailbroken: How Does LLM Safety Training Fail?",
      url: "https://arxiv.org/abs/2307.02483",
    },
  ],
  "security-04": [
    {
      kind: "docs",
      label: "OWASP Top 10 for Large Language Model Applications",
      url: "https://owasp.org/projects/top-10-for-large-language-model-applications",
    },
    {
      kind: "docs",
      label: "OWASP LLM Top 10",
      url: "https://www.promptfoo.dev/docs/red-team/owasp-llm-top-10/",
    },
    {
      kind: "article",
      label: "OWASP LLM Top 10: A Practitioner's Guide to LLM Security Risks",
      url: "https://www.wiz.io/academy/ai-security/owasp-llm-top-10",
    },
  ],
  "security-05": [
    {
      kind: "geeksforgeeks",
      label: "Introduction to AI Guardrails",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-are-ai-guardrails/",
    },
    {
      kind: "docs",
      label: "Input Rails",
      url: "https://docs.nvidia.com/nemo/guardrails/configure-guardrails/colang/colang-2/getting-started/input-rails",
    },
    {
      kind: "article",
      label: "How to implement LLM guardrails",
      url: "https://developers.openai.com/cookbook/examples/how_to_use_guardrails",
    },
  ],
  "security-06": [
    {
      kind: "geeksforgeeks",
      label: "Introduction to Python Pydantic Library",
      url: "https://www.geeksforgeeks.org/python/introduction-to-python-pydantic-library/",
    },
    {
      kind: "docs",
      label: "OWASP LLM05: 2025 Improper Output Handling",
      url: "https://genai.owasp.org/llmrisk/llm052025-improper-output-handling/",
    },
    {
      kind: "docs",
      label: "Validators",
      url: "https://pydantic.dev/docs/validation/latest/concepts/validators/",
    },
    {
      kind: "article",
      label: "GitHub Copilot Chat: From Prompt Injection to Data Exfiltration",
      url: "https://simonwillison.net/2024/Jun/16/github-copilot-chat-prompt-injection/",
    },
  ],
  "security-07": [
    {
      kind: "geeksforgeeks",
      label: "The Security Filter: PII, Keys, and Corporate IP in AI Prompts",
      url: "https://www.geeksforgeeks.org/software-engineering/the-security-filter-pii-keys-and-corporate-ip-in-ai-prompts/",
    },
    {
      kind: "docs",
      label: "Detecting PII entities",
      url: "https://docs.aws.amazon.com/comprehend/latest/dg/how-pii.html",
    },
    {
      kind: "docs",
      label: "Masking",
      url: "https://langfuse.com/docs/observability/features/masking",
    },
    {
      kind: "article",
      label: "PII masking patterns for LLM applications",
      url: "https://langfuse.com/resources/engineering/pii-masking-llm-applications",
    },
  ],
  "security-08": [
    {
      kind: "docs",
      label: "OWASP LLM02: 2025 Sensitive Information Disclosure",
      url: "https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/",
    },
    {
      kind: "docs",
      label: "OWASP LLM07: 2025 System Prompt Leakage",
      url: "https://genai.owasp.org/llmrisk/llm072025-system-prompt-leakage/",
    },
    {
      kind: "paper",
      label: "Extracting Training Data from Large Language Models",
      url: "https://arxiv.org/abs/2012.07805",
    },
  ],
  "security-09": [
    {
      kind: "geeksforgeeks",
      label: "Principle of Least Privilege",
      url: "https://www.geeksforgeeks.org/ethical-hacking/principles-least-privilege/",
    },
    {
      kind: "docs",
      label: "LLM06:2025 Excessive Agency",
      url: "https://genai.owasp.org/llmrisk/llm062025-excessive-agency/",
    },
    {
      kind: "article",
      label: "Design Patterns for Securing LLM Agents against Prompt Injections",
      url: "https://simonwillison.net/2025/Jun/13/prompt-injection-design-patterns/",
    },
  ],
  "security-10": [
    {
      kind: "geeksforgeeks",
      label: "Sandbox Security Model",
      url: "https://www.geeksforgeeks.org/java/sandbox-security-model/",
    },
    { kind: "docs", label: "What is gVisor?", url: "https://gvisor.dev/docs/" },
    {
      kind: "docs",
      label: "Docker Engine security",
      url: "https://docs.docker.com/engine/security/",
    },
    {
      kind: "article",
      label: "Making Claude Code safer with sandboxing",
      url: "https://www.anthropic.com/research/claude-code-sandboxing",
    },
  ],
  "security-11": [
    {
      kind: "geeksforgeeks",
      label: "AWS Secrets Manager",
      url: "https://www.geeksforgeeks.org/devops/aws-secrets-manager/",
    },
    {
      kind: "docs",
      label: "Secrets Management",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html",
    },
    {
      kind: "docs",
      label: "Secret scanning",
      url: "https://docs.github.com/en/code-security/concepts/secret-security/secret-scanning",
    },
    {
      kind: "article",
      label: "How to centrally manage secrets with AWS Secrets Manager",
      url: "https://aws.amazon.com/blogs/security/how-to-centrally-manage-secrets-with-aws-secrets-manager/",
    },
  ],
  "security-12": [
    {
      kind: "geeksforgeeks",
      label: "API Key Security",
      url: "https://www.geeksforgeeks.org/ethical-hacking/api-keys-and-their-security/",
    },
    {
      kind: "docs",
      label: "Rotate AWS Secrets Manager secrets",
      url: "https://docs.aws.amazon.com/secretsmanager/latest/userguide/rotating-secrets.html",
    },
    {
      kind: "article",
      label: "Secret rotation strategies to protect your applications",
      url: "https://developer.hashicorp.com/well-architected-framework/secure-systems/secrets/rotate-secrets",
    },
  ],
  "security-13": [
    {
      kind: "docs",
      label: "Authorization",
      url: "https://modelcontextprotocol.io/specification/2025-06-18/basic/authorization",
    },
    {
      kind: "docs",
      label: "RFC 8693 - OAuth 2.0 Token Exchange",
      url: "https://datatracker.ietf.org/doc/html/rfc8693",
    },
    {
      kind: "article",
      label: "Enforce least-privilege authorization in multi-agent AI chains using Cedar",
      url: "https://aws.amazon.com/blogs/security/enforce-least-privilege-authorization-in-multi-agent-ai-chains-using-cedar/",
    },
  ],
  "security-14": [
    {
      kind: "geeksforgeeks",
      label: "Human-in-the-Loop (HITL)",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/human-in-the-loop-hitl-decision-making/",
    },
    {
      kind: "docs",
      label: "Human-in-the-loop",
      url: "https://docs.langchain.com/oss/python/langchain/human-in-the-loop",
    },
    {
      kind: "article",
      label: "Building effective AI agents",
      url: "https://www.anthropic.com/research/building-effective-agents",
    },
  ],
  "security-15": [
    {
      kind: "docs",
      label: "Moderation",
      url: "https://developers.openai.com/api/docs/guides/moderation",
    },
    {
      kind: "article",
      label: "Using GPT-4 for content moderation",
      url: "https://openai.com/index/using-gpt-4-for-content-moderation/",
    },
    {
      kind: "paper",
      label: "Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations",
      url: "https://arxiv.org/abs/2312.06674",
    },
  ],
  "security-16": [
    {
      kind: "geeksforgeeks",
      label: "What is data poisoning?",
      url: "https://www.geeksforgeeks.org/machine-learning/what-is-data-poisoning/",
    },
    {
      kind: "docs",
      label: "OWASP LLM04: 2025 Data and Model Poisoning",
      url: "https://genai.owasp.org/llmrisk/llm042025-data-and-model-poisoning/",
    },
    {
      kind: "article",
      label: "Deceptive LLMs that persist through safety training",
      url: "https://www.anthropic.com/research/sleeper-agents-training-deceptive-llms-that-persist-through-safety-training",
    },
    {
      kind: "paper",
      label:
        "PoisonedRAG: Knowledge Corruption Attacks to Retrieval-Augmented Generation of Large Language Models",
      url: "https://arxiv.org/abs/2402.07867",
    },
  ],
  "security-17": [
    {
      kind: "docs",
      label: "OWASP LLM08: 2025 Vector and Embedding Weaknesses",
      url: "https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/",
    },
    {
      kind: "docs",
      label: "Security Filter Pattern - Foundry IQ (Azure AI Search)",
      url: "https://learn.microsoft.com/en-us/azure/search/search-security-trimming-for-azure-search",
    },
    {
      kind: "article",
      label: "RAG with Access Control",
      url: "https://www.pinecone.io/learn/rag-access-control/",
    },
    {
      kind: "article",
      label: "The Right Approach to Authorization in RAG",
      url: "https://www.osohq.com/post/right-approach-to-authorization-in-rag",
    },
  ],
  "security-18": [
    {
      kind: "docs",
      label: "Security Best Practices",
      url: "https://modelcontextprotocol.io/docs/2025-11-25/tutorials/security/security_best_practices",
    },
    {
      kind: "article",
      label: "MCP Security Notification: Tool Poisoning Attacks",
      url: "https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks",
    },
    {
      kind: "article",
      label: "Model Context Protocol has prompt injection security problems",
      url: "https://simonwillison.net/2025/Apr/9/mcp-prompt-injection/",
    },
  ],
  "security-19": [
    {
      kind: "geeksforgeeks",
      label: "Audit Trail",
      url: "https://www.geeksforgeeks.org/dbms/audit-trail/",
    },
    {
      kind: "docs",
      label: "Logging",
      url: "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html",
    },
    {
      kind: "docs",
      label: "Auditing",
      url: "https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/",
    },
    {
      kind: "article",
      label: "Why AI agent audit logs are different from application logs",
      url: "https://workos.com/blog/agent-audit-logs",
    },
  ],
  "security-20": [
    {
      kind: "geeksforgeeks",
      label: "What is Red Teaming for Generative AI?",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/what-is-red-teaming-for-generative-ai/",
    },
    {
      kind: "docs",
      label: "LLM red teaming guide (open source)",
      url: "https://www.promptfoo.dev/docs/red-team/",
    },
    {
      kind: "article",
      label: "Challenges in red teaming AI systems",
      url: "https://www.anthropic.com/news/challenges-in-red-teaming-ai-systems",
    },
    {
      kind: "paper",
      label: "Red Teaming Language Models with Language Models",
      url: "https://arxiv.org/abs/2202.03286",
    },
  ],
};

export default reading;
