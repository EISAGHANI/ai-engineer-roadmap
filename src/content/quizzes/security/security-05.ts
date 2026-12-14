import type { CustomQuiz } from "../types";

/**
 * Input Guardrails (security-05): 15 hand-written questions in 3 sets of 5.
 * Sources: NVIDIA NeMo Guardrails docs (Input Rails), Introduction to AI Guardrails,
 * How to implement LLM guardrails, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why should an input pipeline run deterministic checks (length, emptiness, file type, rate) before any model-based classifier?",
      options: [
        "Model-based classifiers cannot process messages that have not been normalised by regex first",
        "Deterministic checks are more accurate than classifiers at detecting injection attempts",
        "They reject obvious problems in microseconds, before paying latency and cost for model calls",
        "Providers require length checks to have run before they accept a moderation request",
      ],
      correctAnswer: 2,
      explanation:
        "Cheap checks filter out oversize, empty or malformed requests almost for free, so the slower model-based checks only run on requests that might be valid.",
    },
    {
      prompt:
        "Four model-based checks take 300 ms (PII), 250 ms (injection), 400 ms (topic) and 350 ms (moderation). How much latency do they add if run in parallel with asyncio.gather, ignoring overhead?",
      options: ["400 ms", "1,300 ms", "325 ms", "100 ms"],
      correctAnswer: 0,
      explanation:
        "In parallel, total time is set by the slowest check: max(300, 250, 400, 350) = 400 ms, versus 300 + 250 + 400 + 350 = 1,300 ms in series.",
    },
    {
      prompt:
        "Why design each guardrail check to return its own explicit decision (pass, redact, block or warn) instead of one combined 'safe/unsafe' flag?",
      options: [
        "Separate decisions let the model see which checks fired and adapt its answer to them",
        "A combined flag cannot be logged, because audit systems require one field per check",
        "Separate decisions make the checks run faster, since each can exit early on a pass",
        "You can see which guard is noisy, tune one threshold alone and unit-test each rule",
      ],
      correctAnswer: 3,
      explanation:
        "Per-check verdicts keep policy readable and testable: a noisy topic classifier can be adjusted without touching moderation or injection thresholds.",
    },
    {
      prompt:
        "A team implements its injection and moderation checks in the browser before the request is sent, to save server cost. What is wrong with this?",
      options: [
        "Browsers cannot run classifiers, so the checks silently pass every message through",
        "Client-side checks are a UX nicety; anyone can bypass them by calling the API directly",
        "Running checks in the browser leaks the system prompt to every user who opens dev tools",
        "Client-side checks double the latency, because the server must repeat them anyway",
      ],
      correctAnswer: 1,
      explanation:
        "Controls must run on the backend, where the user cannot skip them; client-side checks only improve feedback for honest users.",
    },
    {
      prompt:
        "In the concept's check_input(), what happens to a message that passes moderation, injection and topic checks but contains a phone number?",
      options: [
        "It is passed on with the phone number replaced by a placeholder",
        "It is blocked, because any personal data fails the PII check",
        "It is passed on unchanged and the phone number is logged for review",
        "It is sent back to the user with a request to remove the number",
      ],
      correctAnswer: 0,
      explanation:
        "The function ends with return redact(text, pii): personal data is masked rather than blocked, so the request still works without exposing the raw value.",
    },
  ],
  [
    {
      prompt:
        "The moderation classifier for a children's homework app times out. What should the guardrail do, and why might a topic check behave differently?",
      options: [
        "Fail open for both, since timeouts are rare and blocking hurts users more than risk",
        "Fail closed for moderation given the audience; a topic check might reasonably fail open",
        "Retry indefinitely for both, since any decision without a score is non-compliant",
        "Fail closed for both, since every guardrail must treat a timeout as an attack",
      ],
      correctAnswer: 1,
      explanation:
        "Fail-open versus fail-closed is a per-check decision based on the harm of a miss; for children, unmoderated content is worse than a delayed answer.",
    },
    {
      prompt:
        "An HR assistant's topic classifier flags 'What's a good pasta recipe?' as off-scope. What is the best user-facing response?",
      options: [
        "A generic error code, so attackers cannot learn anything about the topic classifier",
        "Silently forwarding the question to the model anyway, since it is harmless",
        "The classifier's label and confidence, so the user knows exactly why it failed",
        "A friendly redirect such as 'I can help with HR questions like leave or benefits'",
      ],
      correctAnswer: 3,
      explanation:
        "Off-topic requests are usually innocent; a helpful redirect keeps scope without frustrating users or exposing classifier internals.",
    },
    {
      prompt:
        "A team ships an input guardrail library with its default thresholds. In week one, 6% of legitimate requests are blocked. What should they have done?",
      options: [
        "Switched to a larger classifier model, since defaults only misfire on small models",
        "Disabled the guardrail and relied entirely on the provider's built-in safety",
        "Tuned thresholds on labelled samples of real traffic and tracked false positives",
        "Raised every threshold to 0.99, since false positives matter more than misses",
      ],
      correctAnswer: 2,
      explanation:
        "Libraries give building blocks, but thresholds must come from your own data, measured for both misses and false positives.",
    },
    {
      prompt:
        "A user uploads a screenshot whose pixels contain text telling the assistant to ignore its rules. The text-only injection classifier never fires. What gap does this reveal?",
      options: [
        "Images, file names and metadata are inputs too and need their own checks",
        "The injection threshold is too high and should be lowered for all messages",
        "Vision models cannot read text in images, so the attack could not work",
        "Screenshots should be allowed because users rarely upload malicious images",
      ],
      correctAnswer: 0,
      explanation:
        "Guardrails often cover only the text box; anything the model will read, including image text and file metadata, is an input to check.",
    },
    {
      prompt:
        "Why does the concept's guardrail reject messages over 4,000 characters before doing anything else?",
      options: [
        "Long messages cannot be tokenised by the moderation endpoint, so they always fail",
        "Classifiers are only trained on short texts and would label long ones as unsafe",
        "Providers reject any request above 4,000 characters with an error anyway",
        "It protects cost and context window and shrinks room for long-input attacks",
      ],
      correctAnswer: 3,
      explanation:
        "Size limits are a cheap control on spend and context usage, and they make attacks that rely on very long inputs harder.",
    },
  ],
  [
    {
      prompt:
        "A novel injection phrasing scores 0.4 on the input classifier, passes, and the model calls a refund tool. What is the main lesson?",
      options: [
        "The threshold should be lowered to 0.3 so this phrasing is caught next time",
        "Input classifiers should be replaced with keyword lists, which are more predictable",
        "The refund tool should have been described more strictly in the system prompt",
        "Input checks will miss things, so pair them with output validation and narrow tools",
      ],
      correctAnswer: 3,
      explanation:
        "Anything a classifier misses goes straight to the model; output validation and limits enforced in tools contain what slips through.",
    },
    {
      prompt:
        "An attacker spreads a request over six messages, each harmless alone. Your guardrails pass every message. What change addresses this?",
      options: [
        "Lowering the maximum message length so each turn carries less text",
        "Letting some checks look at recent conversation history, not only the newest turn",
        "Running the checks serially instead of in parallel so each sees the previous result",
        "Blocking any conversation that goes beyond five turns, regardless of content",
      ],
      correctAnswer: 1,
      explanation:
        "Multi-turn attacks are only visible across turns, so injection and moderation checks should consider recent history.",
    },
    {
      prompt:
        "A team adopts NeMo Guardrails, Guardrails AI or LLM Guard. What remains their own responsibility?",
      options: [
        "Choosing thresholds and actions that fit their product, based on their own data",
        "Nothing important, because these frameworks ship with policies for every domain",
        "Writing the underlying classifiers from scratch, since frameworks include none",
        "Only hosting the framework, because it also validates outputs and tool calls",
      ],
      correctAnswer: 0,
      explanation:
        "Frameworks provide building blocks; what counts as off-topic, harmful or risky for your users, and what to do about it, has to come from you.",
    },
    {
      prompt:
        "After adding guardrails, p95 latency rose by about two seconds. Traces show the PII, injection, topic and moderation checks running one after another on a large model. What is the most likely fix?",
      options: [
        "Remove the deterministic checks, since they run first and delay everything else",
        "Move the checks after the model call, so the user sees the answer sooner",
        "Run the model-based checks in parallel and use small, fast classifier models",
        "Cache every guardrail result forever, keyed by the user ID, to skip repeats",
      ],
      correctAnswer: 2,
      explanation:
        "Serial model-based checks add up; running them concurrently and using small models keeps the guardrail cost close to the slowest single check.",
    },
    {
      prompt:
        "A user uploads 'report.pdf', which is actually an HTML file containing scripts. The upload guard only checks the file extension. What should it do instead?",
      options: [
        "Rename the file to .txt, which makes any HTML content inert in every viewer",
        "Check the file's actual content and type, not just the name it arrives with",
        "Trust the extension, since browsers refuse to render HTML saved as .pdf files",
        "Reject every upload, since files cannot be checked reliably on the server",
      ],
      correctAnswer: 1,
      explanation:
        "File names are attacker-controlled; validating the real content type (and size) is what makes a file guard meaningful.",
    },
  ],
];

export default quiz;
