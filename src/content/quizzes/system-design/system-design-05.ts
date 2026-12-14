import type { CustomQuiz } from "../types";

/**
 * Token Budgets (system-design-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-05 deep dive (budget levels, reserve and settle, agent run caps, stop reasons,
 * budgets as a product feature), Anthropic Claude Docs (Token counting).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "In the 'reserve and settle' pattern, why reserve input tokens plus max_tokens against the budget before the model call?",
      options: [
        "Providers bill max_tokens in full, so reserving it matches the invoice exactly",
        "Output length is unknown upfront, and reserving stops parallel calls overspending",
        "Reserving tokens makes the provider allocate capacity, which lowers the latency",
        "It lets the model see how much budget is left so it can shorten its own answer",
      ],
      correctAnswer: 1,
      explanation:
        "Reserving the worst case atomically means a burst of concurrent requests cannot all pass the check at once; after the call you settle to real usage and release the rest.",
    },
    {
      prompt:
        "A user's daily budget is 200,000 tokens and they have used 185,000 today. The check is `used + n_in + MAX_OUTPUT > BUDGET`, with n_in = 14,000 and MAX_OUTPUT = 800. What happens?",
      options: [
        "Rejected, because 185,000 + 14,000 already exceeds 95% of the daily budget",
        "Rejected, because input plus output must fit in the 15,000 tokens left with a margin",
        "Allowed, but only after trimming the input down to the 15,000 tokens remaining",
        "Allowed, because 185,000 + 14,000 + 800 = 199,800, which is not above 200,000",
      ],
      correctAnswer: 3,
      explanation:
        "185,000 + 14,000 + 800 = 199,800 ≤ 200,000, so the condition is false and the call proceeds; actual usage is then recorded after the response.",
    },
    {
      prompt:
        "Why must per-user daily and per-tenant monthly budgets be enforced in a shared store such as Redis rather than in each server's memory?",
      options: [
        "A user's requests can land on any instance, so only a shared counter sees the true total",
        "In-memory counters reset whenever the model provider rotates its API keys overnight",
        "Redis can count tokens with the provider's tokenizer, which app servers cannot do locally",
        "Shared stores are required by providers before they report usage in response headers",
      ],
      correctAnswer: 0,
      explanation:
        "With per-instance counters, each server sees only part of a user's traffic, so the real limit is multiplied by the number of instances.",
    },
    {
      prompt:
        "A structured-extraction call sometimes returns invalid JSON that ends abruptly mid-object. What is the most likely cause and handling?",
      options: [
        "The temperature is too high; set it to zero so the JSON is always complete",
        "The input was too long; the provider dropped the last part of the prompt",
        "max_tokens was hit; check the stop reason and retry with a higher limit or smaller task",
        "The model refused part of the task; rephrase the prompt to avoid triggering a safety filter",
      ],
      correctAnswer: 2,
      explanation:
        "A too-small max_tokens cuts output mid-sentence or mid-JSON and the stop reason says so; for structured output treat a length stop as a failure, not a result.",
    },
    {
      prompt: "Why does the cost per step of an agent run usually grow as the run goes on?",
      options: [
        "Providers raise the per-token price for long-running sessions to discourage loops",
        "Each step resends the growing context of earlier steps, tool results and messages",
        "Later steps use a larger model by default, because the remaining tasks are harder",
        "The model's output tokens get longer each step as it repeats its earlier reasoning",
      ],
      correctAnswer: 1,
      explanation:
        "A stateless API needs the whole history on every call, so input tokens per step climb; that is why agent runs need total caps on steps, tokens and dollars.",
    },
  ],
  [
    {
      prompt: "A per-request input cap of 20,000 tokens mainly protects against which problem?",
      options: [
        "Rambling answers that keep generating long after the question is answered",
        "Agents that repeat the same tool call many times in an endless loop",
        "Huge pasted documents or oversized retrieval that inflate one request",
        "A free-tier user running a script that sends thousands of small requests",
      ],
      correctAnswer: 2,
      explanation:
        "Each budget level guards something different: max_tokens limits output, per-run caps stop loops, per-user daily caps stop scripts, and the input cap stops oversized requests.",
    },
    {
      prompt:
        "A chat request is 26,000 input tokens and your per-request cap is 20,000. What is usually the better first response?",
      options: [
        "Trim it to fit by dropping the oldest turns or lowest-ranked chunks, then send it",
        "Reject it with a generic 500 error so that clients learn to send smaller requests",
        "Send it anyway and charge the extra tokens to the user's next day's allowance",
        "Switch to a model with a larger context window so that no trimming is ever needed",
      ],
      correctAnswer: 0,
      explanation:
        "Trim before rejecting: removing low-value context usually keeps the answer good, and a clear rejection (e.g. 413 with a message) is the fallback when trimming is not enough.",
    },
    {
      prompt:
        "An enterprise customer on an annual contract reaches their monthly token quota mid-afternoon. How should the budget behave?",
      options: [
        "Hard-block all requests at once, because quotas must be enforced identically for all",
        "Silently switch them to the smallest model for the rest of the month without notice",
        "Delete their oldest conversations to free space in the token quota for new requests",
        "Treat it as a soft limit: keep serving, alert the account team, and start a conversation",
      ],
      correctAnswer: 3,
      explanation:
        "Decide which budgets are soft (warn, notify) and which are hard (block); a paying customer hitting a soft limit should trigger a conversation, not an outage mid-workday.",
    },
    {
      prompt:
        "An agent's first call sends 10,000 input tokens, and each later step adds 5,000 more (10k, 15k, 20k, …). How many input tokens do 10 steps consume in total?",
      options: ["55,000", "325,000", "100,000", "550,000"],
      correctAnswer: 1,
      explanation:
        "Steps send 10k, 15k, …, 55k; the sum is 10 × (10,000 + 55,000) / 2 = 325,000. Total input grows roughly quadratically with the number of steps.",
    },
    {
      prompt: "A user hits their daily limit. Which response gives the best experience?",
      options: [
        "A clear 429 or typed error saying the limit was reached and when it resets",
        "A generic 'something went wrong' message to avoid revealing internal limits",
        "A truncated answer cut at the remaining budget with no explanation added",
        "A silent queue that holds the request until the budget resets at midnight",
      ],
      correctAnswer: 0,
      explanation:
        "Budgets are a product feature: show remaining quota, say when it resets, and return a clear status instead of a confusing failure or a silently cut answer.",
    },
  ],
  [
    {
      prompt:
        "Each of four API servers keeps an in-memory counter enforcing a 200,000-token daily limit per user. Requests are load-balanced evenly. Roughly how much can a determined user spend per day?",
      options: [
        "200,000 tokens, since each server checks the same limit",
        "50,000 tokens, since the limit is divided across servers",
        "400,000 tokens, since only two servers see each user",
        "Up to about 800,000 tokens, 200,000 on each server",
      ],
      correctAnswer: 3,
      explanation:
        "Each server only sees its own share of the traffic and allows 200,000, so four servers allow about 4 × 200,000 = 800,000 tokens.",
    },
    {
      prompt:
        "Code reads `used = redis.get(key)`, checks `used + n_in + MAX_OUTPUT <= BUDGET`, calls the model, then does `redis.incrby(key, spent)`. A client fires 30 requests in parallel. What goes wrong?",
      options: [
        "incrby overwrites the counter, so only the last request's usage is ever stored",
        "Redis rejects concurrent reads of the same key, so most requests fail with errors",
        "All 30 read the same 'used' value before any increments, so all pass and overshoot",
        "The check counts MAX_OUTPUT twice, so every parallel request is wrongly rejected",
      ],
      correctAnswer: 2,
      explanation:
        "Check-then-call-then-increment is a race; reserving input plus max_tokens atomically (e.g. a Lua script) before the call closes the gap.",
    },
    {
      prompt:
        "At month end, finance discovers one experimental feature consumed 70% of the LLM spend. Which budget practice would have caught this early?",
      options: [
        "A lower max_tokens on every call, so each feature's answers stay short",
        "Per-feature spend tracking with alerts at, say, 50%, 80% and 100% of plan",
        "A per-user daily token cap, so no single user can spend too much in a day",
        "Counting tokens before each request with the provider's token-count endpoint",
      ],
      correctAnswer: 1,
      explanation:
        "Per-response and per-user limits do not show which feature is spending; per-feature budgets with staged alerts surface the problem while there is time to act.",
    },
    {
      prompt:
        "Users say they hit their daily limit far earlier than expected. The code reserves n_in + max_tokens per call but never releases anything afterwards. What is wrong?",
      options: [
        "Unused reserved output is never settled, so every short answer is charged as max_tokens",
        "Reservations should use only the input tokens, because output tokens are free on most APIs",
        "The counter should reset hourly instead of daily so that reservations expire more quickly",
        "max_tokens should be raised, so that fewer answers stop early and need to be retried",
      ],
      correctAnswer: 0,
      explanation:
        "Reserve the worst case before the call, then settle to the real usage from the response and release the unused part; otherwise short answers are billed as long ones.",
    },
    {
      prompt: "An agent run reaches its cap of 30 steps before finishing the task. What should happen?",
      options: [
        "Raise the cap automatically by another 30 steps so that the task can complete",
        "Throw an internal exception and log it, since the user does not need to know",
        "Restart the run from step one with a fresh context, which often avoids the loop",
        "Stop cleanly and return a summary of progress so far and what remains to be done",
      ],
      correctAnswer: 3,
      explanation:
        "Caps exist to stop runaway runs, so stop; but end cleanly with a useful summary rather than an exception the user never sees or a restart that spends the budget again.",
    },
  ],
];

export default quiz;
