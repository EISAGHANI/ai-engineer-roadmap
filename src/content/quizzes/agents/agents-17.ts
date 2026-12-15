import type { CustomQuiz } from "../types";

/**
 * Context Engineering (agents-17): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Engineering (Effective Context Engineering
 * for AI Agents), Anthropic docs (Prompt caching; Long context prompting tips).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What is the goal of context engineering for an agent step?",
      options: [
        "Fill the context window as fully as possible so nothing is missing",
        "The smallest set of high-signal tokens that lets the model succeed",
        "Put every instruction into the system prompt and nothing elsewhere",
        "Keep the full raw history, since summaries always lose information",
      ],
      correctAnswer: 1,
      explanation: "Context is finite and attention degrades with length, so every token should earn its place.",
    },
    {
      prompt: "In what order should a context be assembled to make prompt caching effective?",
      options: [
        "Newest tool results first, then the history, then the system prompt",
        "Retrieved documents first, since they are the largest part of it",
        "Random order each turn, so that the model does not overfit to layout",
        "Stable parts first (system prompt, core tools), changing parts last",
      ],
      correctAnswer: 3,
      explanation: "Caching reuses an identical prefix; stable content first keeps the prefix unchanged while fresh, task-specific content goes at the end.",
    },
    {
      prompt: "Instead of loading the whole product manual into the context upfront, what does just-in-time retrieval do?",
      options: [
        "Gives the agent tools to look up the parts it needs when it needs them",
        "Loads the manual in the background while the model is still thinking",
        "Compresses the manual into a few hundred tokens at the start of a run",
        "Fine-tunes the model on the manual so that no retrieval is needed",
      ],
      correctAnswer: 0,
      explanation: "The agent fetches relevant pieces on demand (search, read), so the context holds what this step needs, not everything.",
    },
    {
      prompt:
        "An agent has 40 tools at about 150 tokens each. Passing only the 6 tools relevant to the current intent, how many input tokens are saved over 10 model calls?",
      options: ["5,100", "9,000", "51,000", "60,000"],
      correctAnswer: 2,
      explanation: "(40 − 6) × 150 = 5,100 tokens saved per call, and 5,100 × 10 calls = 51,000 tokens over the run.",
    },
    {
      prompt: "Why delegate a deep codebase exploration to a sub-agent with a clean context?",
      options: [
        "Sub-agents run on faster hardware, so exploration takes less time",
        "The main agent cannot call search tools while it is talking to a user",
        "It returns only a short summary, so the main context stays focused",
        "The sub-agent can read files the main agent has no permission to read",
      ],
      correctAnswer: 2,
      explanation: "The sub-agent absorbs the bulky exploration in its own window and hands back a condensed result.",
    },
  ],
  [
    {
      prompt: "How does context engineering differ from prompt engineering?",
      options: [
        "It assembles the context dynamically at every step of a multi-step run",
        "It only applies to fine-tuned models, not to models used through an API",
        "It replaces the system prompt with retrieved documents on every call",
        "It is the same practice, renamed for agents that call external tools",
      ],
      correctAnswer: 0,
      explanation: "Prompt engineering writes one good prompt; context engineering decides what the model sees on every turn of a long-running system.",
    },
    {
      prompt:
        "A support agent offers refunds to Basic-plan customers, who cannot get them. Logs show the plan type was mentioned in turn 3 of 41, which has since been trimmed. What is the best fix?",
      options: [
        "Move the refund policy higher up in the long system prompt",
        "Raise the history limit so that all 41 turns are always kept",
        "Pin key facts such as the plan type in a section that is never trimmed",
        "Switch to a larger model that is better at following refund policies",
      ],
      correctAnswer: 2,
      explanation: "The model could not apply a fact it no longer saw; pinned facts keep critical information in every context.",
    },
    {
      prompt: "An order tool returns a 6,000-token JSON object, but the agent only needs 5 fields. What should the tool layer do?",
      options: [
        "Return the full object, since the model ignores fields it does not need",
        "Return only the needed fields, with ids for follow-up calls",
        "Return the object as a file path and never show its contents",
        "Return the object in XML instead, since it uses fewer tokens",
      ],
      correctAnswer: 1,
      explanation: "Tool results land in the context; field selection keeps them small and high-signal while ids allow further lookups.",
    },
    {
      prompt: "Why wrap retrieved documents in clearly labelled sections, such as XML-style tags, in the context?",
      options: [
        "Tags compress the documents, so they take fewer tokens in the window",
        "Tags make the model skip the documents unless the user asks for them",
        "Tags are required by every API before documents may be sent",
        "Labels help the model find content and tell data from instructions",
      ],
      correctAnswer: 3,
      explanation: "Consistent structure and labels make it easier for the model to locate information and to treat documents as data.",
    },
    {
      prompt: "A developer adds the current time, to the second, at the very top of the system prompt. What does this break?",
      options: [
        "The model's ability to tell what day it is for the user",
        "Prompt caching, because the prefix changes on every call",
        "Tool calling, since tools cannot be used after a timestamp",
        "The context limit, because timestamps count double",
      ],
      correctAnswer: 1,
      explanation: "Caching needs an identical prefix; a changing value at the start invalidates it. Put such values near the end.",
    },
  ],
  [
    {
      prompt: "A team says its agent 'is not smart enough' because it often answers with outdated facts. What should they check first?",
      options: [
        "The exact context the model saw in the failing runs",
        "The model's benchmark scores against newer models",
        "The temperature and top-p settings for each call",
        "The number of GPUs the provider uses to serve it",
      ],
      correctAnswer: 0,
      explanation: "Most agent bugs are context bugs: the fact was missing, buried or contradicted by stale data. Logging the real context shows which.",
    },
    {
      prompt:
        "The context holds a recalled memory 'plan: Pro' and, later, today's billing tool result 'plan: Basic'. The agent treats the user as Pro. What improves this?",
      options: [
        "Drop the billing tool result, since memories are more reliable",
        "Repeat both facts several times so the model sees them clearly",
        "Label sources with dates and remove or mark the stale memory",
        "Raise the temperature so the model considers both possibilities",
      ],
      correctAnswer: 2,
      explanation: "Contradictory context confuses the model; fresh, authoritative data should win and stale facts should be removed or clearly marked.",
    },
    {
      prompt: "A prompt includes 30,000 tokens of contract text and a question about it. Where does the question usually work best?",
      options: [
        "Before the documents, so that the model reads them with it in mind",
        "Inside the documents, next to the clause it most likely refers to",
        "In a separate request sent after the documents have been processed",
        "After the documents, near the end of the whole context",
      ],
      correctAnswer: 3,
      explanation: "With long inputs, placing the question and current task after the documents tends to keep them in focus.",
    },
    {
      prompt: "A multi-hour migration task loses track of what is done each time older history is removed. Which technique helps most?",
      options: [
        "Restart the task from scratch whenever the history gets too long",
        "Keep a notes or todo file outside the context that the agent re-reads",
        "Turn off history trimming so the context grows until the limit",
        "Ask the user to restate the full task every twenty minutes",
      ],
      correctAnswer: 1,
      explanation: "Structured notes outside the window persist progress and open tasks, so the agent can recover its place after trimming.",
    },
    {
      prompt: "An enterprise assistant exposes all 80 internal tools to every user, and tool choice is poor. What context fix also improves security?",
      options: [
        "Merge the 80 tools into one generic tool with a 'name' argument",
        "List the tools in alphabetical order so the model finds them faster",
        "Add a sentence to the system prompt asking the model to choose carefully",
        "Filter the tools by the user's role and the task before each call",
      ],
      correctAnswer: 3,
      explanation: "Fewer, relevant tools improve selection, and role-based filtering keeps users from reaching tools they should not use.",
    },
  ],
];

export default quiz;
