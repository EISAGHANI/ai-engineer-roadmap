import type { CustomQuiz } from "../types";

/**
 * Human in the Loop (agents-16): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, LangGraph docs (Human-in-the-loop, interrupts),
 * Anthropic (Building Effective Agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why is a human approval step in a production agent not implemented as a blocking input() call?",
      options: [
        "input() cannot display the arguments of a tool call to the person",
        "Models refuse to continue a run that has been paused by input()",
        "The answer may take days, so the run saves state and resumes later",
        "Blocking calls are forbidden inside any function that calls a model",
      ],
      correctAnswer: 2,
      explanation:
        "An interrupt saves the state, records a pending approval and ends the request; a later request resumes the run with the decision.",
    },
    {
      prompt: "Which of these agent actions most clearly needs human approval before it runs?",
      options: [
        "Sending a reply email to a customer about a complaint",
        "Searching the knowledge base for the refund policy",
        "Reading the customer's last five orders from the CRM",
        "Drafting an email reply that is saved but not sent",
      ],
      correctAnswer: 0,
      explanation: "Gate irreversible, high-impact steps: a sent email cannot be unsent, while reads and unsent drafts carry little risk.",
    },
    {
      prompt: "What should an approval request show the person reviewing it?",
      options: [
        "The model's one-line summary of what it plans to do next",
        "The full conversation history, so they can judge the context",
        "Only a yes/no button, so that approvals stay quick and easy",
        "The exact action and arguments, such as amount and recipient",
      ],
      correctAnswer: 3,
      explanation: "A summary can hide a wrong amount or recipient; the reviewer must see exactly what will be executed.",
    },
    {
      prompt: "Why offer 'edit' as well as 'approve' and 'reject' in an approval step?",
      options: [
        "Editing lets the person bypass the audit log for small changes",
        "The agent is often nearly right, and fixing one field beats a retry",
        "Rejecting a step deletes the agent's state, so edit is the only undo",
        "The model learns from each edit and needs fewer approvals later on",
      ],
      correctAnswer: 1,
      explanation: "Letting the reviewer correct one value avoids a reject, a new agent attempt and another review round.",
    },
    {
      prompt:
        "A refund step pauses for approval above 50 EUR and raises an error if `final > amount`. The agent proposes 120 EUR and the manager edits it to 150 EUR. What happens?",
      options: [
        "150 EUR is refunded, since the manager's edit always takes priority",
        "120 EUR is refunded, since edits only change the logged amount",
        "The step raises an error: edits may lower a refund, never raise it",
        "The step pauses again and asks a second manager to approve 150 EUR",
      ],
      correctAnswer: 2,
      explanation: "The code only accepts edits that lower the proposed amount; 150 > 120, so it raises instead of refunding more.",
    },
  ],
  [
    {
      prompt: "Reviewers get 60 approval requests a day and approve 99.5% of them. What is the main risk?",
      options: [
        "Approval fatigue: people approve without reading, so the check is lost",
        "The agent will learn to need even more approvals over time",
        "The approval queue will run out of storage within a few weeks",
        "Reviewers will start rejecting good actions at random to stay alert",
      ],
      correctAnswer: 0,
      explanation: "Too many low-value prompts train people to click yes; fewer, clearer, higher-stakes approvals protect better.",
    },
    {
      prompt: "A pending approval gets no answer for three days. What should happen by default?",
      options: [
        "The action is approved, since silence means nobody objected to it",
        "The agent retries the action without approval every few hours",
        "The request is kept open forever until somebody finally answers",
        "The request expires, and the requester and owner are notified",
      ],
      correctAnswer: 3,
      explanation: "Define timeouts explicitly: expire and notify; never auto-approve a step that was risky enough to need a human.",
    },
    {
      prompt:
        "Over three months, step A was approved unchanged 100% of the time, while step B was edited in 40% of reviews. What do these numbers suggest?",
      options: [
        "Both steps should get a second reviewer before they run",
        "A may not need a human; B's agent output needs improving",
        "A needs stricter review, since constant approval is suspicious",
        "B should run without review, since the edits slow things down",
      ],
      correctAnswer: 1,
      explanation: "Tracking approval and edit rates tells you where a human adds value and where the agent itself is weak.",
    },
    {
      prompt: "A junior support agent can approve a 10,000 EUR refund proposed by the agent. What is missing from the approval design?",
      options: [
        "A longer explanation from the agent attached to each request",
        "A rule that refunds are only ever proposed during office hours",
        "A permission check on who may approve which kinds of actions",
        "A second agent that reviews the refund before the human does",
      ],
      correctAnswer: 2,
      explanation: "Approvers need permissions too: high-value actions should only be approvable by people authorised for them.",
    },
    {
      prompt:
        "An agent proposes 400 actions a day, 5% of them cross the approval threshold, and each review takes 2 minutes. How much reviewer time is needed per day?",
      options: ["20 minutes", "40 minutes", "800 minutes", "8 minutes"],
      correctAnswer: 1,
      explanation: "400 × 0.05 = 20 approvals, and 20 × 2 minutes = 40 minutes of reviewer time per day.",
    },
  ],
  [
    {
      prompt:
        "A manager approved 'Refund customer for late delivery', but the tool call's amount was 1,200 instead of 12.00 EUR. What design flaw allowed this?",
      options: [
        "The refund tool lacked a docstring describing its amount argument",
        "The approval showed a summary instead of the exact tool arguments",
        "The manager was not allowed to edit the amount before approving",
        "The approval was sent by email instead of through a dedicated app",
      ],
      correctAnswer: 1,
      explanation: "Reviewers must see the real arguments; a model-written summary can hide exactly the error the review should catch.",
    },
    {
      prompt: "A pending approval is lost when the server restarts, and the agent never continues. What was missing?",
      options: [
        "Durable storage of the paused run's state and pending approval",
        "A larger model that can remember the approval across restarts",
        "A shorter approval timeout, so the request finished before restart",
        "A second approval channel, such as SMS, for every pending request",
      ],
      correctAnswer: 0,
      explanation: "A pause can last days, so the state must be saved durably (not in memory) to survive restarts and deploys.",
    },
    {
      prompt: "A compliance review asks who approved a specific refund and whether the amount was changed. What should the system already have?",
      options: [
        "The agent's trace, which shows the final tool call and its result",
        "The model's reasoning, which explains why the refund was proposed",
        "The customer's email thread, which mentions the refund they got",
        "An audit log with approver, time, proposed and final values",
      ],
      correctAnswer: 3,
      explanation: "Log every decision with who made it, when, and what was proposed versus executed, so approvals can be accounted for.",
    },
    {
      prompt: "Two managers click 'Approve' on the same pending refund within seconds. How do you prevent a double refund?",
      options: [
        "Ask the agent to check its own history before paying the refund",
        "Show the request to only one manager at a time in the interface",
        "Resolve the approval atomically and make the refund call idempotent",
        "Add a delay of one minute between approving and running the refund",
      ],
      correctAnswer: 2,
      explanation: "The first decision should resolve the request so later clicks do nothing, and an idempotency key stops a repeated payment.",
    },
    {
      prompt: "In the approval UI, 'Approve' is the default button and pressing Enter submits it. Why is that a problem?",
      options: [
        "Approvals then skip the audit log, since no button is clicked",
        "Enter-key submissions cannot carry the edited amount back to the run",
        "The interrupt cannot resume a run from a keyboard event",
        "The risky choice becomes the easy one, inviting reflexive approvals",
      ],
      correctAnswer: 3,
      explanation: "Make the safe choice the easy one and require a deliberate click to approve, so approvals reflect a real decision.",
    },
  ],
];

export default quiz;
