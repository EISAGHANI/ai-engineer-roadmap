import type { CustomQuiz } from "../types";

/**
 * Context Compaction (agents-18): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Engineering (Effective Context Engineering
 * for AI Agents: compaction, tool-result clearing, structured note-taking).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Which compaction strategy is cheapest and safest for bulky outputs such as old file reads the agent has already used?",
      options: [
        "Summarising the whole history with an extra model call",
        "Moving every old turn into a vector store for later search",
        "Clearing old tool results and leaving a short placeholder",
        "Starting a new session and asking the user to restate the task",
      ],
      correctAnswer: 2,
      explanation: "Tool-result clearing needs no model call and removes large content the agent has already acted on.",
    },
    {
      prompt: "When compacting, why are the most recent turns usually kept verbatim while older turns are summarised?",
      options: [
        "The model is actively working with them, so details still matter",
        "Recent turns are always shorter than older turns in an agent run",
        "Summaries of recent turns are not allowed by most model APIs",
        "Keeping them verbatim lets the provider cache them across users",
      ],
      correctAnswer: 0,
      explanation: "Exact recent content (the current file, the latest error) is what the next step builds on; the old middle can be condensed.",
    },
    {
      prompt: "Why trigger compaction at, say, 80% of the window rather than when the window is completely full?",
      options: [
        "Models refuse to summarise any context that is already completely full",
        "Providers charge double for the last 20% of the window",
        "Recent turns become read-only once the window passes 80%",
        "It leaves room for the summary call and the next large tool result",
      ],
      correctAnswer: 3,
      explanation: "A full window leaves no space to run the summary or to absorb the next big result, so compact with headroom.",
    },
    {
      prompt: "A compaction prompt says only 'Summarise the conversation.' After compaction, the agent has lost file paths and ids. What should the prompt do instead?",
      options: [
        "Ask for a shorter summary so that it fits into fewer tokens",
        "Name what to keep: constraints, decisions, ids, paths, open tasks",
        "Ask the model to quote the last ten turns of the old history",
        "Ask for the summary in a friendly tone that the user can read",
      ],
      correctAnswer: 1,
      explanation: "The summary is the only memory of what it replaces, so the prompt must list the details the agent will still need.",
    },
    {
      prompt:
        "Compaction runs when tokens reach 0.8 × 100,000. The history is now 72,000 tokens and each turn adds about 3,000. After how many more turns does compaction first trigger?",
      options: ["2", "9", "4", "3"],
      correctAnswer: 3,
      explanation: "The threshold is 80,000. After 2 turns: 78,000 (below); after 3 turns: 81,000, so compaction triggers.",
    },
  ],
  [
    {
      prompt: "What does offloading to notes add compared with summarising old turns inside the context?",
      options: [
        "Notes stay inside the context, so they are never compacted at all",
        "The agent writes progress to a file and re-reads it after compaction",
        "Notes are invisible to the model, so they cost no tokens to keep",
        "The model provider stores the notes and injects them automatically",
      ],
      correctAnswer: 1,
      explanation: "External notes persist decisions and open tasks outside the window; the agent re-reads them instead of the raw history.",
    },
    {
      prompt: "A long session has been compacted six times, each time summarising the previous summary. What is the risk?",
      options: [
        "Each summary grows longer, so compaction eventually stops working",
        "The provider limits how often a single session may be summarised",
        "Each round can drop a little more detail, so facts quietly vanish",
        "Summaries of summaries break the tool-calling format of the API",
      ],
      correctAnswer: 2,
      explanation: "Repeated lossy summaries compound; keep the task statement verbatim, log summaries and keep key facts in notes.",
    },
    {
      prompt: "A compaction routine also rewrites the system prompt and tool definitions into a shorter summary. What does this cost?",
      options: [
        "The cache benefit of a stable prefix, and possibly exact instructions",
        "Nothing, since the system prompt is never sent again after turn one",
        "Only a few tokens, since system prompts are excluded from billing",
        "The recent turns, which are deleted together with the system prompt",
      ],
      correctAnswer: 0,
      explanation: "Compaction should leave the stable prefix untouched; rewriting it breaks prompt caching and can lose precise rules.",
    },
    {
      prompt: "When is model-written summarisation needed rather than just clearing old tool results?",
      options: [
        "When old turns are mostly long search results already acted on",
        "When the agent only needs the most recent tool result to continue",
        "When the context is still well below the compaction threshold",
        "When old turns hold decisions and reasoning the agent still needs",
      ],
      correctAnswer: 3,
      explanation: "Clearing works for bulky outputs; decisions, constraints and reasoning must be condensed, which needs a summary.",
    },
    {
      prompt: "A team runs compaction after every single turn, whatever the context size. What is the main downside?",
      options: [
        "The context grows faster, since every summary is appended twice",
        "Extra model calls and delay each turn, plus repeated lossy summaries",
        "Tool calls stop working, since compaction removes the tool schemas",
        "The model refuses to answer until compaction has been switched off",
      ],
      correctAnswer: 1,
      explanation: "Compaction costs a model call and adds latency; trigger it on a token threshold so it runs only when needed.",
    },
  ],
  [
    {
      prompt: "How can you test whether your compaction keeps the information that matters?",
      options: [
        "Count how many tokens each summary saves compared with the original text",
        "Ask the model to rate the quality of its own summaries from 1 to 10",
        "Plant facts early in long sessions, force compaction, check their use",
        "Check that summaries use the same headings in every single session",
      ],
      correctAnswer: 2,
      explanation: "Planted facts (an id, a constraint) turn 'did we lose something?' into a measurable eval of compaction.",
    },
    {
      prompt:
        "Early on, the user said 'never touch the payments module'. After compaction, the agent edits a payments file. What most likely went wrong?",
      options: [
        "The summary dropped the user's constraint, which should be kept verbatim",
        "The model ignored the constraint because payments files are protected",
        "The compaction ran too late, after the agent had already edited the file",
        "The recent turns were summarised while the old ones were kept verbatim",
      ],
      correctAnswer: 0,
      explanation: "Constraints are exactly what generic summaries lose; the compaction prompt should require them, ideally word for word.",
    },
    {
      prompt: "After compaction, a coding agent retries an approach that had already failed twice earlier. What should the summary have included?",
      options: [
        "The full output of both failed attempts, including all stack traces",
        "A list of files the agent has opened since the start of the session",
        "The number of turns that took place before the compaction happened",
        "A section on things that failed and should not be retried",
      ],
      correctAnswer: 3,
      explanation: "Recording failed approaches in the summary stops the agent from repeating dead ends it no longer remembers.",
    },
    {
      prompt: "An agent compacts every 30 turns. One turn reads a huge log file and the request fails with a context-limit error at turn 22. What is the fix?",
      options: [
        "Compact every 10 turns instead, so that turns stay smaller",
        "Trigger compaction on a token threshold, not a turn count",
        "Remove the log-reading tool so that turns never get large",
        "Retry the same request until the context limit is not hit",
      ],
      correctAnswer: 1,
      explanation: "Turns vary hugely in size; measuring tokens (with headroom) catches a large tool result, a turn counter does not.",
    },
    {
      prompt: "Your agent's answers got worse last week, and you suspect compaction. What should already be in place to check this?",
      options: [
        "A rule that compaction may only run during off-peak hours",
        "A larger context window, so compaction never needs to run",
        "A log of each compaction with its summary, for review",
        "A dashboard of average tokens per turn across all users",
      ],
      correctAnswer: 2,
      explanation: "Logging every compaction with its summary lets you see what was kept and lost, instead of compacting silently and hoping.",
    },
  ],
];

export default quiz;
