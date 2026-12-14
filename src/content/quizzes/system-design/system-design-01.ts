import type { CustomQuiz } from "../types";

/**
 * Model Routing (system-design-01): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-01 deep dive (layered routers, cascades, worked cost example, per-route evals),
 * Anthropic Claude Docs (Choosing a model).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In a cascade router, the cheap model answers first. What normally decides whether that request is then re-sent to the large model?",
      options: [
        "The large model reviews every cheap answer in parallel and silently swaps in its own version",
        "The request is re-sent whenever the small model took longer than the large model's median latency",
        "The cheap answer fails a check such as schema validation, a confidence score or a policy filter",
        "A fixed random share of traffic is escalated so that both models stay warm and comparable",
      ],
      correctAnswer: 2,
      explanation:
        "A cascade tries the small model, validates the answer and escalates only on failure, so most traffic never touches the expensive model.",
    },
    {
      prompt:
        "1M requests/month; a large-model call costs $0.009 and a small-model call $0.0015. 25% of requests go straight to the large model, 75% try the small model, and 10% of those small attempts fail and are re-run on the large model. What is the monthly cost?",
      options: ["$4,050", "$3,375", "$3,938", "$9,000"],
      correctAnswer: 0,
      explanation:
        "250k × $0.009 = $2,250; 750k × $0.0015 = $1,125; 75k escalations × $0.009 = $675. Total $4,050, versus $9,000 with everything on the large model.",
    },
    {
      prompt:
        "Why do well-designed routers check static rules such as task type and input length before calling any classifier or LLM judge?",
      options: [
        "Rules are the only signal that correlates with difficulty, so learned classifiers just add noise",
        "Providers bill routing calls at output-token rates, so any model-based router doubles the bill",
        "Rules always pick the cheapest model, which guarantees the lowest cost at equal answer quality",
        "Rules are free and deterministic, and the code already knows when it is calling a simple extraction",
      ],
      correctAnswer: 3,
      explanation:
        "If your code is calling extract_invoice_fields it needs no model to tell it the task; cheap deterministic signals go first, costlier ones only for what rules cannot decide.",
    },
    {
      prompt:
        "A team asks a frontier model 'is this question easy or hard?' before every request, then routes on the verdict. What is the main problem with this design?",
      options: [
        "Frontier models refuse meta-questions about difficulty, so the router falls back to random choice",
        "It adds a full expensive model call of cost and latency to every request, eating the savings",
        "The verdict is cached per user, so later hard questions keep being routed to the small model",
        "A difficulty question leaks the user's prompt to a second provider and breaks data residency",
      ],
      correctAnswer: 1,
      explanation:
        "A router must cost much less than it saves; if you use an LLM judge at all, use the small model with a tiny prompt, and only for requests the rules could not classify.",
    },
    {
      prompt:
        'Given: `if task in {"classify","extract","rewrite"}: return SMALL` / `if len(q) > 2_000 or task == "analysis": return LARGE` / `verdict = llm(SMALL, "Easy or hard? One word: " + q)` / `return LARGE if "hard" in verdict.lower() else SMALL`. What happens for task="qa" with a 500-character question?',
      options: [
        "It goes straight to the large model, because 'qa' is not in the list of simple task types",
        "It goes straight to the small model, because the question is shorter than 2,000 characters",
        "The small model rates its difficulty, and that one-word verdict chooses which model answers",
        "The large model rates its difficulty first, and the small model answers only if it says easy",
      ],
      correctAnswer: 2,
      explanation:
        "Neither rule matches (not a simple task, not long, not analysis), so the code falls through to the cheap LLM judge on the small model and routes on its verdict.",
    },
  ],
  [
    {
      prompt:
        "In a cascade, the share of small-model attempts that fail validation and escalate rises from 10% to 40%. What is the most important consequence?",
      options: [
        "Nothing changes for users, because escalation happens in the background after the reply is sent",
        "Escalated requests pay for two calls and wait for two, so savings shrink and their latency grows",
        "Cost falls further, because the large model now handles more traffic at its bulk discount rate",
        "The small model learns from the escalations, so the failure rate will fall back on its own",
      ],
      correctAnswer: 1,
      explanation:
        "Every escalation is a wasted cheap call plus a full large call, done one after another; a rising escalation rate erodes savings and hurts latency, so track it as a key metric.",
    },
    {
      prompt:
        "Which kind of request is best routed by a rule straight to the large model, skipping the cheap first attempt?",
      options: [
        "Short rewrites of a sentence into a friendlier tone for customer replies",
        "Extracting a date and an amount from a single, well-formatted invoice",
        "Labelling support tickets as billing, bug, feature request or other",
        "Multi-document legal analysis that the small model nearly always fails",
      ],
      correctAnswer: 3,
      explanation:
        "When a task is known to be hard, a cheap attempt mostly just adds a failed call and extra latency before escalation, so rules should send it to the strong model directly.",
    },
    {
      prompt:
        "A request looks easy (a two-line answer) but the answer will be shown to thousands of customers as a statement about refund law. How should stakes affect routing?",
      options: [
        "High-stakes answers may deserve the strong model even when the task looks easy",
        "Stakes should be ignored, because routing must depend only on input difficulty",
        "Short answers should always go to the small model whatever the subject matter",
        "The small model should answer and a disclaimer should be appended to every reply",
      ],
      correctAnswer: 0,
      explanation:
        "Routing is a cost and risk decision: legal, medical, financial or widely visible answers can justify the strong model because an error costs far more than the tokens.",
    },
    {
      prompt:
        "You want to replace hand-written routing rules with a small learned classifier. Which data is the most useful to train it on?",
      options: [
        "The token counts of past requests, since longer prompts are by definition harder",
        "Logged requests labelled by whether the small model's answer passed quality review",
        "A public benchmark of math problems ranked by how many reasoning steps they need",
        "A list of the most frequent words in requests that users later marked as helpful",
      ],
      correctAnswer: 1,
      explanation:
        "The classifier must predict where your small model fails on your traffic, so labelled logs of small-model successes and failures are the right training signal.",
    },
    {
      prompt:
        "After adding a router, the overall eval score barely moves, yet complaints about hard questions rise. What is the most likely diagnosis?",
      options: [
        "The eval set is too large, so random noise hides the improvement from routing",
        "Users are biased against answers that arrive faster than they used to",
        "The aggregate score hides a quality drop on the cheap route for hard cases",
        "The large model is now overloaded by escalations and answers more slowly",
      ],
      correctAnswer: 2,
      explanation:
        "Routing changes which model answers, so evaluate per route: compare the routed answer with the large model's on the same cases to find requests misrouted to the small model.",
    },
  ],
  [
    {
      prompt:
        "Users complain that answers sometimes come as bullet lists and sometimes as paragraphs, depending on which model handled them. What is the right fix?",
      options: [
        "Share one output schema and system-prompt style across routes so both models format alike",
        "Route each user permanently to whichever model answered their first question that day",
        "Disable the small model, since mixed formatting proves it cannot handle production traffic",
        "Post-process every reply with a regex that strips all formatting down to plain text",
      ],
      correctAnswer: 0,
      explanation:
        "Users notice inconsistent tone and format between models; aligning prompts and output formats across routes keeps the product feeling like one system.",
    },
    {
      prompt:
        "Model names are hard-coded in twenty files across a codebase. Why does this hurt a routing strategy?",
      options: [
        "Hard-coded names are sent in plain text and expose which provider the product depends on",
        "Providers reject requests whose model string appears in more than one calling service",
        "Each file then needs its own API key, which multiplies the rate limits you must request",
        "Changing a route needs edits and a deploy everywhere, instead of one table or gateway",
      ],
      correctAnswer: 3,
      explanation:
        "Keeping routing in one table or gateway lets you shift traffic, test a new model or react to an incident with a config change instead of a code change in twenty places.",
    },
    {
      prompt:
        "A router logs, per request: task, model, escalated, input/output tokens, latency and passed_checks. Which field most directly shows that a cascade is eroding its own savings?",
      options: [
        "The latency, because slow requests are always the ones that went to the large model",
        "The escalated flag, whose rate shows how often cheap attempts are paid for twice",
        "The input token count, because long prompts are always routed to the large model",
        "The task name, because some tasks are never sent through the small-model attempt",
      ],
      correctAnswer: 1,
      explanation:
        "Escalated requests pay for a failed cheap call plus a large one; the escalation rate per task is the number that tells you whether the cascade still pays off.",
    },
    {
      prompt:
        "A team routes every request under 200 characters to the small model and everything else to the large one. Which failure is most likely?",
      options: [
        "Long but trivial requests overload the small model and trigger rate limits",
        "The large model receives too little traffic to keep its prefix cache warm",
        "Short but hard prompts, such as a tricky proof, land on the weak model",
        "Short prompts are tokenized differently, so the small model rejects them",
      ],
      correctAnswer: 2,
      explanation:
        "Input length is a weak proxy for difficulty; a one-line request can need deep reasoning, so length rules need backing by task type, validation or a learned signal.",
    },
    {
      prompt:
        "Why grade a weekly sample of small-model answers against the large model's answers, instead of validating the router once at launch?",
      options: [
        "Provider terms require periodic re-certification of any model used behind a router",
        "The small model's weights are retrained weekly on your traffic, so it gets better",
        "Weekly sampling is needed to rebuild the router's cache of known-easy questions",
        "Traffic mix and model versions change, so a route that was safe can quietly degrade",
      ],
      correctAnswer: 3,
      explanation:
        "New kinds of requests and model updates shift where the small model fails; continuous sampled grading with an alert on the win rate catches silent quality drops.",
    },
  ],
];

export default quiz;
