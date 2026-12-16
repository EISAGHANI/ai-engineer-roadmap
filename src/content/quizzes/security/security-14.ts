import type { CustomQuiz } from "../types";

/**
 * Human Approval for Actions (security-14): 15 hand-written questions in 3 sets of 5.
 * Sources: LangGraph docs (Human-in-the-loop), Anthropic (Building effective AI agents),
 * the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Which two properties of an action best decide whether an agent must pause for human approval before doing it?",
      options: [
        "How long the tool takes and how much the call costs",
        "How confident the model is and how long the prompt is",
        "How reversible it is and how large its impact can be",
        "How often the tool is used and who wrote its code",
      ],
      correctAnswer: 2,
      explanation:
        "Reads need no approval and drafts are easy to undo; irreversible or high-impact actions such as payments, deletes and external emails are where a person adds value.",
    },
    {
      prompt:
        "Why should an approval screen show the arguments generated from the actual tool call rather than a summary written by the model?",
      options: [
        "A model summary can be wrong or, under injection, deliberately misleading",
        "Model summaries cost extra tokens, which makes every approval more expensive",
        "Raw arguments are shorter, so approvers can process many more requests a day",
        "Tool arguments are signed by the provider, so they cannot contain any errors",
      ],
      correctAnswer: 0,
      explanation:
        "The approver must judge what will really execute: the actual recipient, amount and target, not the model's description of them.",
    },
    {
      prompt:
        "Why checkpoint a paused run in durable storage while it waits for approval, instead of holding it in memory?",
      options: [
        "Memory is too slow to wait for a human approver's decision",
        "Approvers can only see requests stored in a database",
        "The model needs the checkpoint to remember the user",
        "A restart would otherwise lose the run or skip the check",
      ],
      correctAnswer: 3,
      explanation:
        "Approvals can take hours; a deploy or crash in between must neither drop the pending action nor let it run unapproved after resuming.",
    },
    {
      prompt:
        "A manager approves 'email the Q3 report to alice@partner.example'. Before execution, the agent's next step changes the recipient. What should the orchestrator do?",
      options: [
        "Send it, since the manager already approved emailing the Q3 report",
        "Require a new approval, since approval binds to the exact arguments",
        "Send it to both addresses, so the approved recipient also gets it",
        "Ask the model to confirm the new address is equivalent, then send it",
      ],
      correctAnswer: 1,
      explanation:
        "An approval covers specific arguments; if anything changes after approval, the action is a different one and needs a fresh decision.",
    },
    {
      prompt:
        "Code: NEEDS_APPROVAL = {\"send_email\", \"delete_record\", \"refund_order\", \"change_permissions\"}; risky = call.name in NEEDS_APPROVAL or (call.name == \"refund_order\" and call.args[\"amount_eur\"] > 50). Does a 20 EUR refund need approval?",
      options: [
        "No: only refunds above 50 EUR match the risky condition here",
        "No: the amount check runs first and short-circuits it to False",
        "Yes: refund_order is in the set, so every refund needs approval",
        "Yes: but only if the refund also triggers a send_email call",
      ],
      correctAnswer: 2,
      explanation:
        "The first operand is already True for any refund_order call, so the amount clause never matters. To approve only large refunds, remove refund_order from the set.",
    },
  ],
  [
    {
      prompt:
        "An assistant can search documents, create drafts, refund up to 20 EUR within caps, and send emails to external addresses. Which action most clearly needs approval?",
      options: [
        "Searching the user's own documents",
        "Sending an email to an external address",
        "Creating a draft that has not been sent",
        "Refunding 15 EUR inside the set caps",
      ],
      correctAnswer: 1,
      explanation:
        "External messages cannot be recalled and can leak data; reads and drafts are harmless or reversible, and small capped refunds can be automated with alerts.",
    },
    {
      prompt:
        "An agent proposes giving admin rights to the requesting user's own account. Who should approve it?",
      options: [
        "The requesting user, as for any action",
        "The model, after re-reading the policy",
        "Nobody, since the user asked for it",
        "A second person with the right role",
      ],
      correctAnswer: 3,
      explanation:
        "Usually the requester approves their own agent's actions, but for sensitive changes that benefit the requester, a second qualified person is needed.",
    },
    {
      prompt:
        "Approvals arrive through a button in a team chat message. What must the system verify when the button is clicked?",
      options: [
        "That the person clicking is allowed to approve this action",
        "That the button was clicked within one second of posting",
        "That the model agrees with the decision before it runs",
        "That the message was posted in the company's main channel",
      ],
      correctAnswer: 0,
      explanation:
        "The approval channel is a security control: the decision must come from an authorised approver, whose identity is recorded in the audit log.",
    },
    {
      prompt:
        "An approval request includes 'context: triggered while processing inbound email msg_88c1'. Why is this useful to the approver?",
      options: [
        "It lets the approver reply to the sender directly from the approval card",
        "It proves the email was safe, since the agent already processed it fully",
        "It shows the action came from untrusted content, a reason to look closer",
        "It lets the orchestrator skip approval next time for the same sender",
      ],
      correctAnswer: 2,
      explanation:
        "Actions triggered by external content are a classic injection path; showing the trigger, alongside risk flags, helps the approver spot them.",
    },
    {
      prompt:
        "The code ends with call.args = decision.edited_args or call.args. The agent proposed a 120 EUR refund; the approver edits it to 80 EUR and approves. What runs?",
      options: [
        "A refund of 120 EUR",
        "A refund of 80 EUR",
        "Refunds of 120 and 80 EUR",
        "No refund, edits reject it",
      ],
      correctAnswer: 1,
      explanation:
        "The approver may correct details, and the orchestrator must execute exactly what they approved: here the edited arguments.",
    },
  ],
  [
    {
      prompt:
        "The system prompt says 'Before sending any email, ask the user to confirm in the chat.' Why is this not a real approval control?",
      options: [
        "Users cannot type confirmations in chat, so the agent will wait forever for one",
        "Chat confirmations are logged by the provider, which leaks the emails",
        "Models can only ask one question per turn, so other tools would stop",
        "Under injection or error the model can skip asking; the gate belongs in code",
      ],
      correctAnswer: 3,
      explanation:
        "Approval must be enforced by the orchestrator or tool, which pauses the run whatever the model decides; a prompt instruction is only a request.",
    },
    {
      prompt:
        "An approval request sat unanswered over a long weekend. On Tuesday, someone approves a refund for an order that was cancelled on Saturday. What design fixes this?",
      options: [
        "Give requests an expiry, so stale ones close instead of running",
        "Remind approvers every hour until the request is finally approved",
        "Approve requests automatically after 24 hours without a decision",
        "Let the model re-check the order and approve on the user's behalf",
      ],
      correctAnswer: 0,
      explanation:
        "Context changes while requests wait; expiring stale requests (treated as rejected) prevents acting on outdated decisions.",
    },
    {
      prompt:
        "Over a month, reviewers handled 400 approval requests and rejected 2. What is the rejection rate, and what does it suggest?",
      options: [
        "5%: a healthy rate, so the approval policy can stay as it is",
        "0.5%: the policy may be too broad, or nobody is really reading",
        "0.5%: the agent is near perfect, so approvals can be removed",
        "2%: about right for high-impact actions, so nothing to change",
      ],
      correctAnswer: 1,
      explanation:
        "2 / 400 = 0.5%. When almost nothing is rejected, approvals are either asked for harmless actions or rubber-stamped; narrow the policy and check reviewers engage.",
    },
    {
      prompt:
        "A 200 EUR refund was rejected. The agent then issues four 50 EUR refunds to the same order, each just under the approval threshold. What should the approval policy include?",
      options: [
        "A lower threshold per call, such as 10 EUR, for every single refund",
        "A prompt rule telling the agent to accept rejections without retrying",
        "A delay of one minute between refund calls made by the same agent",
        "Limits per order and per run, so splitting cannot get around them",
      ],
      correctAnswer: 3,
      explanation:
        "Re-running an action with slightly changed arguments to dodge approval is a known failure; thresholds must apply to totals, not only to each call.",
    },
    {
      prompt:
        "The audit entry for an approved action records the approver, the decision and the final arguments. Why the final arguments specifically?",
      options: [
        "An approver may have edited them, so the proposal is not what ran",
        "Final arguments are shorter, so they cost less to store long term",
        "The proposed arguments are secret and must never be logged at all",
        "Final arguments let the model learn which actions get approved",
      ],
      correctAnswer: 0,
      explanation:
        "Investigations need to know what actually executed; when approvers can edit, the model's proposal and the executed call can differ.",
    },
  ],
];

export default quiz;
