import type { CustomQuiz } from "../types";

/**
 * OWASP Top 10 for LLMs (security-04): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (Top 10 for Large Language Model Applications), the concept card and deep dive.
 * Questions test the ideas behind the risks, not edition-specific numbering or names.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A manager asks whether the product is 'OWASP LLM Top 10 certified'. What is the most accurate way to explain what the list is?",
      options: [
        "A shared vocabulary and checklist of risks, not a standard you certify against",
        "An audit standard: passing all ten controls earns a certificate valid for one year",
        "A ranking of LLM vendors by how many of the ten risks their models are immune to",
        "A scoring tool that computes your app's overall risk level from a questionnaire",
      ],
      correctAnswer: 0,
      explanation:
        "The list names typical risks with examples and prevention ideas; how risky your app is depends on what it can do and which data it touches.",
    },
    {
      prompt:
        "An inbox plugin only needs to summarise unread mail, but it is granted full mailbox scope including send and delete, and acts without confirmation. Which risk idea does this illustrate?",
      options: [
        "Model poisoning, because the plugin was trained on other users' email",
        "Misinformation, because summaries can contain inaccurate claims",
        "Excessive agency: more function, permission and autonomy than needed",
        "Unbounded consumption, because summarising mail uses many tokens",
      ],
      correctAnswer: 2,
      explanation:
        "Excessive agency breaks down into too much functionality, too many permissions and too much autonomy; each should be cut back to what the feature needs.",
    },
    {
      prompt:
        "A web app inserts the model's Markdown answer into the page as raw HTML, and a crafted answer runs a script in users' browsers. Which risk idea is this?",
      options: [
        "Sensitive information disclosure, since the script reads the page's content",
        "Improper output handling: model output trusted by a downstream component",
        "Supply chain, because the Markdown renderer is a third-party dependency",
        "Prompt injection, because the fix belongs in the system prompt's wording",
      ],
      correctAnswer: 1,
      explanation:
        "The flaw is in what the app does with output: model text reached an HTML sink without escaping, just like unsanitised user input would.",
    },
    {
      prompt:
        "An attacker scripts thousands of very long requests that trigger multi-step tool loops, running up a large provider bill. Which controls address this risk idea?",
      options: [
        "PII redaction and output escaping applied to every response",
        "Pinned model versions and an allowlist of approved MCP servers",
        "Permission filters applied inside the vector search at query time",
        "Rate limits, input caps, token budgets and maximum agent steps",
      ],
      correctAnswer: 3,
      explanation:
        "Unbounded consumption (denial of wallet or service) is controlled by limiting how much work any request or user can trigger.",
    },
    {
      prompt:
        "An old design document says the app 'mitigates LLM06'. Why should you check before reusing that label in a new review?",
      options: [
        "OWASP labels expire after twelve months and must be re-registered by the team",
        "Entries are renamed, merged and reordered between editions of the list",
        "Item numbers depend on the model provider, so they differ for each vendor",
        "The numbering is randomised each year to stop teams from memorising it",
      ],
      correctAnswer: 1,
      explanation:
        "The list is revised as the field changes, so the same number can refer to a different risk in another edition; describe the risk, not just its code.",
    },
  ],
  [
    {
      prompt:
        "When does walking through the OWASP LLM list give the most value, and how?",
      options: [
        "After launch, by grouping incoming bug reports under the ten headings each quarter",
        "Only during red teaming, where each attacker is assigned exactly one of the ten risks",
        "At procurement, by asking model vendors which risks their models are resistant to",
        "At design time, on a diagram of where untrusted text enters and output has effects",
      ],
      correctAnswer: 3,
      explanation:
        "Mapping each risk onto your actual architecture before code exists turns vague worries into specific controls, owners and tests.",
    },
    {
      prompt:
        "In a multi-tenant RAG app, a user's question retrieves chunks from another tenant's documents. Which control maps to this vector-store risk?",
      options: [
        "A larger embedding model, so other tenants' chunks score lower in similarity",
        "Tenant and ACL filters applied inside the search, with namespaces per tenant",
        "A system prompt telling the model to ignore chunks from other organisations",
        "Rate limits per tenant, so no tenant can query the shared index too often",
      ],
      correctAnswer: 1,
      explanation:
        "Weaknesses in vectors and embeddings include missing access control in retrieval; only filters applied at search time keep restricted chunks out of the prompt.",
    },
    {
      prompt:
        "A legal assistant confidently cites a court ruling that does not exist. Which set of controls fits this risk idea?",
      options: [
        "Retrieval with citations, faithfulness evals and human review for high stakes",
        "Secret scanning in CI and rotation of all provider keys after the incident",
        "Sandboxed code execution with no network access and dropped capabilities",
        "Per-user OAuth tokens and on-behalf-of authorisation for every tool call",
      ],
      correctAnswer: 0,
      explanation:
        "Misinformation is reduced by grounding answers in sources, measuring faithfulness and keeping people in the loop where errors are costly.",
    },
    {
      prompt:
        "A popular open-source package your app uses to call models is compromised in a new release, and your build pulls the latest version automatically. Which risk idea and control match?",
      options: [
        "Data poisoning, controlled by reviewing every document before ingestion",
        "Excessive agency, controlled by narrowing the tools the model can call",
        "Supply chain risk, controlled by pinning and reviewing dependencies",
        "Output handling, controlled by escaping the model's replies as HTML",
      ],
      correctAnswer: 2,
      explanation:
        "Models, packages, datasets and plugins or MCP servers are all part of the supply chain; pinning versions and reviewing updates limits silent compromise.",
    },
    {
      prompt:
        "Two red-team findings: (1) the bot reveals its system prompt, which contains only tone guidelines; (2) the bot reveals its system prompt, which contains a payment API key. Which is more severe, and why?",
      options: [
        "Finding 1, because tone guidelines reveal the company's brand strategy",
        "Both equally, because any system prompt leak counts as the same risk",
        "Finding 2, because the real harm is the sensitive content in the prompt",
        "Neither, because system prompts are public by design in modern APIs",
      ],
      correctAnswer: 2,
      explanation:
        "Assume prompts will leak; the damage comes from putting secrets or sensitive logic in them. The fix for finding 2 is removing and rotating the key.",
    },
  ],
  [
    {
      prompt:
        "A review sheet marks seven of the ten risks 'N/A' with no further notes. What is the problem?",
      options: [
        "The list requires at least five risks to be marked as applicable to every app",
        "N/A is only allowed for risks that the model provider has formally certified",
        "Without a written reason, nobody can check that the risk truly does not apply",
        "Marking risks N/A automatically schedules them for the next red-team exercise",
      ],
      correctAnswer: 2,
      explanation:
        "Box-ticking hides assumptions; writing down why a risk does not apply lets reviewers challenge it and revisit it when the feature changes.",
    },
    {
      prompt:
        "A checklist lists 'input classifier' under prompt injection, but nobody owns it and nothing tests it. Six months later it was silently disabled. What practice would have prevented this?",
      options: [
        "Listing two classifiers for each risk instead of one, so a backup always exists",
        "Moving the checklist from YAML into the system prompt so the model enforces it",
        "Repeating the review only when the OWASP list publishes a new edition",
        "Giving every control an owner and a test, such as a red-team case in CI",
      ],
      correctAnswer: 3,
      explanation:
        "Controls without owners or running tests quietly erode; an automated test makes the disappearance visible.",
    },
    {
      prompt:
        "A team spends its whole security budget on prompt-injection filters. Its agent uses an admin service account and returns other customers' records. What does this illustrate?",
      options: [
        "The injection filters were tuned wrongly and caused the data exposure",
        "Covering one risk while agency and data exposure cause real incidents",
        "Admin accounts are acceptable as long as injection filters are strong",
        "The issue is misinformation, since the agent returned the wrong records",
      ],
      correctAnswer: 1,
      explanation:
        "Many real incidents come from excessive agency and data access bugs, not clever prompts; the list exists to keep all the risk families in view.",
    },
    {
      prompt:
        "Why might a team add 'Does this change add a tool, a data source or a new output sink?' to its pull request template?",
      options: [
        "Those changes alter where untrusted text enters or where output acts",
        "Those changes always require a new model version to be deployed",
        "Those changes are the only ones that affect token cost and latency",
        "Those changes need approval from OWASP before they can be merged",
      ],
      correctAnswer: 0,
      explanation:
        "New tools, sources and sinks change the threat picture, so they are the moments to repeat the risk review rather than only at launch.",
    },
    {
      prompt:
        "Someone edits an internal wiki page that the assistant retrieves from, replacing the company's bank details with their own. Customers start receiving the wrong details. Which risk idea is this, and where do controls live?",
      options: [
        "Excessive agency; controls live in the tool permission layer",
        "Unbounded consumption; controls live in rate limits and quotas",
        "System prompt leakage; controls live in the prompt's wording",
        "Data poisoning; controls live in ingestion review and provenance",
      ],
      correctAnswer: 3,
      explanation:
        "Planting false data where the model looks things up is poisoning; trusted sources, review of high-impact edits and provenance on chunks are the main controls.",
    },
  ],
];

export default quiz;
