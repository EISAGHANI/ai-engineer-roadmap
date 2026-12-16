import type { CustomQuiz } from "../types";

/**
 * Orchestrator-Worker Pattern (agents-12): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Engineering (How we built our multi-agent
 * research system), Anthropic (Building Effective Agents), Python asyncio docs (gather).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why does each worker in an orchestrator-worker system start with a fresh context that holds only its own subtask?",
      options: [
        "A fresh context lets the worker reuse the orchestrator's cached reasoning",
        "One worker's bulky search results never clutter another worker's context",
        "Providers do not charge for input tokens in the first call of a new context",
        "Workers must not know the overall task, so that they cannot leak it later",
      ],
      correctAnswer: 1,
      explanation:
        "Context isolation is a core benefit: each worker explores in its own window, and only its short report reaches the orchestrator.",
    },
    {
      prompt:
        "How does the orchestrator-worker pattern differ from a fixed parallel workflow that always runs the same three checks on every document?",
      options: [
        "The workers in an orchestrator-worker system always run one after another",
        "A fixed workflow cannot run steps in parallel, so it is always slower",
        "The orchestrator-worker pattern needs no model call to combine results",
        "The lead model chooses the subtasks at runtime, based on the task itself",
      ],
      correctAnswer: 3,
      explanation:
        "In a fixed workflow the code defines the parallel steps; an orchestrator decides how to split the work for each new task, which suits unpredictable tasks.",
    },
    {
      prompt: "What should a worker hand back to the orchestrator?",
      options: [
        "A short report in the requested format, with sources for its claims",
        "Its full transcript, so the orchestrator can check every search it made",
        "Only a yes or no on whether it finished, with details kept in its logs",
        "A new list of subtasks, so the orchestrator can keep the work going",
      ],
      correctAnswer: 0,
      explanation:
        "Short, structured reports with evidence keep the orchestrator's context small and let it spot contradictions between workers.",
    },
    {
      prompt:
        "What does this line do?\n\nreports = await asyncio.gather(*(worker(s) for s in subtasks))",
      options: [
        "Runs each worker in turn and waits for one to finish before the next",
        "Returns as soon as the first worker finishes and cancels all the others",
        "Runs the workers concurrently and returns their results in subtask order",
        "Runs the workers in separate processes, so a crash in one is isolated",
      ],
      correctAnswer: 2,
      explanation:
        "asyncio.gather schedules all coroutines concurrently, waits for all of them and returns results in the order the awaitables were passed.",
    },
    {
      prompt:
        "A single agent solves a task with about 40,000 tokens. The orchestrator-worker version uses 20,000 tokens in the orchestrator and 30,000 in each of 4 workers. How many times the single agent's tokens is that?",
      options: ["0.75×", "3.5×", "4×", "1.4×"],
      correctAnswer: 1,
      explanation: "20,000 + 4 × 30,000 = 140,000 tokens, and 140,000 / 40,000 = 3.5×; every worker is a full agent run.",
    },
  ],
  [
    {
      prompt: "Which task suits the orchestrator-worker pattern best?",
      options: [
        "Fixing one failing unit test in a small, well-known module",
        "Answering a simple FAQ question from the product's help pages",
        "Comparing five vendors on pricing, security and support quality",
        "Writing a long story where each chapter builds on the previous one",
      ],
      correctAnswer: 2,
      explanation: "The vendor comparison is broad and splits into independent parts; the others are a single thread of reasoning or too simple.",
    },
    {
      prompt:
        "Step 2 of a task needs the API schema found in step 1, and step 3 needs the results of both. Should an orchestrator fan these steps out to parallel workers?",
      options: [
        "No, the steps depend on each other, so a sequential plan fits better",
        "Yes, parallel workers always finish faster than any sequential plan",
        "Yes, as long as every worker receives the full original task text",
        "No, because orchestrators can only start one worker per task anyway",
      ],
      correctAnswer: 0,
      explanation: "Workers that need each other's results cannot run in parallel; dependent steps belong in a sequential plan.",
    },
    {
      prompt:
        "Two workers both researched vendor pricing, and nobody covered support quality. What change to the orchestrator most directly prevents this?",
      options: [
        "Give each worker more tools, so that it can cover more of the topic",
        "Use a larger model for the workers, so they infer the split themselves",
        "Run the workers one at a time, so each can read the previous report",
        "Write briefs with a clear objective, an out-of-scope list and a format",
      ],
      correctAnswer: 3,
      explanation: "Workers know only their brief; vague briefs cause overlap and gaps, while explicit scope and boundaries divide the work cleanly.",
    },
    {
      prompt: "Why should workers return a source or id with every claim they report?",
      options: [
        "Sources are required for the orchestrator's JSON parser to accept the report",
        "The orchestrator can check conflicts between workers and cite the evidence",
        "Ids let the workers share one context window with the orchestrator",
        "Including sources makes the reports shorter than plain-text summaries",
      ],
      correctAnswer: 1,
      explanation: "With evidence attached, the orchestrator can resolve contradictions and cite sources instead of trusting summaries blindly.",
    },
    {
      prompt:
        "For a simple factual question, the orchestrator spawns 15 workers and the answer costs 20 times more than a single agent. What is the best fix?",
      options: [
        "Run all 15 workers on the cheapest model so the bill stays the same",
        "Remove the orchestrator and always send each question to one worker",
        "Make the lead scale the number of workers to the task's difficulty",
        "Merge the 15 worker reports into one before the orchestrator reads them",
      ],
      correctAnswer: 2,
      explanation: "Effort should match the task: one agent for a simple fact, several workers only for broad, valuable work.",
    },
  ],
  [
    {
      prompt:
        "Workers run via `asyncio.gather(*(worker(s) for s in subtasks))` with default arguments. One worker raises a timeout exception. What happens?",
      options: [
        "The exception propagates out of gather, so no list of reports is returned",
        "gather silently drops that worker and returns the remaining reports",
        "gather retries the failed worker until it succeeds or the loop closes",
        "The failed worker's slot in the results list is filled with None",
      ],
      correctAnswer: 0,
      explanation:
        "By default the first exception is raised to the awaiting code; catch errors inside the worker (or use return_exceptions=True) and report 'unknown'.",
    },
    {
      prompt: "The orchestrator's context overflows halfway through merging. Logs show workers return their full transcripts. What is the fix?",
      options: [
        "Give the orchestrator a larger model with a longer context window",
        "Run fewer workers, so that the transcripts fit into the context",
        "Ask workers for short reports with a fixed format and length limit",
        "Let the orchestrator read only the first worker's transcript in full",
      ],
      correctAnswer: 2,
      explanation: "Returning transcripts throws away the isolation benefit; capped, structured reports keep the orchestrator's context small.",
    },
    {
      prompt:
        "One worker reports that a vendor holds SOC 2 Type II, another says it does not. What should a well-built orchestrator do?",
      options: [
        "Take the answer from whichever worker happened to finish first",
        "Drop the vendor from the comparison to avoid any risk of an error",
        "Average the two reports by marking the vendor as half compliant",
        "Compare the evidence each cites, then resolve it or flag the conflict",
      ],
      correctAnswer: 3,
      explanation: "Evidence lets the orchestrator check which claim is supported; if it cannot tell, it should verify or report the conflict openly.",
    },
    {
      prompt:
        "A worker timed out, and the final comparison silently leaves out that vendor's security data. What should the design guarantee?",
      options: [
        "A failed worker reports 'unknown', and the answer states the gap",
        "Timeouts are disabled, so that every worker always finishes its job",
        "The orchestrator fills missing data with its own best estimate",
        "The whole run restarts from scratch whenever any worker fails",
      ],
      correctAnswer: 0,
      explanation: "Failures must be visible: a worker that cannot finish reports 'unknown', and the final answer says what is missing.",
    },
    {
      prompt:
        "After switching workers to a cheaper model, cost per model call fell by 40%, yet monthly spend rose. Which metric should the team track instead?",
      options: [
        "Average latency per worker call, measured at the model API",
        "Total cost per completed task, summed over all its calls",
        "Number of tool calls per worker, compared across all vendors",
        "Share of worker reports that stay within the word limit",
      ],
      correctAnswer: 1,
      explanation: "Each task fans out into many calls, so cost must be measured per task; cheaper calls can still mean a more expensive task.",
    },
  ],
];

export default quiz;
