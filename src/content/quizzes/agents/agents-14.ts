import type { CustomQuiz } from "../types";

/**
 * OpenAI Agents SDK (agents-14): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, OpenAI Agents SDK docs (Agents, Tools, Handoffs,
 * Guardrails, Sessions, Tracing). Questions test the SDK's stable design ideas, not exact API names.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "In the OpenAI Agents SDK, where does the JSON schema of a function tool come from?",
      options: [
        "From a separate YAML file that you register next to each function",
        "From the function's type hints and docstring, generated automatically",
        "From the model, which infers all of the arguments from the function's name",
        "From a test run in which the SDK records the arguments you pass in",
      ],
      correctAnswer: 1,
      explanation: "Function tools are plain functions; the SDK builds the schema from type hints and the docstring, which becomes the description the model sees.",
    },
    {
      prompt: "What does the SDK's runner do when you start a run?",
      options: [
        "Sends a single request to the model and returns its first reply unchanged",
        "Compiles the agent into a fixed graph that runs without model calls",
        "Loops: call the model, run tools, follow handoffs, stop at a final output",
        "Spawns one process per tool and lets the model call them over HTTP",
      ],
      correctAnswer: 2,
      explanation: "The runner is the agent loop: it calls the current agent's model, executes tool calls, switches agents on handoffs and ends on a final output.",
    },
    {
      prompt: "An input guardrail's check sets its tripwire to true for a user message. What happens?",
      options: [
        "The run stops and raises an exception that your app can handle",
        "The agent continues, but it adds a warning to its final answer",
        "The message is rewritten by the guardrail and then sent on",
        "The SDK retries the run with a stricter system prompt instead",
      ],
      correctAnswer: 0,
      explanation: "A tripped guardrail halts the run with an exception, so your code can return a safe message instead of the agent's reply.",
    },
    {
      prompt: "What do sessions in the Agents SDK provide?",
      options: [
        "A login system that ties every run to an authenticated end user",
        "A cache of tool results that is reused across all users and runs",
        "A sandbox in which tools run without access to the real network",
        "Stored conversation history, so the next run sees earlier turns",
      ],
      correctAnswer: 3,
      explanation: "Sessions are short-term memory: they persist the conversation so you do not have to pass the history into each run by hand.",
    },
    {
      prompt: "What does the SDK's built-in tracing record for each run?",
      options: [
        "Only the final output and the total cost of the run",
        "Only the exceptions raised by tools, for error dashboards",
        "Model calls, tool calls, handoffs and guardrail checks",
        "The model's internal weights that produced each token",
      ],
      correctAnswer: 2,
      explanation: "Traces record the steps of a run, including the instructions and schemas sent, so you can see what really happened.",
    },
  ],
  [
    {
      prompt: "Why is an input guardrail often implemented as a small, separate agent with a cheap model and a structured output?",
      options: [
        "The main agent cannot read user input until a second model approves it",
        "It is a fast check, and it keeps the main agent's instructions focused",
        "Structured output makes the guardrail impossible to fool with prompts",
        "Cheap models are required by the SDK for any guardrail implementation",
      ],
      correctAnswer: 1,
      explanation: "A cheap classifier-style agent can check the input quickly and separately, so the main agent's prompt stays about its actual job.",
    },
    {
      prompt: "Policy: refunds above 500 EUR are never paid automatically. Where should this rule be enforced?",
      options: [
        "In the refund tool's code, with an LLM guardrail at most as an extra layer",
        "In the agent's instructions, written in capitals so that the model follows it",
        "In an output guardrail only, since it sees the final answer to the user",
        "In the tool's docstring, since that becomes part of the tool's schema",
      ],
      correctAnswer: 0,
      explanation: "LLM-based checks can be fooled; hard limits belong in tool code, and guardrails add a second layer on top.",
    },
    {
      prompt:
        "Your workflow waits days for approvals, has many branches and must survive restarts at any step. Which framework choice usually fits best?",
      options: [
        "The SDK fits best, since its sessions make every run durable by default",
        "No framework can handle it, so the loop must be written by hand",
        "Use the SDK with a much higher maximum number of turns per run",
        "A graph framework with durable checkpoints may fit better than the SDK",
      ],
      correctAnswer: 3,
      explanation: "The SDK is a thin layer over the agent loop; long-running, branching, durable workflows are what graph frameworks with checkpoints target.",
    },
    {
      prompt: "A function tool's docstring says only 'Does the lookup.' and the model keeps calling it at the wrong times. What is the first fix?",
      options: [
        "Rename the function to a longer name and leave the docstring alone",
        "Add an output guardrail that blocks every call to the lookup tool",
        "Write a docstring that says what the tool returns and when to use it",
        "Move the tool into a separate agent and add a handoff to that agent",
      ],
      correctAnswer: 2,
      explanation: "The docstring becomes the tool description in the schema, so it is the main signal the model uses to choose the tool.",
    },
    {
      prompt:
        "An order-support agent has an input guardrail whose checker returns `off_topic=True` for 'What will the weather be tomorrow?'. The app wraps the run in try/except for the tripwire exception. What does the user get?",
      options: [
        "A weather forecast, since the guardrail only logs off-topic messages",
        "The app's fixed reply, such as 'Sorry, I can only help with orders.'",
        "An empty reply, because the run ended without any final output",
        "A handoff to a weather agent chosen automatically by the runner",
      ],
      correctAnswer: 1,
      explanation: "The tripwire stops the run before the main agent answers; the except branch returns the app's own fallback message.",
    },
  ],
  [
    {
      prompt: "The guardrail check for a risky payment action times out because its model API is down. How should the guardrail behave?",
      options: [
        "Fail open and let the action run, since the guardrail is only advisory",
        "Retry forever until the guardrail model responds with a verdict",
        "Fail closed: block the action and tell the user it could not be checked",
        "Skip the check this time and mark the action for review next week",
      ],
      correctAnswer: 2,
      explanation: "For risky actions, uncertainty must mean 'no': design guardrails to fail closed and block when they cannot decide.",
    },
    {
      prompt: "Your SDK agent ignores an instruction, and the code looks right. What should you inspect first?",
      options: [
        "The trace, to see the exact instructions and tool schemas sent",
        "The SDK's source code, to find the bug in its agent loop",
        "The model's release notes, to check whether it was retrained",
        "The billing dashboard, to see whether the run was rate-limited",
      ],
      correctAnswer: 0,
      explanation: "Framework abstractions hide what reaches the model; the trace shows the real prompt, schemas and calls.",
    },
    {
      prompt: "A deploy picked up a newer SDK version without anyone noticing, and agent behaviour changed overnight. What practice prevents this?",
      options: [
        "Always installing the latest SDK, so fixes arrive as fast as possible",
        "Wrapping the SDK in a retry loop that restores the old behaviour quickly",
        "Switching to a different model provider whenever behaviour changes",
        "Pinning the SDK version and upgrading on purpose, with evals run first",
      ],
      correctAnswer: 3,
      explanation: "Agent frameworks change quickly; pin the version, read the changelog and rerun evals before upgrading.",
    },
    {
      prompt: "Your off-topic guardrail wrongly blocks 8% of genuine order questions. How should you improve it?",
      options: [
        "Remove the guardrail, since any false blocks make it worthless",
        "Test it on a labelled set of real and off-topic messages, then tune it",
        "Switch the guardrail to fail open so blocked messages still get through",
        "Add the blocked questions to the main agent's instructions as examples",
      ],
      correctAnswer: 1,
      explanation: "A guardrail is a classifier; measure both false blocks and misses on labelled data, including adversarial inputs, and tune against that.",
    },
    {
      prompt: "Traces store full prompts and tool results, including customers' addresses. What does this mean for your setup?",
      options: [
        "Nothing, since traces are only debug data and never count as storage",
        "Tracing must be disabled in production, since it cannot be secured",
        "Only the model provider is responsible for any data held in traces",
        "Treat traces as personal data: limit access, redact and set retention",
      ],
      correctAnswer: 3,
      explanation: "Traces copy whatever flowed through the run, so they need the same access control, redaction and retention as other user data.",
    },
  ],
];

export default quiz;
