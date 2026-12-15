import type { CustomQuiz } from "../types";

/**
 * LangGraph (agents-13): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, LangGraph docs (Graph API concepts: state, nodes,
 * edges, reducers; Persistence; Human-in-the-loop; Streaming).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "In a LangGraph graph, what does a node function typically return?",
      options: [
        "The name of the next node, which the runtime then jumps to directly",
        "A complete copy of the state, with every key filled in again by hand",
        "A partial update holding only the state keys that this node changed",
        "Nothing; nodes mutate a global state object that all nodes share",
      ],
      correctAnswer: 2,
      explanation: "Nodes take the state and return a partial update; the runtime merges it into the shared state, and edges decide what runs next.",
    },
    {
      prompt:
        "The state is `class State(TypedDict): messages: list` with no reducer. A node returns `{\"messages\": [reply]}`. What happens to the history?",
      options: [
        "The list is overwritten, so the history now holds only the reply",
        "The reply is appended to the end of the existing list of messages",
        "The update is rejected because lists always need a reducer key",
        "The reply is inserted at the start, before the earlier messages",
      ],
      correctAnswer: 0,
      explanation:
        "Without a reducer an update overwrites the key; annotating messages with a reducer such as add_messages makes updates append instead.",
    },
    {
      prompt: "How does LangGraph express a branch or a loop?",
      options: [
        "With a while loop inside a node that calls other nodes as functions",
        "With a separate graph for each branch, chosen once before the run",
        "With exceptions that nodes raise to jump back to an earlier node",
        "With a conditional edge, whose function reads the state and picks a node",
      ],
      correctAnswer: 3,
      explanation:
        "Conditional edges run a routing function on the state; routing back to an earlier node creates a loop, routing to END stops.",
    },
    {
      prompt:
        "A graph runs write → review, then `add_conditional_edges(\"review\", lambda s: END if s[\"approved\"] else \"write\")`. The judge never approves. What happens?",
      options: [
        "The graph returns after one rewrite, because conditional edges run once",
        "It loops write → review until the recursion limit stops it with an error",
        "The review node detects the repeat and approves the draft automatically",
        "The graph waits at review until a human approves the draft in the UI",
      ],
      correctAnswer: 1,
      explanation: "Nothing in the graph ends the loop, so it repeats until the step (recursion) limit raises; add a counter in state for a friendlier stop.",
    },
    {
      prompt: "In the classic tool-calling agent built as a graph, which edge creates the agent loop?",
      options: [
        "A fixed edge from START to the tools node, run before every model call",
        "A conditional edge from the tools node straight to END after each call",
        "A fixed edge from the tools node back to the agent node",
        "A conditional edge from END back to START when tools were used",
      ],
      correctAnswer: 2,
      explanation:
        "After the agent node, a conditional edge goes to tools or END; the fixed edge from tools back to agent sends results to the model again.",
    },
  ],
  [
    {
      prompt: "When is moving from a hand-written agent loop to LangGraph usually worth it?",
      options: [
        "When you start re-implementing persistence, approvals or complex branching",
        "As soon as the agent has more than one tool, since loops cannot route tools",
        "When you want fewer concepts and less boilerplate than in a plain loop",
        "Only when the agent uses LangChain models, since others are unsupported",
      ],
      correctAnswer: 0,
      explanation: "A plain loop is enough for simple agents; the graph pays off once you need checkpoints, interrupts or custom routing.",
    },
    {
      prompt: "Users stare at a blank screen for 40 seconds while a multi-node graph runs. Which LangGraph feature addresses this?",
      options: [
        "Checkpointing, which saves the state after every node in the graph",
        "Subgraphs, which split the graph so that each part runs much faster",
        "A higher recursion limit, so the graph needs fewer separate steps",
        "Streaming, which emits tokens or node updates while the graph runs",
      ],
      correctAnswer: 3,
      explanation: "Streaming sends progress (tokens, node updates, custom events) to the UI as it happens instead of only the final state.",
    },
    {
      prompt: "You need the same summarise node to process 30 documents in parallel and then merge the results. Which graph technique fits?",
      options: [
        "Thirty copies of the node, each wired with its own fixed edge",
        "A loop that routes back to the node once for each document in turn",
        "Fan-out: send one state per document to the node, then merge them",
        "One node call with all 30 documents joined into a single prompt",
      ],
      correctAnswer: 2,
      explanation: "Fan-out sends one state per item to the same node (map), and a reducer or later node combines the outputs (reduce).",
    },
    {
      prompt: "A supervisor routes requests between a billing agent and a shipping agent, each with its own internal steps. How is this commonly built in LangGraph?",
      options: [
        "As one node per agent that contains a hand-written loop with no state",
        "As compiled subgraphs used as nodes, with the supervisor routing to them",
        "As separate graphs that call each other over HTTP for every message",
        "As one flat graph where every node can reach every other node directly",
      ],
      correctAnswer: 1,
      explanation: "A compiled graph can be a node in another graph, so specialists become subgraphs and a supervisor node routes between them.",
    },
    {
      prompt: "Why is an explicit LangGraph graph easier to test than one large agent function?",
      options: [
        "LangGraph runs every node twice and compares both outputs automatically",
        "Graphs make model calls deterministic, so snapshot tests always pass",
        "Graphs remove the need for evals because every path is known upfront",
        "Each node is a function of the state that can be unit-tested on its own",
      ],
      correctAnswer: 3,
      explanation: "Nodes take state and return updates, so you can test them in isolation, and the rendered graph documents the control flow.",
    },
  ],
  [
    {
      prompt: "A team stores whole PDF texts and large tool outputs in the graph state, and checkpointing slows every step. What is the fix?",
      options: [
        "Keep large data in external storage and put only references in state",
        "Turn off the checkpointer, since it is only needed for debugging",
        "Compress the state with gzip before each node returns its update",
        "Move the PDFs into the system prompt so that they are no longer state",
      ],
      correctAnswer: 0,
      explanation: "State is saved at every step, so keep it small and typed; large documents belong in storage with ids in the state.",
    },
    {
      prompt: "Instead of letting a review loop crash at the recursion limit, you want a clean fallback after 3 rewrites. What is a good approach?",
      options: [
        "Lower the recursion limit to 3 so the loop raises an error sooner",
        "Keep a rewrite counter in state and route to a fallback node at 3",
        "Remove the review node so that the draft is always accepted at once",
        "Catch every exception inside the write node and return an empty draft",
      ],
      correctAnswer: 1,
      explanation: "A counter in state lets the conditional edge choose a friendly exit, while the recursion limit stays as a safety net.",
    },
    {
      prompt: "Two nodes run in parallel in the same step, and both return an update to `results`, which has no reducer. What should you change?",
      options: [
        "Run the two nodes in separate graphs so their updates never meet",
        "Rename the key in one of the nodes so each writes a separate field",
        "Give `results` a reducer that defines how parallel updates are merged",
        "Make both nodes return the full state so the runtime can compare them",
      ],
      correctAnswer: 2,
      explanation: "Without a reducer, concurrent writes to one key conflict; a reducer (for example list append) tells the runtime how to combine them.",
    },
    {
      prompt: "A node must pause for a manager's approval that may come the next day. Which combination makes this work in LangGraph?",
      options: [
        "A blocking input() call inside the node and a long request timeout",
        "A recursion limit high enough that the graph keeps polling for days",
        "Streaming mode, which keeps the connection open until the approval",
        "An interrupt in the node plus a checkpointer to persist the state",
      ],
      correctAnswer: 3,
      explanation: "An interrupt pauses the run and the checkpointer saves its state, so a later request can resume it with the manager's decision.",
    },
    {
      prompt: "A production run took an unexpected path through your graph. What is the most direct way to see why?",
      options: [
        "Re-render the graph diagram and look for the edges that seem wrong",
        "Read the trace or saved checkpoints showing each node and its update",
        "Raise the model temperature and rerun until the path is reproduced",
        "Add more conditional edges so that every path is handled explicitly",
      ],
      correctAnswer: 1,
      explanation: "Traces and checkpoint history show which nodes ran, in what order and with which state, so you can see where routing went wrong.",
    },
  ],
];

export default quiz;
