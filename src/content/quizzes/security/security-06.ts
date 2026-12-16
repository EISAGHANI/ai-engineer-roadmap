import type { CustomQuiz } from "../types";

/**
 * Output Validation (security-06): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (LLM05:2025 Improper Output Handling), Pydantic docs (Validators),
 * GitHub Copilot Chat: From Prompt Injection to Data Exfiltration, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Why should backend code treat an LLM's output as untrusted input, even when the system prompt is entirely yours?",
      options: [
        "Provider APIs can alter responses in transit, so output must be re-signed before use",
        "Output is shaped by user text, documents and tool results, any of which may be hostile",
        "Models always add hidden control characters that break downstream parsers if unchecked",
        "Only fine-tuned models are trustworthy, and base models must always be validated",
      ],
      correctAnswer: 1,
      explanation:
        "The model turns everything in its context into output, so it can carry attacker-controlled data to places that would never accept user input directly.",
    },
    {
      prompt:
        "A provider's structured-output mode guarantees valid JSON. The model returns a well-formed order_id that belongs to a different customer. Which validation layer catches this?",
      options: [
        "Schema validation, because the JSON Schema defines the order_id field",
        "Content safety checks, because moderation scans every field it receives",
        "None, because valid JSON from structured output can be used directly",
        "Value checks against your data, such as looking up the order's owner",
      ],
      correctAnswer: 3,
      explanation:
        "Shape, values and safety are separate layers: a schema confirms the format, but only a lookup in your database confirms the ID is real and belongs to this user.",
    },
    {
      prompt:
        "In the concept's Pydantic model, the links field has a validator that raises if urlparse(url).hostname is not in ALLOWED_DOMAINS. What does this protect against?",
      options: [
        "Links to attacker domains that leak data or send users to phishing pages",
        "Broken links, since the validator checks that each URL returns HTTP 200",
        "Overly long answers, since each link counts toward the text's length limit",
        "Duplicate links, since the validator removes repeated URLs before display",
      ],
      correctAnswer: 0,
      explanation:
        "An injected instruction can make the model emit links carrying private data or pointing to phishing pages; a domain allowlist rejects them before rendering.",
    },
    {
      prompt:
        "safe_answer() catches ValidationError and returns Answer(text='Sorry, something went wrong.', action='none'). Why not fall back to showing the raw model text?",
      options: [
        "Raw text costs extra tokens to display, so the fallback is cheaper",
        "The raw text is unavailable once Pydantic has raised an exception",
        "Using unvalidated output when checks fail defeats the checks: fail closed",
        "Users prefer short error messages to long and confusing model answers",
      ],
      correctAnswer: 2,
      explanation:
        "If invalid output still flows through on failure, an attacker only needs to break the format to bypass validation; a safe default keeps the guarantee.",
    },
    {
      prompt:
        "An analytics assistant writes SQL from questions and runs it on the main database connection. What is the safer design?",
      options: [
        "Run the generated SQL as-is, but only after asking the model to double-check it",
        "Strip the words DROP and DELETE from the generated SQL before running it",
        "Run the generated SQL on the main connection, but log every query it executes",
        "Map the request to predefined parameterised queries on a read-only role",
      ],
      correctAnswer: 3,
      explanation:
        "Executing model-written SQL on a privileged connection turns injection into database compromise; fixed queries with parameters and minimal rights bound what can happen.",
    },
  ],
  [
    {
      prompt:
        "A data-analysis feature needs to run Python that the model writes. Which handling of this 'shell or code' sink is appropriate?",
      options: [
        "Only inside a sandbox with no secrets and no open network",
        "In the API process, after scanning the code for import os",
        "In the API process, but only for users who are logged in",
        "On a worker that shares the app's environment variables",
      ],
      correctAnswer: 0,
      explanation:
        "Generated code may be buggy or steered by injection; it must run where it cannot reach credentials, the network or the host.",
    },
    {
      prompt:
        "An agent drafts customer emails that are sent automatically. Which output checks fit this sink?",
      options: [
        "Only a JSON schema check, since the email body is plain text and cannot be harmful",
        "Escaping the body as HTML, which is enough to make any email content safe to send",
        "Checking recipients against allowed lists and scanning the content before sending",
        "Asking the model to rate its own email from 1 to 10 and sending if it scores 7+",
      ],
      correctAnswer: 2,
      explanation:
        "Each sink needs its own check: for messages, the main risks are wrong or attacker-chosen recipients and leaked or harmful content.",
    },
    {
      prompt:
        "A model returns invalid JSON 10% of the time, independently per attempt. You allow up to 3 attempts, then return a safe fallback. What fraction of requests end on the fallback?",
      options: ["1%", "0.1%", "10%", "0.3%"],
      correctAnswer: 1,
      explanation:
        "All three attempts must fail: 0.1 × 0.1 × 0.1 = 0.001 = 0.1%. Capped retries plus a safe default beat retrying forever.",
    },
    {
      prompt:
        "Product wants the chat UI to render the model's Markdown, including links and images. What is the safe way to allow it?",
      options: [
        "Render everything as-is, since Markdown cannot run scripts the way raw HTML can",
        "Render it inside an iframe so the main page's cookies are never exposed",
        "Ask the model in the system prompt to only use links and images it trusts",
        "Sanitise to allowed elements and only load links and images from allowed domains",
      ],
      correctAnswer: 3,
      explanation:
        "Markdown can produce HTML and auto-loading images that leak data via URLs; sanitising plus domain allowlists closes both paths.",
    },
    {
      prompt:
        "The Answer schema restricts action to the pattern ^(none|open_ticket|show_article)$. Under injection, the model returns action='delete_account'. What does this allowlist achieve?",
      options: [
        "It renames unknown actions to open_ticket, so the user still gets a response",
        "It asks the model to retry until it chooses an action from the list itself",
        "Validation fails, so only known, harmless actions can ever be triggered",
        "It logs the action and executes it, since the user is already authenticated",
      ],
      correctAnswer: 2,
      explanation:
        "Allowlisting values means the model chooses among a few safe operations; anything else fails validation and falls back to a safe default.",
    },
  ],
  [
    {
      prompt:
        "A cancel_order tool validates that order_id matches ^ORD-[0-9]{6}$ and then cancels it. Testers cancel other customers' orders. What is missing?",
      options: [
        "A stricter regex that also checks the order ID's checksum digit",
        "A system prompt line saying users may only cancel their own orders",
        "An ownership check that the order belongs to the logged-in user",
        "Rate limiting, so a tester can cancel only one order per minute",
      ],
      correctAnswer: 2,
      explanation:
        "Validating format but not ownership is a classic pitfall: a well-formed ID for someone else's record passes every shape check.",
    },
    {
      prompt:
        "Why log every validation failure together with the specific check that failed?",
      options: [
        "A sudden rise flags a prompt or model change that broke output, or someone probing",
        "Providers refund the tokens of failed responses if a validation log is attached",
        "Logged failures are fed back into the model so it learns the schema over time",
        "Validation logs replace audit logs, since they already record every user action",
      ],
      correctAnswer: 0,
      explanation:
        "Failure rates per check are a cheap signal: regressions after a change and attackers testing your validators both show up as spikes.",
    },
    {
      prompt:
        "A security report shows a crafted chat answer ran JavaScript in a support agent's browser. The UI sets element.innerHTML = modelReply. What is the root cause and fix?",
      options: [
        "The model was jailbroken; add an output moderation classifier before display",
        "The model's temperature is too high; set it to 0 so replies are predictable",
        "The support agent's browser is outdated; require the latest browser version",
        "Output reached an HTML sink unescaped; escape it or sanitise allowed markup",
      ],
      correctAnswer: 3,
      explanation:
        "This is improper output handling: model text must be escaped or sanitised for the HTML sink exactly as untrusted user input would be.",
    },
    {
      prompt:
        "A team switches on the provider's strict JSON output mode and removes its own validation code. Which risk remains?",
      options: [
        "Parse errors, since strict mode still produces malformed JSON often",
        "Valid JSON with wrong, unowned or unsafe values reaching your sinks",
        "Slower responses, since strict mode doubles the generation latency",
        "None, because strict mode also checks values against your database",
      ],
      correctAnswer: 1,
      explanation:
        "Structured output reduces parse failures but cannot know your business rules; value checks and content checks are still needed.",
    },
    {
      prompt:
        "An agent fetches any URL the model outputs. Under injection it requests an internal cloud metadata address and returns the response. What output control was missing?",
      options: [
        "A longer timeout, so the agent can tell internal and external servers apart",
        "An allowlist of domains checked before fetching any model-provided URL",
        "HTML escaping of the fetched page before it is passed back to the model",
        "A rule in the prompt telling the model never to output IP addresses",
      ],
      correctAnswer: 1,
      explanation:
        "A URL from the model is untrusted output; checking it against allowed hosts before calling it prevents requests to internal services.",
    },
  ],
];

export default quiz;
