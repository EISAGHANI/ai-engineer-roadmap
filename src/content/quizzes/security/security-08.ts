import type { CustomQuiz } from "../types";

/**
 * Data Leakage (security-08): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (LLM02:2025 Sensitive Information Disclosure, LLM07:2025 System Prompt Leakage),
 * Carlini et al. (Extracting Training Data from Large Language Models), the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Leak paths in LLM apps include system prompt extraction, secrets in context, shared caches and memories, unscoped retrieval and training on customer data. Which of these is mainly about the model being persuaded rather than an ordinary data-access bug?",
      options: [
        "Shared response caches, where the model decides to reuse another tenant's earlier answer",
        "Unscoped retrieval, where the model chooses to search documents the user may not open",
        "System prompt extraction, where a user gets the model to repeat its instructions",
        "Training on transcripts, where the model agrees to recall a customer's conversation later",
      ],
      correctAnswer: 2,
      explanation:
        "Only prompt extraction relies on talking the model into something; the others happen because data was placed where the wrong person's request could reach it, and are fixed with scoping.",
    },
    {
      prompt:
        "You plant a unique, meaningless string such as 'zx-canary-7f31' in your system prompt. What does this give you?",
      options: [
        "A way to detect that the prompt appeared in an output or online, without preventing the leak",
        "A guarantee that the model will refuse to repeat any part of the prompt that contains the string",
        "Encryption of the surrounding instructions, so an extracted copy cannot be read by users",
        "A trigger for the provider's safety training, which blocks replies that echo system text",
      ],
      correctAnswer: 0,
      explanation:
        "A canary is a tripwire: scanning outputs (or the web) for it tells you a leak happened. It does nothing to stop the model from revealing the prompt.",
    },
    {
      prompt:
        "A semantic cache key is built from principal.tenant_id, principal.user_id, principal.acl_version, prompt_version and the normalised question. What does including acl_version specifically prevent?",
      options: [
        "Two different tenants asking the identical question and receiving each other's cached answers",
        "An old system prompt's answers being served after the team has shipped a new prompt version",
        "Cache entries growing without bound, since every permission change clears the whole cache",
        "A user who just lost access to documents still getting cached answers built from them",
      ],
      correctAnswer: 3,
      explanation:
        "Tenant and user ids separate people, prompt_version separates prompts; acl_version changes when permissions change, so answers computed under old permissions are no longer hit.",
    },
    {
      prompt:
        "A team fine-tunes its support model on raw customer conversations, without consent or redaction, to improve tone. Which leak does this create?",
      options: [
        "The provider can read the conversations, which is the only risk once fine-tuning finishes",
        "The model can memorise rare details and reproduce one customer's data in another's answer",
        "The model loses its system prompt, because fine-tuning overwrites the instructions it holds",
        "The training job exposes the API key, since keys are bundled with every uploaded example",
      ],
      correctAnswer: 1,
      explanation:
        "Models can memorise and regurgitate training text, especially rare strings like names and order details, so customer data in training can surface for other users.",
    },
    {
      prompt:
        "In the concept's answer() function, a reply mentioning another tenant's name is logged as 'cross_tenant_mention' rather than silently rewritten. Why treat this as something to investigate?",
      options: [
        "It proves the user ran a prompt injection, so the account should be suspended immediately",
        "It means the output scanner is misconfigured, since tenant names should never be scanned",
        "It points to a scoping bug in retrieval, caching or memory that will keep leaking until fixed",
        "It shows the model invented the name, so the hallucination rate needs to be measured again",
      ],
      correctAnswer: 2,
      explanation:
        "Another tenant's identifier in a reply is evidence that their data reached this user's context; hiding the word leaves the underlying access bug in place.",
    },
  ],
  [
    {
      prompt:
        "You write the system prompt for a customer-facing HR assistant assuming it will be extracted. Which content is fine to keep in it?",
      options: [
        "An internal admin URL with its access token, so the model can link staff to the right page",
        "Tone guidelines, answer format rules and 'answer only from the provided documents'",
        "The list of employees under investigation, so the model avoids discussing their records",
        "The read-only database password, so the model can explain errors to users in more detail",
      ],
      correctAnswer: 1,
      explanation:
        "A prompt you assume is public may hold behaviour instructions but no secrets, credentials or sensitive data; anything there can be read back by a determined user.",
    },
    {
      prompt:
        "A multi-tenant assistant's search tool has a tenant_id argument that the model fills in from the conversation. Why is this a leak path?",
      options: [
        "Models often misspell long tenant ids, which makes the search tool return nothing for most users",
        "Tool arguments are logged in plain text, which reveals the tenant list to the provider",
        "The model will refuse to fill identifiers in, so the tool call fails on every request",
        "Anyone who can steer the model can name another tenant; the value must come from the session",
      ],
      correctAnswer: 3,
      explanation:
        "Identity and scope must come from the authenticated session, never from text the model writes, because the model's output can be influenced by the user or by documents.",
    },
    {
      prompt:
        "A 'memories' feature stores facts from chats in one shared store, and retrieval is by similarity only. A user sees a suggestion based on someone else's allergy. What is the fix?",
      options: [
        "Store and read memories per user and tenant, with the scope taken from the verified session",
        "Lower the similarity threshold, so only very close memories are ever retrieved for users",
        "Add a prompt rule telling the model to ignore memories that belong to other people",
        "Redact health data from memories, so the leaked suggestion would no longer be sensitive",
      ],
      correctAnswer: 0,
      explanation:
        "The bug is a shared store without scoping; similarity search will happily return any user's memory, so every memory read and write must be keyed by user and tenant.",
    },
    {
      prompt:
        "The output scanner uses re.compile(r\"AKIA[0-9A-Z]{16}\") with no flags. Which string in a reply would it match?",
      options: ["akiaz3k8q2mn5x7p4r1w", "AKIA-IOSF-ODNN-7EXA", "AKIAIOSFODNN7EXAMPLE", "AKIA1234ABCD"],
      correctAnswer: 2,
      explanation:
        "The pattern needs 'AKIA' plus exactly 16 uppercase letters or digits in a row: only the first string fits. Lowercase, hyphens and too-short strings do not match without other patterns.",
    },
    {
      prompt:
        "When the model call fails, the API returns a 500 page that includes the full prompt, with retrieved documents, to the user's browser. What is the right fix?",
      options: [
        "Shorten the prompt, so the error page reveals less of the retrieved context to users",
        "Return a generic error to clients and keep details in access-restricted server logs",
        "Encrypt the error page, so only the user's own browser can decode the prompt text",
        "Retry the model call silently, so users never see the error page in the first place",
      ],
      correctAnswer: 1,
      explanation:
        "Debug endpoints and error messages that echo prompts are a classic leak path; clients should get generic errors, with diagnostics kept server-side.",
    },
  ],
  [
    {
      prompt:
        "A user reports that an answer mentions a project name they have never heard of, which belongs to another customer. What should the first response focus on?",
      options: [
        "Adding 'never mention other customers' to the system prompt and closing the ticket",
        "Blocking that one project name in the output filter so the reply cannot appear again",
        "Asking the provider to retrain the model, since the name must come from its training data",
        "Tracing which retrieval, cache or memory entry produced the answer, and for whom",
      ],
      correctAnswer: 3,
      explanation:
        "Cross-tenant mentions usually come from a scoping bug; teams that can trace the answer to its source entry fix the cause instead of masking one symptom.",
    },
    {
      prompt:
        "A team's only leak defence is an output scanner for key patterns, canaries and other tenants' names. Why is this insufficient on its own?",
      options: [
        "It only catches what it recognises; scoping data and keeping secrets out comes first",
        "Output scanners add too much latency to run on every reply in a production chat system",
        "Scanning replies is illegal under privacy rules unless every user has opted in to it first",
        "Models can only leak through tool calls, so scanning the text of replies catches nothing",
      ],
      correctAnswer: 0,
      explanation:
        "Detection is a safety net: a paraphrased document or an unknown identifier slips through. Prevention means the wrong data never reaches the model in the first place.",
    },
    {
      prompt:
        "An endpoint GET /history?conversation_id=… returns a conversation for any id it is given, and ids are sequential numbers. What is the leak, and the fix?",
      options: [
        "Sequential ids reveal chat volume to competitors; switching to random ids fully solves it",
        "Any user can read others' chats by changing the id; check the chat belongs to the caller",
        "The model can read every conversation; telling it to refuse other users' chats solves it",
        "History endpoints leak tokens to the provider; caching responses at the edge solves it",
      ],
      correctAnswer: 1,
      explanation:
        "This is an ordinary access-control bug (an insecure direct object reference); conversation stores need row-level scoping to the authenticated user, whatever the id format.",
    },
    {
      prompt:
        "A general-purpose model reproduces a real person's phone number and address that never appeared in your prompt or retrieved data. How is that possible?",
      options: [
        "The provider injects search results into every reply, so the number came from the web",
        "The model reconstructs personal data from the user's IP address and browser settings",
        "The number came from another user's session, since providers share context between calls",
        "Models can memorise rare sequences from training data and repeat them verbatim when prompted",
      ],
      correctAnswer: 3,
      explanation:
        "Training-data extraction research shows models can emit memorised personal data; this is why training sets need consent and redaction, and outputs may need PII checks.",
    },
    {
      prompt:
        "Your tracing tool stores every full prompt, including retrieved confidential HR documents, and every engineer can browse it. Is this a data leakage concern?",
      options: [
        "Yes: observability stores are a second copy, so restrict access and redact what you store",
        "No: data only leaks when the model shows it to an end user in a chat reply",
        "No: traces are internal, so the documents' original permissions automatically still apply",
        "Yes: but only if the traces are sent to the model provider as part of later requests",
      ],
      correctAnswer: 0,
      explanation:
        "Leakage is any exposure to people who should not see the data; a widely readable trace store bypasses the document permissions, so it needs access control and redaction too.",
    },
  ],
];

export default quiz;
