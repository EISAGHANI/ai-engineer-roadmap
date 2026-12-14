import type { CustomQuiz } from "../types";

/**
 * Reasoning Models (llm-10): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Reasoning Models concept and deep dive, Anthropic Claude Docs (Extended thinking),
 * OpenAI docs (Reasoning models), DeepSeek-AI, 2025 (DeepSeek-R1, arXiv:2501.12948).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What most distinguishes a reasoning model from a standard chat model built on the same kind of transformer?",
      options: [
        "A different architecture with a separate planning network that sits beside the decoder",
        "Reinforcement learning on checkable problems that rewards long, careful reasoning",
        "A much larger vocabulary, so each reasoning step fits into a single token",
        "A built-in code interpreter that runs every reasoning step before answering",
      ],
      correctAnswer: 1,
      explanation:
        "The architecture is usually the same; extra RL training on maths, code and other verifiable tasks teaches the model to think at length before answering.",
    },
    {
      prompt:
        "A reasoning model returns a 300-token visible answer after 5,700 thinking tokens. Output costs $15 per million tokens. What is the output cost of this call?",
      options: ["$0.0045", "$0.045", "$0.0855", "$0.09"],
      correctAnswer: 3,
      explanation:
        "Thinking is billed as output: (300 + 5,700) × $15 / 1,000,000 = 6,000 × 0.000015 = $0.09, twenty times the cost of the visible part alone.",
    },
    {
      prompt: "Why does a reasoning model typically take much longer before the first visible word of its answer appears?",
      options: [
        "It generates many thinking tokens before it starts writing the answer",
        "It waits in a separate queue because providers serve it with lower priority",
        "It downloads extra expert weights for each request before running prefill",
        "It sends the prompt to a human reviewer for hard tasks before replying",
      ],
      correctAnswer: 0,
      explanation: "The thinking phase comes first and can be thousands of tokens, so time to the first visible answer token grows accordingly.",
    },
    {
      prompt: "Providers expose a thinking budget or effort setting. What does raising it generally do?",
      options: [
        "It shortens thinking, so the visible answer arrives sooner at lower cost",
        "It only changes the length of the visible answer, not the thinking",
        "It allows more thinking, often improving hard answers at higher cost and latency",
        "It raises the temperature, so the model explores more creative solutions",
      ],
      correctAnswer: 2,
      explanation:
        "More budget lets the model spend more inference compute on the problem; quality can improve on hard tasks, while cost and wait grow.",
    },
    {
      prompt:
        "A request enables extended thinking with budget_tokens = 6,000. Why must max_tokens be set higher than 6,000, for example 12,000?",
      options: [
        "max_tokens caps input tokens, so it must also cover the length of the prompt",
        "max_tokens must always be exactly twice the thinking budget for the API",
        "Thinking tokens are free, but max_tokens controls how many are stored",
        "Thinking counts toward max_tokens, so room must remain for the answer",
      ],
      correctAnswer: 3,
      explanation: "The thinking budget is part of the output limit; max_tokens must leave space for the visible answer after thinking.",
    },
  ],
  [
    {
      prompt: "Most of your product's traffic is greetings and FAQ answers, with a few hard analysis requests. What is the common architecture?",
      options: [
        "Send everything to the reasoning model with the lowest effort setting",
        "Use a cheap router so only hard requests go to the reasoning model",
        "Send everything to the standard model and retry with thinking on errors",
        "Alternate between the two models so each handles half the traffic",
      ],
      correctAnswer: 1,
      explanation: "A rules-based or small-model classifier keeps easy traffic cheap and fast while hard requests get deep reasoning.",
    },
    {
      prompt: "Which request most clearly deserves a reasoning model?",
      options: [
        "Extracting name and email from a signature into a fixed JSON schema",
        "Rewriting a two-sentence product description in a friendlier tone",
        "Answering 'what are your opening hours?' from a short FAQ entry",
        "Planning a multi-file code change to fix a bug that spans modules",
      ],
      correctAnswer: 3,
      explanation:
        "Multi-step planning and self-checking is where reasoning pays off; extraction and simple rewrites are pattern following.",
    },
    {
      prompt: "A nightly job writes detailed analysis reports that nobody reads until morning. How should reasoning be used here?",
      options: [
        "Use a reasoning model as a background job, since latency does not matter",
        "Avoid reasoning models, because batch jobs cannot use any thinking budgets at all",
        "Use a standard model at high temperature to imitate deeper thinking",
        "Split each report into one-sentence prompts so thinking is not needed",
      ],
      correctAnswer: 0,
      explanation: "When quality matters and nobody waits for the answer, the main downside of reasoning models, the delay, disappears.",
    },
    {
      prompt: "A reasoning model computes loan repayment schedules for customers. What should be added around it?",
      options: [
        "A higher temperature, so different repayment options are explored",
        "Nothing, since reasoning models do not make arithmetic mistakes",
        "Verification of the numbers in code, since errors here are costly",
        "A few-shot example of a full schedule copied into every request",
      ],
      correctAnswer: 2,
      explanation: "Reasoning lowers error rates but does not eliminate them; deterministic code should check calculations that carry financial weight.",
    },
    {
      prompt: "In many agent frameworks, how are reasoning and standard models combined?",
      options: [
        "The standard model plans and the reasoning model formats the final output",
        "Both models answer every step and the longer response is kept each time",
        "The reasoning model plans, and cheaper models execute the individual steps",
        "The reasoning model only runs when the standard model raises an exception",
      ],
      correctAnswer: 2,
      explanation: "Expensive thinking is concentrated where planning mistakes cost most, while routine execution runs on cheaper, faster models.",
    },
  ],
  [
    {
      prompt:
        "A reasoning call with max_tokens = 1,000 on a hard problem returns an empty or tiny visible answer, and the stop reason says the token limit was reached. What happened?",
      options: [
        "The model refused the task because the prompt exceeded its safety budget",
        "The model ran out of room while still thinking, before writing an answer",
        "The provider truncated the prompt, so the model had nothing to answer",
        "The thinking block was answered, but the API filtered the visible text",
      ],
      correctAnswer: 1,
      explanation: "Thinking consumes the output limit first; set max_tokens well above the expected thinking plus the answer.",
    },
    {
      prompt:
        "After switching every request to a reasoning model, a team's monthly bill multiplies and median latency jumps, but quality on simple chats barely changes. What is the lesson?",
      options: [
        "Reasoning models only help when the sampling temperature is raised above 1.0",
        "The provider must have mispriced the model, so open a billing ticket",
        "Reasoning should be reserved for hard requests where it earns its cost",
        "Simple chats need more few-shot examples to benefit from reasoning",
      ],
      correctAnswer: 2,
      explanation: "On easy tasks thinking adds output tokens and delay without benefit; routing keeps reasoning for requests that need it.",
    },
    {
      prompt:
        "A web endpoint calls a reasoning model synchronously with a 10-second HTTP timeout. Hard requests often fail. What is the better design?",
      options: [
        "Run hard requests as background jobs or stream progress to the client",
        "Lower the thinking budget to zero so that every request finishes in time",
        "Retry each failed request immediately with the same 10-second limit",
        "Raise the temperature so the model reaches its conclusion faster",
      ],
      correctAnswer: 0,
      explanation: "Reasoning calls can take far longer than typical web timeouts; async jobs or streamed progress fit their latency profile.",
    },
    {
      prompt:
        "Your prompt for a reasoning model lists 15 rigid steps the model must follow in order. Results are worse than a shorter prompt. Why?",
      options: [
        "Reasoning models cannot read numbered lists and skip them completely",
        "Detailed step scripts constrain the model's own, often better, planning",
        "Long prompts disable thinking, so the model answers like a plain chat model",
        "The 15 steps were billed as thinking tokens, which reduced the budget",
      ],
      correctAnswer: 1,
      explanation: "Give reasoning models the goal, constraints and success criteria; they plan better on their own than when forced through a fixed script.",
    },
    {
      prompt:
        "Users of a planning tool built on a reasoning model abandon requests because a silent spinner shows for 40 seconds. Answers are excellent. What should change?",
      options: [
        "Switch to a smaller vocabulary so the thinking runs in fewer tokens",
        "Hide the spinner so users do not notice how long the request takes",
        "Cache every answer, so later users never wait for thinking again",
        "Design for the wait: show progress or a thinking summary, or notify later",
      ],
      correctAnswer: 3,
      explanation: "Long thinking is inherent; progress indicators, thinking summaries or background jobs with notifications make the wait acceptable.",
    },
  ],
];

export default quiz;
