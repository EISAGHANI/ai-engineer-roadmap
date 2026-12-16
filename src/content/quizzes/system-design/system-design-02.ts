import type { CustomQuiz } from "../types";

/**
 * Model Fallbacks (system-design-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-02 deep dive (error classification, chain design, circuit breakers, TTFT timeouts),
 * LiteLLM docs (Routing and fallbacks).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Your fallback chain catches errors from the primary model. For which response should the request NOT be sent on to the backup model?",
      options: [
        "A 503 from the provider saying the service is temporarily unavailable",
        "An overloaded error saying the provider has no spare capacity right now",
        "A request that streamed no first token within the five-second limit",
        "A 400 invalid request because the prompt exceeds the context window",
      ],
      correctAnswer: 3,
      explanation:
        "Ask whether the same request would succeed elsewhere: an invalid or oversized request fails everywhere, so retrying it only wastes time and money; fix and log it instead.",
    },
    {
      prompt:
        "Why is 'the same model served through a second cloud' often the first entry after the primary in a fallback chain?",
      options: [
        "It survives a provider-side outage while keeping behaviour, prompts and formats identical",
        "It is always cheaper, because second clouds resell the model at a discount to win traffic",
        "It shares the primary's rate-limit pool, so switching never triggers additional 429 errors",
        "It guarantees independence from every failure, including bugs in the model weights themselves",
      ],
      correctAnswer: 0,
      explanation:
        "A good backup should not share what just broke; the same model elsewhere avoids the provider incident without the tone and schema changes a different model family brings.",
    },
    {
      prompt:
        "The primary provider has failed for most requests in the last minute. What does a circuit breaker add on top of a plain fallback chain?",
      options: [
        "It retries the primary up to five times quickly, so transient failures are absorbed silently",
        "It skips the failing target for a cool-down, so requests stop waiting for its timeout",
        "It cancels all in-flight streams on every provider until an engineer manually resets the chain",
        "It lowers max_tokens on every request, so the struggling provider has less work to finish",
      ],
      correctAnswer: 1,
      explanation:
        "Without a breaker every request still pays the primary's timeout before failing over; the breaker remembers recent failures and routes around the target for a while.",
    },
    {
      prompt:
        "Why should the failover timeout be based on time to first token rather than one long timeout on the whole response?",
      options: [
        "Providers bill a full response for any request that is cancelled after its first token arrives",
        "A first-token timeout lets the client cache the partial answer for a faster retry elsewhere",
        "Silence for a few seconds signals trouble, while a long answer can legitimately take a minute",
        "Total-response timeouts are not supported by streaming APIs, so they cannot be enforced",
      ],
      correctAnswer: 2,
      explanation:
        "A long total timeout makes users wait through a dead request before failover; a short TTFT cap detects stuck or queued requests early, with a separate total cap scaled to max_tokens.",
    },
    {
      prompt:
        "A fallback loop wraps each call in `try: ... except (TimeoutError, Overloaded, ServerError) as e: breaker.record_failure(provider)`. What happens if the first target raises an AuthenticationError (401)?",
      options: [
        "It escapes the loop at once, so no backup is tried and the error reaches the caller",
        "It is recorded as a breaker failure and the next provider in the chain is tried",
        "It is retried on the same provider with backoff until the key starts working again",
        "It is converted into AllProvidersFailed after every target has been attempted",
      ],
      correctAnswer: 0,
      explanation:
        "Only the listed exceptions are caught, so an auth error propagates immediately; that is the right behaviour, since a bad key is a problem to page someone about, not to fail over.",
    },
  ],
  [
    {
      prompt:
        "You add a different model family as the last fallback to survive a broad incident. What extra work does that choice create?",
      options: [
        "Nothing extra, because any chat model accepts the same prompts and returns the same schema",
        "Separate billing accounts, because one gateway cannot route to two model families at once",
        "Its own evals and prompt checks, since tone, formatting and JSON output can all differ",
        "A data migration, because the backup cannot read conversation history from the primary",
      ],
      correctAnswer: 2,
      explanation:
        "Different models need slightly different prompts; a backup that has never been evaluated on your prompts may break your output schema exactly when you need it.",
    },
    {
      prompt:
        "An answer is halfway streamed to the user when the provider connection stalls. What is usually the best behaviour?",
      options: [
        "Silently restart the whole answer on the backup model and replace the text already shown",
        "Let the stream finish if possible, or show a retry button, rather than switch mid-answer",
        "Ask the backup model to continue from the partial text so the user never notices the switch",
        "Immediately open the circuit breaker for every provider so no further streams can start",
      ],
      correctAnswer: 1,
      explanation:
        "Once tokens are visible, swapping models mid-answer is usually worse than finishing or offering a retry; fallbacks fit best before the first token arrives.",
    },
    {
      prompt:
        "Some enterprise customers require their data to stay in one region. How does that affect your fallback chain?",
      options: [
        "It does not, because fallbacks only run during outages when residency rules are suspended",
        "Those customers should skip fallbacks and see errors, since any backup breaks their contract",
        "All customers must use the same single-region chain so that behaviour stays consistent",
        "Their chain may only include backups in allowed regions, so chains may differ per customer",
      ],
      correctAnswer: 3,
      explanation:
        "A backup provider or region that is not permitted for a customer's data must be excluded from that customer's chain; data rules still apply during an incident.",
    },
    {
      prompt:
        "A search product shows an AI summary above results. Every model in the chain is down. What does graceful degradation look like here?",
      options: [
        "Show the retrieved results and snippets without the AI summary until models recover",
        "Show a full-page error so users understand the product is unavailable for now",
        "Queue every search and email the user the summary once the models are back online",
        "Serve the AI summary generated for the most similar past query by any other user",
      ],
      correctAnswer: 0,
      explanation:
        "Decide per feature what 'degraded but working' means; plain results still serve the user, whereas another user's cached summary could be wrong or leak data.",
    },
    {
      prompt:
        "The primary returns 429 because your own organisation has exceeded its per-minute quota. Which response fits best?",
      options: [
        "Treat it like an invalid request: do not retry and page the on-call engineer",
        "Honour retry-after, or shift the request to another model or account with headroom",
        "Retry immediately in a tight loop, since quotas reset as soon as one slot frees",
        "Shorten the user's prompt and resend it, since 429 means the prompt was too long",
      ],
      correctAnswer: 1,
      explanation:
        "A 429 means you exceeded your quota, not that the request is broken; wait as instructed or move the load to capacity you still have, with backoff and jitter.",
    },
  ],
  [
    {
      prompt:
        "During a real outage, traffic fails over to a backup model that nobody has used in months, and it returns malformed JSON. How should the team have prevented this?",
      options: [
        "By pinning the backup to a fixed temperature of zero so its output never varies",
        "Regularly send a little real traffic or the eval suite through every backup target",
        "By keeping the backup's circuit breaker open until an outage forces it to close",
        "By asking the primary model to translate the backup's output into the right schema",
      ],
      correctAnswer: 1,
      explanation:
        "A backup path that is never exercised fails when you need it; steady shadow traffic or per-release evals on every target surface breakage before an incident does.",
    },
    {
      prompt:
        "A client retries every failed call five times with no delay before falling back. Why is this harmful during a provider overload?",
      options: [
        "Retries without delay are rejected as duplicates, so only the first attempt is ever counted",
        "The provider bills each retry at a premium rate, even when it returns an overload error",
        "Five retries exceed the context window, because each one appends the previous error text",
        "It multiplies load on a provider that is already struggling and delays the switch to a backup",
      ],
      correctAnswer: 3,
      explanation:
        "Immediate retries amplify an overload for everyone and keep users waiting; limit retries, add backoff with jitter, then fall back.",
    },
    {
      prompt:
        "Quality dashboards look normal, but 15% of traffic has quietly been answered by the backup model for a week. What practice would have exposed this?",
      options: [
        "Disabling fallbacks on weekdays, so any problem shows up as visible errors instead",
        "Comparing average latency week over week, since backups are always measurably slower",
        "Logging and charting which provider and model actually answered every single request",
        "Raising the primary's timeout, so that fewer requests ever reach the backup at all",
      ],
      correctAnswer: 2,
      explanation:
        "If fallbacks are invisible in metrics, quality reports describe a model that is not answering; record the answering model per request and alert on the fallback share.",
    },
    {
      prompt:
        "During an outage the primary hangs without sending anything. The first-token timeout is 5 s, there is no circuit breaker, and the backup's time to first token is 1 s. About how long does each user wait for the first token?",
      options: ["6 s", "1 s", "5 s", "21 s"],
      correctAnswer: 0,
      explanation:
        "Every request first waits the full 5 s timeout on the hung primary, then 1 s for the backup: 5 + 1 = 6 s. A circuit breaker would skip the primary and cut this to about 1 s.",
    },
    {
      prompt:
        "After its cool-down period, why does a circuit breaker let only a few test requests through to the previously failing provider?",
      options: [
        "Providers require a warm-up of exactly a few requests before accepting full traffic again",
        "Test requests are free, so they let you check the provider without spending any budget",
        "It keeps the backup's prefix cache warm while the primary is still being investigated",
        "It checks recovery without sending all traffic back to a target that may still be broken",
      ],
      correctAnswer: 3,
      explanation:
        "The half-open state probes with a small amount of traffic; success closes the breaker and restores the primary, failure reopens it without hurting most users.",
    },
  ],
];

export default quiz;
