import type { CustomQuiz } from "../types";

/**
 * Short-term Memory (agents-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, LangGraph Docs (Short-term memory),
 * OpenAI Docs (Conversation state), Anthropic Engineering (Effective context engineering for AI agents).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "Why is an agent's short-term memory paid for again on every model call?",
      options: [
        "Providers charge a storage fee for each conversation they keep on their servers",
        "Models are stateless, so the full context is re-sent and billed each time",
        "Each call re-trains a small adapter on the conversation held so far",
        "Tool results are billed again whenever that tool is called in a later turn",
      ],
      correctAnswer: 1,
      explanation:
        "There is no memory between calls; the system prompt, history and tool results are rebuilt and sent as input tokens on every request.",
    },
    {
      prompt: "Which layer of short-term memory usually fills the context window fastest in agent runs?",
      options: [
        "The system prompt, which grows as the model adds new rules to it during the run",
        "The pinned facts block, since every single turn appends a new fact to it",
        "The user's messages, which are usually far longer than anything else",
        "Tool results, since one web page or file read can be very large",
      ],
      correctAnswer: 3,
      explanation: "A single tool result such as a web page can outweigh many chat turns, so results should be shrunk on the way in.",
    },
    {
      prompt:
        "Which messages does this code keep?\n\nfor msg in reversed(history):\n    size = count_tokens(str(msg[\"content\"]))\n    if used + size > MAX_TOKENS: break\n    kept.insert(0, msg); used += size",
      options: [
        "The most recent messages that fit in the budget, in their original order",
        "The oldest messages that fit in the budget, since the loop starts at the top",
        "The largest messages, since bigger ones carry more information per turn",
        "Every message, but each one is truncated to fit evenly within the budget",
      ],
      correctAnswer: 0,
      explanation:
        "It walks newest-first, stops at the first message that does not fit, and insert(0, …) restores chronological order.",
    },
    {
      prompt:
        "A sliding window keeps the last 20 turns. In turn 3 the user said 'never contact my manager'. What has happened by turn 40, and what is the fix?",
      options: [
        "Nothing is lost, because sliding windows always keep the first user message",
        "The constraint lives on in the model's weights, so no extra handling is needed",
        "The constraint has dropped out; pin key constraints so trimming cannot remove them",
        "The model will ask the user again, so the trimmed constraint returns by itself",
      ],
      correctAnswer: 2,
      explanation:
        "A sliding window silently drops old turns; constraints and decisions must be pinned in the system prompt or a re-inserted block.",
    },
    {
      prompt: "After you trim history, the API returns an error about a tool result with no matching tool call. What went wrong?",
      options: [
        "The tool result was too long and must be truncated before it is appended",
        "The system prompt changed between calls, invalidating the earlier tool ids",
        "The context window was exceeded by the tool definitions that remained",
        "The cut fell between a tool call and its result, orphaning the result",
      ],
      correctAnswer: 3,
      explanation: "Trimming must happen at clean turn boundaries; most APIs reject a tool result whose call was removed.",
    },
  ],
  [
    {
      prompt:
        "Why should a truncated tool result end with a note like '[truncated: 4,000 of 52,000 chars; call read_file with offset to see more]'?",
      options: [
        "So the model knows the result is incomplete and how to get the rest",
        "So the provider knows to bill only the characters left in the context",
        "Because APIs reject tool results that were shortened without a marker",
        "So the model treats the shown part as the whole file and answers faster",
      ],
      correctAnswer: 0,
      explanation: "Without the note the model may assume the first 4,000 characters were everything and answer from incomplete data.",
    },
    {
      prompt: "Why is trimming history by message count alone a poor policy?",
      options: [
        "Message counts change whenever the provider merges consecutive user turns",
        "Models can only see an even number of messages in each single request",
        "One message with a large tool result can outweigh fifty short chat turns",
        "Counting messages needs a tokenizer, which is slower than counting tokens",
      ],
      correctAnswer: 2,
      explanation: "The budget is in tokens, and message sizes vary enormously; trim by token count instead.",
    },
    {
      prompt: "Your provider caches a stable prompt prefix. Where should you trim history?",
      options: [
        "At the start, rewriting the system prompt to be a little shorter each turn",
        "In the middle of the history, leaving the stable prefix untouched",
        "At the end, removing the newest messages because they are not cached yet",
        "Evenly everywhere, since caching works on any part of the prompt alike",
      ],
      correctAnswer: 1,
      explanation:
        "Caching works on an unchanged prefix; rewriting the start on every turn throws the cache away, so trim older middle turns instead.",
    },
    {
      prompt:
        "Budget: 30,000 tokens. System prompt plus pinned facts use 4,000. Recent messages, newest first, are 6,000, 9,000, 8,000 and 5,000 tokens. With a newest-first loop that stops at the first message that does not fit, how many messages are kept?",
      options: ["1", "2", "4", "3"],
      correctAnswer: 3,
      explanation:
        "4,000 + 6,000 + 9,000 + 8,000 = 27,000 fits; adding 5,000 would make 32,000 > 30,000, so the loop stops with 3 messages kept.",
    },
    {
      prompt: "Which item should be moved from short-term into long-term memory rather than simply trimmed?",
      options: [
        "The raw HTML of a page the agent read once while looking up an address",
        "A greeting exchanged with the user at the very start of today's session",
        "The user's stated preference to receive all reports in German from now on",
        "An intermediate tool error that the agent has already recovered from",
      ],
      correctAnswer: 2,
      explanation: "Durable facts about the user belong in long-term memory; transient content can simply fall out of the window.",
    },
  ],
  [
    {
      prompt: "A coding agent re-opens a file it already read 30 steps earlier. What does this usually indicate?",
      options: [
        "The file changed on disk, which the agent detected through a file watcher",
        "The model cannot use files it read before, by design of the tool API",
        "The earlier read was trimmed from context, so its content is gone",
        "The agent is caching the file, and re-reading refreshes the cached copy",
      ],
      correctAnswer: 2,
      explanation: "Once a tool result is trimmed or compacted away, the agent must fetch the information again.",
    },
    {
      prompt: "What is the main risk of keeping secrets or whole documents in the history just because it is convenient?",
      options: [
        "They are re-sent each call, cost tokens and can leak into logs and outputs",
        "The model will refuse to answer once it detects a secret in its context",
        "Secrets are redacted automatically, so the agent cannot use them anyway",
        "Whole documents switch the API into a slower batch mode for the run",
      ],
      correctAnswer: 0,
      explanation: "Everything in history is paid for every turn and flows into traces; keep secrets out and store documents by reference.",
    },
    {
      prompt: "Long before the hard context limit is reached, very long contexts can still hurt an agent. Why?",
      options: [
        "Providers silently drop the oldest tokens once a request passes half the window",
        "Tokens past the midpoint are processed with lower numerical precision",
        "The model switches to a smaller variant for long inputs to save compute",
        "Important details get harder to focus on when buried in lots of other text",
      ],
      correctAnswer: 3,
      explanation: "Models use information buried in long inputs less reliably, so a lean context helps quality, not just cost.",
    },
    {
      prompt: "Where should pinned facts (decisions, user constraints) live so that trimming never removes them?",
      options: [
        "In the first user message, since trimming policies never touch that message",
        "In the system prompt or a block that your code re-inserts every turn",
        "In the tool definitions, which the model reads more carefully than messages",
        "In the model's memory, by asking it to remember the facts in a reply",
      ],
      correctAnswer: 1,
      explanation: "Pinned content must sit outside the trimmable history, maintained by code and included on every call.",
    },
    {
      prompt: "An agent produces a 20-page report draft mid-task. What is a good way to keep it out of short-term memory while still using it?",
      options: [
        "Write it to a file or store and keep only a reference and short summary in context",
        "Keep the full draft in every turn so that the model never loses track of any part",
        "Delete it after writing, since the model can regenerate the draft from memory",
        "Put it in the system prompt, where content does not count against the budget",
      ],
      correctAnswer: 0,
      explanation: "Offloading keeps big artefacts available through tools without paying for them on every call.",
    },
  ],
];

export default quiz;
