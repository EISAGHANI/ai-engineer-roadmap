import type { CustomQuiz } from "../types";

/**
 * The Agent Loop (agents-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Engineering (Building effective AI agents),
 * Simon Willison (Agents are models using tools in a loop), OpenAI Docs (Agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "In the minimal agent loop, what is the normal signal that the run is finished?",
      options: [
        "The model returns an empty message, which the API marks with a special end-of-task flag",
        "The model replies with text and no tool calls, so there is nothing left to execute",
        "The tool results stop changing between two consecutive iterations of the loop body",
        "The conversation history grows to the full size of the model's context window",
      ],
      correctAnswer: 1,
      explanation:
        "The loop runs tools while the model requests them; a reply with no tool calls is the natural completion, unless a stop condition fires first.",
    },
    {
      prompt: "Language models are stateless. What connects one turn of the agent loop to the next?",
      options: [
        "A server-side session that the provider keeps open for the whole duration of the run",
        "The model's hidden activations, which are cached between consecutive API requests",
        "The tool definitions, which record each call the model has already made so far",
        "The growing message list of calls and results that your code re-sends every turn",
      ],
      correctAnswer: 3,
      explanation:
        "The model has no memory between calls; the history your code appends to and re-sends is the agent's only state.",
    },
    {
      prompt:
        "An agent's first call sends 2,000 input tokens, and each turn adds 1,000 tokens (tool call plus result) before the next call. Over 4 model calls, how many input tokens are billed in total, without caching?",
      options: ["14,000", "5,000", "8,000", "20,000"],
      correctAnswer: 0,
      explanation:
        "The calls send 2,000 + 3,000 + 4,000 + 5,000 = 14,000 input tokens, because every call re-sends the whole history.",
    },
    {
      prompt:
        "In one turn the model requests get_order and get_customer_profile, and neither depends on the other. What should the loop do?",
      options: [
        "Run only the first call and drop the second, since one turn may hold just one tool call",
        "Send each result back in a separate model request so the model reads them one at a time",
        "Run both, ideally in parallel, and return both results together in the next message",
        "Ask the model to merge them into one combined tool before executing either of them",
      ],
      correctAnswer: 2,
      explanation:
        "Modern APIs allow parallel tool calls; running independent calls concurrently and returning all results at once saves round trips.",
    },
    {
      prompt:
        "What does the last line protect against?\n\nfor step in range(max_steps):\n    reply = llm(messages=messages, tools=TOOLS)\n    ...\n    if not calls: return reply.text\n    ...\nreturn \"Stopped: step limit reached\"",
      options: [
        "The model answering too early, before every tool in the list has been called once",
        "Tool errors, which would otherwise be raised as exceptions and crash the service",
        "Context overflow, because it trims old messages once the history grows too large",
        "A confused model that keeps calling tools without ever producing a final answer",
      ],
      correctAnswer: 3,
      explanation:
        "Without a step limit a model that keeps requesting tools would loop forever; the bounded for-loop ends the run with a stated reason.",
    },
  ],
  [
    {
      prompt:
        "Every invoice must be extracted, validated against a schema, then saved; the steps never change. Should you build an agent loop or a fixed workflow?",
      options: [
        "A fixed workflow, since the steps are known upfront and code can sequence them cheaply",
        "An agent loop, because only a model can decide when the validation step should run",
        "An agent loop, since fixed workflows cannot include LLM calls inside their steps",
        "A fixed workflow, because agent loops are unable to call validation functions as tools",
      ],
      correctAnswer: 0,
      explanation:
        "If you can draw the flowchart before seeing the input, a workflow is cheaper, faster and easier to test than letting a model pick each step.",
    },
    {
      prompt: "Which task most clearly justifies an agent loop over a fixed workflow?",
      options: [
        "Translating every product description in a catalogue from English into German",
        "Classifying incoming emails into five fixed categories and routing each to a queue",
        "Debugging a failing test, where each next step depends on what the last one showed",
        "Summarising each daily sales report with the same prompt and posting it to a chat",
      ],
      correctAnswer: 2,
      explanation:
        "Use a loop when the path really depends on what the tools return; the other tasks follow the same steps for every input.",
    },
    {
      prompt: "Why do long agent runs get slower and more expensive per step as they go on?",
      options: [
        "Providers raise the per-token price for requests that belong to one long session",
        "Each call re-sends the whole history, so input tokens grow with every step done",
        "The model must re-run every earlier tool call before it may plan the next step",
        "Tool definitions are duplicated in the request once for each step already done",
      ],
      correctAnswer: 1,
      explanation:
        "Turn N carries all earlier calls and results, so input size, latency and cost grow with each lap; that is why limits and compaction matter.",
    },
    {
      prompt:
        "A wrong tool result in step 2 leads an agent astray for the remaining 10 steps. Which practice best catches this kind of failure?",
      options: [
        "Evaluating only the final answer, since intermediate steps are an implementation detail",
        "Raising the temperature so that the model explores a different path on every step",
        "Removing the step limit so the agent has enough turns to correct the error by itself",
        "Validating tool outputs and reading full traces of failed runs, not just the answer",
      ],
      correctAnswer: 3,
      explanation:
        "The loop amplifies small errors; checking tool outputs and reading whole traces shows where a run went wrong, which the final answer hides.",
    },
    {
      prompt: "Frameworks hide the agent loop behind a single run() call. Why is it still worth knowing the raw loop?",
      options: [
        "Frameworks implement a different loop that does not re-send the conversation history",
        "The raw loop is needed at deploy time, because frameworks only run inside notebooks",
        "It is the same loop underneath, so you can read their traces and reason about cost",
        "Framework loops cannot call tools, so the raw loop is needed whenever tools are used",
      ],
      correctAnswer: 2,
      explanation:
        "LangGraph or the OpenAI Agents SDK run the same think-act-observe loop; knowing it lets you interpret their traces, costs and failures.",
    },
  ],
  [
    {
      prompt: "A production loop passes `tools_for(user)` to the model instead of every tool. What does this achieve?",
      options: [
        "It sorts the tools so the model sees the most frequently used ones first in the list",
        "It lets the model create new tools on the fly that match the current user's request",
        "The model is only offered actions this user is allowed to do, enforced by your code",
        "It caches each tool's results per user so that repeated calls skip the real backend",
      ],
      correctAnswer: 2,
      explanation:
        "Filtering the tool list per user means a confused or manipulated model cannot even request an action the user lacks permission for.",
    },
    {
      prompt:
        "A user says the agent 'finished' but the answer is half done. Logs show the run hit max_steps. What was missing from the design?",
      options: [
        "Returning the stop reason with the result, so a cut-off run is not shown as complete",
        "A higher temperature, so that the model would choose a shorter path to the answer",
        "A larger context window, so that the step limit would never be reached in practice",
        "Parallel tool execution, since sequential tool calls are what trigger the step limit",
      ],
      correctAnswer: 0,
      explanation:
        "A run stopped by a limit can look like a success; returning and showing the stop reason makes partial results honest and measurable.",
    },
    {
      prompt:
        "Your agent's cost per run jumped 5× after a prompt change, with the same number of tasks. What should you inspect first?",
      options: [
        "The provider's price list, since step counts rarely change between prompt versions",
        "The model's temperature, which mainly controls how many tokens each step may use",
        "The tool code's run time, since slower tools are billed to you as extra input tokens",
        "Traces of steps per run and tokens per step, to see if runs now loop or bloat",
      ],
      correctAnswer: 3,
      explanation:
        "Cost is steps × tokens per step; traces show whether the new prompt makes the agent take more laps or carry bigger results.",
    },
    {
      prompt:
        "A minimal agent loop runs inside a web request handler, and the pod restarts mid-run. What is lost?",
      options: [
        "Nothing, because the provider stores the conversation and resumes it automatically",
        "The whole run, because the message list lived only in the process's memory",
        "Only the last tool result, since earlier steps are cached inside the model itself",
        "Only the final answer, because every intermediate step was written to the trace",
      ],
      correctAnswer: 1,
      explanation:
        "The history is the loop's only state; unless you checkpoint it to durable storage, a restart throws away all progress.",
    },
    {
      prompt:
        "An agent keeps calling `search('refund policy')` with identical arguments and getting the same empty result. Which safeguard addresses this directly?",
      options: [
        "Detecting repeated identical tool calls and stopping or nudging the model once",
        "Lowering max_tokens so that each model reply is shorter and cheaper to generate",
        "Running the search tool in parallel so that the duplicate calls finish sooner",
        "Compacting the context so the model forgets that it has already searched once",
      ],
      correctAnswer: 0,
      explanation: "Identical calls with identical arguments are the signature of a loop; detect them in code rather than waiting for the step limit.",
    },
  ],
];

export default quiz;
