import type { CustomQuiz } from "../types";

/**
 * State and Checkpoints (agents-15): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, LangGraph docs (Persistence: threads, checkpoints,
 * state history, time travel), Stripe docs (Idempotent requests).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What does an agent checkpoint, taken at a step boundary, typically contain?",
      options: [
        "Only the final answer, saved so the user can read it again later",
        "The model weights used for the step, so replays give the same output",
        "The state values, which step runs next, and metadata such as its parent",
        "Only the last user message, since the model can rebuild the rest",
      ],
      correctAnswer: 2,
      explanation: "A checkpoint is a snapshot of the state plus the position in the workflow and metadata, enough to continue from that point.",
    },
    {
      prompt: "What ties together all the checkpoints of one conversation or run?",
      options: [
        "A thread id, used as the key under which each checkpoint is saved",
        "The user's IP address, which the checkpointer reads from the request",
        "A hash of the system prompt, shared by all runs of the same agent",
        "The model name, since each model keeps its own store of checkpoints",
      ],
      correctAnswer: 0,
      explanation: "Checkpoints are keyed by a thread (or run) id; together they form a history for that conversation that you can walk back through.",
    },
    {
      prompt:
        "Checkpoints c1 (after plan) and c2 (after search) were saved. The process crashes during step 3 (draft), before c3 is saved. What happens on resume?",
      options: [
        "The run starts again at step 1, because the run did not finish",
        "The run continues at step 4, treating step 3 as already done",
        "The runtime asks the model to guess what step 3 would have returned",
        "The runtime loads c2 and runs step 3 again from its beginning",
      ],
      correctAnswer: 3,
      explanation: "Resume loads the last saved checkpoint and re-runs the step that did not finish, which is why that step must be safe to repeat.",
    },
    {
      prompt:
        "An agent went wrong after a vague search query at step 2. You edit the query in the checkpoint before step 2 and continue from there. What happens to the original run?",
      options: [
        "It is overwritten, so only the corrected run remains in the history",
        "It is kept, and the edited state continues as a new branch (a fork)",
        "It is merged with the new branch so both sets of results are combined",
        "It is deleted together with every checkpoint saved after step 1",
      ],
      correctAnswer: 1,
      explanation: "Time travel forks from the earlier checkpoint with the edited state; the old history stays available for comparison.",
    },
    {
      prompt: "A user sends a second message in a chat using the same thread id as before. What does a checkpointed agent do?",
      options: [
        "Starts with an empty state, since each request is independent",
        "Rejects the request, since the thread was completed earlier",
        "Loads the thread's latest state, so earlier turns are present",
        "Replays every earlier step of the thread before answering",
      ],
      correctAnswer: 2,
      explanation: "Multi-turn chat works by loading the latest checkpoint for the thread and adding the new message to that state.",
    },
  ],
  [
    {
      prompt: "On resume after a crash, which of these steps is safe to re-run without any extra protection?",
      options: [
        "Charging the customer's card for the order total",
        "Sending the order confirmation email to the customer",
        "Posting a message about the order to a team channel",
        "Searching the product catalogue for matching items",
      ],
      correctAnswer: 3,
      explanation: "A read-only search has no side effects, so repeating it is harmless; charges, emails and posts would happen twice.",
    },
    {
      prompt: "A team runs the agent on three pods behind a load balancer with an in-memory checkpointer. What goes wrong?",
      options: [
        "State is lost on restart and is not shared between the pods",
        "In-memory checkpoints are slower than writing to a database",
        "The load balancer rejects requests that carry a thread id",
        "Each pod saves the same checkpoint three times over",
      ],
      correctAnswer: 0,
      explanation: "In-memory savers are for tests: a restart loses everything, and a request routed to another pod cannot see the thread's state.",
    },
    {
      prompt:
        "Assume each checkpoint stores a full copy of the state. The state holds 2 MB of document text, and a run takes 40 steps with a checkpoint after each. How much checkpoint data does one run write?",
      options: ["2 MB", "42 MB", "80 MB", "20 MB"],
      correctAnswer: 2,
      explanation: "40 checkpoints × 2 MB = 80 MB per run; keeping documents in external storage with references in state shrinks this.",
    },
    {
      prompt: "An agent produced a bad answer yesterday. How do saved checkpoints help you debug it?",
      options: [
        "They retrain the model on the failed run so it will not happen again",
        "They show the exact state before each step, so you see where it broke",
        "They contain the model's hidden reasoning, which is otherwise not logged",
        "They let you rerun the whole task with the same random seed as before",
      ],
      correctAnswer: 1,
      explanation: "The state history shows what the agent knew and decided at each step, so you can find the step where things went wrong.",
    },
    {
      prompt:
        "An expense-approval agent pauses for a manager who is on holiday for a week. Why does no server process need to stay running during that time?",
      options: [
        "The agent keeps polling the manager's inbox in a background thread",
        "The model provider keeps the conversation alive on its own servers",
        "The request stays open with a one-week timeout on the load balancer",
        "The paused run exists only as saved state until a request resumes it",
      ],
      correctAnswer: 3,
      explanation: "Checkpointing ends the request after saving state; when the manager answers, a new request loads it and continues.",
    },
  ],
  [
    {
      prompt:
        "After a crash and resume, a customer received the same confirmation email twice. What most likely happened?",
      options: [
        "The checkpointer saved the email step twice in its history table",
        "The step sent the email, crashed before its checkpoint, and ran again",
        "The email provider duplicated the message because of a slow network",
        "The resume loaded the newest checkpoint instead of the oldest one",
      ],
      correctAnswer: 1,
      explanation:
        "Work done before the crash is not in the last checkpoint, so the step re-runs; pass an idempotency key derived from thread and step to prevent repeats.",
    },
    {
      prompt:
        "Every conversation of a user uses thread_id = user_id. Users report the agent mixing an old task into a new one. What is the cause and fix?",
      options: [
        "All conversations share one state; use a new thread id per conversation",
        "The checkpointer is too slow; switch it from Postgres to in-memory",
        "The model forgets older turns; raise the number of checkpoints it saves",
        "User ids are too short; hash them before using them as thread ids",
      ],
      correctAnswer: 0,
      explanation: "The thread id decides which state is loaded, so separate conversations need separate thread ids.",
    },
    {
      prompt: "A user asks you to delete all their data. Which part of an agent system is easy to forget?",
      options: [
        "The model provider's weights, which were trained on their messages",
        "The prompt templates, which may contain their name as an example",
        "The tool schemas, which store their arguments from earlier calls",
        "The checkpoints, which hold copies of their messages and tool results",
      ],
      correctAnswer: 3,
      explanation: "Every checkpoint holds the full state, including personal data, so deleting a user must include their threads and checkpoints.",
    },
    {
      prompt: "The checkpoints table has grown to hundreds of gigabytes, mostly threads nobody has touched in a year. What is missing?",
      options: [
        "A larger database disk, sized for the expected growth of the table",
        "A rule that limits every thread to a single checkpoint at most",
        "A retention policy that deletes old threads and their checkpoints",
        "Compression of the newest checkpoints, which are read most often",
      ],
      correctAnswer: 2,
      explanation: "Checkpoints accumulate with every step; a scheduled retention policy keeps storage and privacy exposure under control.",
    },
    {
      prompt:
        "A payment API call timed out with its result unknown, then the process crashed. On resume, what should the payment step do before charging again?",
      options: [
        "Charge again at once, since a timeout means the payment failed",
        "Check the payment's status with its idempotency key, then decide",
        "Skip the payment and mark the order as paid to avoid duplicates",
        "Ask the model whether the earlier payment probably succeeded or not",
      ],
      correctAnswer: 1,
      explanation: "A timeout does not mean failure; look up the payment by its idempotency key (or resend with the same key) so the charge happens once.",
    },
  ],
];

export default quiz;
