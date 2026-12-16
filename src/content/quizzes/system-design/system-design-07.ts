import type { CustomQuiz } from "../types";

/**
 * Time to First Token (system-design-07): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-07 deep dive (what TTFT is made of, the 3.4-second span breakdown,
 * measuring with percentiles, levers, reasoning models), vLLM docs (Metrics).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "In a RAG chat product, which parts make up the time to first token that the user experiences?",
      options: [
        "Only the model's decoding speed, measured in output tokens generated per second",
        "Only the network round trip between the browser and your API server's region",
        "The time to generate the complete answer, divided by the number of output tokens",
        "Network, your pre-steps such as retrieval and guardrails, queueing, and prefill",
      ],
      correctAnswer: 3,
      explanation:
        "TTFT is everything before text appears: your own pre-processing, retrieval and checks, queueing at the server, prompt prefill and the network all count.",
    },
    {
      prompt: "Why does a longer prompt increase time to first token even before any output is produced?",
      options: [
        "The model must process every input token in prefill before it can emit the first one",
        "Providers deliberately delay long prompts to discourage users from stuffing context",
        "Longer prompts are always routed to slower GPUs that are reserved for big requests",
        "The tokenizer runs one token at a time on the CPU, which dominates the waiting time",
      ],
      correctAnswer: 0,
      explanation:
        "Prefill computes keys and values for all input tokens before generation starts, so its cost grows with prompt length and shows up directly in TTFT.",
    },
    {
      prompt: "Why should TTFT be tracked as p50 and p95 rather than as an average?",
      options: [
        "Averages cannot be computed on streamed responses, because the total length varies",
        "Percentiles are required by providers before they will accept latency complaints",
        "A few very slow requests hide inside an average, and those are the ones users notice",
        "p95 is always lower than the average, so it gives a fairer view of typical speed",
      ],
      correctAnswer: 2,
      explanation:
        "Latency distributions have long tails; the p95 shows the slow experiences that annoy users, while the average can look fine.",
    },
    {
      prompt:
        "A request's spans run one after another: query rewrite 700 ms, retrieval + rerank 900 ms, guardrail 400 ms, provider queue 300 ms, prefill 1,100 ms (3,400 ms total). If the guardrail runs in parallel with retrieval, what is the new TTFT?",
      options: ["2,500 ms", "3,000 ms", "2,100 ms", "3,400 ms"],
      correctAnswer: 1,
      explanation:
        "Running two steps in parallel saves the shorter one: 3,400 − 400 = 3,000 ms (700 + max(900, 400) + 300 + 1,100).",
    },
    {
      prompt:
        "A helper starts its timer immediately before opening the model stream, passing in context that was retrieved earlier, and records TTFT at the first text chunk. What does this measurement leave out?",
      options: [
        "The prefill of the retrieved context, which happens before the timer is started",
        "The network time to the provider, which streaming clients cannot observe at all",
        "The queueing time at the provider, which is reported in a separate usage field",
        "The retrieval and other pre-steps, which the user still waits for before any text",
      ],
      correctAnswer: 3,
      explanation:
        "The timer covers network, queueing and prefill, but users also wait for retrieval and tool steps; add a span per pre-step to see the full TTFT.",
    },
  ],
  [
    {
      prompt: "Which change reduces prefill time for a RAG prompt without changing the model?",
      options: [
        "Raising max_tokens so the model has more room for its answer",
        "Sending fewer, better chunks and caching the fixed prompt prefix",
        "Lowering the temperature so that the first token is chosen faster",
        "Switching from SSE to plain HTTP so tokens arrive in one response",
      ],
      correctAnswer: 1,
      explanation:
        "Prefill grows with input tokens; cutting context from 20 to 8 chunks and caching the static system prompt both remove prefill work.",
    },
    {
      prompt:
        "You switch a route to a reasoning model and TTFT rises from 1 s to 9 s, although quality improves. What is the sensible response?",
      options: [
        "Lower max_tokens, which forces the model to skip its reasoning phase",
        "Report it as a provider incident, since TTFT above a few seconds is a bug",
        "Show progress during thinking, and keep the model for tasks that need it",
        "Cache the reasoning tokens so later requests skip the thinking entirely",
      ],
      correctAnswer: 2,
      explanation:
        "Reasoning models think before the first answer token, so long TTFT is expected; show a status or streamed progress and reserve them for tasks that benefit.",
    },
    {
      prompt: "Why do voice assistants usually have stricter TTFT targets than text chat?",
      options: [
        "Silence on a call feels broken after a short pause, so the first words must come fast",
        "Speech synthesis needs the complete answer before it can produce any audio at all",
        "Voice requests have longer prompts, so their prefill is always slower than in chat",
        "Phone networks drop connections that stay idle for more than a few hundred ms",
      ],
      correctAnswer: 0,
      explanation:
        "In conversation a pause quickly feels like failure, so voice products use small models, short prompts and aggressive caching to get first words out quickly.",
    },
    {
      prompt:
        "A dashboard shows p95 TTFT rising 30% this month, but per-route numbers split by prompt-length bucket are flat. What happened?",
      options: [
        "The provider slowed its prefill, which only shows up in the overall percentile",
        "The percentile calculation is broken, since buckets must sum to the overall value",
        "The network got slower for every user, which bucketing by length cannot reveal",
        "The traffic mix shifted towards longer prompts, which naturally have longer prefill",
      ],
      correctAnswer: 3,
      explanation:
        "Long prompts have longer prefill by nature; breaking TTFT down by route and length bucket separates mix changes from real regressions.",
    },
    {
      prompt:
        "Server-side p95 TTFT is 0.8 s, yet users on mobile report waits of 2 to 3 seconds before text appears. What should you add?",
      options: [
        "A second server-side timer placed after the model call returns its usage",
        "Client-side TTFT measurement, since network and proxies add time unseen by servers",
        "A larger max_tokens, since mobile clients render short answers more slowly",
        "Retries on a backup model whenever server-side TTFT exceeds half a second",
      ],
      correctAnswer: 1,
      explanation:
        "Your server only sees part of the path; measuring from the client captures mobile networks, CDNs and proxies that add to what users experience.",
    },
  ],
  [
    {
      prompt:
        "A team only monitors total request latency, which looks stable. Users still say the assistant 'hangs before it starts'. What is the measurement gap?",
      options: [
        "Total latency hides how long users wait on pre-steps before any text appears",
        "Total latency is always lower than TTFT, so it understates the user's wait",
        "Total latency excludes the prefill phase, which is billed and timed separately",
        "Total latency is measured on the client, which cannot see the streaming phase",
      ],
      correctAnswer: 0,
      explanation:
        "With streaming, users feel TTFT most; a stable total can hide growing retrieval or tool steps before the first token, so track TTFT separately.",
    },
    {
      prompt:
        "On a self-hosted server, chat users' streams pause for a second whenever someone submits a 60,000-token document. Which setting addresses this?",
      options: [
        "A lower max_tokens for document requests, so that their answers finish sooner",
        "A higher temperature for chat requests, so their tokens are sampled more quickly",
        "Chunked prefill, so long prompts are processed in pieces between decode steps",
        "Disabling prefix caching, so that the long document is not stored in KV memory",
      ],
      correctAnswer: 2,
      explanation:
        "A huge prefill can occupy the GPU and stall decoding for everyone; chunked prefill interleaves it with other requests' decode steps.",
    },
    {
      prompt:
        "A release adds 30,000 tokens of tool definitions to every prompt, and p95 TTFT doubles. Which fix targets the cause?",
      options: [
        "Increase the provider tier so requests spend less time queueing",
        "Stream the answer, so users see text before the tools are processed",
        "Run the guardrail check in parallel with the retrieval step",
        "Trim tool definitions to what the route needs and cache the stable part",
      ],
      correctAnswer: 3,
      explanation:
        "The regression is prefill of a much longer prompt; compact tool definitions and a cached stable prefix remove that work, while streaming cannot start before prefill ends.",
    },
    {
      prompt:
        "A query-rewriting step calls a large model and takes 700 ms before retrieval even starts. Which change keeps quality while cutting TTFT?",
      options: [
        "Move the rewrite after the main answer so that it no longer blocks the user",
        "Use a small model for rewriting, or skip it for short, clear queries",
        "Raise the rewrite's max_tokens so it can produce a more complete query",
        "Run the rewrite twice in parallel and keep whichever result finishes first",
      ],
      correctAnswer: 1,
      explanation:
        "Pre-steps often dominate TTFT; a lighter model or skipping the step when it rarely changes the outcome removes time without touching the main model.",
    },
    {
      prompt:
        "Your servers run in Europe but call a model endpoint in another continent. Which TTFT component does moving to a nearby regional endpoint reduce?",
      options: [
        "Network round-trip time between your servers and the model endpoint",
        "Prefill time, because regional endpoints process prompts on faster GPUs",
        "Retrieval time, because nearby endpoints also host your vector database",
        "Time per output token, because tokens are generated closer to the user",
      ],
      correctAnswer: 0,
      explanation:
        "Distance adds network latency to every request; choosing endpoints close to your servers and users trims it without changing prompts or models.",
    },
  ],
];

export default quiz;
