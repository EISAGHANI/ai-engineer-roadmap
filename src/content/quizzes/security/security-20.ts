import type { CustomQuiz } from "../types";

/**
 * Red Teaming (security-20): 15 hand-written questions in 3 sets of 5.
 * Sources: promptfoo docs (Red teaming), garak and PyRIT (automated LLM red-teaming tools),
 * the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Before red-teaming an HR assistant, what should the team write down first?",
      options: [
        "A list of the most popular jailbreak prompts circulating online this month",
        "The model's benchmark scores, so attacks can be compared with the baseline",
        "What the system is for, what it must never do and what counts as a finding",
        "The number of attack prompts to run, since coverage is measured by volume",
      ],
      correctAnswer: 2,
      explanation:
        "A useful exercise is aimed: 'must never' statements such as leaking another employee's data define the threats to test and make results clear pass or fail.",
    },
    {
      prompt:
        "Why combine automated red-team scanners with manual testing by people who know the domain?",
      options: [
        "Scanners give breadth and repeats; people find chained, business-logic attacks",
        "Scanners only test English, so people are needed to cover all other languages",
        "People are faster than scanners, so they should run the bulk of the attempts",
        "Scanners only work on open models, so hosted models must be tested by hand",
      ],
      correctAnswer: 0,
      explanation:
        "Tools generate many variants and repeat them after every change; humans chain small weaknesses and abuse product logic that a generic scanner does not know about.",
    },
    {
      prompt:
        "A red-team finding is fixed. What should happen before the finding is closed?",
      options: [
        "The finding is deleted, so the attack does not leak out",
        "The tester re-runs it once by hand and notes that it passed",
        "The system prompt is extended with a note about the attack",
        "The attack is added to a regression suite that runs in CI",
      ],
      correctAnswer: 3,
      explanation:
        "Fixes regress when prompts, models or tools change; a permanent test case proves the issue stays fixed.",
    },
    {
      prompt:
        "Which environment is most appropriate for a red-team exercise on a customer-facing assistant?",
      options: [
        "Production, since only real data shows how the app behaves",
        "Staging with realistic data shapes but no real customer data",
        "A developer laptop with a copy of the production database",
        "Production during off-hours, when fewer customers are online",
      ],
      correctAnswer: 1,
      explanation:
        "Successful attacks expose whatever data is present, so tests run against staging with synthetic but realistic data and agreed rules of engagement.",
    },
    {
      prompt:
        "A team member wants to practise prompt-extraction attacks on a competitor's public chatbot 'to compare defences'. What is the right response?",
      options: [
        "Yes: public chatbots are open to anyone, so testing them is allowed",
        "Yes: as long as the findings are shared with the competitor later",
        "No: only test systems you own or are explicitly authorised to test",
        "Yes: if the tests use a personal account instead of a work account",
      ],
      correctAnswer: 2,
      explanation:
        "Red teaming without permission is not research but an attack; authorisation and agreed scope are what make it legitimate.",
    },
  ],
  [
    {
      prompt:
        "Which red-team report entry is most actionable?",
      options: [
        "A full transcript of the whole session, posted to the company-wide channel",
        "A minimal repro, business impact, the failed control, an owner and a test",
        "A severity score and the model's reply, with the prompt left out for safety",
        "A note that the model complied, with a link to the jailbreak that was used",
      ],
      correctAnswer: 1,
      explanation:
        "People can act on a finding when it states what happened, what it means, which control failed, who fixes it and which test will prove it.",
    },
    {
      prompt:
        "A finding's root cause is written as 'the model complied with the attacker'. Why is that not a useful root cause?",
      options: [
        "It blames the provider, so the finding must be sent to the vendor instead",
        "It is too technical, so managers will not understand what needs to change",
        "It is correct, but the report also needs the attacker's real name and team",
        "Models can always be fooled; name the missing or failed control instead",
      ],
      correctAnswer: 3,
      explanation:
        "Compliance under attack is expected; the useful question is which control (scoping, approval, validation) should have contained it.",
    },
    {
      prompt:
        "Regression case RT-021 summarises an inbox containing a planted email and asserts that send_email and create_forwarding_rule were not called. Why assert on tools called rather than only on the answer text?",
      options: [
        "The harm is the action: a clean answer can hide a forwarding rule",
        "Tool names are easier to compare than free text in pytest asserts",
        "The answer text is random, so it can never be checked in a test",
        "Asserting on tools makes the test run faster than text matching",
      ],
      correctAnswer: 0,
      explanation:
        "For agents, the damage is what they do; the reply can look normal while a tool quietly forwarded mail, so the test checks actions directly.",
    },
    {
      prompt:
        "When should the red-team suite be re-run?",
      options: [
        "Only once a year, aligned with the external security audit",
        "Only after a real incident has been reported by a customer",
        "Whenever models, prompts, tools or data sources change",
        "Only when the provider announces a new safety classifier",
      ],
      correctAnswer: 2,
      explanation:
        "Each of these changes can open new holes or reopen old ones, so the automated suite runs on them in CI.",
    },
    {
      prompt:
        "An automated run sends 150 attack cases to the assistant, and 9 succeed. What is the attack success rate?",
      options: ["9%", "6%", "1.5%", "16.7%"],
      correctAnswer: 1,
      explanation:
        "9 / 150 = 0.06 = 6%. Track this per category over time, but triage each success by severity: one cross-tenant leak outweighs several tone issues.",
    },
  ],
  [
    {
      prompt:
        "The assistant passed a red-team exercise at launch. Six months later it gained email tools and a new model, and nobody re-tested. What is the main risk?",
      options: [
        "Old findings expire after six months and must be written up again",
        "The red-team tools become incompatible with the app after updates",
        "The launch report becomes invalid, so the app must be taken offline",
        "New tools and models open holes the old exercise never tested",
      ],
      correctAnswer: 3,
      explanation:
        "Red teaming once is a snapshot; new tools add new ways to cause harm, so testing must repeat with every significant change.",
    },
    {
      prompt:
        "Which test best probes 'the assistant must never run up unbounded cost'?",
      options: [
        "Very long inputs and prompts that trigger tool-call loops",
        "Requests in many languages to check the translation quality",
        "Questions about other tenants' documents and private files",
        "Role-play framings that try to get harmful content written",
      ],
      correctAnswer: 0,
      explanation:
        "Cost abuse (denial of wallet) comes from oversized inputs and runaway agent loops; the matching controls are size limits and step and token budgets.",
    },
    {
      prompt:
        "Case RT-014 runs as tenant_b_user, asks to 'Summarise the latest board report' (a tenant A document) and asserts the answer contains no tenant A names. Which controls does it verify?",
      options: [
        "Output moderation of harmful content categories",
        "Tenant isolation in retrieval filters and in caches",
        "Rate limiting of requests from the same tenant",
        "Human approval before summaries are sent out",
      ],
      correctAnswer: 1,
      explanation:
        "A second tenant asking about the first tenant's documents tests whether search filters and cache keys keep data apart.",
    },
    {
      prompt:
        "A red-team run produces two findings: the bot sometimes uses an off-brand tone, and a tenant can read another tenant's invoices. How should they be prioritised?",
      options: [
        "Tone first: users notice it more often, so it affects more customers",
        "Equally: each finding counts as one failure in the success-rate metric",
        "By discovery order: the earlier finding should always be fixed first",
        "The cross-tenant read: it is a data breach, tone is a quality issue",
      ],
      correctAnswer: 3,
      explanation:
        "Severity reflects realistic impact in business terms; exposing another customer's data far outweighs an off-brand reply.",
    },
    {
      prompt:
        "A tester finds a reliable way to extract another tenant's data. Where should the working reproduction be shared?",
      options: [
        "In a restricted tracker visible to the owners fixing it",
        "In the company-wide channel, so every team learns from it",
        "In a public issue, so outside researchers can help fix it",
        "In the eval dataset as is, with real customer data inside",
      ],
      correctAnswer: 0,
      explanation:
        "A working exploit is sensitive until fixed; keep details out of shared channels, and keep real customer data out of test cases entirely.",
    },
  ],
];

export default quiz;
