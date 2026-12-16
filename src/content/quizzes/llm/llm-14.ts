import type { CustomQuiz } from "../types";

/**
 * Hallucinations (llm-14): 15 hand-written questions in 3 sets of 5.
 * Sources: the site's Hallucinations concept and deep dive, Anthropic Claude Docs (Reduce hallucinations),
 * Ji et al., 2023 (Survey of Hallucination in Natural Language Generation, arXiv:2202.03629).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What is the root reason a language model can produce a fluent, confident answer that is false?",
      options: [
        "It looks facts up in a database that sometimes contains outdated records",
        "It generates the most plausible continuation, which need not be a true one",
        "It deliberately invents details whenever its temperature is set above zero",
        "It only hallucinates when its context window is completely full of tokens",
      ],
      correctAnswer: 1,
      explanation:
        "Training rewards likely text, and a wrong answer can be very likely text; the model has no built-in fact check.",
    },
    {
      prompt:
        "An internal assistant is asked about a company policy introduced last month. It answers in detail, but the answer is invented. What is the most direct fix?",
      options: [
        "Retrieve the current policy and put it in the context so the answer is grounded",
        "Raise the temperature so that the model considers more possible policy wordings",
        "Ask the model to state its confidence and hide answers below 90 percent",
        "Fine-tune the model on last month's policy so it memorises every clause",
      ],
      correctAnswer: 0,
      explanation:
        "Private and post-cutoff facts are not in the weights; grounding the answer in retrieved sources is the most effective mitigation.",
    },
    {
      prompt:
        "A RAG answer contains a correct summary of the retrieved documents plus one extra claim that none of the documents mention. What kind of problem is the extra claim?",
      options: [
        "A faithfulness problem: the answer contradicts what the sources say",
        "A retrieval problem: the right documents were never fetched at all",
        "A grounding problem: the answer adds claims the sources do not contain",
        "A formatting problem: the claim was placed outside the citation tags",
      ],
      correctAnswer: 2,
      explanation:
        "Contradicting the sources is a faithfulness failure; adding unsupported claims is a grounding failure. RAG systems are judged on both.",
    },
    {
      prompt: "A product team wants to show only answers in which the model writes 'I am certain'. Why is this a weak safeguard?",
      options: [
        "Models are not allowed to express certainty, so the phrase will never appear",
        "Certainty phrases add tokens, so they increase the hallucination rate",
        "The phrase only works when it appears in the system prompt as well",
        "Confident wording says nothing reliable about whether the answer is correct",
      ],
      correctAnswer: 3,
      explanation: "Hallucinations are typically fluent and confident; detection needs sources and verification, not the model's tone.",
    },
    {
      prompt: "Even with the right document in the prompt, a model sometimes swaps two dates or confuses two companies. What does this show?",
      options: [
        "The document should be put in the system prompt instead of the user turn",
        "Grounding reduces hallucinations but cannot remove them; misreading still occurs",
        "The model ignored the document entirely and answered from its training data",
        "Dates and names cannot be tokenized, so they are always reproduced wrongly",
      ],
      correctAnswer: 1,
      explanation: "Models can mix up entities, numbers and dates in their context; high-stakes outputs still need checks against the sources.",
    },
  ],
  [
    {
      prompt:
        "A support bot's quality metric counts every 'I don't know' as a failed conversation. Over time, prompts are tuned to always answer, and complaints about wrong answers rise. What went wrong?",
      options: [
        "Penalising 'I don't know' rewards guessing, which raises the hallucination rate",
        "The metric should count each 'I don't know' twice to stop prompts changing",
        "'I don't know' answers cost more tokens, which pushed the team to tune them out",
        "The bot needs a higher temperature so it can find answers it previously missed",
      ],
      correctAnswer: 0,
      explanation:
        "An honest 'I don't know' must be acceptable in the product; otherwise everyone optimises for confident guesses.",
    },
    {
      prompt: "Why is requiring the model to cite a specific passage id after each claim a useful mitigation?",
      options: [
        "Citations force the model to retrieve new documents during generation",
        "Citations are verified by the provider before the answer is returned",
        "Citation tokens lower the temperature for the rest of the response",
        "Each claim becomes checkable against a source, by users or by code",
      ],
      correctAnswer: 3,
      explanation: "Citations make claims traceable, so users and automated checks can verify them; they do not prove correctness by themselves.",
    },
    {
      prompt:
        "Code rejects any answer that is not 'I don't know' and does not contain the string '[doc-'. What important case does this check still miss?",
      options: [
        "Answers in languages other than English, which never contain citations",
        "Answers whose 'I don't know' has a trailing space, which are rejected",
        "A cited claim the cited document does not actually support",
        "Answers with more than one citation, which the check blocks by mistake",
      ],
      correctAnswer: 2,
      explanation: "The check confirms a citation exists, not that it is right; claim-level verification against the source is needed for that.",
    },
    {
      prompt: "You add an LLM judge that marks each claim in an answer as supported or unsupported by the sources. What must you do before trusting it in the pipeline?",
      options: [
        "Run it at a high temperature so it catches more unsupported claims",
        "Calibrate it against human-labelled answers and check that verdicts agree",
        "Use the same prompt as the answering model so that both share the same view",
        "Nothing, since a judge with sources in its prompt cannot hallucinate",
      ],
      correctAnswer: 1,
      explanation: "Judges can be wrong too; measure their agreement with human labels on a small set before relying on their verdicts.",
    },
    {
      prompt: "What does lowering the temperature to 0 do about hallucinations in a factual Q&A feature?",
      options: [
        "It removes them, since greedy decoding only outputs facts from training",
        "It raises them, since greedy decoding repeats the most common errors",
        "It has no effect, since temperature only affects creative writing tasks",
        "It reduces random low-probability picks, but cannot supply missing facts",
      ],
      correctAnswer: 3,
      explanation: "Low temperature helps factual tasks by avoiding unlikely tokens, but if the knowledge is absent, the most likely answer can still be wrong.",
    },
  ],
  [
    {
      prompt:
        "Generated code imports a plausible-sounding package that does not exist, and a developer runs the install command. Why is this a security risk?",
      options: [
        "An attacker can register that name and publish malicious code under it",
        "Installing a missing package deletes the project's existing lockfile",
        "Package managers send the project's source code to the model provider",
        "The model will refuse to generate further code until the package exists",
      ],
      correctAnswer: 0,
      explanation:
        "Invented package names are predictable; attackers can claim them. Check that dependencies exist and are trusted before installing.",
    },
    {
      prompt: "A team says hallucinations are 'rare' because five spot-checked answers looked fine. What is the better practice?",
      options: [
        "Spot-check ten answers instead, since five is just below the usual minimum",
        "Ask users to report errors and treat silence as evidence of correctness",
        "Track the hallucination rate on a labelled eval set over time",
        "Ask the model to rate its own answers and average the scores",
      ],
      correctAnswer: 2,
      explanation: "Spot checks miss rare but costly errors; a labelled dataset gives a measurable rate that shows whether changes help.",
    },
    {
      prompt:
        "An extraction schema requires a `contract_end_date` field. For contracts without an end date, the model fills in plausible dates. What is the fix?",
      options: [
        "Lower the temperature so the model picks the most likely date",
        "Make the field nullable, or add an explicit 'not stated' option",
        "Add an example where the model extracts a date from a contract",
        "Ask for the date twice and keep it only when both answers match",
      ],
      correctAnswer: 1,
      explanation: "A required field forces an answer, so the model invents one; give the schema an honest way to say the value is missing.",
    },
    {
      prompt:
        "A RAG system stuffs 30 loosely related chunks into each prompt. Answers increasingly cite the wrong chunk or miss the key fact. Which change helps most?",
      options: [
        "Add more chunks so the key fact appears several times in the context",
        "Move all chunks into the system prompt so they get more attention",
        "Raise max_tokens so the model has room to read every chunk carefully",
        "Retrieve fewer, more relevant chunks so the key fact is not buried",
      ],
      correctAnswer: 3,
      explanation: "Facts buried among irrelevant text are used less reliably; fewer, better chunks reduce both misreading and cost.",
    },
    {
      prompt: "A coding assistant sometimes calls library methods that do not exist. What catches these hallucinations most systematically?",
      options: [
        "Asking the model to double-check each method name in a follow-up message",
        "Raising the temperature so the model explores more real method names",
        "Running the generated code through type checkers and tests before use",
        "Adding 'only use real methods' in capitals to the system prompt",
      ],
      correctAnswer: 2,
      explanation: "Type checkers and tests detect invented functions immediately; design so wrong answers are detectable, not just less likely.",
    },
  ],
];

export default quiz;
