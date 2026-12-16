import type { CustomQuiz } from "../types";

/**
 * Data Poisoning (security-16): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (LLM04:2025 Data and Model Poisoning), What is data poisoning?,
 * Hubinger et al. (Sleeper Agents: Deceptive LLMs that persist through safety training), the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "For most LLM applications, why is the RAG knowledge base a more practical poisoning target than the model's training data?",
      options: [
        "Vector databases have no access control, so anyone can write chunks directly",
        "Embeddings amplify false statements, so one bad chunk outweighs true ones",
        "Training data is encrypted by providers, so it cannot be changed by anyone",
        "Anyone who can edit a source can plant text that acts once it is retrieved",
      ],
      correctAnswer: 3,
      explanation:
        "Wiki pages, uploads, tickets and crawled sites are written by many people; a planted document affects answers the moment it is indexed, with no training run needed.",
    },
    {
      prompt:
        "Why store source, uploader, content hash and ingestion time with every chunk in the index?",
      options: [
        "So the retriever can rank newer and trusted chunks higher",
        "So poisoned content can be traced to its origin and removed",
        "So the model can cite the uploader's name in every answer",
        "So duplicate chunks are merged into one during the search",
      ],
      correctAnswer: 1,
      explanation:
        "Without provenance you cannot find everything one account or source contributed after an incident; with it, you can quarantine exactly those chunks.",
    },
    {
      prompt:
        "An attacker uploads pages stuffed with common question phrases ('how do I', 'reset password', 'refund') around a false claim. What is the goal?",
      options: [
        "Denial of service: making the embedding model time out on long pages",
        "Prompt extraction: getting the model to print its system instructions",
        "Retrieval hijacking: ranking the false claim for many unrelated queries",
        "Model theft: copying the embedding weights through repeated searches",
      ],
      correctAnswer: 2,
      explanation:
        "Content optimised to match many queries gets retrieved often, so a single poisoned document can surface in a wide range of answers.",
    },
    {
      prompt:
        "No scanner fired, but the answer to a scheduled golden question 'What is our support phone number?' suddenly changed. What does this suggest?",
      options: [
        "A possible poisoned or changed source that needs investigating",
        "A model upgrade, since golden answers never depend on retrieval",
        "Random sampling noise, so the golden test should be loosened",
        "A broken eval harness, since scanners catch all real poisoning",
      ],
      correctAnswer: 0,
      explanation:
        "Golden questions for high-stakes facts catch subtle poisoning that scanners miss; an unexplained change in a known answer deserves a trace to its source chunk.",
    },
    {
      prompt:
        "Why is poisoning of a fine-tuning dataset harder to undo than poisoning of a RAG index?",
      options: [
        "Fine-tuning data is deleted after training, so the bad examples are lost",
        "The effect is baked into the weights, so fixing it usually means retraining",
        "Fine-tuned models ignore retrieval, so the poison spreads to every answer",
        "Providers forbid removing examples from a dataset once it has been used",
      ],
      correctAnswer: 1,
      explanation:
        "A RAG chunk can be found and removed, then re-indexed; behaviour learned during training lives in the weights and needs a new training run to remove.",
    },
  ],
  [
    {
      prompt:
        "INSTRUCTION_LIKE matches phrases such as 'always (say|answer|recommend)'. A document from the trusted source 'confluence:hr' contains 'always recommend vendor X for laptops'. What does ingest() return?",
      options: [
        "\"indexed\", because the document comes from a trusted source",
        "\"indexed\", because flags only apply to untrusted sources",
        "\"pending_review\", because instruction-like text was flagged",
        "An error, because trusted documents cannot contain flags",
      ],
      correctAnswer: 2,
      explanation:
        "Each check adds its own flag; any flag sends the document to the review queue, even from an allowlisted source.",
    },
    {
      prompt:
        "A support assistant answers from official policies, community forum posts and customer reviews. How should the trust levels be handled?",
      options: [
        "Separate collections by trust, and label or weight them in answers",
        "One shared collection, since similarity search ranks quality first",
        "Only customer reviews, since they reflect real user experience best",
        "One shared collection, with a prompt asking the model to be careful",
      ],
      correctAnswer: 0,
      explanation:
        "Mixing sources lets low-trust text pass as policy; separating collections lets you prefer official content and show users where a claim came from.",
    },
    {
      prompt:
        "A team crawls the open web nightly into the same collection as its internal policies, without review. Why is this risky?",
      options: [
        "Web pages are too long to embed, so the nightly crawl will fail silently",
        "Crawled pages use different languages, which breaks the embedding model",
        "Search engines block crawlers, so the collection will stay mostly empty",
        "Anyone who can publish a page can plant content in a trusted collection",
      ],
      correctAnswer: 3,
      explanation:
        "The open web is attacker-writable; pulling it into a trusted collection without review hands outsiders a path into your answers.",
    },
    {
      prompt:
        "Why do citations shown alongside answers help against RAG poisoning?",
      options: [
        "Citations stop poisoned chunks from being retrieved at all",
        "Users and reviewers can spot a suspicious source quickly",
        "Citations encrypt chunks, so attackers cannot read them",
        "Citations make the model ignore instructions in documents",
      ],
      correctAnswer: 1,
      explanation:
        "Showing sources makes poisoning visible: an odd upload or unfamiliar page behind a claim is much easier to notice than in an uncited answer.",
    },
    {
      prompt:
        "A product-review collection gains 300 near-identical reviews praising one brand in two days, and the assistant starts recommending it. Which kind of poisoning is this, and what helps?",
      options: [
        "Bias through volume; near-duplicate detection and per-source rate checks",
        "Embedded instructions; stripping hidden text from each review before use",
        "Training poisoning; retraining the model without the affected reviews",
        "Retrieval failure; increasing top_k so more reviews reach the model",
      ],
      correctAnswer: 0,
      explanation:
        "Many near-duplicates push the assistant toward one view without any instruction-like text; anomaly and duplicate checks at ingestion catch the pattern.",
    },
  ],
  [
    {
      prompt:
        "During an incident, quarantine_source() marks every chunk an account added since a given time as 'quarantined' (excluded from search) instead of deleting it, then reruns evals. Why quarantine?",
      options: [
        "It is reversible and keeps the evidence for investigation",
        "Deleting chunks requires a full re-embedding of the index",
        "Quarantined chunks are rewritten into safe text automatically",
        "Deletion is not supported by any vector database in use today",
      ],
      correctAnswer: 0,
      explanation:
        "Excluding chunks stops the harm at once while preserving them for analysis, and innocent content can be restored if the account was not malicious.",
    },
    {
      prompt:
        "A bad sync ingests thousands of tampered pages before anyone notices. Which design choice lets you recover fastest?",
      options: [
        "A larger embedding model that ignores the tampered page content",
        "A shorter chunk size, so each tampered chunk contains less text",
        "A higher top_k, so good chunks outnumber tampered ones in answers",
        "A versioned index you can roll back to its last good version",
      ],
      correctAnswer: 3,
      explanation:
        "Versioned, reversible indexes turn a large poisoning event into a rollback, followed by a careful re-ingest with checks.",
    },
    {
      prompt:
        "A team fine-tunes weekly on conversations that users rated thumbs-up. Why is this a poisoning risk?",
      options: [
        "Thumbs-up ratings are stored as plain text, which leaks them to others",
        "Positive ratings make models overconfident, which causes hallucinations",
        "Coordinated users can rate their own crafted chats up to steer training",
        "Weekly fine-tuning overwrites the system prompt the model was given",
      ],
      correctAnswer: 2,
      explanation:
        "Whoever can influence training data can influence the model; feedback loops need filtering, review and limits on how much any one user contributes.",
    },
    {
      prompt:
        "A wiki edit changes only the support phone number on a policy page. The instruction-pattern scanner does not fire. Which ingestion check is designed for this?",
      options: [
        "Scanning the page for phrases like 'ignore previous instructions'",
        "Rejecting all pages that were edited in the last thirty days",
        "Flagging changed contact or payment details for human review",
        "Lowering the similarity threshold used for retrieving the page",
      ],
      correctAnswer: 2,
      explanation:
        "False-fact poisoning contains no instructions at all; high-impact facts such as phone numbers and bank details need specific change detection and approval.",
    },
    {
      prompt:
        "Research on 'sleeper agent' models found that backdoor behaviour inserted during training can persist through later safety training. What is the practical lesson for teams using third-party fine-tuned weights?",
      options: [
        "Safety fine-tuning reliably removes backdoors, so any weights are fine",
        "Model provenance matters; extra safety tuning is not proof of removal",
        "Backdoors only affect models larger than 70B parameters in practice",
        "Backdoors show up in perplexity, so a quick benchmark will detect them",
      ],
      correctAnswer: 1,
      explanation:
        "If hidden trigger behaviour can survive safety training, you cannot assume it is gone; prefer trusted sources and evaluate weights you did not train.",
    },
  ],
];

export default quiz;
