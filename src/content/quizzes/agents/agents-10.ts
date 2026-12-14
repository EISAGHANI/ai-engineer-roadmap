import type { CustomQuiz } from "../types";

/**
 * Agent Skills (agents-10): 15 hand-written questions in 3 sets of 5.
 * Sources: the agents concept text and deep dive, Anthropic Docs (Agent Skills overview),
 * Anthropic Engineering (Equipping agents for the real world with Agent Skills), agentskills.io.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "An agent has 50 skills installed. What is in its context up front, before any task matches a skill?",
      options: [
        "All 50 SKILL.md files in full, so the agent can pick the best one",
        "Only each skill's name and description from its frontmatter",
        "Nothing at all until the user types the exact name of a skill",
        "The scripts of every skill, compiled into a single tool definition",
      ],
      correctAnswer: 1,
      explanation: "Progressive disclosure: only short metadata is loaded at startup; full instructions are read when a task matches.",
    },
    {
      prompt: "What decides whether an agent uses a particular skill for a request?",
      options: [
        "The number of scripts in the folder, since more scripts mean higher priority",
        "The folder name, which must exactly match a word in the user's request",
        "The order skills were installed, with newer ones checked before older ones",
        "Its description, which the model matches against the request as a trigger",
      ],
      correctAnswer: 3,
      explanation: "The model only sees descriptions up front, so the description must say what the skill does and when to use it.",
    },
    {
      prompt: "When the agent runs a script bundled with a skill, what typically enters the context?",
      options: [
        "Only the script's output, not its source code",
        "The full source code, so the model can check it before running",
        "Both source and output, followed by a summary from the model",
        "Nothing; scripts run silently and the model never sees a result",
      ],
      correctAnswer: 0,
      explanation: "Script code does not need to enter the context at all; only its output does, which keeps skills cheap.",
    },
    {
      prompt: "Why put exact, repeatable steps (like rendering a PDF) into a skill's scripts rather than its instructions?",
      options: [
        "Instructions in SKILL.md cannot mention any files or command-line tools",
        "Scripts are loaded into context up front, so they are always available",
        "Scripts behave the same every time, while the model handles judgement",
        "Models cannot follow numbered instructions longer than a few lines",
      ],
      correctAnswer: 2,
      explanation: "Deterministic or fragile work belongs in code; the model decides what to do and interprets the results.",
    },
    {
      prompt: "Your SKILL.md has grown to 3,000 lines of tables and edge cases. What is the better structure?",
      options: [
        "Move it all into the description, since the description is always loaded",
        "Split it into 30 separate skills with nearly identical descriptions",
        "Keep it as is, since SKILL.md is read only once per agent session",
        "Keep SKILL.md focused and move details into reference files read on demand",
      ],
      correctAnswer: 3,
      explanation: "Progressive disclosure has a third level: referenced files are opened only when the instructions call for them.",
    },
  ],
  [
    {
      prompt: "Which skill description is most likely to make the skill trigger correctly?",
      options: [
        "'Create invoices as PDF from order data. Use when the user asks for an invoice.'",
        "'Invoice helper. A very useful skill for many different finance tasks.'",
        "'Contains scripts/render_pdf.py and templates/invoice.html for output.'",
        "'Version 2 of the documents skill, maintained by the finance team.'",
      ],
      correctAnswer: 0,
      explanation: "A good description states what the skill does and the phrases users actually say, so the model can match requests to it.",
    },
    {
      prompt: "When should company know-how go into a skill rather than into the system prompt?",
      options: [
        "When it applies to every single task the agent ever performs",
        "When it is a live system the agent must call through an API",
        "When it is know-how for one kind of task, needed only sometimes",
        "When it is a large document set that must be searched by similarity",
      ],
      correctAnswer: 2,
      explanation:
        "Always-needed rules go in the system prompt, live systems are tools or MCP, large corpora are RAG; task-specific procedures fit skills.",
    },
    {
      prompt: "How do Agent Skills and MCP servers relate?",
      options: [
        "Skills replace MCP servers, since skill scripts can call APIs themselves",
        "They combine: a skill can say which MCP tools to use and in what order",
        "MCP servers load skills, so each skill must be exposed as an MCP resource",
        "They conflict: an agent uses either skills or MCP servers, never both",
      ],
      correctAnswer: 1,
      explanation: "MCP provides access to systems; a skill provides the procedure and company knowledge for using them well.",
    },
    {
      prompt:
        "An agent has 40 skills with descriptions of about 80 tokens each; a full SKILL.md is about 2,500 tokens. A task triggers one skill. How many skill tokens enter context with progressive disclosure, versus loading every SKILL.md up front?",
      options: ["2,500 vs 3,200", "3,200 vs 5,700", "100,000 vs 102,500", "5,700 vs 100,000"],
      correctAnswer: 3,
      explanation: "40 × 80 = 3,200 for descriptions + 2,500 for the one skill = 5,700, versus 40 × 2,500 = 100,000 if everything loads up front.",
    },
    {
      prompt: "How should you test a new skill before sharing it with your team?",
      options: [
        "Only check that the YAML frontmatter parses without any errors",
        "Run its scripts directly once, since the model plays no role in skills",
        "Try real requests, including ones that should not trigger it",
        "Ask the model to rate the skill's description from one to ten",
      ],
      correctAnswer: 2,
      explanation: "Triggering is the fragile part; test both that it fires on real phrasings and that it stays quiet on unrelated ones.",
    },
  ],
  [
    {
      prompt:
        "A colleague shares a skill found online that fetches content from the internet at run time and runs bundled scripts. What is the main concern?",
      options: [
        "Downloaded skills use more context, because their descriptions are longer",
        "Online skills cannot trigger, since their names are not registered anywhere",
        "Its scripts run with the agent's permissions, so it is code to review first",
        "Skills from the internet only work with one model provider's agents",
      ],
      correctAnswer: 2,
      explanation: "Skills are executable: install them only from trusted sources and review them like any code you run.",
    },
    {
      prompt: "A skill never triggers even though its instructions are excellent. What is the most likely cause?",
      options: [
        "Its description does not mention what users actually ask for",
        "Its scripts are written in Python rather than as shell scripts",
        "Its reference files are too short to be worth loading on demand",
        "Its SKILL.md uses numbered steps instead of plain bullet points",
      ],
      correctAnswer: 0,
      explanation: "The instructions are never read unless the description matches the request; fix the trigger, not the body.",
    },
    {
      prompt: "A skill keeps triggering for unrelated requests and pulls its long SKILL.md into context. What should you change?",
      options: [
        "Delete the reference files, since they are what causes false triggers",
        "Add more scripts, so that the skill has a stronger reason to be selected",
        "Move the instructions into the system prompt so they always load anyway",
        "Narrow the description to the specific requests the skill really handles",
      ],
      correctAnswer: 3,
      explanation: "Over-triggering is also a description problem; a precise description stops the skill loading where it does not belong.",
    },
    {
      prompt: "Why should a skill include a final check that the agent can run before it says it is done?",
      options: [
        "The skill format requires a check script in every folder to be valid",
        "It gives the agent a grounded way to catch mistakes before finishing",
        "Checks are loaded up front, so they make the skill trigger more often",
        "Without one, the agent cannot read any of the skill's reference files",
      ],
      correctAnswer: 1,
      explanation: "A concrete verification step (validate, render, compare) is grounded feedback, like tests for code.",
    },
    {
      prompt: "A skill is just a folder of text and scripts. Which team workflow does this enable?",
      options: [
        "Keeping skills in Git, reviewing changes in pull requests and sharing them",
        "Training the model on the folder so the skill is learned into its weights",
        "Running skills without any agent, as standalone apps for end users",
        "Encrypting the folder so that the model cannot read the instructions",
      ],
      correctAnswer: 0,
      explanation: "Because skills are plain files, they can be versioned, reviewed and distributed like any other code.",
    },
  ],
];

export default quiz;
