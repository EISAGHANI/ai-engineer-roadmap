import type { CustomQuiz } from "../types";

/**
 * Least-privilege Tools (security-09): 15 hand-written questions in 3 sets of 5.
 * Sources: OWASP GenAI (LLM06:2025 Excessive Agency), Principle of Least Privilege,
 * Design Patterns for Securing LLM Agents against Prompt Injections, the concept card and deep dive.
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A tool only needs to read order statuses, but the database user behind it can write and delete every table. Which kind of excessive agency is this?",
      options: [
        "Excess functionality: the tool offers more operations than the feature uses",
        "Excess permissions: the credential allows far more than the tool's job",
        "Excess autonomy: the agent acts on high-impact calls with nobody noticing it",
        "Excess context: the tool returns more rows than the model can usefully read",
      ],
      correctAnswer: 1,
      explanation:
        "Functionality is what the tool can express, autonomy is acting unchecked; here the tool is narrow but its credential is not, which is an excess of permissions.",
    },
    {
      prompt:
        "Why does replacing a generic run_sql(query) tool with search_orders(customer_email, limit) reduce risk even if the model is fully manipulated?",
      options: [
        "Manipulated models cannot produce email addresses, so the narrow tool is never called",
        "Narrow tools are hidden from the model's context, so injected text cannot refer to them",
        "Providers validate narrow tools against the schema, which blocks hostile argument values",
        "The worst possible call is bounded by what the tool's code allows, not by the prompt",
      ],
      correctAnswer: 3,
      explanation:
        "A generic tool hands the model everything its credential can do; a narrow tool encodes the business rule, so a fooled model can only choose among a few safe operations.",
    },
    {
      prompt:
        "In read_project_file(relative_path, *, principal), the workspace root comes from principal.workspace_id, not from an argument. What does that achieve?",
      options: [
        "The model can pick a file name, but it cannot pick whose files are read",
        "The model can read any user's workspace, but only text files under 200 KB",
        "The tool runs faster, because the workspace path no longer has to be resolved",
        "The model never needs to know file names, since the principal lists every file",
      ],
      correctAnswer: 0,
      explanation:
        "Identity and scope are attached server-side from the verified session; the model only fills in a path inside a root it cannot change.",
    },
    {
      prompt:
        "The tool resolves root / relative_path and raises unless target.is_relative_to(root). The model passes '../../other_ws/notes.md'. What happens?",
      options: [
        "The file is read, because .md is one of the allowed suffixes",
        "ValueError: the path is rejected for being larger than the limit",
        "PermissionError: the resolved path falls outside the workspace",
        "The file is read, because relative paths are always inside root",
      ],
      correctAnswer: 2,
      explanation:
        "resolve() turns '../..' into a real path; that path is no longer under the user's workspace root, so the traversal is blocked before any read.",
    },
    {
      prompt:
        "Why give each tool or agent its own credential instead of letting all tools share one service key?",
      options: [
        "Separate keys raise the provider's rate limits, so agents can run more tools",
        "Shared keys cannot be stored in a secret manager, so separate ones are required",
        "Separate keys stop prompt injection, since each tool can verify the model itself",
        "Each can be revoked, scoped and audited separately, so a leak stays small",
      ],
      correctAnswer: 3,
      explanation:
        "Per-tool credentials shrink blast radius and make logs attributable: you can cut off one misbehaving tool without breaking the rest.",
    },
  ],
  [
    {
      prompt:
        "A weather feature was given a generic http_request(url) tool 'to keep things flexible'. What is the least-privilege fix?",
      options: [
        "A get_weather(city) tool that calls one fixed weather API itself",
        "Keep http_request but add 'only call weather sites' to the prompt",
        "Keep http_request but log every URL the model chooses to request",
        "Give http_request a read-only token so it cannot change any data",
      ],
      correctAnswer: 0,
      explanation:
        "A generic HTTP tool can reach internal services or send data anywhere; a purpose-built tool fixes the destination in code, which is both safer and easier for the model to use.",
    },
    {
      prompt:
        "An agent can issue refunds of any size and nobody is notified. Which control targets this excess of autonomy, rather than functionality or permissions?",
      options: [
        "A narrower tool name, so the model calls refund less often",
        "A read-only database role for the refund tool's connection",
        "A per-call cap enforced in code, with human approval above it",
        "A shorter tool description, so the model sees fewer options",
      ],
      correctAnswer: 2,
      explanation:
        "Autonomy is about acting on high-impact calls unchecked; caps in the tool plus approval for large amounts put a limit and a person in the path.",
    },
    {
      prompt:
        "The support agent's database role has SELECT only on support_orders_view, not on the orders table. What does the view add beyond 'read-only'?",
      options: [
        "It makes the queries faster, which limits timeouts",
        "It limits which columns and rows are readable at all",
        "It encrypts the rows that the support agent reads",
        "It lets the model write queries in plain English",
      ],
      correctAnswer: 1,
      explanation:
        "Read-only still allows reading everything, such as password hashes or other customers' data; a view exposes only the fields and rows the feature needs.",
    },
    {
      prompt:
        "What is the main trade-off of issuing short-lived, per-task tokens to an agent instead of one long-lived API key?",
      options: [
        "Less plumbing, but each task's calls become slower to run",
        "No plumbing, but the provider bills each token separately",
        "More plumbing, and a stolen token works until it is rotated",
        "More token plumbing, but a stolen token stops working soon",
      ],
      correctAnswer: 3,
      explanation:
        "Issuing scoped tokens per task or session takes infrastructure work, but it bounds how long a leaked credential is useful and what it can do.",
    },
    {
      prompt:
        "search_orders contains `limit = min(limit, 20)` before querying. Under injection, the model calls search_orders(email, limit=5000). How many rows can come back?",
      options: ["At most 5,000", "Exactly 5", "At most 20", "None, it errors"],
      correctAnswer: 2,
      explanation:
        "The cap is enforced in the tool code, so whatever the model asks for, min(5000, 20) = 20 rows is the most it can receive.",
    },
  ],
  [
    {
      prompt:
        "A tool exposes only archive_ticket(ticket_id), but it authenticates with a token that has full admin scope on the ticketing system. Why is this still a problem?",
      options: [
        "The model can see the token's scope and will call admin APIs directly",
        "Admin tokens make every call slower, which leads to agent timeouts",
        "A tool bug or a leaked token gives admin access the tool never needed",
        "The ticketing system rejects admin tokens used from automated tools",
      ],
      correctAnswer: 2,
      explanation:
        "The credential should not be able to do more than the tool exposes; otherwise any flaw in the tool or any token leak inherits the full admin power.",
    },
    {
      prompt:
        "A meeting-summary agent asks for full read and write access to mail and calendar 'because one big scope is simpler'. What should it request?",
      options: [
        "Full mail and calendar access, as long as the token is stored safely",
        "Read-only access to calendar events, the minimum the feature uses",
        "Write access to the calendar only, so summaries can be saved as events",
        "Full access, with a prompt rule that the agent must never send email",
      ],
      correctAnswer: 1,
      explanation:
        "OAuth scopes should match the feature: summarising meetings needs to read events, not send mail. Broader scope only widens what a manipulated agent could do.",
    },
    {
      prompt:
        "A coding agent has a run_shell(command) tool so it 'can do anything a developer can'. Which change best applies least privilege?",
      options: [
        "Specific tools such as run_tests and read_file, in an isolated workspace",
        "Keep run_shell but block the words rm, curl and sudo in the command text",
        "Keep run_shell but add a reminder that destructive commands are forbidden",
        "Keep run_shell but give the agent the developer's own SSH keys to use",
      ],
      correctAnswer: 0,
      explanation:
        "A shell grants everything the account can do; blocklists are easy to reword around. Narrow tools in an isolated environment bound what any call can achieve.",
    },
    {
      prompt:
        "Besides safety, why do narrow, typed tools often make agents more reliable than a few generic tools?",
      options: [
        "Narrow tools let the model skip reasoning, since each tool runs itself",
        "Fewer, clearer choices with typed arguments are easier to use correctly",
        "Generic tools are rate-limited by providers, so they fail more often",
        "Typed arguments are hidden from the model, which reduces its confusion",
      ],
      correctAnswer: 1,
      explanation:
        "A purpose-built tool with a clear name and typed arguments leaves the model less room to compose a wrong query, so safety and accuracy improve together.",
    },
    {
      prompt:
        "refund_order caps each call at 50 EUR. During one run, an injected agent calls it 40 times for the same customer. What is missing?",
      options: [
        "A lower per-call cap, such as 10 EUR per refund",
        "A longer docstring explaining the refund policy",
        "An idempotency key that differs on every call",
        "Limits on totals and rates per run or time window",
      ],
      correctAnswer: 3,
      explanation:
        "Per-call caps can be bypassed by repetition; least privilege includes limits on amounts and rates, enforced in code across calls.",
    },
  ],
];

export default quiz;
