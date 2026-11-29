import type { ReadingList } from "./index";

/** Further reading for area: agents. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "agents-01": [
    {
      kind: "geeksforgeeks",
      label: "Function calling in LLMs",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/function-calling-in-llms/",
    },
    {
      kind: "docs",
      label: "Tool use with Claude",
      url: "https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview",
    },
    {
      kind: "article",
      label: "Writing effective tools for AI agents",
      url: "https://www.anthropic.com/research/writing-tools-for-agents",
    },
    {
      kind: "paper",
      label: "Toolformer: Language Models Can Teach Themselves to Use Tools",
      url: "https://arxiv.org/abs/2302.04761",
    },
  ],
  "agents-02": [
    {
      kind: "geeksforgeeks",
      label: "The AI Agent Loop: How Agents Reason, Act, and Observe",
      url: "https://www.geeksforgeeks.org/blogs/the-ai-agent-loop-how-agents-reason-act-and-observe/",
    },
    { kind: "docs", label: "Agents", url: "https://developers.openai.com/api/docs/guides/agents" },
    {
      kind: "article",
      label: "Building effective AI agents",
      url: "https://www.anthropic.com/research/building-effective-agents",
    },
    {
      kind: "article",
      label: "Agents are models using tools in a loop",
      url: "https://simonwillison.net/2025/May/22/tools-in-a-loop/",
    },
  ],
  "agents-03": [
    {
      kind: "geeksforgeeks",
      label: "ReAct Language Model",
      url: "https://www.geeksforgeeks.org/deep-learning/react-language-model/",
    },
    {
      kind: "article",
      label: "ReAct Prompting",
      url: "https://www.promptingguide.ai/techniques/react",
    },
    {
      kind: "paper",
      label: "ReAct: Synergizing Reasoning and Acting in Language Models",
      url: "https://arxiv.org/abs/2210.03629",
    },
  ],
  "agents-04": [
    {
      kind: "geeksforgeeks",
      label: "Hierarchical Planning in AI",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/hierarchical-planning-in-ai/",
    },
    {
      kind: "article",
      label: "Plan-and-Execute Agents",
      url: "https://www.langchain.com/blog/plan-and-execute-agents",
    },
    {
      kind: "article",
      label: "LLM Powered Autonomous Agents",
      url: "https://lilianweng.github.io/posts/2023-06-23-agent/",
    },
    {
      kind: "paper",
      label:
        "Plan-and-Solve Prompting: Improving Zero-Shot Chain-of-Thought Reasoning by Large Language Models",
      url: "https://arxiv.org/abs/2305.04091",
    },
  ],
  "agents-05": [
    {
      kind: "article",
      label: "Reflection Agents",
      url: "https://www.langchain.com/blog/reflection-agents",
    },
    {
      kind: "article",
      label: "Building effective AI agents",
      url: "https://www.anthropic.com/research/building-effective-agents",
    },
    {
      kind: "paper",
      label: "Reflexion: Language Agents with Verbal Reinforcement Learning",
      url: "https://arxiv.org/abs/2303.11366",
    },
    {
      kind: "paper",
      label: "Self-Refine: Iterative Refinement with Self-Feedback",
      url: "https://arxiv.org/abs/2303.17651",
    },
  ],
  "agents-06": [
    {
      kind: "geeksforgeeks",
      label: "AI Agent Memory",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/ai-agent-memory/",
    },
    {
      kind: "docs",
      label: "Short-term memory",
      url: "https://docs.langchain.com/oss/python/langchain/short-term-memory",
    },
    {
      kind: "docs",
      label: "Conversation state",
      url: "https://developers.openai.com/api/docs/guides/conversation-state",
    },
    {
      kind: "article",
      label: "Effective context engineering for AI agents",
      url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    },
  ],
  "agents-07": [
    {
      kind: "geeksforgeeks",
      label: "RAG vs Agent Memory: What Changes When Agents Need to Remember?",
      url: "https://www.geeksforgeeks.org/blogs/rag-vs-agent-memory-what-changes-when-agents-need-to-remember/",
    },
    {
      kind: "docs",
      label: "Long-term memory",
      url: "https://docs.langchain.com/oss/python/langchain/long-term-memory",
    },
    {
      kind: "article",
      label: "Launching Long-Term Memory Support in LangGraph",
      url: "https://www.langchain.com/blog/launching-long-term-memory-support-in-langgraph",
    },
    {
      kind: "paper",
      label: "MemGPT: Towards LLMs as Operating Systems",
      url: "https://arxiv.org/abs/2310.08560",
    },
  ],
  "agents-08": [
    {
      kind: "geeksforgeeks",
      label: "Model Context Protocol (MCP)",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/model-context-protocol-mcp/",
    },
    {
      kind: "docs",
      label: "Understanding MCP servers",
      url: "https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts",
    },
    {
      kind: "docs",
      label: "Build an MCP server",
      url: "https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server",
    },
    {
      kind: "article",
      label: "Introducing the Model Context Protocol",
      url: "https://www.anthropic.com/news/model-context-protocol",
    },
  ],
  "agents-09": [
    {
      kind: "geeksforgeeks",
      label: "Model Context Protocol for Developers",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/model-context-protocol-for-developers/",
    },
    {
      kind: "docs",
      label: "Understanding MCP clients",
      url: "https://modelcontextprotocol.io/docs/2026-07-28/learn/client-concepts",
    },
    {
      kind: "docs",
      label: "Build an MCP client",
      url: "https://modelcontextprotocol.io/docs/2026-07-28/develop/build-client",
    },
    {
      kind: "article",
      label: "Code execution with MCP for efficient agents",
      url: "https://www.anthropic.com/research/code-execution-with-mcp",
    },
  ],
  "agents-10": [
    {
      kind: "geeksforgeeks",
      label: "Creating Your Own Claude Skill",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/creating-your-own-claude-skill-1/",
    },
    {
      kind: "docs",
      label: "Agent Skills",
      url: "https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview",
    },
    { kind: "docs", label: "Agent Skills Overview", url: "https://agentskills.io/home" },
    {
      kind: "article",
      label: "Equipping agents with Agent Skills",
      url: "https://www.anthropic.com/research/equipping-agents-for-the-real-world-with-agent-skills",
    },
  ],
  "agents-11": [
    {
      kind: "docs",
      label: "Handoffs",
      url: "https://openai.github.io/openai-agents-python/handoffs/",
    },
    {
      kind: "docs",
      label: "Multi-agent",
      url: "https://docs.langchain.com/oss/python/langchain/multi-agent",
    },
    {
      kind: "article",
      label: "Orchestrating Agents: Routines and Handoffs",
      url: "https://developers.openai.com/cookbook/examples/orchestrating_agents",
    },
  ],
  "agents-12": [
    {
      kind: "geeksforgeeks",
      label: "Agent Patterns",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/agent-patterns-1/",
    },
    {
      kind: "docs",
      label: "Workflows and agents",
      url: "https://docs.langchain.com/oss/python/langgraph/workflows-agents",
    },
    {
      kind: "article",
      label: "How we built our multi-agent research system",
      url: "https://www.anthropic.com/research/multi-agent-research-system",
    },
    {
      kind: "article",
      label: "Building effective AI agents",
      url: "https://www.anthropic.com/research/building-effective-agents",
    },
  ],
  "agents-13": [
    {
      kind: "geeksforgeeks",
      label: "What is LangGraph",
      url: "https://www.geeksforgeeks.org/machine-learning/what-is-langgraph/",
    },
    {
      kind: "docs",
      label: "LangGraph overview",
      url: "https://docs.langchain.com/oss/python/langgraph/overview",
    },
    {
      kind: "docs",
      label: "Graph API overview",
      url: "https://docs.langchain.com/oss/python/langgraph/graph-api",
    },
    { kind: "article", label: "LangGraph", url: "https://www.langchain.com/blog/langgraph" },
  ],
  "agents-14": [
    {
      kind: "docs",
      label: "OpenAI Agents SDK",
      url: "https://openai.github.io/openai-agents-python/",
    },
    {
      kind: "docs",
      label: "Guardrails",
      url: "https://openai.github.io/openai-agents-python/guardrails/",
    },
    {
      kind: "article",
      label: "New tools for building agents",
      url: "https://openai.com/index/new-tools-for-building-agents/",
    },
    {
      kind: "article",
      label: "A Practical Guide to Building AI Agents",
      url: "https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/",
    },
  ],
  "agents-15": [
    {
      kind: "docs",
      label: "Persistence",
      url: "https://docs.langchain.com/oss/python/langgraph/persistence",
    },
    {
      kind: "docs",
      label: "Use time-travel",
      url: "https://docs.langchain.com/oss/python/langgraph/use-time-travel",
    },
    {
      kind: "article",
      label: "Effective harnesses for long-running agents",
      url: "https://www.anthropic.com/research/effective-harnesses-for-long-running-agents",
    },
  ],
  "agents-16": [
    {
      kind: "geeksforgeeks",
      label: "Human-in-the-Loop (HITL)",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/human-in-the-loop-hitl-decision-making/",
    },
    {
      kind: "docs",
      label: "Interrupts",
      url: "https://docs.langchain.com/oss/python/langgraph/interrupts",
    },
    {
      kind: "docs",
      label: "Human-in-the-loop",
      url: "https://docs.langchain.com/oss/python/langchain/human-in-the-loop",
    },
    {
      kind: "article",
      label: "Making it easier to build human-in-the-loop agents with interrupt",
      url: "https://www.langchain.com/blog/making-it-easier-to-build-human-in-the-loop-agents-with-interrupt",
    },
  ],
  "agents-17": [
    {
      kind: "geeksforgeeks",
      label: "What Is Context Engineering for AI Agents?",
      url: "https://www.geeksforgeeks.org/blogs/what-is-context-engineering-for-ai-agents/",
    },
    {
      kind: "docs",
      label: "Context engineering in agents",
      url: "https://docs.langchain.com/oss/python/langchain/context-engineering",
    },
    {
      kind: "article",
      label: "Effective context engineering for AI agents",
      url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    },
    {
      kind: "article",
      label: "Context Engineering",
      url: "https://www.langchain.com/blog/context-engineering-for-agents",
    },
  ],
  "agents-18": [
    {
      kind: "geeksforgeeks",
      label: "Context Management for Developers",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/context-management-for-developers/",
    },
    {
      kind: "docs",
      label: "Compaction overview",
      url: "https://platform.claude.com/docs/en/build-with-claude/compaction",
    },
    {
      kind: "docs",
      label: "Compaction",
      url: "https://developers.openai.com/api/docs/guides/compaction",
    },
    {
      kind: "article",
      label: "Effective context engineering for AI agents",
      url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    },
  ],
  "agents-19": [
    {
      kind: "docs",
      label: "GRAPH_RECURSION_LIMIT",
      url: "https://docs.langchain.com/oss/python/langgraph/errors/GRAPH_RECURSION_LIMIT",
    },
    {
      kind: "docs",
      label: "Running agents",
      url: "https://openai.github.io/openai-agents-python/running_agents/",
    },
    {
      kind: "article",
      label: "Building effective AI agents",
      url: "https://www.anthropic.com/research/building-effective-agents",
    },
  ],
  "agents-20": [
    {
      kind: "geeksforgeeks",
      label: "Agent2Agent (A2A)",
      url: "https://www.geeksforgeeks.org/artificial-intelligence/agent2agent-a2a/",
    },
    { kind: "docs", label: "A2A Protocol", url: "https://a2a-protocol.org/" },
    {
      kind: "article",
      label: "Announcing the Agent2Agent Protocol (A2A)",
      url: "https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/",
    },
  ],
};

export default reading;
