import type { CustomQuiz } from "../types";

/**
 * Planning (agents-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, LangChain (Plan-and-Execute Agents),
 * Lilian Weng (LLM Powered Autonomous Agents), Anthropic Engineering (Building effective AI agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "In plan-and-execute, what is the role of the replanner?",
      options: [
        "After each step it updates the remaining steps using what the results revealed",
        "It re-runs every completed step to double-check it before the next one may start",
        "It splits the finished plan across parallel workers so all the steps run at once",
        "It writes the first plan, while the planner only checks that the steps are legal",
      ],
      correctAnswer: 0,
      explanation:
        "The first plan is written before any data arrives; the replanner revises the remaining steps as results come in.",
    },
    {
      prompt: "What is the difference between implicit and explicit planning in agents?",
      options: [
        "Implicit plans are written by a human, while explicit plans are written by the model",
        "Implicit planning uses tools, while explicit planning works without any tools at all",
        "Implicit plans live in the model's reasoning; explicit plans are stored as data",
        "Implicit plans are always longer, since they spell out every step in more detail",
      ],
      correctAnswer: 2,
      explanation:
        "Implicit planning is 'first X, then Y' in the reasoning; explicit planning keeps a step list in state or a file that is read, ticked off and edited.",
    },
    {
      prompt: "Why can the executor in plan-and-execute often be a cheaper model than the planner?",
      options: [
        "Executors never call tools, so they need no tool-calling ability of any kind",
        "Each step it gets is small and clearly described, which needs less capability",
        "The executor's output is never read by anyone, so its quality does not matter",
        "Cheaper models have larger context windows, which the executor needs the most",
      ],
      correctAnswer: 1,
      explanation:
        "The hard thinking (decomposition) happens in the planner; executing one well-specified step is easier, so a smaller model often suffices.",
    },
    {
      prompt:
        "On a long task, the plan lived in an early message that was later trimmed, and the agent forgot half the request. What is a robust fix?",
      options: [
        "Write a longer initial plan so that more of it survives when trimming happens",
        "Disable trimming entirely and accept that the run will eventually hit the limit",
        "Ask the model to memorise the plan by repeating it inside each of its thoughts",
        "Keep the plan in a todo tool or state and re-insert it near the end each turn",
      ],
      correctAnswer: 3,
      explanation:
        "Store the plan as data outside the history and re-insert the current list near the end of the context, where the model pays attention.",
    },
    {
      prompt:
        "Goal: compare three vector databases A, B and C. After step 2 the agent learns that C is not available in your cloud region. What should a good replanner do?",
      options: [
        "Restart from step 1 with a brand-new plan so nothing is based on stale data",
        "Continue the original plan, since changing it mid-run makes the agent unstable",
        "Swap C for another candidate in the remaining steps and record why C was dropped",
        "Stop the run and return the partial results, since the plan has been invalidated",
      ],
      correctAnswer: 2,
      explanation:
        "Replanning keeps completed steps, changes only what the new fact affects, and records the reason so the final output can explain it.",
    },
  ],
  [
    {
      prompt: "A task reliably finishes in two tool calls. Should you add an explicit planning stage?",
      options: [
        "Yes, every agent run benefits from an explicit plan regardless of its length",
        "Yes, since a planning stage always reduces the number of tool calls needed",
        "No, because planning only works for tasks with more than twenty steps",
        "No, it adds a call and latency without helping a task that short",
      ],
      correctAnswer: 3,
      explanation: "Planning pays off on long tasks where agents wander or forget; for a two-call task it is pure overhead.",
    },
    {
      prompt: "Why should steps that depend on not-yet-known results stay vague in an initial plan?",
      options: [
        "Vague steps use fewer tokens, which is the main reason to keep plans short",
        "Their details cannot be known yet, so precise steps would likely be wrong",
        "Models refuse to execute plans containing steps that are too specific",
        "Specific steps cannot be stored as JSON, unlike short vague descriptions",
      ],
      correctAnswer: 1,
      explanation: "Plan only as far as you can see; detail added before the data arrives is fiction that the replanner must undo.",
    },
    {
      prompt: "An agent keeps forgetting parts of a multi-part request. Which change is often the cheaper fix to try first?",
      options: [
        "Add an explicit plan or todo list that the agent creates, ticks off and updates",
        "Switch to the largest available model, since forgetting is a capability gap",
        "Raise the temperature so that the model explores more of the request each step",
        "Remove the system prompt so that the user's request takes more of the context",
      ],
      correctAnswer: 0,
      explanation: "An explicit checklist keeps every part of the request visible and trackable, which is often cheaper than a bigger model.",
    },
    {
      prompt: "For long tasks, many products show the agent's plan to the user before or during execution. What is the main benefit?",
      options: [
        "It lets the provider cache the plan, which makes later model calls cheaper",
        "It hides tool calls from the user, so the interface looks simpler and cleaner",
        "Users can spot a wrong direction early and correct it before work is wasted",
        "It removes the need for replanning, since the user already approved the steps",
      ],
      correctAnswer: 2,
      explanation:
        "A visible plan is both a tool for the model and an interface for the human: it builds trust and enables early correction.",
    },
    {
      prompt:
        "Compared with plan-and-execute with replanning, what is the main weakness of this code?\n\nplan = make_plan(goal)\nfor step in plan:\n    run_agent(step)",
      options: [
        "The steps run in sequence, which is slower than running all of them in parallel",
        "The plan is never revised, so a surprising result cannot change later steps",
        "The goal never reaches the planner, so the plan cannot match the actual task",
        "run_agent cannot call any tools when it is invoked from inside a for loop",
      ],
      correctAnswer: 1,
      explanation:
        "The first plan is treated as a contract; without replanning, a failed or surprising step leaves the rest of the plan blindly unchanged.",
    },
  ],
  [
    {
      prompt: "The planner writes a 20-step plan for an open-ended research task. What problem is most likely?",
      options: [
        "The executor will refuse to run plans longer than ten steps in one session",
        "The plan will finish too quickly, since each step is small and easy to run",
        "Later steps drift from reality, and the long plan burns tokens on every call",
        "The replanner cannot edit plans that contain more than a fixed number of items",
      ],
      correctAnswer: 2,
      explanation: "Long plans written before seeing data drift and cost tokens each time they are re-sent; keep steps few and concrete.",
    },
    {
      prompt:
        "Your replanning prompt only says 'Update the plan.' Afterwards the agent redoes steps it already completed. What should you add to the prompt?",
      options: [
        "A higher temperature, so the replanner proposes more varied next steps",
        "The full raw transcript, so the replanner can see every token produced",
        "A rule that the updated plan must keep exactly the same number of steps",
        "The done steps with their results, and an instruction to keep them done",
      ],
      correctAnswer: 3,
      explanation:
        "The replanner must know what is finished and be told explicitly not to redo it; otherwise it rewrites the plan from scratch.",
    },
    {
      prompt: "Why is a stored, explicit plan useful when debugging a failed agent run?",
      options: [
        "It lets you rerun the agent later without making any further model calls",
        "It is an inspectable record of what the agent intended at each point",
        "It replaces traces, so tool calls no longer need to be logged at all",
        "It proves the agent's actions were correct whenever they match the plan",
      ],
      correctAnswer: 1,
      explanation:
        "The plan shows the agent's intent alongside the trace of what it did, so you can see whether planning or execution went wrong.",
    },
    {
      prompt: "A plan was written before any tool returned data. What is the right attitude toward it?",
      options: [
        "Treat it as a first draft and revise it as soon as results contradict it",
        "Treat it as a contract, since changing course makes the run unpredictable",
        "Discard it after the first step, since plans only help at the very start",
        "Hide it from the executor so that the model is not biased by its guesses",
      ],
      correctAnswer: 0,
      explanation: "The first plan is a hypothesis; replan after each step or at least after any surprising result.",
    },
    {
      prompt:
        "A strong planner model costs $0.03 per call and a small executor costs $0.003 per call. A run has 1 planning call, 6 executor steps and a replanning call (strong model) after each step. What does the run cost?",
      options: ["$0.048", "$0.210", "$0.198", "$0.228"],
      correctAnswer: 3,
      explanation:
        "0.03 + 6 × 0.003 + 6 × 0.03 = 0.03 + 0.018 + 0.18 = $0.228; replanning dominates, so replanning only after surprises can save a lot.",
    },
  ],
];

export default quiz;
