import type { AreaId } from "@/content/schema";

/**
 * Interview practice: open questions an AI engineer interview really asks, with a short
 * model answer. The learner writes their own answer first, then compares.
 * English only for now; German pages show the English text with a note.
 *
 * `answer` is the short answer an interviewer wants to hear in the first 30 seconds.
 * `listenFor` lists what separates a strong answer from an average one.
 * `concepts` are the concepts the question tests; the first one is the main one.
 * `deeper` is optional further reading (links also used in the concept reading lists).
 */
export interface InterviewQuestion {
  id: string;
  area: AreaId;
  concepts: string[];
  question: string;
  answer: string;
  listenFor: string[];
  deeper?: { label: string; url: string };
}

export const interviewQuestions: InterviewQuestion[] = [
  // ── LLM ──────────────────────────────────────────────
  {
    id: "llm-context-vs-cost",
    area: "llm",
    concepts: ["llm-04", "llm-13", "system-design-19"],
    question: "The model has a 200k-token context window. Why not just put all our documents into every prompt?",
    answer:
      "Because every token costs money and time on every request, and quality drops: models use information in the middle of a long context less reliably than at the start or end. Put in only what the question needs, usually through retrieval, and keep the stable part at the front so it can be cached.",
    listenFor: [
      "Mentions cost and latency per request, not just the limit",
      "Knows that long contexts lose detail in the middle",
      "Suggests retrieval or prompt caching as the fix",
    ],
  },
  {
    id: "llm-structured-output",
    area: "llm",
    concepts: ["llm-11", "security-06", "backend-19"],
    question: "Your code parses the model's JSON and crashes once a day in production. How do you fix it?",
    answer:
      "Use the provider's structured output mode with a JSON schema instead of asking for JSON in the prompt, then still validate with Pydantic. On a validation error, retry once with the error message, and log the bad output so you can see whether the schema or the prompt is the problem.",
    listenFor: [
      "Uses a schema-constrained mode, not just a better prompt",
      "Still validates, because the content can be wrong even when the shape is right",
      "Has a bounded retry and logs the failures",
    ],
  },
  {
    id: "llm-temperature",
    area: "llm",
    concepts: ["llm-06", "evals-01"],
    question: "Which temperature do you use for a data extraction task, and for brainstorming? Why?",
    answer:
      "Low, close to 0, for extraction: you want the most likely answer every time. Higher, around 0.7 to 1, for brainstorming, where variety is the point. Even at 0 the output is not fully deterministic, so tests check the meaning or the fields, not the exact text.",
    listenFor: [
      "Explains temperature as randomness in picking the next token",
      "Matches the setting to the task",
      "Knows temperature 0 is still not perfectly repeatable",
    ],
  },
  {
    id: "llm-hallucination",
    area: "llm",
    concepts: ["llm-14", "rag-16", "evals-06"],
    question: "A user reports that the assistant invented a policy that does not exist. What do you do?",
    answer:
      "First reproduce it and look at the trace: was the right document retrieved? If not, it is a retrieval problem. If it was, the model ignored it, so require answers to cite the source and allow \"I don't know\". Then add the case to the eval set and measure faithfulness so it cannot come back silently.",
    listenFor: [
      "Starts from the trace, not from changing the prompt",
      "Separates retrieval failure from generation failure",
      "Adds the case to an eval set",
    ],
  },
  {
    id: "llm-fine-tune-or-prompt",
    area: "llm",
    concepts: ["llm-16", "system-design-18", "llm-08"],
    question: "When would you fine-tune a model instead of improving the prompt or adding RAG?",
    answer:
      "When the problem is behaviour, not knowledge: a fixed output style, a narrow classification task, or a smaller cheaper model that must match a big one. If the model lacks facts, use RAG, because facts change. Always try prompting and few-shot examples first, and prove the fine-tune wins on an eval set.",
    listenFor: [
      "Knowledge goes to RAG, behaviour and format to fine-tuning",
      "Tries the cheap options first",
      "Measures the fine-tune against a baseline",
    ],
  },
  // ── RAG ──────────────────────────────────────────────
  {
    id: "rag-retrieval-or-generation",
    area: "rag",
    concepts: ["rag-19", "evals-08", "evals-06"],
    question: "Your RAG app gives a wrong answer. How do you tell whether retrieval or generation broke?",
    answer:
      "Look at what was retrieved first. If the chunk with the answer is not there, retrieval failed: measure it with recall@k on a labelled set. If the chunk is there and the answer is still wrong, generation failed: check faithfulness to the context.",
    listenFor: [
      "Checks the retrieved chunks before touching the prompt",
      "Names a retrieval metric such as recall@k",
      "Names a generation metric such as faithfulness",
    ],
    deeper: {
      label: "Ragas: Context Recall",
      url: "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/",
    },
  },
  {
    id: "rag-chunking",
    area: "rag",
    concepts: ["rag-03", "rag-14", "rag-13"],
    question: "How do you choose a chunk size?",
    answer:
      "There is no universal number: start around a few hundred tokens split on headings or paragraphs, then measure recall on real questions and adjust. Small chunks match precisely but lose context; large ones keep context but dilute the match. Parent-child chunking or contextual retrieval gives you both.",
    listenFor: [
      "Splits on document structure, not a fixed character count",
      "Decides by measuring, not by a rule of thumb",
      "Knows a technique for the precision versus context trade-off",
    ],
  },
  {
    id: "rag-hybrid",
    area: "rag",
    concepts: ["rag-09", "rag-08", "rag-01"],
    question: "Users search for error codes like \"E-4012\" and the RAG app never finds them. Why, and what do you change?",
    answer:
      "Embeddings capture meaning, so rare exact strings like codes and product names match poorly. Add keyword search with BM25 and combine both result lists, for example with reciprocal rank fusion. That is hybrid search.",
    listenFor: [
      "Explains why embeddings miss exact identifiers",
      "Proposes BM25 or full-text search alongside vectors",
      "Knows a way to merge the two rankings",
    ],
  },
  {
    id: "rag-reranking",
    area: "rag",
    concepts: ["rag-10", "rag-20", "system-design-07"],
    question: "What does a reranker add, and what does it cost?",
    answer:
      "The first search is fast but rough. A reranker, usually a cross-encoder, reads the question and each candidate together and re-orders the top 20 to 100 results, which puts the best chunks first. It costs extra latency and money per request, so you rerank a short list, not the whole index.",
    listenFor: [
      "Two stages: cheap recall, then precise ordering",
      "Names the latency cost",
      "Measures the gain with a ranking metric such as MRR or nDCG",
    ],
  },
  {
    id: "rag-access-control",
    area: "rag",
    concepts: ["security-17", "rag-07", "system-design-17"],
    question: "Several companies use the same RAG app. How do you stop one company's documents from appearing in another's answers?",
    answer:
      "Store a tenant ID and permissions as metadata on every chunk and filter on them inside the search query, before ranking. Never rely on the prompt to hide data. Add a test that searches as tenant A and fails if anything from tenant B comes back.",
    listenFor: [
      "Filters at retrieval time, not in the prompt",
      "Uses metadata filters or separate indexes per tenant",
      "Tests the isolation automatically",
    ],
  },
  // ── Agents ───────────────────────────────────────────
  {
    id: "agents-flaky",
    area: "agents",
    concepts: ["agents-02", "evals-10", "evals-15"],
    question: "Your agent works 9 times out of 10. How do you find out what goes wrong in the 10th?",
    answer:
      "Trace every step: the prompt, each tool call with its arguments and result, and the final answer. Collect the failing runs and read them to find the pattern, for example a tool error the agent cannot recover from. Then add timeouts, retries with limits and a fallback for that step, and keep the failing cases as trajectory evals.",
    listenFor: [
      "Traces every step instead of only the final output",
      "Reads failures to find a pattern",
      "Adds retries, timeouts and a fallback, then turns the cases into evals",
    ],
    deeper: { label: "Building effective AI agents", url: "https://www.anthropic.com/research/building-effective-agents" },
  },
  {
    id: "agents-workflow-or-agent",
    area: "agents",
    concepts: ["agents-02", "agents-04", "agents-12"],
    question: "When would you build a fixed workflow instead of an autonomous agent?",
    answer:
      "Whenever the steps are known in advance: a fixed chain of model calls is cheaper, faster and easier to test. Use an agent only when the next step really depends on what the last one found, as in research or debugging. Start simple and add autonomy only where it measurably helps.",
    listenFor: [
      "Prefers the simplest design that works",
      "Names cost, latency and testability as reasons",
      "Can say where autonomy is really needed",
    ],
  },
  {
    id: "agents-tool-design",
    area: "agents",
    concepts: ["agents-01", "agents-08", "evals-09"],
    question: "The agent keeps calling the wrong tool. What do you change?",
    answer:
      "Treat tool descriptions as prompts: clear names, a description of when to use and when not to use each tool, and tight argument schemas. Merge or remove overlapping tools. Then measure tool call accuracy on a small set of example requests before and after the change.",
    listenFor: [
      "Improves names, descriptions and schemas",
      "Reduces overlap between tools",
      "Measures tool selection with examples",
    ],
  },
  {
    id: "agents-risky-actions",
    area: "agents",
    concepts: ["agents-16", "security-14", "security-09"],
    question: "Your agent can send emails and issue refunds. How do you make that safe?",
    answer:
      "Give each tool the least access it needs, and put a human approval step in front of any action that cannot be undone, like sending or paying. Show the reviewer exactly what will happen, keep limits such as a maximum refund amount in code, and log every action for audit.",
    listenFor: [
      "Human approval for irreversible actions",
      "Limits enforced in code, not in the prompt",
      "Least privilege and audit logging",
    ],
  },
  {
    id: "agents-long-context",
    area: "agents",
    concepts: ["agents-17", "agents-18", "agents-07"],
    question: "A long-running agent gets worse after 50 steps. What is happening, and how do you fix it?",
    answer:
      "The context fills with old tool results, so the important parts get lost and every step gets slower and more expensive. Keep only what the next step needs: summarise or compact older steps, store large results outside the context and reference them, and save lasting facts to memory.",
    listenFor: [
      "Identifies context growth as the cause",
      "Uses compaction or summarisation",
      "Moves large results and long-term facts out of the prompt",
    ],
  },
  // ── Evals ────────────────────────────────────────────
  {
    id: "evals-first-eval",
    area: "evals",
    concepts: ["evals-02", "evals-01", "evals-13"],
    question: "There are no evals yet for our LLM feature. Where do you start?",
    answer:
      "Look at real data first: read 50 to 100 traces, write down what went wrong, and group the failures. Turn the biggest groups into test cases with expected answers, a golden dataset of a few dozen examples. Only then pick metrics and automate them.",
    listenFor: [
      "Starts with error analysis on real traces",
      "Builds a small golden dataset from real failures",
      "Chooses metrics after understanding the failures",
    ],
    deeper: { label: "Your AI Product Needs Evals", url: "https://hamel.dev/blog/posts/evals/" },
  },
  {
    id: "evals-judge-trust",
    area: "evals",
    concepts: ["evals-03", "evals-05", "evals-13"],
    question: "How do you know your LLM judge can be trusted?",
    answer:
      "Have people label a sample, then compare the judge's verdicts with theirs and report agreement. Use a clear rubric with pass or fail per criterion rather than a 1 to 10 score. Re-check agreement whenever you change the judge prompt or model.",
    listenFor: [
      "Validates the judge against human labels",
      "Prefers simple pass or fail criteria",
      "Watches for bias such as preferring longer answers",
    ],
  },
  {
    id: "evals-prompt-change",
    area: "evals",
    concepts: ["evals-11", "deployment-06", "deployment-16"],
    question: "A colleague wants to ship a prompt change that \"looks better\". What should happen first?",
    answer:
      "Run the eval suite on the old and the new prompt and compare scores, ideally in CI so a drop blocks the merge. Check a few individual cases where the score changed. Version the prompt, so you can roll back if production metrics fall.",
    listenFor: [
      "Compares old and new on the same eval set",
      "Wants the check automated in CI",
      "Versions prompts for rollback",
    ],
  },
  {
    id: "evals-agent-eval",
    area: "evals",
    concepts: ["evals-10", "evals-09", "agents-02"],
    question: "How is evaluating an agent different from evaluating a single model call?",
    answer:
      "You judge the path as well as the result: did it call the right tools with the right arguments, in a sensible order, within the step and cost budget? Agents also vary between runs, so run each case several times and report a success rate.",
    listenFor: [
      "Evaluates the trajectory, not only the final answer",
      "Checks tool calls and arguments",
      "Runs cases repeatedly and reports a rate",
    ],
  },
  {
    id: "evals-online",
    area: "evals",
    concepts: ["evals-20", "evals-15", "evals-12"],
    question: "Offline evals pass, but users are unhappy. What do you add?",
    answer:
      "Online signals from real traffic: thumbs up or down, edits and retries, conversation abandonment, all attached to traces. Sample the bad ones into an annotation queue, read them, and add new cases to the offline set. For big changes, run an A/B test.",
    listenFor: [
      "Collects feedback tied to traces",
      "Feeds production failures back into the eval set",
      "Knows offline sets drift away from real usage",
    ],
  },
  // ── System design ────────────────────────────────────
  {
    id: "sd-cut-cost",
    area: "system-design",
    concepts: ["system-design-20", "system-design-01", "llm-12"],
    question: "How would you cut the cost of an LLM feature in production by half?",
    answer:
      "Measure cost per request first and find where the tokens go. Then: cache the repeated prompt prefix, route easy requests to a smaller model, trim the context to what the question needs, cap output length, and move non-urgent work to batch processing. Check quality with evals after each change.",
    listenFor: [
      "Measures before optimising",
      "Names several levers: caching, routing, context trimming, batching",
      "Protects quality with evals",
    ],
    deeper: {
      label: "Effective context engineering for AI agents",
      url: "https://www.anthropic.com/research/effective-context-engineering-for-ai-agents",
    },
  },
  {
    id: "sd-latency",
    area: "system-design",
    concepts: ["system-design-07", "system-design-06", "evals-18"],
    question: "Users say the chatbot feels slow. Which numbers do you look at, and what can you change?",
    answer:
      "Time to first token and P95 latency, not the average. Stream the answer so text appears at once, shorten the prompt, use a faster model for simple steps, cache what repeats, and run independent tool calls in parallel.",
    listenFor: [
      "Separates time to first token from total time",
      "Uses P95, not the average",
      "Uses streaming and parallel calls",
    ],
  },
  {
    id: "sd-provider-outage",
    area: "system-design",
    concepts: ["system-design-02", "system-design-16", "backend-16"],
    question: "Your model provider is down for 30 minutes. What does your app do?",
    answer:
      "Retry with backoff for short errors, then fail over to a second model or provider through the same interface. Use a circuit breaker so you stop hammering the broken one, and show a clear message if everything fails. Test the fallback regularly, and check it with your eval set, because it will answer differently.",
    listenFor: [
      "Retries with backoff and a limit",
      "Fallback model behind one interface",
      "Tests the fallback path and its quality",
    ],
  },
  {
    id: "sd-semantic-cache",
    area: "system-design",
    concepts: ["system-design-03", "system-design-04", "backend-11"],
    question: "What are the risks of a semantic cache?",
    answer:
      "Two questions can be similar but need different answers, for example the same question from different users or about different dates, so a loose threshold returns wrong answers. Include the user or tenant and any key parameters in the cache key, set a strict threshold and an expiry, and measure the hit rate against wrong hits.",
    listenFor: [
      "Names the wrong-answer risk",
      "Scopes the cache per user or tenant",
      "Tunes the threshold and expiry by measuring",
    ],
  },
  {
    id: "sd-self-host",
    area: "system-design",
    concepts: ["system-design-13", "system-design-09", "llm-20"],
    question: "When does hosting your own open model become cheaper than paying for an API?",
    answer:
      "When traffic is high and steady enough to keep GPUs busy most of the time, or when data must not leave your servers. Count everything: GPUs, engineers, monitoring and idle time. With low or spiky traffic, an API is almost always cheaper.",
    listenFor: [
      "Compares at the real utilisation level",
      "Includes people and operations costs",
      "Mentions data privacy as a separate reason",
    ],
  },
  // ── Security ─────────────────────────────────────────
  {
    id: "sec-injection",
    area: "security",
    concepts: ["security-01", "security-02", "security-09"],
    question: "How do you protect an assistant that reads emails from prompt injection?",
    answer:
      "You cannot filter it out completely, so limit the damage. Treat email text as data, give the assistant read-only tools by default, require approval before it sends or deletes anything, and never let it send data to addresses taken from the email. Add injection examples to your test set.",
    listenFor: [
      "Admits there is no complete filter",
      "Limits what the model is allowed to do",
      "Knows indirect injection through documents and emails",
    ],
  },
  {
    id: "sec-secrets",
    area: "security",
    concepts: ["security-11", "security-08", "security-07"],
    question: "Should the system prompt contain API keys or customer data?",
    answer:
      "No. Assume anything in the prompt can be extracted by a user. Keep secrets in your code or a secret manager and let tools use them server-side. Only put the data the current user may see into the prompt, and redact personal data you do not need.",
    listenFor: [
      "Treats the prompt as visible to the user",
      "Keeps secrets server-side, behind tools",
      "Minimises personal data in prompts",
    ],
  },
  {
    id: "sec-output",
    area: "security",
    concepts: ["security-06", "security-10", "llm-11"],
    question: "The model's answer is shown as HTML and some of it is passed to a SQL query. What can go wrong?",
    answer:
      "The output is untrusted input: it can contain script tags or SQL that an attacker planted through the prompt. Escape it before rendering, use parameterised queries, validate structured output against a schema, and never execute model-written code outside a sandbox.",
    listenFor: [
      "Treats model output as untrusted",
      "Escaping and parameterised queries",
      "Sandboxing for generated code",
    ],
  },
  {
    id: "sec-mcp-trust",
    area: "security",
    concepts: ["security-18", "agents-09", "security-19"],
    question: "A teammate wants to connect a third-party MCP server they found online. What do you check?",
    answer:
      "Who publishes it and whether the version is pinned; what tools it exposes and what access they need; whether its tool descriptions could carry hidden instructions. Run it with minimal permissions and no secrets it does not need, and log every call it makes.",
    listenFor: [
      "Checks the source and pins the version",
      "Knows tool descriptions can carry injections",
      "Least privilege and logging",
    ],
  },
  {
    id: "sec-red-team",
    area: "security",
    concepts: ["security-20", "security-03", "evals-14"],
    question: "How would you red-team an LLM feature before launch?",
    answer:
      "List what must never happen, such as leaking data, harmful content or unauthorised actions. Write and generate attack prompts for each: jailbreaks, injections in documents, role play, encoded text. Run them automatically, track the failure rate, and keep the failures as regression tests.",
    listenFor: [
      "Starts from concrete harms to prevent",
      "Covers several attack types",
      "Automates the attacks and keeps them as tests",
    ],
  },
  // ── Deployment ───────────────────────────────────────
  {
    id: "dep-rollout",
    area: "deployment",
    concepts: ["deployment-14", "deployment-17", "deployment-20"],
    question: "How do you roll out a new model version safely?",
    answer:
      "Pass the eval suite first, then send a small share of traffic to the new version as a canary while you watch error rate, latency, cost and user feedback. Increase the share step by step, and keep the old version ready so a rollback is one switch.",
    listenFor: [
      "Evals before any traffic",
      "Canary with clear metrics",
      "Fast rollback",
    ],
  },
  {
    id: "dep-prompt-versioning",
    area: "deployment",
    concepts: ["deployment-16", "deployment-15", "evals-15"],
    question: "Where do your prompts live, and how do you change one in production?",
    answer:
      "In version control or a prompt registry, each with a version number that is logged with every request. A change goes through review and the eval suite like code, and can be switched with a flag or rolled back without a full redeploy.",
    listenFor: [
      "Prompts are versioned and reviewed",
      "Version is logged per request",
      "Rollback without redeploying",
    ],
  },
  {
    id: "dep-health",
    area: "deployment",
    concepts: ["deployment-18", "deployment-19", "system-design-02"],
    question: "What should the health check of an LLM service test?",
    answer:
      "Liveness only checks that the process runs. Readiness should check its own dependencies cheaply, such as the database and vector store, but not call the paid model on every probe. Model health is better watched through real request error rates and latency, with alerts.",
    listenFor: [
      "Separates liveness and readiness",
      "Avoids expensive model calls in probes",
      "Alerts on real error rate and latency",
    ],
  },
  {
    id: "dep-gpu",
    area: "deployment",
    concepts: ["deployment-10", "deployment-12", "llm-18"],
    question: "You must serve an open 70B model. What decides the GPU you need?",
    answer:
      "Memory first: the weights at the chosen precision plus the KV cache for your context length and number of parallel requests. Quantisation to 8 or 4 bits shrinks the weights a lot. Then throughput: how many requests per second at what latency, which decides how many GPUs and how autoscaling works.",
    listenFor: [
      "Estimates memory from parameters and precision",
      "Includes the KV cache",
      "Mentions quantisation and throughput targets",
    ],
  },
  {
    id: "dep-config",
    area: "deployment",
    concepts: ["deployment-07", "security-11", "deployment-08"],
    question: "How do staging and production differ for an LLM app, and how do you keep them in sync?",
    answer:
      "Same code and same infrastructure definitions; only configuration differs: keys, model names, limits and data. Keep config in environment variables or a config service, secrets in a secret manager, and infrastructure as code, so staging is a true copy of production.",
    listenFor: [
      "Same artefact, different configuration",
      "Secrets outside the code",
      "Infrastructure as code",
    ],
  },
  // ── Backend ──────────────────────────────────────────
  {
    id: "be-long-request",
    area: "backend",
    concepts: ["backend-13", "backend-04", "system-design-15"],
    question: "Summarising a document takes 90 seconds. How do you design the API?",
    answer:
      "Do not keep an HTTP request open that long. Accept the job, return a job ID with 202, and process it in a background worker. The client polls a status endpoint or receives progress over Server-Sent Events, and the result is stored so it survives a refresh.",
    listenFor: [
      "Background job and a job ID",
      "Polling or SSE for progress",
      "Stores the result",
    ],
  },
  {
    id: "be-idempotency",
    area: "backend",
    concepts: ["backend-15", "backend-16", "agents-01"],
    question: "An agent retries a tool call that creates an order. How do you avoid creating it twice?",
    answer:
      "Make the endpoint idempotent: the caller sends an idempotency key, and the server stores the result for that key and returns it on a repeat instead of creating a new order. Retries with backoff are then safe.",
    listenFor: [
      "Idempotency key per operation",
      "Server stores and replays the first result",
      "Connects it to safe retries",
    ],
  },
  {
    id: "be-rate-limit",
    area: "backend",
    concepts: ["backend-14", "system-design-05", "evals-19"],
    question: "How do you stop one user from spending your whole LLM budget?",
    answer:
      "Rate-limit per user on requests and, more importantly, on tokens or cost per day, enforced in your backend before the model call. Track spend per user and alert on unusual spikes. Return a clear 429 with a retry time when a limit is hit.",
    listenFor: [
      "Limits on tokens or cost, not only request count",
      "Enforced server-side per user",
      "Monitoring and a clear 429",
    ],
  },
  {
    id: "be-streaming",
    area: "backend",
    concepts: ["backend-04", "backend-05", "system-design-06"],
    question: "Would you stream LLM answers over Server-Sent Events or WebSockets?",
    answer:
      "Server-Sent Events for most chat apps: the answer flows one way from server to client, it works over plain HTTP and reconnects automatically. WebSockets make sense when the client also needs to send data continuously, such as voice or collaborative editing.",
    listenFor: [
      "One-way versus two-way traffic",
      "SSE works over normal HTTP infrastructure",
      "Names a real case for WebSockets",
    ],
  },
  {
    id: "be-observability",
    area: "backend",
    concepts: ["backend-20", "evals-15", "evals-17"],
    question: "What do you log for every LLM request?",
    answer:
      "A request ID, user or tenant, model and prompt version, token counts, cost, latency and time to first token, tool calls and errors, linked in one trace. Log prompts and answers only where privacy rules allow, with personal data redacted.",
    listenFor: [
      "Model, prompt version, tokens, cost and latency",
      "Everything linked by one trace ID",
      "Respects privacy when storing text",
    ],
  },
];

/** Questions whose concepts include this concept, main concept first. */
export function interviewFor(conceptId: string): InterviewQuestion[] {
  const main = interviewQuestions.filter((q) => q.concepts[0] === conceptId);
  const rest = interviewQuestions.filter((q) => q.concepts[0] !== conceptId && q.concepts.includes(conceptId));
  return [...main, ...rest];
}
