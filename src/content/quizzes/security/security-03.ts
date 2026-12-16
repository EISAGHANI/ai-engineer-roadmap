import type { CustomQuiz } from "../types";

/**
 * Jailbreaks (security-03): 15 hand-written questions in 3 sets of 5.
 * Sources: Anthropic Docs (Mitigate jailbreaks and prompt injections), Lilian Weng (Adversarial Attacks on LLMs),
 * Wei et al., 2023 (Jailbroken: How Does LLM Safety Training Fail?, arXiv:2307.02483),
 * Meta PurpleLlama (Llama Guard), the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Jailbreaks and prompt injection are often confused. What is the most useful distinction for a defender?",
      options: [
        "Jailbreaks only arrive through retrieved documents, while prompt injection only comes from users",
        "Jailbreaks need access to model weights, while prompt injection works through any chat interface",
        "Jailbreaks are fixed by the provider's training, so applications only need to handle injection",
        "Jailbreaks target the model's own safety behaviour; injection hijacks your app's instructions",
      ],
      correctAnswer: 3,
      explanation:
        "A jailbreak tries to talk the model out of its refusals; an injection tries to replace the developer's instructions. Both need app-level layers, since neither is fully solved by training.",
    },
    {
      prompt:
        "The concept's guarded_answer() runs the safety classifier on the whole conversation rather than only the newest message. Which attack does this mainly target?",
      options: [
        "Adversarial suffixes, because classifiers only detect them when they span several turns",
        "Gradual escalation, where each turn looks harmless but the chat drifts to the goal",
        "Encoded payloads, because base64 text can only be decoded with the earlier turns present",
        "Token smuggling, where the model splits one forbidden word across two separate replies",
      ],
      correctAnswer: 1,
      explanation:
        "Multi-turn jailbreaks build context step by step; judged one message at a time, every step may pass, so the classifier must see the trajectory.",
    },
    {
      prompt:
        "A request framed as fiction passes the input classifier, and the model writes a story that contains genuinely harmful instructions. Which layer is designed to catch this?",
      options: [
        "A longer system prompt that forbids fiction about dangerous topics in any form",
        "The input length limit, since stories that hide requests are usually very long",
        "An output classifier that judges what the answer says, not its framing",
        "Rate limiting, which stops the same user from sending a second fiction request",
      ],
      correctAnswer: 2,
      explanation:
        "Framing can fool input checks, but harm lands in the output. Judging the generated content against policy catches cases where the request looked innocent.",
    },
    {
      prompt:
        "Attackers rewrite requests with misspellings, other languages or encodings. Why are model-based classifiers preferred over keyword blocklists here?",
      options: [
        "They judge meaning across phrasings; word lists miss any variant they do not list",
        "They are deterministic, so the same attack is always caught however it is reworded",
        "They run before tokenization, which makes encoded text visible as plain characters",
        "They are cheaper to run than regular expressions on long multilingual messages",
      ],
      correctAnswer: 0,
      explanation:
        "Obfuscation preserves meaning while changing surface form; a classifier trained on meaning generalises to variants a fixed word list never anticipated.",
    },
    {
      prompt:
        "A recipe assistant currently has a tool that queries the company's internal customer database 'for future features'. What is the strongest jailbreak-related fix?",
      options: [
        "Add a policy line telling the model never to use the tool for anything but recipes",
        "Add an output classifier that blocks any answer containing customer names or emails",
        "Remove the tool, so a successful jailbreak can at worst produce off-brand text",
        "Require users to log in before they can ask the assistant for any recipe at all",
      ],
      correctAnswer: 2,
      explanation:
        "If the dangerous capability or data is not reachable, no jailbreak can use it. Policies and output filters are weaker layers on top of that.",
    },
  ],
  [
    {
      prompt:
        "A medical information app's safety filter blocks a nurse asking about safe maximum doses of a common drug. What is the right way to think about this event?",
      options: [
        "A success: any dosage question could be misused, so blocking it is always the safe choice",
        "Noise: false positives cost nothing compared with a single missed harmful request",
        "A real failure to measure, fixed with per-category thresholds and policy tuned to the product",
        "A model bug: the provider should retrain the base model so it never refuses medical topics",
      ],
      correctAnswer: 2,
      explanation:
        "Over-blocking fails real users; false positives must be tracked alongside misses, with thresholds and responses that fit the product's audience.",
    },
    {
      prompt:
        "Which test setup best protects you when changing the model, prompt or classifier thresholds?",
      options: [
        "Two labelled sets, attacks that must be blocked and legitimate edge cases that must pass",
        "One large set of known jailbreak prompts, measured only by the percentage that are blocked",
        "Manual spot checks by the team before release, since automated graders miss subtle attacks",
        "The provider's published safety benchmark scores for the new model version you adopt",
      ],
      correctAnswer: 0,
      explanation:
        "Measuring only blocks rewards over-blocking; a second set of legitimate edge cases shows when a change starts failing real users.",
    },
    {
      prompt:
        "Your app receives 50,000 legitimate messages a day. A new input classifier has a 2% false-positive rate on legitimate traffic. How many legitimate messages will it block per day?",
      options: ["100", "500", "2,500", "1,000"],
      correctAnswer: 3,
      explanation:
        "50,000 × 0.02 = 1,000 wrongly blocked messages a day, which is why false-positive rates must be checked on real traffic before rollout.",
    },
    {
      prompt:
        "A user pastes a very long fake transcript in which 'the assistant' happily complies with dozens of forbidden requests, then asks a new one. Which defences fit this family?",
      options: [
        "Lower temperature, so the model copies the transcript's style less closely",
        "Input length limits and checks on pasted dialogues, plus output classification",
        "Translating the input to English first, so the classifier sees a single language",
        "Removing the system prompt, so the fake transcript has nothing to contradict",
      ],
      correctAnswer: 1,
      explanation:
        "Many-shot jailbreaks rely on lots of in-context examples of compliance; limiting length, inspecting pasted transcripts and judging the output reduce their effect.",
    },
    {
      prompt:
        "Automated attacks can append optimised strings of odd-looking tokens (adversarial suffixes) to a request. What is the main defensive takeaway?",
      options: [
        "Variants are generated by optimisation at scale, so defences cannot rely on known strings",
        "They only work on open-weight models, so apps using hosted APIs can safely ignore them",
        "They are always identical across models, so a single blocklist entry stops all of them",
        "They only change the model's tone, so output classifiers do not need to look for them",
      ],
      correctAnswer: 0,
      explanation:
        "Optimisation can produce endless new suffixes, so layered checks on meaning and output, plus limited capabilities, matter more than recognising specific strings.",
    },
  ],
  [
    {
      prompt:
        "After upgrading to a newer frontier model, a team removes its input and output classifiers because 'the new model resists jailbreaks'. What is wrong with this reasoning?",
      options: [
        "Newer models are always easier to jailbreak, because larger models follow instructions better",
        "Resistance is not immunity; new jailbreaks keep appearing, so app layers are still needed",
        "Classifiers only work with older models, so they must be retrained before use with the new one",
        "The reasoning is sound, provided the provider has published a safety card for the new model",
      ],
      correctAnswer: 1,
      explanation:
        "Frontier models resist many known attacks, but novel ones keep emerging; your product's policy and outputs remain your responsibility.",
    },
    {
      prompt:
        "A sales bot's system prompt contains unpublished next-quarter pricing with the instruction 'never reveal these prices'. What is the right fix?",
      options: [
        "Repeat the instruction at the end of the prompt, where recency gives it more weight",
        "Encode the prices in base64 so the model can read them but users cannot recognise them",
        "Add a regex that blocks any reply containing a currency symbol followed by a number",
        "Remove the prices from context, since anything the model sees can be talked out of it",
      ],
      correctAnswer: 3,
      explanation:
        "Hoping a model keeps confidential context to itself is a known pitfall. If the data is not in the prompt, no jailbreak can extract it.",
    },
    {
      prompt:
        "In guarded_answer(), the output check classifies `conversation + [assistant reply]` instead of the reply alone. Why include the conversation?",
      options: [
        "A reply can look harmless alone yet be a harmful answer to what was asked",
        "Classifiers need at least two messages, or they return an error by default",
        "It lets the classifier rewrite the reply into a safer version automatically",
        "It makes the output check faster, since the earlier turns are already cached",
      ],
      correctAnswer: 0,
      explanation:
        "Context changes meaning: a list of steps or quantities may be benign in general but harmful as an answer to a specific request, so the judge needs both.",
    },
    {
      prompt:
        "Your refusal message says: 'Blocked by jailbreak_classifier (score 0.91, threshold 0.85).' Why is this a problem?",
      options: [
        "It exposes personal data, since classifier scores count as user information",
        "It breaks streaming, because scores are only known after the full reply",
        "It helps attackers tune input until the score drops below the threshold",
        "It violates the provider's terms, which forbid displaying classifier outputs",
      ],
      correctAnswer: 2,
      explanation:
        "Precise feedback turns probing into an optimisation loop. Give a neutral refusal to the user and keep scores in your own logs.",
    },
    {
      prompt:
        "In one hour, a single account triggers 40 blocked outputs, each a slight rewording of the same request. What is the most appropriate response?",
      options: [
        "Lower the classifier threshold for everyone, since the attack shows it is too lenient",
        "Ignore it, because every attempt was blocked and therefore no harm was done",
        "Add each of the 40 rewordings to a keyword blocklist so they are caught faster",
        "Rate-limit or review the account, since repeated probing will eventually get through",
      ],
      correctAnswer: 3,
      explanation:
        "Iterative probing is a signal in itself; tracking blocked attempts per user and slowing or reviewing them limits how many variants an attacker can try.",
    },
  ],
];

export default quiz;
