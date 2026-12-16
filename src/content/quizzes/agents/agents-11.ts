import type { CustomQuiz } from "../types";

/**
 * Multi-agent Handoffs (agents-11): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, OpenAI Agents SDK docs (Handoffs),
 * OpenAI Cookbook (Orchestrating Agents: Routines and Handoffs), LangGraph docs (Multi-agent).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "How do most frameworks implement a handoff from a triage agent to a billing agent?",
      options: [
        "By starting a new conversation and asking the user to repeat their request",
        "By merging both agents' prompts into one system prompt for the next turn",
        "By running both agents in parallel and returning the longer of the replies",
        "As a transfer tool; calling it swaps the active agent's prompt and tools",
      ],
      correctAnswer: 3,
      explanation:
        "The triage agent gets tools like transfer_to_billing; when called, the runtime switches the active agent and continues the same run.",
    },
    {
      prompt: "Why is a triage agent plus specialists often more accurate than one agent that has everything?",
      options: [
        "Specialists use bigger models, since each one handles fewer users per day",
        "Each agent has focused instructions and a small set of relevant tools",
        "Several agents share one context window, which doubles its capacity",
        "Handoffs let the system skip the model call for a specialist's first turn",
      ],
      correctAnswer: 1,
      explanation: "Small, focused prompts and tool sets reduce confusion; one giant agent must pick among everything at every step.",
    },
    {
      prompt: "What is the key difference between a handoff and calling another agent as a tool?",
      options: [
        "Handoffs always run in parallel, while agents-as-tools always run one by one",
        "Agents-as-tools cannot use their own tools, while handed-off agents can",
        "After a handoff the specialist owns the chat; as a tool, the caller keeps it",
        "Handoffs need a shared database, while agents-as-tools pass data in memory",
      ],
      correctAnswer: 2,
      explanation:
        "Both use specialised agents; the difference is who owns the conversation afterwards. With agent-as-tool the main agent gets a result and stays in charge.",
    },
    {
      prompt:
        "A handoff passes the full raw history, and the billing agent gets confused by the triage agent's internal tool calls. Which context option is usually a good fit for support cases?",
      options: [
        "Filtered history: user and assistant messages without internal tool calls",
        "No context at all, so that the specialist starts fresh without any bias",
        "Only the triage agent's system prompt, so the specialist knows the rules",
        "The full history twice, once raw and once summarised by the triage agent",
      ],
      correctAnswer: 0,
      explanation:
        "Filtering out other agents' tool calls removes noise while keeping what the user said; a structured brief suits long or messy chats.",
    },
    {
      prompt: "What should a structured handoff brief, filled in by the triage agent as tool arguments, contain?",
      options: [
        "The triage agent's full system prompt and every tool definition it had",
        "The user's intent, relevant ids and facts, and the reason for the transfer",
        "Only the target's name, since the specialist can ask the user for the rest",
        "The user's raw messages rewritten in a formal tone for the specialist",
      ],
      correctAnswer: 1,
      explanation: "The brief should let the specialist continue without making the user repeat themselves, without the triage agent's internals.",
    },
  ],
  [
    {
      prompt: "Your billing and account agents both claim 'questions about payments'. What failure do you expect?",
      options: [
        "The router always picks the first agent, so the second is never used",
        "Both agents answer at once, producing two replies to every message",
        "The router flips between them and users get bounced back and forth",
        "The handoff tool fails validation because two targets share a word",
      ],
      correctAnswer: 2,
      explanation: "Overlapping scopes make routing ambiguous; give each specialist a distinct scope in its handoff description.",
    },
    {
      prompt: "A user's request fits no specialist's scope. What should the agent team design include?",
      options: [
        "A fallback target, such as a human agent, for anything out of scope",
        "A rule that triage must always pick the closest specialist it has",
        "A loop that keeps asking the user until the request fits a scope",
        "A random choice among specialists so that load stays evenly spread",
      ],
      correctAnswer: 0,
      explanation: "Forcing an out-of-scope request onto a specialist produces confident wrong answers; escalate to a human instead.",
    },
    {
      prompt: "How should you evaluate a triage router?",
      options: [
        "Only end to end, since routing errors cannot be measured on their own",
        "By checking that each specialist's replies are polite and on-topic",
        "By counting how many handoffs happen per conversation on average",
        "With a labelled set of user messages and the right specialist for each",
      ],
      correctAnswer: 3,
      explanation: "Routing accuracy is measured separately because one wrong route spoils an otherwise perfect specialist.",
    },
    {
      prompt: "When is splitting a system into multiple agents with handoffs a poor choice?",
      options: [
        "When different user intents need very different tools and policies",
        "When it only organises the code, since every boundary can lose context",
        "When a human escalation path is required for complex customer cases",
        "When each specialist needs its own evals and routing must be tested",
      ],
      correctAnswer: 1,
      explanation: "Every agent boundary is a place where context can get lost; split only when focus and accuracy actually improve.",
    },
    {
      prompt:
        "Routing accuracy is 90%, and the chosen specialist resolves 95% of correctly routed conversations. Misrouted conversations always fail. What share of conversations is resolved?",
      options: ["85.5%", "90%", "95%", "92.5%"],
      correctAnswer: 0,
      explanation: "0.90 × 0.95 = 0.855, so 85.5%; routing errors cap the whole system's success rate.",
    },
  ],
  [
    {
      prompt: "Logs show conversations bouncing triage → billing → triage → billing. What is a direct safeguard?",
      options: [
        "Remove the triage agent so that users always start with the billing agent",
        "Cap the number of handoffs per conversation and escalate past the cap",
        "Pass the full history on each hop so the agents can see earlier bounces",
        "Raise the temperature so the router makes a different choice each time",
      ],
      correctAnswer: 1,
      explanation: "Bouncing users around is a common failure; a handoff cap with escalation bounds it, while scopes are fixed properly.",
    },
    {
      prompt:
        "A handoff passes a summary instead of history, and the specialist asks the user for their order id again. What went wrong?",
      options: [
        "Summaries are never allowed in handoffs, only the full raw history",
        "The specialist's model was too small to read a summary correctly",
        "The user typed the order id in a format the specialist cannot parse",
        "The summary dropped a key fact that the brief should have included",
      ],
      correctAnswer: 3,
      explanation: "A bad summary drops details; structure the brief so ids and key facts are required fields.",
    },
    {
      prompt: "When a conversation goes wrong in a multi-agent support system, which log usually shows where?",
      options: [
        "The handoff log, with each handoff's reason and the brief that was passed",
        "The provider's billing log, which lists each agent's token usage per day",
        "The web server access log, which records each HTTP request's latency",
        "The prompt revision history, showing every change to each system prompt",
      ],
      correctAnswer: 0,
      explanation: "Logging every handoff with its reason and brief shows misroutes and lost context directly.",
    },
    {
      prompt: "Why tell the user when they are being transferred to another agent?",
      options: [
        "The protocol requires users to approve every handoff with a click",
        "Telling them lets the triage agent skip writing a handoff brief",
        "Tone or capabilities may change, and users should understand why",
        "It speeds up the handoff, since the user then repeats their request",
      ],
      correctAnswer: 2,
      explanation: "If the experience changes, an explicit transfer message keeps users oriented and builds trust.",
    },
    {
      prompt:
        "In a support system, triage hands off to a billing specialist, which then calls a research agent as a tool. Is this design sound?",
      options: [
        "No, a system must use either handoffs or agents-as-tools, never both",
        "No, specialists that received a handoff cannot call further agents",
        "Yes, but only if every agent shares one system prompt and tool set",
        "Yes, combining both is common: hand off ownership, delegate subtasks",
      ],
      correctAnswer: 3,
      explanation: "Many systems combine the two: triage hands off ownership, and the specialist calls helpers as tools for subtasks.",
    },
  ],
];

export default quiz;
