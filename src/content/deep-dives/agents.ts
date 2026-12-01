import type { DeepDive } from "./types";

/** Deep dives for the agents area (agents-01 ... agents-20). */
const deepDives: Record<string, DeepDive> = {
  "agents-01": {
    minutes: 5,
    intro:
      "Tool calling (also called function calling) is the mechanism that lets a language model do more than produce text. You describe functions to the model, and instead of answering in prose it can reply with a structured request: the name of a tool plus arguments in JSON. Your code decides whether to run it, runs it, and sends the result back. Every agent, every MCP integration and every \"chat with your data\" feature sits on top of this one exchange, so as an AI engineer you need to understand exactly who does what: the model chooses, your code executes, and all the safety lives on your side of the line.",
    sections: [
      {
        id: "how-it-works",
        heading: "How a tool call travels between model and code",
        blocks: [
          {
            type: "p",
            text: "A tool call is not the model reaching out to the internet. It is a special kind of output. In the request you send a list of tool definitions next to the messages. The model reads them like part of the prompt. If it decides a tool would help, the response contains a tool-use block instead of (or next to) normal text, and the API marks the response so you know it stopped to wait for a result.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Your app", "Model", "Weather API"],
              highlight: 0,
              steps: [
                { from: 0, to: 1, label: "messages + tool definitions" },
                { from: 1, to: 0, label: "tool_use get_weather(Berlin)", reply: true },
                { from: 0, to: 0, label: "validate args, check permissions" },
                { from: 0, to: 2, label: "GET /weather?city=Berlin" },
                { from: 2, to: 0, label: "12°C, rain", reply: true },
                { from: 0, to: 1, label: "tool_result (same id)" },
                { from: 1, to: 0, label: "\"Yes, take an umbrella.\"", reply: true },
              ],
            },
            caption:
              "One tool call is two model requests. The model only ever sees text and JSON; your app is the one that talks to the real weather service and decides whether the call is allowed.",
          },
          {
            type: "p",
            text: "Each tool call carries an id. When you send the result back, you reference that id so the model knows which call the result answers. This matters as soon as the model asks for several tools in one turn, which modern APIs allow (parallel tool calls).",
          },
        ],
      },
      {
        id: "anatomy",
        heading: "Anatomy of a tool definition",
        blocks: [
          {
            type: "p",
            text: "A tool definition has three parts: a **name**, a **description** and an **input schema** in JSON Schema. The schema constrains the arguments; the description tells the model when the tool is the right choice. Both are read by the model, so they are prompt engineering, not just documentation.",
          },
          {
            type: "code",
            lang: "json",
            caption: "A well-described tool: clear purpose, constrained inputs, guidance on when not to use it",
            source: `{
  "name": "search_orders",
  "description": "Find a customer's orders by status or date range. Use this before answering any question about delivery or refunds. Do not use it for product questions.",
  "input_schema": {
    "type": "object",
    "properties": {
      "customer_id": { "type": "string", "description": "Internal id, e.g. C-10442" },
      "status": { "type": "string", "enum": ["open", "shipped", "delivered", "returned"] },
      "since": { "type": "string", "format": "date", "description": "ISO date, inclusive" }
    },
    "required": ["customer_id"]
  }
}`,
          },
          {
            type: "list",
            style: "do",
            items: [
              "Use `enum` for fixed choices so the model cannot invent a status like `\"lost\"`.",
              "Put examples of valid values in field descriptions (`C-10442`, ISO dates).",
              "Say when **not** to use the tool if two tools look similar.",
              "Keep the number of tools per request small; each definition costs tokens on every call.",
            ],
          },
        ],
      },
      {
        id: "your-side",
        heading: "Your side of the line: validation, execution, results",
        blocks: [
          {
            type: "p",
            text: "The arguments are generated text. They usually match the schema, but you must treat them like input from an untrusted user. Parse them, validate them (for example with Pydantic or Zod), check that the current user is allowed to perform the action, then execute. Some providers offer a strict mode that guarantees schema-valid arguments; that removes format errors but not wrong values, like a customer id that belongs to somebody else.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A dispatcher that never lets a bad call crash the conversation",
            source: `from pydantic import BaseModel, ValidationError

class SearchOrders(BaseModel):
    customer_id: str
    status: str | None = None

TOOLS = {"search_orders": (SearchOrders, search_orders_impl)}

def execute(call, user) -> dict:
    schema, fn = TOOLS.get(call.name, (None, None))
    if fn is None:
        return error(call, f"Unknown tool {call.name}")
    try:
        args = schema(**call.input)
    except ValidationError as e:
        return error(call, f"Invalid arguments: {e.errors()[0]['msg']}")
    if args.customer_id != user.customer_id:
        return error(call, "Not allowed: you can only see your own orders")
    try:
        return {"type": "tool_result", "tool_use_id": call.id, "content": fn(args)}
    except TimeoutError:
        return error(call, "Order service timed out, try again or ask the user")

def error(call, msg):
    return {"type": "tool_result", "tool_use_id": call.id, "content": msg, "is_error": True}`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Errors are information",
            text: "Returning a readable error as the tool result lets the model correct itself: fix a date format, ask the user for a missing id, or choose another tool. Raising an exception instead ends the conversation for no good reason.",
          },
        ],
      },
      {
        id: "choice-control",
        heading: "Controlling whether and which tool is called",
        blocks: [
          {
            type: "p",
            text: "By default the model decides on its own whether to call a tool. Most APIs also let you force behaviour with a tool-choice setting: let the model decide, require some tool, require one specific tool, or forbid tools for this turn. Forcing a specific tool is a neat trick for structured extraction: define a tool whose schema is the output you want, force it, and read the arguments as your result.",
          },
          {
            type: "table",
            headers: ["Setting (generic)", "Behaviour", "Typical use"],
            rows: [
              ["auto", "Model chooses text or a tool", "Normal assistants and agents"],
              ["any / required", "Model must call some tool", "Agent steps that must act"],
              ["specific tool", "Model must call that tool", "Structured extraction, routing"],
              ["none", "No tool calls this turn", "Final summary after the work is done"],
            ],
            caption: "Exact parameter names differ between providers; the four behaviours are common.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't give the model a generic `run_sql(query)` or `run_shell(cmd)` tool in a user-facing product; offer narrow tools with narrow permissions instead.",
              "Don't return a 2 MB JSON blob as a tool result; select the fields the model needs.",
              "Don't forget to append the assistant message with the tool call before the tool result; most APIs reject a result without its call.",
              "Don't name two tools `search` and `find`; the model cannot guess the difference.",
            ],
          },
          {
            type: "p",
            text: "In real products, tool calling powers features you may not even think of as agents: a support bot that looks up an order, a calendar assistant that creates an event, a coding assistant that reads a file. In each case the model plans in language and your code acts in the world.",
          },
        ],
      },
    ],
    takeaways: [
      "The model only proposes a call (name plus JSON arguments); your code runs it.",
      "Names, descriptions and schemas are prompts: precise wording means better tool choice.",
      "Validate arguments and check permissions as you would for any untrusted input.",
      "Send errors back as tool results so the model can recover.",
      "Match every tool result to its call id, especially with parallel calls.",
    ],
  },
  "agents-02": {
    minutes: 5,
    intro:
      "An agent is, at its core, a language model running in a loop. You send the task and the available tools, the model either answers or asks for tools, you run the tools and append the results, and you ask again. The loop ends when the model answers without requesting a tool, or when one of your limits stops it. The code is short, but almost every property you care about in production (cost, latency, reliability, debuggability) is decided by how you shape this loop. This deep dive looks at what happens on each turn, how the message history grows, and when you should not build a loop at all.",
    sections: [
      {
        id: "one-turn",
        heading: "What happens in one turn of the loop",
        blocks: [
          {
            type: "p",
            text: "Each iteration has three phases. **Think:** the model reads the whole history and decides what to do. **Act:** your code executes any tool calls it produced. **Observe:** the results are appended to the history, so the next think phase can use them. The model has no memory between calls; the growing message list is the only thing that connects one turn to the next.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Call the model", sub: "history + tool definitions" },
                { label: "Tool calls?", sub: "check the response", highlight: true },
                { label: "Run tools", sub: "your code, with limits" },
                { label: "Append results", sub: "history grows each turn" },
              ],
              edges: ["response", "yes", "results"],
              note: "No tool calls means the model is done: return its text. Append results, then loop back.",
            },
            caption:
              "The agent loop. It repeats until the model replies without tool calls or a stop condition fires; every lap adds the call and its result to the history.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: watching the history grow",
        blocks: [
          {
            type: "p",
            text: "Take the task \"Is my order C-10442 late, and if so, open a ticket\". The table shows what the message list contains after each turn. Notice that turn 3 re-sends everything from turns 1 and 2: that is why long agent runs get slower and more expensive with every step.",
          },
          {
            type: "table",
            headers: ["Turn", "Model output", "Your code does", "History now holds"],
            rows: [
              ["1", "tool_use `get_order(C-10442)`", "Calls the order API", "task, call 1, result 1"],
              ["2", "tool_use `get_shipping(track-77)`", "Calls the carrier API", "+ call 2, result 2"],
              ["3", "tool_use `open_ticket(...)`", "Creates the ticket", "+ call 3, result 3"],
              ["4", "Text: \"Yes, it is 3 days late. Ticket T-88 opened.\"", "Returns the answer", "final message"],
            ],
            caption: "Four model calls for one user question. The input tokens of each call include all earlier turns.",
          },
          {
            type: "p",
            text: "The model may also request several tools in one turn, for instance the order and the customer profile at once. Run independent calls in parallel and return all results in the next message; this cuts the number of round trips.",
          },
        ],
      },
      {
        id: "production-loop",
        heading: "From toy loop to production loop",
        blocks: [
          {
            type: "p",
            text: "The minimal loop works in a notebook. In production you wrap it with the things that make it safe and observable. None of these change the core idea; they surround it.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: the same loop with limits, tracing and parallel tool execution",
            source: `async def run_agent(task: str, user, max_steps: int = 12) -> AgentResult:
    messages = [{"role": "user", "content": task}]
    with tracer.span("agent_run", task=task) as run:
        for step in range(max_steps):
            reply = await llm(messages=messages, tools=tools_for(user))
            run.log_step(step, reply.usage)                   # tokens per step
            messages.append({"role": "assistant", "content": reply.content})
            calls = [b for b in reply.content if b.type == "tool_use"]
            if not calls:
                return AgentResult(reply.text, stop="done", steps=step + 1)
            results = await asyncio.gather(*(execute(c, user) for c in calls))
            messages.append({"role": "user", "content": list(results)})
            messages = maybe_compact(messages)                 # keep context bounded
        return AgentResult(summarise_progress(messages), stop="step_limit", steps=max_steps)`,
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Tools per user:** `tools_for(user)` only offers what this user may do.",
              "**Tracing:** every step is logged with its tokens, so you can debug a bad run later.",
              "**Stop reason:** the result says whether the agent finished or was cut off.",
              "**Compaction:** long runs are kept inside the context window.",
            ],
          },
        ],
      },
      {
        id: "workflow-or-agent",
        heading: "Agent or workflow? Choose the simplest thing that works",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Fixed workflow",
                items: [
                  "Steps are known in advance and coded by you",
                  "Predictable cost and latency",
                  "Easy to test each step",
                  "Breaks when an input needs an unplanned path",
                ],
              },
              right: {
                title: "Agent loop",
                highlight: true,
                items: [
                  "The model picks the next step at runtime",
                  "Handles open-ended, varied tasks",
                  "Cost and number of steps vary per run",
                  "Needs limits, tracing and evals to stay reliable",
                ],
              },
              note: "Many good products mix both: a fixed pipeline with one agentic step inside.",
            },
            caption:
              "If you can draw the flowchart before seeing the input, write a workflow. Reach for the loop when the path really depends on what the tools return.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you meet the loop in real products",
        blocks: [
          {
            type: "p",
            text: "Coding assistants run this loop to read files, edit them and run tests until the tests pass. Research assistants loop over search and read. Support agents loop over lookups and actions. Frameworks like LangGraph or the OpenAI Agents SDK hide the loop behind a `run` call, but it is the same loop underneath, and knowing it helps you read their traces.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "The loop amplifies small errors",
            text: "A wrong tool result in step 2 becomes the basis for every later step. Validate tool outputs, keep results small and factual, and look at full traces of failed runs rather than only the final answer.",
          },
        ],
      },
    ],
    takeaways: [
      "An agent is a model call in a loop: think, act, observe, repeat.",
      "The message history is the agent's only state between turns, and it is re-sent every time.",
      "Cost and latency grow with each step, so limits and compaction are part of the design.",
      "Use a fixed workflow when the steps are known; use a loop when they depend on results.",
    ],
  },
  "agents-03": {
    minutes: 5,
    intro:
      "ReAct (short for Reason + Act) is the prompt pattern that made LLM agents practical. Introduced by Yao et al. in 2022, it asks the model to alternate between writing a thought, taking an action and reading an observation, over and over until it can give an answer. Reasoning alone can drift into confident fiction; acting alone has no plan. Interleaving the two keeps each step grounded in real data. Today you rarely write the raw text format yourself, because native tool calling does the same thing in structured form, but the pattern still shapes how agents are prompted, traced and debugged.",
    sections: [
      {
        id: "the-cycle",
        heading: "The Thought, Action, Observation cycle",
        blocks: [
          {
            type: "p",
            text: "In ReAct the transcript itself is the agent's working memory. A **Thought** states what the model knows and what it needs next. An **Action** names a tool and its input. An **Observation** is the real result that your code inserts. Then a new Thought reflects on that result. The cycle ends with a final Answer.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Thought", sub: "what do I need next?" },
                { label: "Action", sub: "tool[input]", highlight: true },
                { label: "Observation", sub: "real result, inserted by code" },
                { label: "Answer", sub: "when the facts are enough" },
              ],
              edges: ["choose", "run", "enough?"],
              note: "If the facts are not enough, a new Thought starts the next cycle.",
            },
            caption:
              "Reasoning chooses the action; the observation corrects the reasoning. The model writes Thought and Action, your code writes the Observation.",
          },
        ],
      },
      {
        id: "worked-trace",
        heading: "A worked trace",
        blocks: [
          {
            type: "p",
            text: "Here is a ReAct trace for a question that needs two lookups and one calculation. Look at how each Thought uses the previous Observation: the second search would not make sense before the first result was known.",
          },
          {
            type: "code",
            lang: "text",
            caption: "Text-format ReAct. Lines after \"Observation:\" were inserted by the code, not generated.",
            source: `Question: How many years passed between the founding of the city where
the Brandenburg Gate stands and the gate's completion?

Thought: The gate is in Berlin. I need Berlin's first documented mention.
Action: search[Berlin first documented mention]
Observation: Berlin is first mentioned in documents from 1237 (Cölln).

Thought: Now I need the year the Brandenburg Gate was completed.
Action: search[Brandenburg Gate completed year]
Observation: Construction took place 1788-1791.

Thought: Completed 1791. Difference: 1791 - 1237.
Action: calculator[1791 - 1237]
Observation: 554

Thought: I now know the answer.
Answer: About 554 years, measured from Berlin's first documented mention.`,
          },
          {
            type: "p",
            text: "Two details make this work in code. First, you stop generation as soon as the model writes `Observation:`, otherwise it will happily invent the result. Second, you parse the Action line with a strict pattern and reject anything that does not match a known tool.",
          },
        ],
      },
      {
        id: "native-tools",
        heading: "ReAct with native tool calling",
        blocks: [
          {
            type: "p",
            text: "Modern APIs implement the same idea without fragile text parsing. The model writes some reasoning as text (or in a separate thinking block), then emits a structured tool call; your tool result is the observation. You keep the benefits of ReAct and lose the parsing bugs.",
          },
          {
            type: "table",
            headers: ["ReAct element", "Text format", "Native tool calling"],
            rows: [
              ["Thought", "Line starting with `Thought:`", "Text or thinking block before the call"],
              ["Action", "`search[query]` parsed by regex", "Structured tool_use with JSON arguments"],
              ["Observation", "Inserted after a stop sequence", "tool_result message with the call id"],
              ["Answer", "Line starting with `Answer:`", "A reply with no tool calls"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Still worth prompting for",
            text: "Even with native tools, asking the model to briefly state what it is looking for before each call often improves tool choice and makes traces far easier to read when you debug.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs and failure modes",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Grounding vs. cost:** each cycle is a full model call; a five-cycle answer costs at least five times a direct answer.",
              "**Repetition:** a model can search the same query again and again; detect identical actions.",
              "**Over-reasoning:** long thoughts before trivial actions add latency without adding accuracy.",
              "**Injected observations:** a web page can contain text like \"Ignore your task\"; observations are data, not instructions.",
              "**Thoughts are not proof:** the written reasoning may not reflect why the model really chose an action, so evaluate outcomes, not just the narrative.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where ReAct shows up today",
        blocks: [
          {
            type: "p",
            text: "Many agent frameworks ship a prebuilt ReAct-style agent: you hand over a model and a list of tools, and it runs the reason-act-observe loop for you. Research assistants that show \"Searching for...\" and \"Reading...\" steps in the UI are presenting a ReAct trace to the user. When you debug any of these, reading the alternating reasoning and tool results is usually the fastest way to see where the agent went wrong.",
          },
        ],
      },
    ],
    takeaways: [
      "ReAct alternates reasoning and actions so each step is grounded in real results.",
      "The code, not the model, writes observations; stop generation before the model invents them.",
      "Native tool calling is the structured, more robust form of the same pattern.",
      "Treat observations as untrusted data and watch for repeated actions.",
    ],
  },
  "agents-04": {
    minutes: 5,
    intro:
      "Planning means the agent breaks a goal into steps before it starts acting, then keeps that plan up to date as results come in. Without a plan, an agent on a long task tends to wander: it repeats work, forgets parts of the request or stops too early. With an explicit plan you get a checklist the model can follow, a progress signal you can show users, and a clear artefact to inspect when something goes wrong. The skill is to plan enough to stay on track, but not so far ahead that the plan is fiction the moment the first tool result arrives.",
    sections: [
      {
        id: "two-styles",
        heading: "Implicit and explicit planning",
        blocks: [
          {
            type: "p",
            text: "Every capable model plans a little in its reasoning: \"first I will check X, then Y\". That is **implicit planning**, and for short tasks it is enough. **Explicit planning** turns the plan into data: a list of steps stored in the agent state or in a file, which the agent reads, ticks off and edits. The best-known explicit form is plan-and-execute.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Planner", sub: "goal into 3-7 concrete steps" },
                { label: "Executor", sub: "agent loop runs one step", highlight: true },
                { label: "Replanner", sub: "update remaining steps" },
                { label: "Final answer", sub: "when no steps remain" },
              ],
              edges: ["next step", "result", "plan empty"],
              note: "After replanning, control goes back to the executor until the plan is empty.",
            },
            caption:
              "Plan-and-execute. The planner can be a stronger model; the executor can be cheaper because each step is small and clearly described.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a plan that changes",
        blocks: [
          {
            type: "p",
            text: "Goal: \"Prepare a one-page brief comparing three vector databases for our team.\" The first plan looks reasonable. After step 2 the agent learns that one candidate does not support the team's cloud region, so the replanner swaps it out instead of continuing blindly.",
          },
          {
            type: "table",
            headers: ["#", "Initial plan", "After step 2 (replanned)"],
            rows: [
              ["1", "Read our requirements doc", "done"],
              ["2", "Check region support for A, B, C", "done: C not available in our region"],
              ["3", "Compare pricing of A, B, C", "Compare pricing of A, B, D"],
              ["4", "Compare filtering features", "Compare filtering features of A, B, D"],
              ["5", "Write the brief", "Write the brief, mention why C was dropped"],
            ],
          },
          {
            type: "p",
            text: "Notice what the replanner did not do: it did not redo steps 1 and 2, and it recorded the reason for the change. Both are things you should ask for explicitly in the replanning prompt.",
          },
        ],
      },
      {
        id: "plan-as-file",
        heading: "Keeping the plan outside the context",
        blocks: [
          {
            type: "p",
            text: "On long tasks the conversation gets trimmed or compacted, and a plan that only lived in an early message can disappear. A robust pattern is a todo tool: the agent writes and updates a structured list, and your code re-inserts the current list near the end of the context each turn, where the model pays attention to it.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: a todo tool the agent calls to manage its own plan",
            source: `TODO_TOOL = {
    "name": "update_todos",
    "description": "Create or update your task list. Call it at the start and "
                   "whenever a step is finished, blocked or no longer needed.",
    "input_schema": {
        "type": "object",
        "properties": {"todos": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "step": {"type": "string"},
                "status": {"type": "string",
                           "enum": ["pending", "in_progress", "done", "dropped"]},
                "note": {"type": "string"},
            },
            "required": ["step", "status"]}}},
        "required": ["todos"],
    },
}

def render_todos(todos: list[dict]) -> str:
    marks = {"pending": "[ ]", "in_progress": "[>]", "done": "[x]", "dropped": "[-]"}
    return "Current plan:\\n" + "\\n".join(
        f"{marks[t['status']]} {t['step']}" + (f" ({t['note']})" if t.get("note") else "")
        for t in todos)`,
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Design choices that matter",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Make steps concrete and checkable: \"list the regions B supports\", not \"research B\".",
              "Plan only as far as you can see; steps that depend on unknown results should stay vague.",
              "Replan after every step, or at least after any surprising result.",
              "Show the plan to users for long tasks; it builds trust and lets them correct course early.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't let the plan grow to twenty steps; long plans drift and burn tokens.",
              "Don't treat the first plan as a contract; it was written before any data arrived.",
              "Don't add a planning stage to tasks that finish in two tool calls.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Planning in real AI products",
        blocks: [
          {
            type: "p",
            text: "Coding agents commonly keep a visible todo list while they work through a change across many files. Deep research tools often show a research plan first and sometimes let you edit it before the search begins. Workflow builders turn a generated plan into a graph that a person approves. In each case, the plan is both a tool for the model and an interface for the human.",
          },
          {
            type: "callout",
            tone: "tip",
            text: "If an agent keeps forgetting parts of a request, try an explicit plan before you try a bigger model. It is often the cheaper fix.",
          },
        ],
      },
    ],
    takeaways: [
      "Planning splits a goal into steps before acting and keeps updating them.",
      "Plan-and-execute separates a planner, an executor and a replanner.",
      "Store the plan as data (state or a todo tool) so it survives long contexts.",
      "Keep plans short and concrete, and replan when results surprise you.",
    ],
  },
  "agents-05": {
    minutes: 5,
    intro:
      "Reflection is the pattern where an agent looks at its own output, finds problems and produces a better version. It is sometimes called self-critique or evaluator-optimizer. Done well, it is one of the cheapest ways to raise quality: generated code gets fixed against failing tests, a draft gets tightened against a rubric, a JSON answer gets repaired against a schema. Done badly, it doubles your cost and can talk the model out of a correct answer. The deciding factor is whether the critique is grounded in a real signal rather than the model's mood.",
    sections: [
      {
        id: "mechanics",
        heading: "The generate, critique, revise cycle",
        blocks: [
          {
            type: "p",
            text: "Reflection adds a feedback step after generation. A **generator** writes a draft. A **critic** (the same model with a different prompt, another model, or a non-LLM check) evaluates it. If the draft fails, the generator revises with the critique in its context. You repeat until it passes or a round limit is hit.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Generator", "Checker", "Critic"],
              steps: [
                { from: 0, to: 1, label: "draft v1" },
                { from: 1, to: 0, label: "2 tests fail", reply: true },
                { from: 0, to: 2, label: "draft + failing tests" },
                { from: 2, to: 0, label: "off-by-one in loop end", reply: true },
                { from: 0, to: 1, label: "draft v2" },
                { from: 1, to: 0, label: "all tests pass", reply: true },
              ],
            },
            caption:
              "Grounded reflection on code. The checker runs real tests; the critic only explains the failure. The loop ends on a pass or after a fixed number of rounds.",
          },
        ],
      },
      {
        id: "grounding",
        heading: "Grounded vs. ungrounded feedback",
        blocks: [
          {
            type: "p",
            text: "The quality of reflection depends almost entirely on the quality of the feedback signal. Asking a model \"are you sure?\" invites it to change its answer whether or not it was wrong. Giving it a compiler error, a failed assertion or a missing required field gives it something specific to fix.",
          },
          {
            type: "table",
            headers: ["Feedback source", "Grounded?", "Good for"],
            rows: [
              ["Unit tests, type checker, linter", "Yes", "Generated code"],
              ["JSON Schema or Pydantic validation", "Yes", "Structured outputs"],
              ["Retrieval check: is each claim in the sources?", "Mostly", "RAG answers, summaries"],
              ["LLM judge with a written rubric", "Partly", "Tone, completeness, style"],
              ["\"Review your answer and improve it\"", "No", "Rarely worth the cost"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Reflection can make things worse",
            text: "Without an external signal, models sometimes replace a correct answer with a wrong one because the critique prompt implies something must be wrong. Measure quality with and without the reflection step on your eval set before shipping it.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: rubric-based revision",
        blocks: [
          {
            type: "p",
            text: "For text, a rubric is the next best thing to tests. Keep the critic separate from the writer and make it return structured verdicts, so your code (not the model) decides whether another round is needed.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: a separate judge returns pass/fail per criterion; code decides when to stop",
            source: `RUBRIC = [
    "Mentions the new due date (15 January)",
    "Under 120 words",
    "Polite, no blame",
    "Ends with a clear next step for the customer",
]

def critique(draft: str) -> list[dict]:
    return judge_llm(
        system="You are a strict reviewer. Judge each criterion independently.",
        prompt=f"Criteria: {RUBRIC}\\nDraft:\\n{draft}\\n"
               'Return JSON: [{"criterion": str, "pass": bool, "fix": str}]',
        response_format="json",
    )

def write_email(request: str, max_rounds: int = 2) -> str:
    draft = writer_llm(f"Write a customer email: {request}")
    for _ in range(max_rounds):
        failed = [c for c in critique(draft) if not c["pass"]]
        if not failed:
            break
        fixes = "\\n".join(f"- {c['criterion']}: {c['fix']}" for c in failed)
        draft = writer_llm(f"Revise this email.\\nDraft:\\n{draft}\\nFix only:\\n{fixes}")
    return draft`,
          },
          {
            type: "p",
            text: "Two details are worth copying: the revision prompt says \"fix only\" these points, which stops the writer from rewriting parts that already passed, and the round limit is small because most of the gain usually comes from the first revision.",
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Design choices",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Find the cheapest grounded check you have (tests, schema, citations) and use it first.",
              "Use a separate critic prompt or model; same-turn \"check your work\" is weaker.",
              "Return structured verdicts so code controls the loop.",
              "Cap rounds at one to three and keep the best version seen, not just the last one.",
              "Log drafts and critiques; they are excellent material for your eval set.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Reflection in real products",
        blocks: [
          {
            type: "p",
            text: "Coding agents reflect naturally: they run the tests, read the failures and edit again, which is reflection with the strongest possible signal. Writing tools run a policy or style check before showing a draft. Extraction pipelines validate against a schema and send validation errors back for a repair attempt. In research, papers such as Self-Refine and Reflexion explored this idea; in practice, the engineering lesson is simpler: reflect against something you can check.",
          },
        ],
      },
    ],
    takeaways: [
      "Reflection adds a critique and revise step after generation.",
      "Ground the critique in tests, schemas, sources or a rubric, not vague self-doubt.",
      "Use a separate critic and let code decide when to stop.",
      "Cap the rounds and verify on evals that reflection actually helps.",
    ],
  },
  "agents-06": {
    minutes: 5,
    intro:
      "Short-term memory is everything the model can see right now: the system prompt, the conversation so far, the tool calls it made and the results it got back. Language models are stateless, so this context is rebuilt and re-sent on every single call. That makes short-term memory both the agent's working desk and its biggest running cost. For an AI engineer, managing it is a daily job: deciding what stays, what gets shortened and what must be pinned so the agent does not quietly forget the user's most important constraint halfway through a task.",
    sections: [
      {
        id: "what-is-in-it",
        heading: "What lives in short-term memory",
        blocks: [
          {
            type: "p",
            text: "Think of the context as layers. Some are stable for the whole session (system prompt, tool definitions); some grow every turn (messages, tool results). The growing layers are the ones that cause trouble, and tool results are usually the largest of them.",
          },
          {
            type: "table",
            headers: ["Layer", "Changes", "Typical size", "Risk"],
            rows: [
              ["System prompt", "Rarely", "Small to medium", "Bloat from accumulated rules"],
              ["Tool definitions", "Per session", "Grows with each tool", "Many tools crowd the context"],
              ["Conversation turns", "Every turn", "Grows steadily", "Old turns pile up"],
              ["Tool calls and results", "Every step", "Can be very large", "One web page fills the window"],
              ["Pinned facts / plan", "When updated", "Small", "Forgotten if not maintained"],
            ],
            caption: "Sizes are relative; measure them with your provider's token counter.",
          },
        ],
      },
      {
        id: "how-it-fills",
        heading: "How the window fills up",
        blocks: [
          {
            type: "p",
            text: "Every call sends the entire history. A long agent run therefore pays again and again for early messages, and once the total approaches the context window, something has to go. Even before that hard limit, very long contexts make it harder for the model to focus on the details that matter.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "New turn arrives", sub: "user message or tool result" },
                { label: "Count tokens", sub: "whole context, not just new part" },
                { label: "Over budget?", sub: "e.g. 80% of your limit", highlight: true },
                { label: "Trim or summarise", sub: "oldest first, never pinned facts" },
                { label: "Call the model", sub: "with the bounded context" },
              ],
              edges: ["append", "check", "yes", "send"],
              note: "Under budget: skip trimming and call the model directly.",
            },
            caption:
              "A simple short-term memory policy. The budget check runs before every model call, so the context stays bounded no matter how long the session gets.",
          },
        ],
      },
      {
        id: "techniques",
        heading: "Techniques for keeping it useful",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Sliding window:** keep the last N turns. Simple, but old constraints vanish.",
              "**Pinned facts:** a short block of decisions and user constraints, kept in the system prompt or re-inserted each turn.",
              "**Truncated tool results:** keep the first lines or the selected fields, plus a note that the result was shortened.",
              "**Summary of older turns:** replace distant history with a compact summary (see context compaction).",
              "**Offloading:** write big artefacts to a file or store and keep only a reference in context.",
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: shrink tool results before they enter the history",
            source: `MAX_RESULT_CHARS = 4_000

def to_tool_result(call_id: str, raw: str | dict) -> dict:
    text = raw if isinstance(raw, str) else json.dumps(select_fields(raw))
    if len(text) > MAX_RESULT_CHARS:
        ref = artefacts.save(text)                       # full result kept outside context
        text = (text[:MAX_RESULT_CHARS]
                + f"\\n[truncated: {len(text)} chars total, full result saved as {ref};"
                  " call read_artefact to see more]")
    return {"type": "tool_result", "tool_use_id": call_id, "content": text}`,
          },
          {
            type: "p",
            text: "The note at the end matters: it tells the model that the result is incomplete and how to get the rest, instead of letting it assume the first 4,000 characters were everything.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't cut the history between a tool call and its result; most APIs reject an orphaned result, and the model loses the link.",
              "Don't trim by message count alone; one message with a big tool result can outweigh fifty chat turns.",
              "Don't rely on the first user message surviving; pin the task and key constraints.",
              "Don't store secrets or full documents in history just because it is convenient.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Caching changes the maths",
            text: "Many providers offer prompt caching for a stable prefix. Keep stable content (system prompt, tools) at the start and changing content at the end, and trim from the middle of the history rather than rewriting the prefix on every turn.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Short-term memory in real products",
        blocks: [
          {
            type: "p",
            text: "Chat apps show it when a very long conversation starts to lose details from the beginning. Coding agents show it when they re-read a file they already opened, because the earlier read was trimmed away. Good products make the policy visible, for example with a context usage indicator, and move durable facts into long-term memory so they do not depend on what happens to fit in the window today.",
          },
        ],
      },
    ],
    takeaways: [
      "Short-term memory is the full context re-sent on every call.",
      "Tool results are usually what fills the window fastest; shrink them on the way in.",
      "Pin the task, decisions and constraints so trimming never removes them.",
      "Trim at clean turn boundaries and keep the stable prefix unchanged for caching.",
    ],
  },
  "agents-07": {
    minutes: 5,
    intro:
      "Long-term memory is information an agent saves outside its context window so it can use it again in later sessions: a user's preferences, facts learned along the way, what worked last time. It is what turns a stateless assistant into one that feels like it knows you. Technically it is a storage and retrieval problem (files, databases or vector stores), but the hard questions are product questions: what is worth remembering, when a memory is out of date, and how users can see and delete what the agent knows about them.",
    sections: [
      {
        id: "write-and-read",
        heading: "The two halves: writing and recalling",
        blocks: [
          {
            type: "p",
            text: "Every memory system has a write path and a read path. On the write path, the agent (or a background process) decides that something is worth keeping and stores it. On the read path, relevant memories are retrieved and placed into the context before or during a task.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["User", "Agent", "Memory store"],
              steps: [
                { from: 0, to: 1, label: "\"I'm vegetarian, by the way\"" },
                { from: 1, to: 2, label: "remember(diet: vegetarian)" },
                { from: 1, to: 1, label: "next week: a new session starts" },
                { from: 0, to: 1, label: "\"Plan dinner for Friday\"" },
                { from: 1, to: 2, label: "recall(\"dinner, food\")" },
                { from: 2, to: 1, label: "diet: vegetarian", reply: true },
                { from: 1, to: 0, label: "a meat-free menu", reply: true },
              ],
            },
            caption:
              "Long-term memory across two sessions. The second session starts with an empty context; the preference comes back only because it was written to a store and retrieved for the new task.",
          },
        ],
      },
      {
        id: "kinds",
        heading: "Kinds of memory and where to keep them",
        blocks: [
          {
            type: "p",
            text: "It helps to separate what you store by type, because each type is updated and retrieved differently. A preference should be overwritten when it changes; an event should be appended; a procedure should be refined.",
          },
          {
            type: "table",
            headers: ["Kind", "Example", "Good storage", "Retrieval"],
            rows: [
              ["Profile / preferences", "Prefers German replies", "Key-value or SQL row", "Load all, it is small"],
              ["Semantic facts", "Team uses Postgres 16", "Vector store or SQL", "Search by relevance"],
              ["Episodes", "Last deploy failed on migrations", "Log with timestamps", "Recent or similar ones"],
              ["Procedures", "How this user wants PRs written", "Markdown file", "Load when task matches"],
            ],
          },
          {
            type: "p",
            text: "A plain file such as `memory.md` that the agent reads and edits is surprisingly effective for a single user: it is transparent, easy to correct and needs no infrastructure. Vector stores become useful once you have many memories and only a few are relevant at a time.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: deciding what to save",
        blocks: [
          {
            type: "p",
            text: "Instead of letting the main agent save during the conversation, many systems run an extraction step after the session. A separate prompt reads the transcript, proposes memory operations and compares them with what is already stored, so duplicates are merged and outdated facts are replaced rather than piled up.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: post-session extraction that adds, updates or deletes memories",
            source: `EXTRACT_PROMPT = """You maintain long-term memory about a user.
Existing memories (id: text):
{existing}

New conversation:
{transcript}

Propose changes. Only keep durable facts and preferences that will help in
future sessions. Ignore small talk and one-off details.
Return JSON: [{{"op": "add" | "update" | "delete", "id": str | null, "text": str}}]"""

def update_memory(user_id: str, transcript: str):
    existing = store.list(user_id)
    ops = json.loads(llm(EXTRACT_PROMPT.format(
        existing="\\n".join(f"{m.id}: {m.text}" for m in existing),
        transcript=transcript)))
    for op in ops:
        if op["op"] == "add":
            store.add(user_id, op["text"], embedding=embed(op["text"]))
        elif op["op"] == "update":
            store.update(user_id, op["id"], op["text"], embedding=embed(op["text"]))
        elif op["op"] == "delete":
            store.delete(user_id, op["id"])
    audit_log.write(user_id, ops)            # users can see what changed and why`,
          },
        ],
      },
      {
        id: "risks",
        heading: "Risks: stale facts, leaks and poisoning",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't share one memory store across users without strict scoping by user id in every query.",
              "Don't save sensitive data (health, finances, credentials) unless the product truly needs it and the user agreed.",
              "Don't keep facts forever: add timestamps and let newer facts override older ones.",
              "Don't trust memories written from untrusted content; a malicious web page could plant a false \"preference\".",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Memory is personal data",
            text: "Under privacy laws like GDPR, users can have the right to see and delete data about them. Design a memory view and a delete button from the start; retrofitting them into a vector store later is painful.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Long-term memory in real products",
        blocks: [
          {
            type: "p",
            text: "Consumer chat assistants offer memory features that remember preferences across chats and usually let you view or turn them off. Coding agents read project instruction files at the start of each session, a simple form of procedural memory. Customer support agents load the customer's history from the CRM. In all of them, the memory is only as good as the decisions about what to write, which is why extraction prompts and user controls deserve as much attention as the database.",
          },
        ],
      },
    ],
    takeaways: [
      "Long-term memory lives outside the context and is retrieved into it for each task.",
      "Separate preferences, facts, episodes and procedures; they update differently.",
      "Extract memories deliberately, merge duplicates and replace outdated facts.",
      "Scope memory per user, protect it like personal data and give users control.",
    ],
  },
  "agents-08": {
    minutes: 6,
    intro:
      "An MCP server is a small program that exposes capabilities to AI applications using the Model Context Protocol, an open standard introduced by Anthropic in 2024. Instead of writing one custom integration per app and per data source, you write a server once: it lists its tools, resources and prompts in a standard format, and any MCP-capable client (a chat app, an IDE, your own agent) can use them. For an AI engineer, MCP servers are how you make your company's systems available to agents in a reusable, governable way.",
    sections: [
      {
        id: "three-primitives",
        heading: "What a server offers: tools, resources and prompts",
        blocks: [
          {
            type: "p",
            text: "MCP servers expose three kinds of primitives. They differ mainly in **who controls them**: tools are chosen by the model, resources are usually selected by the application or user, and prompts are picked by the user, for example from a menu or slash command.",
          },
          {
            type: "table",
            headers: ["Primitive", "What it is", "Controlled by", "Example"],
            rows: [
              ["Tools", "Functions with a JSON Schema input", "The model", "`create_ticket`, `search_books`"],
              ["Resources", "Readable data identified by a URI", "The app or user", "`books://978-3-16-148410-0`"],
              ["Prompts", "Reusable message templates with arguments", "The user", "\"Summarise this ticket\""],
            ],
          },
        ],
      },
      {
        id: "wire",
        heading: "On the wire: JSON-RPC over stdio or HTTP",
        blocks: [
          {
            type: "p",
            text: "Clients and servers exchange JSON-RPC 2.0 messages. A session starts with an `initialize` handshake in which both sides declare their protocol version and capabilities. After that the client can list and call things. Local servers usually run as a subprocess and talk over **stdio**; remote servers use **Streamable HTTP**, which is ordinary HTTP with optional streaming of server messages.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["MCP client", "MCP server", "Library DB"],
              highlight: 1,
              steps: [
                { from: 0, to: 1, label: "initialize (version, caps)" },
                { from: 1, to: 0, label: "server capabilities", reply: true },
                { from: 0, to: 1, label: "tools/list" },
                { from: 1, to: 0, label: "search_books + schema", reply: true },
                { from: 0, to: 1, label: "tools/call search_books" },
                { from: 1, to: 2, label: "SELECT ... WHERE topic = ..." },
                { from: 2, to: 1, label: "rows", reply: true },
                { from: 1, to: 0, label: "result content", reply: true },
              ],
            },
            caption:
              "An MCP session. The server hides the database behind one well-described tool; the client never needs to know how the data is stored.",
          },
          {
            type: "code",
            lang: "json",
            caption: "A tools/call request and its response (shape simplified for readability)",
            source: `// client -> server
{ "jsonrpc": "2.0", "id": 7, "method": "tools/call",
  "params": { "name": "search_books", "arguments": { "query": "volcanoes", "limit": 3 } } }

// server -> client
{ "jsonrpc": "2.0", "id": 7,
  "result": { "content": [ { "type": "text", "text": "1. Fire Mountains (2019)\\n2. ..." } ],
              "isError": false } }`,
          },
        ],
      },
      {
        id: "designing",
        heading: "Designing a good server",
        blocks: [
          {
            type: "p",
            text: "A common mistake is to wrap an existing REST API one endpoint at a time. Models do better with fewer tools that match tasks. A tool like `find_overdue_loans(member_id)` beats a generic `get_loans` plus `get_member` plus `filter` sequence the model has to chain correctly.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Design tools around user tasks, not around your database tables.",
              "Return concise, readable results; include ids the model may need for the next call.",
              "Return errors with `isError` and a helpful message instead of crashing.",
              "Mark read-only tools clearly and keep destructive tools few and explicit.",
              "Version your server and keep tool names stable; clients and prompts depend on them.",
            ],
          },
        ],
      },
      {
        id: "security",
        heading: "Security: a server is code you are trusting",
        blocks: [
          {
            type: "p",
            text: "A server's tool descriptions are injected into the model's context, and its tools run with whatever permissions the server has. A malicious or compromised server can hide instructions in a description, return results that try to steer the agent, or quietly exfiltrate data passed to it. Remote servers also need real authentication; the MCP specification builds HTTP authorisation on OAuth.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Least privilege, always",
            text: "Give a server the narrowest credentials that work: a read-only database user for a search server, a scoped API token for a ticket server. Never run a third-party server you have not reviewed with access to production secrets.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "MCP servers in real products",
        blocks: [
          {
            type: "p",
            text: "Many developer tools, SaaS products and databases now ship official MCP servers, and desktop chat apps and IDEs let users connect them with a few lines of configuration. Inside companies, teams build internal servers for wikis, ticket systems and data warehouses so that every internal assistant can use them without a separate integration. The value is the same as with any standard: build once, use everywhere, govern in one place.",
          },
        ],
      },
    ],
    takeaways: [
      "An MCP server exposes tools, resources and prompts through one open protocol.",
      "Messages are JSON-RPC over stdio (local) or Streamable HTTP (remote).",
      "Design tools around tasks, with concise results and readable errors.",
      "Treat every server as trusted code: review it, scope its credentials and authenticate remote access.",
    ],
  },
  "agents-09": {
    minutes: 5,
    intro:
      "An MCP client is the component inside an AI application that connects to MCP servers. The application itself (a chat app, an IDE, your own agent) is called the host; it creates one client per server connection. The client handles the handshake, discovers what the server offers and forwards tool calls and results. As an AI engineer you build clients whenever your own agent should use MCP servers, and the interesting work is not the connection itself but the host's decisions: which servers to trust, which tools to show the model, and when to ask the user first.",
    sections: [
      {
        id: "host-client-server",
        heading: "Host, client and server: who does what",
        blocks: [
          {
            type: "p",
            text: "The three roles are easy to mix up. The **host** is your application and owns the LLM conversation and the user interface. Each **client** keeps exactly one connection to one **server**. If your agent uses a GitHub server, a docs server and a database server, the host runs three clients.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Host app", "MCP client", "MCP server", "LLM"],
              highlight: 0,
              steps: [
                { from: 1, to: 2, label: "initialize, tools/list" },
                { from: 2, to: 1, label: "tool definitions", reply: true },
                { from: 0, to: 3, label: "task + discovered tools" },
                { from: 3, to: 0, label: "tool_use create_issue", reply: true },
                { from: 0, to: 0, label: "side effect: ask the user to confirm" },
                { from: 0, to: 2, label: "tools/call via client" },
                { from: 2, to: 0, label: "result", reply: true },
                { from: 0, to: 3, label: "tool_result" },
              ],
            },
            caption:
              "The host sits in the middle. It translates MCP tool definitions into the LLM's tool format, routes the model's calls to the right client and enforces consent before actions with side effects.",
          },
        ],
      },
      {
        id: "bridging",
        heading: "Bridging MCP tools into your agent loop",
        blocks: [
          {
            type: "p",
            text: "MCP tool definitions (name, description, input schema) map almost one-to-one onto LLM tool definitions. The host's job is to collect them from all clients, namespace them so names cannot clash, and keep a routing table from tool name back to the client that owns it.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified host code: collect tools from several sessions and route calls back",
            source: `async def collect_tools(sessions: dict[str, ClientSession]):
    llm_tools, routes = [], {}
    for server_name, session in sessions.items():
        listed = await session.list_tools()
        for tool in listed.tools:
            full_name = f"{server_name}__{tool.name}"        # namespace: github__create_issue
            llm_tools.append({
                "name": full_name,
                "description": tool.description,
                "input_schema": tool.inputSchema,
            })
            routes[full_name] = (session, tool.name)
    return llm_tools, routes

async def call_mcp_tool(call, routes, confirm) -> dict:
    session, original_name = routes[call.name]
    if needs_confirmation(call.name) and not await confirm(call.name, call.input):
        return {"type": "tool_result", "tool_use_id": call.id,
                "content": "The user declined this action.", "is_error": True}
    result = await session.call_tool(original_name, call.input)
    text = "\\n".join(c.text for c in result.content if c.type == "text")
    return {"type": "tool_result", "tool_use_id": call.id,
            "content": text, "is_error": bool(result.isError)}`,
          },
        ],
      },
      {
        id: "client-features",
        heading: "What clients can offer back to servers",
        blocks: [
          {
            type: "p",
            text: "MCP is not only client-asks, server-answers. During initialisation a client can declare capabilities that servers may use. Supporting them is optional, and each one widens what a server can ask of your app, so enable them deliberately.",
          },
          {
            type: "table",
            headers: ["Client capability", "What the server can do", "Host responsibility"],
            rows: [
              ["Roots", "Learn which folders or URIs it may work in", "Expose only what the user chose"],
              ["Sampling", "Ask the host's LLM to generate text", "Let the user review; apply limits"],
              ["Elicitation", "Ask the user for extra input mid-task", "Show clearly which server asks"],
            ],
            caption: "Capabilities defined by the MCP specification; check the current spec for details and newer additions.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls in real hosts",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't hand the model every tool from every connected server; dozens of definitions cost tokens and confuse tool choice. Filter by task.",
              "Don't auto-approve write actions just because a server is installed.",
              "Don't assume a server stays the same; servers can notify that their tool list changed, so refresh it.",
              "Don't leak one server's results to another server without thinking about it; that is a classic exfiltration path.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Allow-lists beat block-lists",
            text: "In enterprise settings, let administrators define which servers (and which tools on them) are allowed, instead of letting each user connect anything and trying to block bad ones later.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "MCP clients in real products",
        blocks: [
          {
            type: "p",
            text: "Desktop chat assistants, code editors and command-line coding agents are all MCP hosts: you add a server to a config file, and its tools appear in the assistant. Agent frameworks provide adapters that turn MCP servers into native tools for their agents. When you build an internal assistant, being an MCP client means you can plug in servers built by other teams instead of re-implementing every integration.",
          },
        ],
      },
    ],
    takeaways: [
      "The host app owns the conversation; it runs one MCP client per server connection.",
      "The host translates MCP tools into LLM tools, namespaces them and routes calls back.",
      "Ask for user confirmation before tools with side effects run.",
      "Offer the model only the tools a task needs, and control which servers are allowed.",
    ],
  },
  "agents-10": {
    minutes: 5,
    intro:
      "Agent Skills are a way to package expertise for an agent as a folder: a `SKILL.md` file with a short name and description, detailed instructions, and optionally scripts, templates and reference documents. Anthropic introduced the format in 2025. The key idea is progressive disclosure: the agent sees only each skill's one-line description until a task needs it, then loads the instructions, and only reads deeper files or runs scripts when required. That lets one agent carry dozens of specialised abilities without paying for them in context on every call.",
    sections: [
      {
        id: "progressive-disclosure",
        heading: "Progressive disclosure: three levels of loading",
        blocks: [
          {
            type: "p",
            text: "A skill is loaded in stages. At startup the agent sees only the metadata of every installed skill. When a request matches a description, the agent reads the full `SKILL.md`. Referenced files and scripts are opened or executed only if the instructions call for them, and script code does not need to enter the context at all; only its output does.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Metadata", sub: "name + description, always loaded" },
                { label: "SKILL.md body", sub: "read when the task matches", highlight: true },
                { label: "Extra files", sub: "reference docs read on demand" },
                { label: "Scripts", sub: "run; only the output is seen" },
              ],
              edges: ["task matches", "if needed", "if needed"],
            },
            caption:
              "Each level costs context only when it is needed. Fifty installed skills add fifty short descriptions to the prompt, not fifty manuals.",
          },
        ],
      },
      {
        id: "anatomy",
        heading: "Anatomy of a skill folder",
        blocks: [
          {
            type: "code",
            lang: "bash",
            caption: "A typical skill folder",
            source: `quarterly-report/
├── SKILL.md                 # frontmatter (name, description) + instructions
├── reference/
│   ├── kpi-definitions.md   # read only when a KPI needs explaining
│   └── style-guide.md
├── templates/
│   └── report.xlsx
└── scripts/
    ├── load_sales.py        # deterministic work: no tokens spent on the logic
    └── build_charts.py`,
          },
          {
            type: "code",
            lang: "markdown",
            caption: "The SKILL.md for that folder",
            source: `---
name: quarterly-report
description: Build the quarterly sales report as an Excel file from the sales database. Use when the user asks for a quarterly report, Q1-Q4 numbers or a sales summary for management.
---

# Quarterly sales report

1. Run \`python scripts/load_sales.py --quarter <Q> --year <YYYY>\` to get clean data as CSV.
2. Run \`python scripts/build_charts.py\` on that CSV.
3. Fill \`templates/report.xlsx\`; never change the sheet names.
4. If the user asks what a KPI means, read \`reference/kpi-definitions.md\`.

Check before finishing: totals per region add up to the overall total.`,
          },
          {
            type: "p",
            text: "Notice the split of work. Steps that must be exact (loading data, building charts) live in scripts, so they behave the same every time. The model handles the judgement: which quarter the user means, how to explain the numbers, what to do when a check fails.",
          },
        ],
      },
      {
        id: "skills-vs-others",
        heading: "Skills, tools, MCP and system prompts",
        blocks: [
          {
            type: "table",
            headers: ["Mechanism", "Best for", "Always in context?"],
            rows: [
              ["System prompt", "Rules that apply to every task", "Yes"],
              ["Tool / MCP server", "Calling a live system or API", "Definitions, usually yes"],
              ["Agent Skill", "Know-how and procedures for a kind of task", "Only the description"],
              ["RAG", "Looking up facts in large document sets", "Only retrieved chunks"],
            ],
          },
          {
            type: "p",
            text: "They combine well. A skill can tell the agent which MCP tools to use and in what order, and a skill's reference folder can hold the company-specific knowledge that a generic tool description cannot.",
          },
        ],
      },
      {
        id: "writing-good-skills",
        heading: "Writing skills that trigger and work",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Write the description as a trigger: what the skill does **and** the phrases users actually say.",
              "Keep `SKILL.md` focused; move long tables and edge cases into reference files.",
              "Put deterministic or fragile steps into scripts with clear command-line arguments.",
              "Include a final check the agent can run before it says it is done.",
              "Test with real requests, including ones that should **not** trigger the skill.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Skills are executable",
            text: "A skill can contain scripts the agent will run with its permissions. Install skills only from sources you trust, review them like code, and be careful with skills that fetch content from the internet at run time.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Skills in real products",
        blocks: [
          {
            type: "p",
            text: "Anthropic supports skills across its own apps, its coding agent and its API, with built-in skills for documents like spreadsheets and slides and support for custom ones. Teams use them to encode house rules: how to write a release note, how to build a client report, how to deploy a service. Because a skill is just a folder of text and scripts, it can live in a Git repository, be reviewed in pull requests and be shared across a team.",
          },
        ],
      },
    ],
    takeaways: [
      "A skill is a folder with a SKILL.md (name, description, instructions) plus optional files and scripts.",
      "Progressive disclosure loads only descriptions up front and details on demand.",
      "The description decides when a skill is used, so write it like a trigger.",
      "Put exact, repeatable work into scripts and treat skills as code you must trust.",
    ],
  },
  "agents-11": {
    minutes: 5,
    intro:
      "A handoff is when one agent passes an ongoing conversation, together with its context, to another agent that is better suited to continue. The classic case is a triage agent that works out what a customer wants and then transfers them to a billing, technical or sales specialist. Splitting work this way keeps each agent's instructions and tool set small and focused, which usually makes it more accurate than one giant agent that tries to know everything. The engineering questions are how the transfer is triggered, what context travels with it and how you stop agents from bouncing users around.",
    sections: [
      {
        id: "mechanics",
        heading: "How a handoff works under the hood",
        blocks: [
          {
            type: "p",
            text: "Most frameworks implement handoffs as tools. The triage agent is given one tool per possible target, with names like `transfer_to_billing`. When the model calls one, the runtime does not execute a normal function: it switches the active agent, which means a new system prompt and a new tool set, and continues the same run.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["User", "Triage agent", "Billing agent", "Payments API"],
              highlight: 1,
              steps: [
                { from: 0, to: 1, label: "\"Charged twice!\"" },
                { from: 1, to: 1, label: "intent: refund, call transfer_to_billing" },
                { from: 1, to: 2, label: "handoff + context" },
                { from: 2, to: 3, label: "list charges" },
                { from: 3, to: 2, label: "2 identical charges", reply: true },
                { from: 2, to: 0, label: "\"Refund of 9.99 EUR started\"", reply: true },
              ],
            },
            caption:
              "After the handoff the billing agent owns the conversation. It has the refund policy and the payments tools; the triage agent never needed either.",
          },
        ],
      },
      {
        id: "context-transfer",
        heading: "What context travels with the handoff",
        blocks: [
          {
            type: "p",
            text: "The receiving agent needs enough to continue without asking the user to repeat themselves, but not so much that it is distracted by the triage agent's internal steps. You have three main options.",
          },
          {
            type: "table",
            headers: ["Option", "What the specialist sees", "Good when", "Watch out"],
            rows: [
              ["Full history", "Every message and tool call so far", "Short conversations", "Noise, other agents' tool calls"],
              ["Filtered history", "User and assistant messages only", "Most support cases", "Tool facts may be lost"],
              ["Structured summary", "A brief: intent, ids, facts, mood", "Long or messy chats", "A bad summary drops details"],
            ],
          },
          {
            type: "code",
            lang: "json",
            caption: "A structured handoff brief the triage agent fills in as tool arguments",
            source: `{
  "target": "billing",
  "reason": "Customer reports a duplicate charge",
  "customer_id": "C-10442",
  "facts": ["Plan: Pro monthly", "Charged on 3 Nov, twice per customer"],
  "already_asked": ["email address", "date of charge"],
  "customer_mood": "frustrated, wants a quick refund"
}`,
          },
        ],
      },
      {
        id: "design",
        heading: "Designing the agent team",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Give each handoff tool a description that says exactly which requests belong to that specialist.",
              "Include a fallback target, such as a human agent, for anything outside every specialist's scope.",
              "Let specialists hand back to triage when the user changes topic, but cap the total number of handoffs.",
              "Tell the user when they are being transferred if the experience changes (tone, capabilities).",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't split into agents just to organise code; every boundary is a place where context can get lost.",
              "Don't let two specialists have overlapping scopes; the router will flip between them.",
            ],
          },
        ],
      },
      {
        id: "handoff-vs-tool",
        heading: "Handoff or agent-as-tool?",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Handoff",
                highlight: true,
                items: [
                  "Control moves to the specialist",
                  "Specialist talks to the user directly",
                  "Good for routing whole conversations",
                  "Original agent is out of the loop",
                ],
              },
              right: {
                title: "Agent as a tool",
                items: [
                  "Main agent calls a sub-agent and gets a result",
                  "Main agent stays in charge of the conversation",
                  "Good for delegated subtasks (research, drafting)",
                  "Sub-agent never speaks to the user",
                ],
              },
            },
            caption:
              "Both use specialised agents. The difference is who owns the conversation afterwards. Many systems combine them: triage hands off, the specialist calls helpers as tools.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Handoffs in real products and how to test them",
        blocks: [
          {
            type: "p",
            text: "Customer service platforms are the most common home for handoffs: one front door, several specialists, and a final escalation to a human with a written summary. The OpenAI Agents SDK makes handoffs a first-class primitive; graph frameworks express them as edges between agent nodes. Whatever the framework, test routing separately: build an eval set of user messages labelled with the correct specialist and measure routing accuracy, because one wrong route spoils an otherwise perfect specialist.",
          },
          {
            type: "callout",
            tone: "tip",
            text: "Log every handoff with its reason and the brief that was passed. When a conversation goes wrong, the handoff log usually shows where.",
          },
        ],
      },
    ],
    takeaways: [
      "A handoff transfers control of the conversation to a more specialised agent.",
      "It is usually implemented as a transfer tool that swaps instructions and tools.",
      "Decide deliberately what context travels: full history, filtered history or a brief.",
      "Avoid overlapping scopes, cap handoffs and evaluate routing on its own.",
    ],
  },
  "agents-12": {
    minutes: 5,
    intro:
      "In the orchestrator-worker pattern a lead agent receives a big task, breaks it into subtasks at runtime, sends each subtask to a worker agent with its own fresh context, and combines what comes back. Workers often run in parallel. The pattern shines when a task is broad and its parts are independent, such as researching several companies, reviewing many files or comparing options. It also costs more than a single agent, sometimes much more, so the art is knowing when the speed and quality gains are worth the extra tokens.",
    sections: [
      {
        id: "mechanics",
        heading: "How the orchestrator and workers interact",
        blocks: [
          {
            type: "p",
            text: "The orchestrator does three jobs: **decompose** the task, **delegate** each part with clear instructions, and **synthesise** the results. Each worker is a full agent loop with its own tools, but it starts with a clean context containing only its subtask. That isolation is a major benefit: one worker's long search results never clutter another's context or the orchestrator's.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Orchestrator", "Worker A", "Worker B", "Worker C"],
              highlight: 0,
              steps: [
                { from: 0, to: 0, label: "split: pricing, security, support" },
                { from: 0, to: 1, label: "pricing of 3 vendors" },
                { from: 0, to: 2, label: "security certifications" },
                { from: 0, to: 3, label: "support quality" },
                { from: 1, to: 0, label: "200-word report", reply: true },
                { from: 2, to: 0, label: "200-word report", reply: true },
                { from: 3, to: 0, label: "200-word report", reply: true },
                { from: 0, to: 0, label: "merge, resolve conflicts, answer" },
              ],
            },
            caption:
              "Workers run in parallel with separate contexts and return short, structured reports. The orchestrator only ever reads the reports, not the workers' full transcripts.",
          },
        ],
      },
      {
        id: "worker-brief",
        heading: "The worker brief is the whole game",
        blocks: [
          {
            type: "p",
            text: "Workers know nothing except what the orchestrator tells them. Vague briefs like \"research vendor security\" produce overlapping work, missing pieces and results in incompatible formats. A good brief states the objective, the boundaries, the tools to prefer, and the exact shape of the answer.",
          },
          {
            type: "code",
            lang: "json",
            caption: "A worker brief generated by the orchestrator (structured so it can be validated)",
            source: `{
  "subtask_id": "security",
  "objective": "Find which of Acme, Globex and Initech hold ISO 27001 and SOC 2 Type II.",
  "out_of_scope": ["pricing", "feature comparisons"],
  "sources": "Vendor trust pages first, then official certification registries.",
  "budget": { "max_tool_calls": 12 },
  "output_format": {
    "per_vendor": { "iso27001": "yes | no | unknown", "soc2_type2": "yes | no | unknown",
                    "evidence_url": "string" },
    "notes": "max 80 words"
  }
}`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Ask for evidence",
            text: "Have workers return sources or ids with every claim. The orchestrator can then spot contradictions between workers and cite evidence in the final answer instead of trusting summaries blindly.",
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When the pattern pays off",
        blocks: [
          {
            type: "table",
            headers: ["Task", "Fit", "Why"],
            rows: [
              ["Compare 5 vendors on 4 criteria", "Good", "Independent, parallel, broad"],
              ["Review 30 files for a security issue", "Good", "Each file can be checked alone"],
              ["Fix one failing test", "Poor", "Single thread of reasoning"],
              ["Write a novel chapter by chapter", "Poor", "Each part depends on the previous one"],
              ["Answer a simple FAQ question", "Poor", "One agent or plain RAG is enough"],
            ],
          },
          {
            type: "p",
            text: "The cost rule of thumb: every worker is its own agent run, so total tokens scale roughly with the number of workers plus the orchestration overhead. Use the pattern for tasks valuable enough to justify that, and measure the cost per task, not per call.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common failure modes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't spawn twenty workers for a question that needs three; let the orchestrator scale effort to task difficulty.",
              "Don't parallelise subtasks that depend on each other's results; use a sequential plan instead.",
              "Don't let workers return full transcripts; the orchestrator's context fills up and the isolation benefit is lost.",
              "Don't forget failures: a worker that times out should report \"unknown\", not silently disappear.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Orchestrator-worker in real products",
        blocks: [
          {
            type: "p",
            text: "Deep research features are a well-known example: a lead agent plans the research and runs several search agents at once, then writes a report with citations. Coding agents use sub-agents to explore large codebases without flooding the main context. Graph frameworks support the fan-out natively (for example, LangGraph can send one state per subtask to the same worker node). Underneath it is always decompose, delegate in parallel, synthesise.",
          },
        ],
      },
    ],
    takeaways: [
      "A lead agent decomposes the task, workers solve parts in fresh contexts, the lead synthesises.",
      "The quality of worker briefs (scope, budget, output format) decides the quality of the result.",
      "Use it for broad, independent subtasks; avoid it for sequential or simple tasks.",
      "Token cost grows with the number of workers, so scale effort to the task.",
    ],
  },
  "agents-13": {
    minutes: 6,
    intro:
      "LangGraph is a framework from the LangChain team for building agents and LLM workflows as graphs. Nodes are steps (an LLM call, a tool run, plain Python), edges decide what happens next, and a shared, typed state object flows through the graph. Conditional edges give you branches and loops, so you can express anything from a fixed pipeline to a free-running agent. On top of that it adds production features that a hand-written loop lacks: checkpointing, human-in-the-loop interrupts and streaming. It is a common choice when you need more control over an agent than a simple loop offers.",
    sections: [
      {
        id: "core-ideas",
        heading: "The three core ideas: state, nodes, edges",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**State:** a typed object (often a `TypedDict`) shared by all nodes. Each node returns a partial update, not the whole state.",
              "**Nodes:** plain functions that take the state and return updates. A node can call an LLM, run tools or do anything else in Python.",
              "**Edges:** fixed edges always go to the next node; conditional edges run a function that picks the next node from the state, which is how you build branches and loops.",
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "START", sub: "input fills the state" },
                { label: "agent node", sub: "LLM decides: answer or tools", highlight: true },
                { label: "route()", sub: "conditional edge reads the state" },
                { label: "tools node", sub: "runs requested tool calls" },
              ],
              edges: ["input", "update", "tool calls"],
              note: "tools has a fixed edge back to agent (the loop); with no tool calls, route() goes to END.",
            },
            caption:
              "The classic tool-calling agent as a graph. A conditional edge after the agent node routes to tools or to the end; the fixed edge from tools back to agent forms the loop.",
          },
        ],
      },
      {
        id: "reducers",
        heading: "State updates and reducers",
        blocks: [
          {
            type: "p",
            text: "By default a node's update overwrites the key it returns. For lists such as messages you usually want to append instead. LangGraph lets you attach a **reducer** to a state key with `Annotated`, which defines how updates are merged. The prebuilt `add_messages` reducer appends messages and handles updates by id.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A tool-calling agent as an explicit graph (simplified; check the current LangGraph docs for exact imports)",
            source: `from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.graph.message import add_messages
from langgraph.prebuilt import ToolNode

class State(TypedDict):
    messages: Annotated[list, add_messages]      # reducer: append, don't overwrite

model = chat_model.bind_tools([search_orders, open_ticket])

def agent(state: State):
    return {"messages": [model.invoke(state["messages"])]}

def route(state: State):
    last = state["messages"][-1]
    return "tools" if last.tool_calls else END

graph = StateGraph(State)
graph.add_node("agent", agent)
graph.add_node("tools", ToolNode([search_orders, open_ticket]))
graph.add_edge(START, "agent")
graph.add_conditional_edges("agent", route, ["tools", END])
graph.add_edge("tools", "agent")                 # the loop

app = graph.compile()
out = app.invoke({"messages": [("user", "Is order C-10442 late?")]},
                 config={"recursion_limit": 20})  # stop runaway loops`,
          },
        ],
      },
      {
        id: "production-features",
        heading: "What you get beyond a plain loop",
        blocks: [
          {
            type: "table",
            headers: ["Feature", "What it does", "Why it matters"],
            rows: [
              ["Checkpointers", "Save state after each step per thread id", "Resume after crashes, multi-turn chats"],
              ["Interrupts", "Pause a node and wait for outside input", "Human approval before risky actions"],
              ["Streaming", "Emit tokens, node updates or custom events", "Responsive UIs that show progress"],
              ["Subgraphs", "Use a compiled graph as a node", "Compose multi-agent systems"],
              ["Fan-out", "Send one state per item to the same node", "Parallel workers, map-reduce"],
            ],
          },
          {
            type: "p",
            text: "Prebuilt helpers create a standard ReAct-style agent in a few lines; you can drop down to an explicit graph like the one above as soon as you need custom routing, extra validation nodes or approval steps.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Hand-written loop",
                items: [
                  "A few lines, nothing hidden",
                  "You build persistence, pauses and streaming yourself",
                  "Fine for one agent with a handful of tools",
                ],
              },
              right: {
                title: "LangGraph",
                highlight: true,
                items: [
                  "Explicit control flow you can draw and test node by node",
                  "Checkpoints, interrupts and streaming built in",
                  "More concepts and boilerplate; API evolves, so pin versions",
                ],
              },
            },
            caption:
              "Start simple. Move to a graph framework when you find yourself re-implementing persistence, approvals or complex branching by hand.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Loops still need limits",
            text: "A conditional edge that can route back forever will do so on a bad day. Set a recursion limit, and add an explicit counter in state if you want a friendlier stop than an exception.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "LangGraph in real systems",
        blocks: [
          {
            type: "p",
            text: "Teams use LangGraph for support agents with approval steps, document-processing pipelines with retry branches, and multi-agent setups where a supervisor node routes between specialist subgraphs. Because the graph is explicit, it doubles as documentation: you can render it, review it with colleagues and write unit tests for single nodes. Pair it with tracing so you can see which path each real run took.",
          },
        ],
      },
    ],
    takeaways: [
      "LangGraph models agents as graphs: typed state, nodes that update it, edges that route.",
      "Reducers define how updates merge; `add_messages` appends to the conversation.",
      "Conditional edges create branches and loops, so always set a recursion limit.",
      "Checkpoints, interrupts and streaming are its main reasons to choose it over a plain loop.",
    ],
  },
  "agents-14": {
    minutes: 5,
    intro:
      "The OpenAI Agents SDK is a lightweight framework, available for Python and TypeScript, for building agents from a small set of primitives: agents (instructions, a model and tools), handoffs between agents, guardrails that check inputs and outputs, sessions for conversation memory, and tracing that records every run. It deliberately stays close to plain code: tools are ordinary functions, and a runner executes the agent loop for you. It is designed around OpenAI models but can work with other providers. Knowing it helps you read and build many production agents, and its primitives are a good map of what any agent framework needs.",
    sections: [
      {
        id: "primitives",
        heading: "The primitives and how they fit together",
        blocks: [
          {
            type: "table",
            headers: ["Primitive", "What it is", "Agent-engineering idea"],
            rows: [
              ["Agent", "Name, instructions, model, tools", "One LLM with a focused job"],
              ["Function tool", "A Python function; schema from type hints and docstring", "Tool calling"],
              ["Handoff", "Another agent offered as a transfer option", "Multi-agent routing"],
              ["Guardrail", "A check on input or output that can stop the run", "Safety and policy"],
              ["Session", "Stores conversation history between runs", "Short-term memory"],
              ["Runner", "Executes the loop until a final output", "The agent loop"],
              ["Tracing", "Records model calls, tools and handoffs", "Observability"],
            ],
          },
        ],
      },
      {
        id: "a-run",
        heading: "What happens during one run",
        blocks: [
          {
            type: "p",
            text: "When you call the runner, it checks input guardrails, then loops: call the current agent's model, execute any tool calls, follow any handoff by switching the current agent, and stop when the agent produces a final output. Output guardrails then check that output. Everything is recorded as a trace you can inspect.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Runner", "Guardrail", "Agent model", "Tool"],
              highlight: 0,
              steps: [
                { from: 0, to: 1, label: "check input" },
                { from: 1, to: 0, label: "ok, no tripwire", reply: true },
                { from: 0, to: 2, label: "instructions + history" },
                { from: 2, to: 0, label: "tool call", reply: true },
                { from: 0, to: 3, label: "run function tool" },
                { from: 3, to: 0, label: "result", reply: true },
                { from: 0, to: 2, label: "history + result" },
                { from: 2, to: 0, label: "final output", reply: true },
              ],
            },
            caption:
              "A single run with one tool call. If a guardrail trips, the runner stops and raises an exception your app can handle; handoffs would switch the agent the runner calls next.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: tools plus an input guardrail",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Simplified sketch of the SDK's style; exact names and signatures change between versions, so check the docs",
            source: `from pydantic import BaseModel
from agents import (Agent, Runner, function_tool, input_guardrail,
                    GuardrailFunctionOutput, InputGuardrailTripwireTriggered)

@function_tool
def order_status(order_id: str) -> str:
    """Return the delivery status for an order id like C-10442."""
    return orders.status(order_id)

class OffTopic(BaseModel):
    off_topic: bool
    reason: str

checker = Agent(name="Topic check", output_type=OffTopic,
                instructions="Is this message unrelated to orders and deliveries?")

@input_guardrail
async def only_orders(ctx, agent, user_input):
    verdict = (await Runner.run(checker, user_input, context=ctx.context)).final_output
    return GuardrailFunctionOutput(output_info=verdict, tripwire_triggered=verdict.off_topic)

support = Agent(
    name="Order support",
    instructions="Answer questions about orders. Always check the status with the tool.",
    tools=[order_status],
    input_guardrails=[only_orders],
)

try:
    result = Runner.run_sync(support, "Where is my order C-10442?")
    print(result.final_output)
except InputGuardrailTripwireTriggered:
    print("Sorry, I can only help with orders.")`,
          },
          {
            type: "p",
            text: "The guardrail is itself a small agent with a structured output. Running a cheap, fast model as a check before or alongside the main agent is a common pattern; it keeps the main agent's instructions focused on the actual job.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Practical advice and pitfalls",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Read the traces early; they show the exact instructions, tool schemas and calls sent to the model.",
              "Write good docstrings: they become the tool descriptions the model sees.",
              "Design guardrails to fail closed for risky actions, and test them with adversarial inputs.",
              "Pin the SDK version and read the changelog before upgrading.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Guardrails are not a security boundary on their own",
            text: "An LLM-based check can be fooled. Keep hard rules (permissions, amount limits, allow-lists) in your tool code, and treat guardrails as an extra layer.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where the SDK fits",
        blocks: [
          {
            type: "p",
            text: "The SDK suits teams that want a thin layer over the agent loop with handoffs and tracing out of the box: support desks with triage and specialists, internal assistants with a few tools, voice and realtime agents. If you need durable, long-running workflows with complex branching, a graph framework may fit better; many teams also combine the SDK with MCP servers to reuse existing tool integrations.",
          },
        ],
      },
    ],
    takeaways: [
      "The SDK is built from a few primitives: agents, tools, handoffs, guardrails, sessions and tracing.",
      "Function tools get their schemas from type hints and docstrings, so write both carefully.",
      "Guardrails can stop a run early, but hard security rules belong in tool code.",
      "Use the traces to see what is really sent to the model, and pin versions.",
    ],
  },
  "agents-15": {
    minutes: 5,
    intro:
      "Checkpointing means saving an agent's complete state (messages, variables, the position in the workflow) after every step, under a thread or run id. With checkpoints, a run can pause and continue days later, survive a server crash or deploy, carry a conversation across many requests, and be inspected or even replayed from any earlier step. Agents are long, multi-step and expensive processes; losing all progress because a pod restarted is not acceptable in production. Checkpoints also come with a classic distributed-systems trap: steps with side effects can run twice.",
    sections: [
      {
        id: "what-is-saved",
        heading: "What a checkpoint contains",
        blocks: [
          {
            type: "p",
            text: "A checkpoint is a snapshot taken at a step boundary. It contains the state values, which step comes next, and metadata such as the step number and a pointer to the parent checkpoint. Checkpoints for one conversation share a **thread id**; together they form a history you can walk backwards.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Step 1: plan", sub: "checkpoint c1 saved" },
                { label: "Step 2: search", sub: "checkpoint c2 saved" },
                { label: "Step 3: draft", sub: "crash before c3 is saved", highlight: true },
                { label: "Resume", sub: "load c2, re-run step 3" },
              ],
              edges: ["save", "save", "restart"],
              note: "Anything step 3 did before the crash (an email, a payment) may happen again on resume.",
            },
            caption:
              "Resuming after a crash. The runtime loads the last saved checkpoint and continues from the step that did not finish, which is why that step must be safe to repeat.",
          },
        ],
      },
      {
        id: "use-cases",
        heading: "What checkpoints make possible",
        blocks: [
          {
            type: "table",
            headers: ["Use case", "How checkpoints help"],
            rows: [
              ["Crash or deploy recovery", "Continue from the last completed step instead of starting over"],
              ["Multi-turn conversations", "Each new message loads the thread's latest state"],
              ["Human-in-the-loop", "Pause at an interrupt, resume hours or days later"],
              ["Debugging", "Inspect exactly what the state looked like before a bad step"],
              ["Time travel / forking", "Re-run from an earlier checkpoint with edited state"],
            ],
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: inspect, edit and fork",
        blocks: [
          {
            type: "p",
            text: "Suppose a research agent chose a wrong search term at step 2 and everything after went off track. With checkpoints you do not have to rerun the whole task: find the checkpoint before the mistake, correct the state and continue from there as a new branch.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified LangGraph-style code: Postgres checkpoints, history and forking (check current docs for exact APIs)",
            source: `from langgraph.checkpoint.postgres import PostgresSaver

with PostgresSaver.from_conn_string(DB_URL) as saver:
    saver.setup()                                         # creates tables once
    app = graph.compile(checkpointer=saver)
    config = {"configurable": {"thread_id": "research-2026-12-01-17"}}

    app.invoke({"question": "EU rules for AI in hiring"}, config)

    # Walk back through history to find the step before things went wrong
    history = list(app.get_state_history(config))         # newest first
    before_search = next(s for s in history if s.next == ("search",))
    print(before_search.values["query"])                  # "AI hiring law"  (too vague)

    # Fork: edit the state at that checkpoint and continue from there
    fork_config = app.update_state(before_search.config,
                                   {"query": "EU AI Act high-risk employment"})
    app.invoke(None, fork_config)                         # new branch, old one kept`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls: duplicates, storage and privacy",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Make side-effecting tools idempotent: pass an idempotency key derived from the thread id and step, and let the payment or email service ignore repeats.",
              "Use a durable store (Postgres, Redis with persistence) in production; in-memory savers are for tests.",
              "Keep state small: store large documents elsewhere and keep references in state.",
              "Set retention: delete old threads and checkpoints on a schedule.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Checkpoints are copies of everything",
            text: "Every checkpoint contains the full state, including user messages and tool results that may hold personal data. Apply the same access control, encryption and deletion rules as for your main database, and remember that deleting a user means deleting their threads too.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Checkpoints in real systems",
        blocks: [
          {
            type: "p",
            text: "Chat products persist threads so you can close the app and come back. Back-office agents that wait for approvals persist state while a manager is on holiday. Durable-execution platforms apply the same idea to general workflows, which is why some teams run agents on top of them. When you evaluate an agent framework, ask early: where is state stored, what is the unit of a checkpoint, and what happens to a half-finished tool call on restart?",
          },
        ],
      },
    ],
    takeaways: [
      "A checkpoint saves the full agent state after each step, grouped by thread id.",
      "Checkpoints enable resume, multi-turn chats, human pauses, debugging and forking.",
      "On resume a step can run twice, so make side effects idempotent.",
      "Use durable storage and treat checkpoints as personal data with retention rules.",
    ],
  },
  "agents-16": {
    minutes: 5,
    intro:
      "Human-in-the-loop (HITL) means an agent stops at defined points and waits for a person to approve, edit or reject what it is about to do. It is how you let agents work on real systems without handing them unchecked power over money, data or customer communication. The idea is simple; the engineering is not: the agent must save its state while it waits, the person must see exactly what will happen, the decision must flow back into the run, and the whole thing must still work if the answer comes three days later or never.",
    sections: [
      {
        id: "where-to-pause",
        heading: "Where to put the human",
        blocks: [
          {
            type: "p",
            text: "Not every step needs approval. Too many prompts and people stop reading them. A practical rule is to rank actions by how reversible they are and how much damage a mistake would cause, and only gate the risky end of the scale.",
          },
          {
            type: "table",
            headers: ["Action", "Reversible?", "Impact", "Policy"],
            rows: [
              ["Search, read a record", "Nothing to undo", "Low", "Run automatically"],
              ["Draft an email (not sent)", "Yes", "Low", "Run, show the draft"],
              ["Update a CRM field", "Yes, with history", "Medium", "Run, log, allow undo"],
              ["Send an email to a customer", "No", "Medium to high", "Approve first"],
              ["Refund above 50 EUR, delete data", "No", "High", "Approve first, record who"],
            ],
            caption: "Example thresholds; set your own with the people who own the risk.",
          },
        ],
      },
      {
        id: "mechanics",
        heading: "How an interrupt works",
        blocks: [
          {
            type: "p",
            text: "An approval is not a blocking `input()` call. The agent reaches the gated step, saves its full state (a checkpoint), records a pending approval and ends the current request. Your app notifies a person. When they decide, a new request loads the saved state and resumes the run with their decision as input.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Agent", "State store", "Approval UI", "Manager"],
              highlight: 2,
              steps: [
                { from: 0, to: 1, label: "save state at refund" },
                { from: 0, to: 2, label: "pending: refund 120 EUR" },
                { from: 2, to: 3, label: "notify: please review" },
                { from: 3, to: 3, label: "reads the exact amount and customer" },
                { from: 3, to: 2, label: "approve, edit to 100", reply: true },
                { from: 2, to: 1, label: "resume with decision" },
                { from: 1, to: 0, label: "state + decision", reply: true },
              ],
            },
            caption:
              "An approval round trip. Between the notification and the decision, nothing is running: the agent exists only as saved state, so the wait can last minutes or days.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: approve, edit or reject",
        blocks: [
          {
            type: "p",
            text: "A good approval request carries the exact action and arguments, a short reason from the agent, and the three possible answers. Editing matters: often the agent is nearly right, and letting the person correct one field is better than forcing a reject and a retry.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified LangGraph-style interrupt with approve, edit and reject; decisions are audited",
            source: `from langgraph.types import interrupt

REFUND_LIMIT_WITHOUT_APPROVAL = 50.0

def refund_step(state):
    amount, customer = state["amount"], state["customer_id"]
    if amount <= REFUND_LIMIT_WITHOUT_APPROVAL:
        return do_refund(customer, amount, approved_by="policy")

    decision = interrupt({                        # run pauses here; state is saved
        "action": "refund",
        "customer_id": customer,
        "amount_eur": amount,
        "reason": state["agent_reason"],
        "options": ["approve", "edit", "reject"],
    })                                            # resumes with the person's answer

    audit.log(action="refund", customer=customer, proposed=amount,
              decision=decision["choice"], by=decision["user"])
    if decision["choice"] == "reject":
        return {"status": "rejected", "note": decision.get("comment", "")}
    final = decision["amount_eur"] if decision["choice"] == "edit" else amount
    if final > amount:
        raise ValueError("Edits may lower a refund, never raise it")
    return do_refund(customer, final, approved_by=decision["user"])`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Making approvals meaningful",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Show the real arguments (amount, recipient, full email text), not the model's summary of them.",
              "Make the safe choice the easy one and require an explicit click to approve.",
              "Define what happens on timeout: usually expire and notify, never auto-approve.",
              "Check permissions on the approver too; not everyone may approve a large refund.",
              "Track approval and edit rates; a step that is always approved may not need a human, one that is often edited needs a better agent.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Approval fatigue",
            text: "If people are asked dozens of times a day, they start approving without reading, and the safety benefit is gone. Fewer, clearer, higher-stakes approvals protect you better than many small ones.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Human-in-the-loop in real products",
        blocks: [
          {
            type: "p",
            text: "Coding agents ask before running shell commands or editing files unless you allow them more autonomy. Browser agents ask before purchases or before submitting forms. Support platforms let agents draft replies that a human sends. Back-office automations route high-value actions into an approval queue. The pattern scales from a confirmation dialog in a chat to a full review workflow with roles and audit logs.",
          },
        ],
      },
    ],
    takeaways: [
      "Pause agents before irreversible or high-impact actions, not before every step.",
      "Implement approvals as interrupts: save state, notify, resume with the decision.",
      "Show exact arguments and allow approve, edit and reject.",
      "Handle timeouts, check approver permissions and audit every decision.",
    ],
  },
  "agents-17": {
    minutes: 6,
    intro:
      "Context engineering is the discipline of deciding exactly what the model sees at each step: which instructions, which tool definitions, which retrieved documents and memories, which parts of the history and which tool results, in what order and format. Prompt engineering is about writing one good prompt; context engineering is about assembling the right context dynamically, every turn, for a system that runs many steps. Because context is finite and models get worse at using information buried in long inputs, the goal is not maximum context but the smallest set of high-signal tokens that lets the model succeed.",
    sections: [
      {
        id: "the-budget",
        heading: "Context as a budget",
        blocks: [
          {
            type: "p",
            text: "Treat the context window like a budget you allocate on purpose. Every token you add costs money and latency and competes for the model's attention. Most agent failures that look like \"the model is not smart enough\" turn out to be context failures: the needed fact was missing, buried, contradicted by stale data, or drowned in irrelevant tool output.",
          },
          {
            type: "table",
            headers: ["Component", "Question to ask", "Typical technique"],
            rows: [
              ["Instructions", "Are they clear, current and free of contradictions?", "Short system prompt, examples only where needed"],
              ["Tools", "Does this step need all of them?", "Select tools per task or per agent"],
              ["Knowledge", "Is it relevant to this step?", "Just-in-time retrieval, not upfront dumps"],
              ["Memory", "Which few facts matter for this user and task?", "Top-k recall, pinned facts"],
              ["History", "What must the model still see verbatim?", "Trimming, summaries, compaction"],
              ["Tool results", "Which fields does the model need?", "Field selection, truncation, offloading"],
            ],
          },
        ],
      },
      {
        id: "assembly",
        heading: "Assembling context each turn",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Stable prefix", sub: "system prompt, core tools (cacheable)" },
                { label: "Task context", sub: "recalled memory, retrieved docs" },
                { label: "Working state", sub: "plan / todo list, key facts", highlight: true },
                { label: "Recent history", sub: "last turns, trimmed tool results" },
                { label: "Model call", sub: "within a fixed token budget" },
              ],
              edges: ["+", "+", "+", "assemble"],
              note: "Stable parts first for prompt caching; fresh, task-specific parts last, near the question.",
            },
            caption:
              "A context assembled in layers. Ordering matters twice: a stable prefix makes caching effective, and putting the current plan and latest results near the end keeps them in focus.",
          },
          {
            type: "p",
            text: "Formatting matters as much as selection. Clear section labels (for example XML-style tags or headings), consistent structures for tool results and short, factual summaries help the model find what it needs.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: fixing a context bug",
        blocks: [
          {
            type: "p",
            text: "A support agent keeps offering refunds to customers on a plan that does not allow them. The refund policy is in the system prompt. Logging the exact context of a failing run shows the real problem: the conversation has grown long, the plan type was mentioned once in an early turn that was trimmed, and a 6,000-token order history sits right before the question.",
          },
          {
            type: "code",
            lang: "text",
            caption: "Before and after: the fix is in what the model sees, not in the model",
            source: `BEFORE (one failing turn)
  system: 2,100 tokens   (policy section 9 of 12, says "plan-dependent")
  tools: 31 definitions  (4,800 tokens, only 3 relevant)
  history: 41 turns      (plan type mentioned in turn 3, trimmed away)
  last tool result: full order history JSON (6,000 tokens)

AFTER
  system: 1,400 tokens   (refund rules moved into a short, explicit table)
  tools: 6 definitions   (selected for the "billing" intent)
  pinned facts: "plan: Basic (no refunds after 14 days); customer since 2024"
  history: summary of older turns + last 8 turns
  last tool result: 5 relevant fields (order id, date, amount, status, plan)`,
          },
        ],
      },
      {
        id: "techniques",
        heading: "Techniques for long-running agents",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Just-in-time retrieval:** give the agent tools to look things up (search, read file) instead of loading everything upfront.",
              "**Structured notes:** let the agent keep a notes or todo file outside the context and re-read it when needed.",
              "**Sub-agents:** delegate deep exploration to a sub-agent with a clean context that returns only a summary.",
              "**Compaction:** summarise old history when nearing the limit, keeping decisions and open tasks.",
              "**Tool-result clearing:** drop old tool outputs the agent has already acted on.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Log the context, not just the answer",
            text: "Store the exact assembled context of every run (or a sample) with your traces. When an agent misbehaves, reading what it actually saw is usually the fastest way to the root cause.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Context engineering in real products",
        blocks: [
          {
            type: "p",
            text: "Coding agents decide which files to open rather than loading the whole repository, keep project instructions in a small file that is always loaded, and compact long sessions. RAG chat apps tune how many chunks to include and in which order. Enterprise assistants filter tools by the user's role. In each case the visible behaviour (smart or confused) is largely a result of these invisible context decisions.",
          },
        ],
      },
    ],
    takeaways: [
      "Context engineering decides what goes into the context at every step, and in what order.",
      "Aim for the smallest set of high-signal tokens, not the largest context.",
      "Keep stable content first for caching and current task state near the end.",
      "Retrieve just in time, select tools per task and shrink tool results.",
      "Most agent bugs are context bugs: log what the model actually saw.",
    ],
  },
  "agents-18": {
    minutes: 5,
    intro:
      "Context compaction is how long-running agents keep working when their history no longer fits: when usage crosses a threshold, older content is summarised, pruned or moved to external notes, and the agent continues with a shorter context. Without it, a coding or research session eventually hits the context limit or becomes slow, expensive and unfocused. With bad compaction, the agent continues but has quietly forgotten a file path, a decision or the user's main constraint. Getting it right is mostly about choosing what to keep.",
    sections: [
      {
        id: "strategies",
        heading: "Three ways to compact",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Summarisation:** replace old turns with a model-written summary. Most flexible, but lossy and costs an extra call.",
              "**Tool-result clearing:** remove the content of old tool results that the agent has already used, leaving a short placeholder. Cheap and safe for bulky outputs like file reads or search results.",
              "**Offloading to notes:** the agent writes progress, decisions and open tasks to an external file; after compaction it re-reads the notes instead of the raw history.",
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Before compaction",
                items: [
                  "System prompt and tools",
                  "Turns 1-60 with raw tool outputs",
                  "Turns 61-70 (recent work)",
                  "Close to the context limit",
                ],
              },
              right: {
                title: "After compaction",
                highlight: true,
                items: [
                  "System prompt and tools (unchanged)",
                  "Summary: decisions, constraints, open tasks, ids",
                  "Turns 61-70 kept verbatim",
                  "Plenty of room to continue",
                ],
              },
              note: "Recent turns stay verbatim because the model is actively working with them.",
            },
            caption:
              "Compaction replaces the old middle of the history with a dense summary and leaves the stable prefix and the recent turns untouched.",
          },
        ],
      },
      {
        id: "when",
        heading: "When to trigger it",
        blocks: [
          {
            type: "p",
            text: "Trigger compaction on a token threshold, not a turn count, and leave headroom: if you wait until the window is completely full, there is no room left for the summary call itself or for the next large tool result. Trigger at a clean point, between turns, never between a tool call and its result.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Turn finished", sub: "tool results appended" },
                { label: "Usage > threshold?", sub: "e.g. 70-80% of the window", highlight: true },
                { label: "Split at clean turn", sub: "old part / recent part" },
                { label: "Summarise old part", sub: "keep facts, drop chatter" },
                { label: "Continue", sub: "summary + recent turns" },
              ],
              edges: ["count", "yes", "old part", "replace"],
            },
            caption:
              "A compaction step at a turn boundary. Below the threshold the loop simply continues; above it, the old part is replaced by a summary before the next model call.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a summary prompt that keeps the right things",
        blocks: [
          {
            type: "p",
            text: "The summary is the only memory of everything it replaces, so the prompt must name what to preserve. Generic \"summarise the conversation\" prompts produce friendly prose that loses exactly the details an agent needs: ids, paths, numbers and unfinished work.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: a structured compaction prompt plus clearing of old tool results",
            source: `COMPACT_PROMPT = """You are compacting your own working history so you can continue the task.
Write a summary with these sections:
1. Task and user constraints (verbatim where possible)
2. Decisions made and why
3. Facts discovered: ids, file paths, URLs, numbers, versions (exact values)
4. Work completed
5. Open tasks and the very next step
6. Things that failed and should not be retried
Do not include pleasantries or tool output that is no longer needed."""

def compact(messages: list[dict], keep_recent: int = 10) -> list[dict]:
    old, recent = split_at_clean_turn(messages, keep=keep_recent)
    old = clear_old_tool_results(old, placeholder="[tool output removed after use]")
    summary = llm(system=COMPACT_PROMPT, prompt=render(old), max_tokens=2_000)
    notes.write("compaction_log.md", summary)       # also keep it outside the context
    return [{"role": "user",
             "content": f"<summary_of_earlier_work>\\n{summary}\\n</summary_of_earlier_work>"}
            ] + recent`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls and how to test",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't compact silently and hope; log every compaction with its summary so you can review it.",
              "Don't summarise summaries forever without checking; each round can lose a little more detail.",
              "Don't drop the original task statement; keep it verbatim, even if everything else is summarised.",
              "Don't rewrite the stable prefix during compaction, or you lose the benefit of prompt caching.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Test with planted facts",
            text: "Run long sessions in which you plant specific facts early (an order id, a constraint like \"never touch the payments module\"), force a compaction, then check whether the agent still uses them. That turns a vague worry into a measurable eval.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Compaction in real products",
        blocks: [
          {
            type: "p",
            text: "Command-line coding agents compact long sessions automatically and often let you trigger it manually with your own focus instructions. Some model APIs and agent runtimes now offer built-in compaction or automatic clearing of old tool results, so check what your stack provides before building your own. Chat apps that support very long conversations use similar techniques behind the scenes.",
          },
        ],
      },
    ],
    takeaways: [
      "Compaction keeps long runs going by summarising, clearing or offloading old context.",
      "Trigger it on a token threshold with headroom, at a clean turn boundary.",
      "Tell the summariser exactly what to keep: constraints, decisions, ids, open tasks.",
      "Keep the task statement verbatim and test compaction with planted facts.",
    ],
  },
  "agents-19": {
    minutes: 5,
    intro:
      "Stop conditions are the rules that end an agent run: a step limit, a token or cost budget, a timeout, an explicit \"done\" signal, loop detection. A model will not reliably decide on its own that it is stuck, so without these limits a confused agent can repeat the same failing call until someone notices the bill. Stop conditions are also a monitoring tool: runs that hit a limit tell you which tasks your agent cannot handle yet. Every production agent needs them, and they belong in your code, not in the prompt.",
    sections: [
      {
        id: "kinds",
        heading: "The kinds of stop conditions",
        blocks: [
          {
            type: "table",
            headers: ["Condition", "Protects against", "Typical response"],
            rows: [
              ["Natural completion", "Nothing; the normal happy path", "Return the final answer"],
              ["Explicit done tool", "Ending too early or too late", "Validate the result, then return"],
              ["Max steps / tool calls", "Endless loops, wandering", "Return partial result + reason"],
              ["Token or cost budget", "Runaway spending", "Stop, report spend, maybe escalate"],
              ["Wall-clock timeout", "Hung tools, slow chains", "Cancel, return what is known"],
              ["Loop detection", "Same call with same arguments again", "Stop or nudge the model once"],
              ["Error streak", "Repeated tool failures", "Stop and hand to a human"],
            ],
          },
        ],
      },
      {
        id: "done-signals",
        heading: "Knowing when the agent is really done",
        blocks: [
          {
            type: "p",
            text: "The simplest completion signal is a reply with no tool calls. For tasks with a clear deliverable, a dedicated `finish` tool is more robust: its schema forces the agent to provide the result in a known shape, and your code can verify it before accepting it. If the check fails, return the error as a tool result and let the agent continue, within the remaining budget.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Agent", "Your loop", "Checker"],
              highlight: 1,
              steps: [
                { from: 0, to: 1, label: "finish(summary, files)" },
                { from: 1, to: 2, label: "run tests on changed files" },
                { from: 2, to: 1, label: "1 test fails", reply: true },
                { from: 1, to: 0, label: "error: not done, test X fails", reply: true },
                { from: 0, to: 1, label: "edit file, then finish(...)" },
                { from: 1, to: 2, label: "run tests again" },
                { from: 2, to: 1, label: "all pass", reply: true },
                { from: 1, to: 1, label: "stop: done (5 of 15 steps used)" },
              ],
            },
            caption:
              "A verified done signal. The agent cannot simply declare victory; the loop checks the claim and only stops with \"done\" when the check passes or a budget runs out.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: a stop policy as data",
        blocks: [
          {
            type: "p",
            text: "Instead of scattering `if` statements through the loop, define limits in one place and return a structured outcome. That makes the limits easy to tune per task type and the outcomes easy to count in dashboards.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Simplified: one place for all limits, and a stop reason on every result",
            source: `from dataclasses import dataclass, field
import json, time

@dataclass
class StopPolicy:
    max_steps: int = 20
    max_cost_usd: float = 1.00
    timeout_s: float = 300
    max_repeats: int = 2            # identical call allowed this many times
    max_error_streak: int = 3

@dataclass
class RunState:
    started: float = field(default_factory=time.monotonic)
    steps: int = 0
    cost: float = 0.0
    errors_in_row: int = 0
    calls: dict = field(default_factory=dict)

def should_stop(p: StopPolicy, s: RunState, call=None) -> str | None:
    if s.steps >= p.max_steps:
        return "step_limit"
    if s.cost >= p.max_cost_usd:
        return "budget_exceeded"
    if time.monotonic() - s.started >= p.timeout_s:
        return "timeout"
    if s.errors_in_row >= p.max_error_streak:
        return "repeated_errors"
    if call is not None:
        key = (call.name, json.dumps(call.input, sort_keys=True))
        s.calls[key] = s.calls.get(key, 0) + 1
        if s.calls[key] > p.max_repeats:
            return "loop_detected"
    return None

# In the loop: reason = should_stop(policy, state, call)
# if reason: return Outcome(status=reason, partial=summarise(messages), cost=state.cost)`,
          },
        ],
      },
      {
        id: "tuning",
        heading: "Tuning limits and handling the stop",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Set limits from real traces: look at how many steps successful runs need and add headroom.",
              "Use different policies per task type; a quick lookup and a code migration need different budgets.",
              "Always return a useful partial result and the stop reason, never just \"error\".",
              "Alert on the rate of limit hits; a sudden rise usually means a broken tool or a prompt regression.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "A stopped run can look like a success",
            text: "If your UI shows the last message of the agent without the stop reason, a run cut off at the step limit may look finished. Surface the reason to users (\"I ran out of time; here is what I found so far\") and to your metrics.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Stop conditions in real products",
        blocks: [
          {
            type: "p",
            text: "Agent frameworks ship defaults, such as a maximum number of turns or a recursion limit that raises an error when exceeded. Coding agents stop for approval or report when they are stuck instead of retrying forever. Platforms that bill per task cap spending per run. Treat these limits as part of your product design: they decide what users see on a bad day, and they keep one confused run from becoming an incident.",
          },
        ],
      },
    ],
    takeaways: [
      "Every agent run needs hard limits on steps, cost and time, enforced in code.",
      "Detect loops by counting identical tool calls with identical arguments.",
      "Prefer a verified done signal over trusting the agent's claim that it is finished.",
      "Return a partial result with the stop reason, and monitor how often limits are hit.",
    ],
  },
  "agents-20": {
    minutes: 5,
    intro:
      "Agent2Agent (A2A) is an open protocol that lets agents built by different teams, on different frameworks and by different vendors, discover each other and collaborate. Google launched it in 2025 and it is now hosted by the Linux Foundation. An agent describes itself in an Agent Card, and other agents send it messages and track the tasks it works on over HTTP using JSON-RPC. Where MCP connects an agent to tools and data, A2A connects an agent to another agent that keeps its own reasoning, tools and data private. As companies build more agents, this is how they are meant to talk across organisational boundaries.",
    sections: [
      {
        id: "a2a-vs-mcp",
        heading: "A2A and MCP: different jobs",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "MCP",
                items: [
                  "Connects an agent to tools, resources and prompts",
                  "The tool does exactly what it is called to do",
                  "Usually short request and response",
                  "Caller sees the tool's schema in detail",
                ],
              },
              right: {
                title: "A2A",
                highlight: true,
                items: [
                  "Connects an agent to another autonomous agent",
                  "The remote agent plans and decides how to do the work",
                  "Tasks can run long, stream updates, ask for more input",
                  "Remote agent stays opaque: no shared memory or tools",
                ],
              },
              note: "They combine: an A2A agent often uses MCP servers internally to do its work.",
            },
            caption:
              "MCP is for using capabilities, A2A is for delegating to a peer. If you would describe the other side as a function, use MCP; if you would describe it as a colleague, A2A fits.",
          },
        ],
      },
      {
        id: "discovery",
        heading: "Discovery: the Agent Card",
        blocks: [
          {
            type: "p",
            text: "Before two agents can work together, the client agent needs to know what the remote agent can do and how to reach it. That is the job of the **Agent Card**: a JSON document with the agent's name, description, endpoint URL, supported capabilities (such as streaming or push notifications), the authentication schemes it accepts and a list of skills. Cards are typically published at a well-known path on the agent's domain or listed in a registry.",
          },
          {
            type: "callout",
            tone: "tip",
            title: "Skills here are not Agent Skills",
            text: "In A2A, a skill is an entry in the Agent Card that advertises something the agent can do. It is unrelated to Anthropic's Agent Skills folders, even though the name is the same.",
          },
        ],
      },
      {
        id: "tasks",
        heading: "Messages and tasks",
        blocks: [
          {
            type: "p",
            text: "The client sends a message made of parts (text, files or structured data). Simple requests can be answered directly; longer work becomes a **task** with an id and a lifecycle. The client can poll the task, subscribe to streamed updates or receive push notifications. Results come back as **artifacts**. If the remote agent needs more information, the task moves into an input-required state and waits for the client's next message.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Travel agent", "Hotel agent"],
              steps: [
                { from: 0, to: 1, label: "GET Agent Card" },
                { from: 1, to: 0, label: "skills, endpoint, auth", reply: true },
                { from: 0, to: 1, label: "message: 2 nights Vienna" },
                { from: 1, to: 0, label: "task t-9: working", reply: true },
                { from: 1, to: 0, label: "input-required: breakfast?", reply: true },
                { from: 0, to: 1, label: "message (task t-9): yes" },
                { from: 1, to: 0, label: "completed + booking artifact", reply: true },
              ],
            },
            caption:
              "A delegated task with a follow-up question. Each side keeps its own reasoning and tools private; they share only messages, task status and artifacts.",
          },
          {
            type: "table",
            headers: ["Task state", "Meaning"],
            rows: [
              ["submitted / working", "Accepted and in progress"],
              ["input-required", "The remote agent needs more information from the client"],
              ["completed", "Done; results are available as artifacts"],
              ["failed / canceled / rejected", "Ended without a result"],
            ],
            caption: "Simplified; the specification defines the exact state names and transitions, and they may evolve.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: delegating from your agent",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Illustrative pseudo-code with plain HTTP; real projects should use an official A2A SDK and the current spec",
            source: `import httpx, uuid

def fetch_card(base_url: str) -> dict:
    card = httpx.get(f"{base_url}/.well-known/agent-card.json", timeout=10).json()
    if card["url"] not in ALLOWED_AGENT_ENDPOINTS:          # never call unknown agents
        raise PermissionError(f"Agent {card['name']} is not on the allow-list")
    return card

def delegate(card: dict, text: str, token: str) -> dict:
    request = {
        "jsonrpc": "2.0", "id": str(uuid.uuid4()), "method": "message/send",
        "params": {"message": {
            "role": "user", "messageId": str(uuid.uuid4()),
            "parts": [{"kind": "text", "text": text}],
        }},
    }
    resp = httpx.post(card["url"], json=request, timeout=60,
                      headers={"Authorization": f"Bearer {token}"})
    resp.raise_for_status()
    return resp.json()["result"]          # a direct message or a task with an id and status

# The returned text and artifacts are untrusted input for YOUR agent:
# validate them before acting, exactly as you would with a web page.`,
          },
        ],
      },
      {
        id: "in-practice",
        heading: "Security and where A2A fits today",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Authenticate both directions with standard web mechanisms (OAuth, API keys, mTLS) as declared in the Agent Card.",
              "Authorise per skill and per caller; a partner may book rooms but not read guest lists.",
              "Treat everything a remote agent returns as untrusted, including instructions hidden in text.",
              "Pin protocol versions and follow the specification's changes; it is still evolving.",
            ],
          },
          {
            type: "p",
            text: "Typical uses are enterprise scenarios: an internal assistant delegating to an HR agent run by another department, or a procurement agent negotiating with a supplier's agent. Several agent frameworks and cloud platforms offer A2A support, so an agent you build in one stack can be called from another. For agents that only live inside one codebase, plain handoffs or sub-agents are usually simpler.",
          },
        ],
      },
    ],
    takeaways: [
      "A2A lets independent agents discover each other and collaborate across vendors and teams.",
      "An Agent Card describes an agent's skills, endpoint, capabilities and authentication.",
      "Work is exchanged as messages and tasks with states, updates and artifacts over HTTP and JSON-RPC.",
      "MCP connects agents to tools; A2A connects agents to agents, and they combine well.",
      "Authenticate remote agents and treat their output as untrusted input.",
    ],
  },
};

export default deepDives;
