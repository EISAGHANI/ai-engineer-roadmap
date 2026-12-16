import type { CustomQuiz } from "../types";

/**
 * Stop Conditions (agents-19): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic (Building Effective Agents),
 * LangGraph docs (recursion limit), OpenAI Agents SDK docs (max turns).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why should an agent's step and cost limits be enforced in code rather than only stated in the prompt?",
      options: [
        "Prompts cannot hold exact numbers, so every limit must be written in code",
        "Code limits make the model reason faster and use fewer tokens",
        "Models ignore any instruction that mentions money or budgets",
        "A stuck model will not reliably notice it, so only code can enforce it",
      ],
      correctAnswer: 3,
      explanation: "An instruction is a request the model may not follow when confused; a counter in the loop always stops the run.",
    },
    {
      prompt: "Why is a dedicated finish tool often more robust than treating any reply without tool calls as 'done'?",
      options: [
        "Its schema forces a known result shape that your code can verify",
        "It lets the model end the run without spending any output tokens",
        "Replies without tool calls are rejected by most model APIs anyway",
        "It removes the need for a step limit, since the model must call it",
      ],
      correctAnswer: 0,
      explanation: "A finish(result) call gives structured output that the loop can check (for example by running tests) before accepting it.",
    },
    {
      prompt:
        "Loop detection builds its key as `(call.name, json.dumps(call.input, sort_keys=True))`. Why `sort_keys=True`?",
      options: [
        "It makes the key shorter, so the dictionary of calls uses less memory",
        "Identical arguments in a different key order still count as a repeat",
        "It sorts the calls by time, so the most recent repeat is found first",
        "JSON cannot encode a dictionary unless its keys are sorted first",
      ],
      correctAnswer: 1,
      explanation: "{\"a\":1,\"b\":2} and {\"b\":2,\"a\":1} are the same call; sorting keys gives both the same string, so the repeat is detected.",
    },
    {
      prompt: "An agent has a 15-step limit, but one run hangs for 20 minutes inside a single slow tool call. Which stop condition catches this?",
      options: [
        "Loop detection on identical tool calls with identical arguments",
        "A token budget on the model calls made during the run",
        "A wall-clock timeout on the run and on each tool call",
        "A finish tool that the model calls when it is done",
      ],
      correctAnswer: 2,
      explanation: "The step counter never advances while one call hangs; only a time limit cancels a stuck tool or slow chain.",
    },
    {
      prompt:
        "A loop checks `cost > max_cost_usd` (0.50) after each step, with max_steps = 15. Each step costs 0.04 USD, and the agent never finishes or repeats a call. After which step does the run stop?",
      options: ["12", "13", "15", "125"],
      correctAnswer: 1,
      explanation: "After 12 steps the cost is 0.48 (not above 0.50); after step 13 it is 0.52, so the budget check stops the run before the step limit.",
    },
  ],
  [
    {
      prompt:
        "Successful runs of a task type need 6 to 11 steps, and the step limit is 5. Users get many cut-off answers. What is the right fix?",
      options: [
        "Remove the step limit, since it only causes problems for users",
        "Ask the model to work faster by adding 'be quick' to the prompt",
        "Set the limit from real traces, with headroom above successful runs",
        "Keep the limit at 5 and retry each failed run up to three times",
      ],
      correctAnswer: 2,
      explanation: "Limits that are too tight cut off legitimate work; base them on how many steps successful runs actually need, plus headroom.",
    },
    {
      prompt: "One agent handles both quick order lookups and multi-file code migrations. How should its limits be configured?",
      options: [
        "A separate stop policy per task type, with its own steps and budget",
        "One shared limit sized for the migrations, which are the hardest",
        "One shared limit sized for the lookups, so that costs stay lowest",
        "No limits for migrations, since they are run by internal staff",
      ],
      correctAnswer: 0,
      explanation: "Different tasks need different budgets; a single limit is either too tight for big tasks or too loose for small ones.",
    },
    {
      prompt: "The agent calls finish(), but your check runs the tests and one fails. What should the loop do?",
      options: [
        "Stop with status 'done', since the agent declared that it finished",
        "Return the failure to the agent as a tool result and let it continue",
        "Restart the whole run from scratch with a fresh, empty context",
        "Hide the failing test from the agent so that it can finish cleanly",
      ],
      correctAnswer: 1,
      explanation: "A verified done signal only ends the run when the check passes; otherwise the agent gets the error and keeps working within budget.",
    },
    {
      prompt: "A tool fails three times in a row with 'database unavailable'. Which stop condition fits, and what should follow?",
      options: [
        "A step limit, followed by a silent retry of the whole run later",
        "A cost budget, followed by switching to a cheaper model for the run",
        "Loop detection, followed by randomising the tool's arguments",
        "An error-streak limit, followed by stopping and handing to a human",
      ],
      correctAnswer: 3,
      explanation: "Repeated tool failures will not fix themselves inside the run; stop after a streak and escalate with what is known.",
    },
    {
      prompt:
        "A stop policy has max_repeats = 2 and counts each (tool name, arguments) key with `calls[key] += 1`, stopping when `calls[key] > max_repeats`. On which identical call does it return 'loop_detected'?",
      options: ["The 1st", "The 2nd", "The 4th", "The 3rd"],
      correctAnswer: 3,
      explanation: "The count reaches 3 on the third identical call, and 3 > 2 triggers the stop; the first two are allowed.",
    },
  ],
  [
    {
      prompt: "After a deploy, the share of runs that hit a limit jumps from 2% to 15%. What does this most likely indicate?",
      options: [
        "Users are asking much harder questions than they did before",
        "The limits were too generous before and are now working as designed",
        "A broken tool or a prompt regression that leaves agents stuck",
        "The model provider has quietly lowered the context window size",
      ],
      correctAnswer: 2,
      explanation: "A sudden rise in limit hits is an alarm signal; inspect the traces of stopped runs for a failing tool or changed prompt.",
    },
    {
      prompt: "A run reaches its time limit. What should the agent return to the caller?",
      options: [
        "A partial result with the stop reason, such as 'timeout'",
        "A generic 'error' message so internal details are not exposed",
        "Nothing, and the caller is expected to retry the request later",
        "The last model message, presented as if the task were complete",
      ],
      correctAnswer: 0,
      explanation: "A useful partial result plus the reason lets users and metrics see what happened instead of a silent failure or a fake success.",
    },
    {
      prompt:
        "Loop detection compares each call only with the previous call. The agent alternates search(x), read(y), search(x), read(y)… What is wrong?",
      options: [
        "Nothing; alternating calls always mean the agent is making progress",
        "No two consecutive calls match, so count repeats over the whole run",
        "The check should compare results instead of names and arguments",
        "Alternating calls are blocked by the API, so the check never runs",
      ],
      correctAnswer: 1,
      explanation: "Counting each (name, arguments) key across the run catches cycles that a consecutive-only comparison misses.",
    },
    {
      prompt: "On the first identical repeat of a tool call, some loops nudge the model instead of stopping at once. What does a good nudge do?",
      options: [
        "Raises the temperature so that the next call is more random",
        "Silently returns a different result so the agent moves forward",
        "Removes the repeated tool from the list for the rest of the run",
        "Tells the model it already made this call and to try something else",
      ],
      correctAnswer: 3,
      explanation: "A short note that the call was already made (and its result) gives the model one chance to change course before a hard stop.",
    },
    {
      prompt: "Your framework raises an exception when its recursion or turn limit is exceeded, and users see a 500 error. What should your code do?",
      options: [
        "Raise the limit until the exception never appears in production",
        "Retry the same run automatically until it finishes normally",
        "Catch it and return a partial result with the stop reason",
        "Disable the limit and rely on a timeout at the load balancer",
      ],
      correctAnswer: 2,
      explanation: "Framework limits are a safety net; convert the exception into a structured outcome with partial results and the reason.",
    },
  ],
];

export default quiz;
