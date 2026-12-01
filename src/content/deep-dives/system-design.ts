import type { DeepDive } from "./types";

/** Compact deep dives for the system-design area (system-design-01 … system-design-20). */
const deepDives: Record<string, DeepDive> = {
  "system-design-01": {
    minutes: 5,
    intro:
      "Model routing means choosing which model answers each request instead of sending everything to one model. Most traffic in a real product is easy: classify this ticket, extract a date, rephrase a sentence. A small model handles that well at a fraction of the price and latency of a frontier model. The hard part is deciding, cheaply and reliably, which requests are actually hard. As an AI engineer you own that decision, because it sets both your bill and your quality on the long tail of difficult questions.",
    sections: [
      {
        id: "how-it-works",
        heading: "How a router decides",
        blocks: [
          {
            type: "p",
            text: "A router sits in front of your model calls and returns a model name for each request. It can use three kinds of signals, usually in layers from cheapest to most expensive: **static rules** (task type, endpoint, input length, user plan), a **learned classifier** (a small model trained on past requests labelled easy or hard), and **after-the-fact checks** (try the cheap model, validate the answer, escalate if it fails). The last pattern is called a cascade.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Request", sub: "task, length, user tier" },
                { label: "Rules", sub: "cheap, deterministic" },
                { label: "Small model", sub: "most traffic lands here", highlight: true },
                { label: "Validator", sub: "schema, confidence, policy" },
                { label: "Large model", sub: "only on failure or hard tasks" },
              ],
              edges: ["classify", "easy", "answer", "fails"],
              note: "Rules route known-hard tasks straight to the large model and skip the cascade.",
            },
            caption:
              "A layered router: deterministic rules first, then a cheap attempt, then escalation only when the answer fails a check.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: support assistant economics",
        blocks: [
          {
            type: "p",
            text: "Picture a support assistant handling 1 million requests a month, each about 1,500 input and 300 output tokens. Use hypothetical prices: the large model costs $3 per million input and $15 per million output tokens; the small one costs $0.50 and $2.50. Say 75% of requests are easy, and 10% of the cheap attempts fail validation and are re-run on the large model.",
          },
          {
            type: "table",
            caption: "Back-of-the-envelope monthly cost (hypothetical prices and traffic)",
            headers: ["Setup", "Calculation", "Monthly cost"],
            rows: [
              ["Everything on large", "1M × (1,500 × $3 + 300 × $15) / 1M", "$9,000"],
              ["Everything on small", "1M × (1,500 × $0.50 + 300 × $2.50) / 1M", "$1,500"],
              ["Routed: 25% large direct", "250k × $0.009", "$2,250"],
              ["Routed: 75% small attempt", "750k × $0.0015", "$1,125"],
              ["Routed: 10% of those escalate", "75k × $0.009", "$675"],
              ["Routed total", "sum of the three rows above", "$4,050"],
            ],
          },
          {
            type: "p",
            text: "Routing cuts the bill by more than half here, and the escalations add only a small slice. Notice that escalated requests pay twice and wait twice: if the escalation rate creeps from 10% to 40%, the savings shrink and latency for those users gets worse. That is why you track the escalation rate as a first-class metric.",
          },
        ],
      },
      {
        id: "choosing-signals",
        heading: "Choosing routing signals",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Task type** is the strongest and cheapest signal. If your code knows it is calling `extract_invoice_fields`, it does not need a model to tell it that.",
              "**Input size and shape**: very long documents, many attached files or code blocks often need a model with stronger long-context reasoning.",
              "**Stakes**: anything legal, medical, financial or customer-visible at scale may deserve the strong model even when it looks easy.",
              "**User tier**: paid plans can get the strong model by default; this is a product decision, not only a technical one.",
              "**Learned difficulty**: once you have logs with quality labels, a small classifier (even logistic regression on embeddings) can predict where the small model fails.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Don't let the router cost more than it saves",
            text: "Asking a large model 'is this hard?' before every request adds a full model call of latency and cost. If you use an LLM as a judge of difficulty, use the small model, keep the prompt tiny, and only call it for requests your rules could not classify.",
          },
        ],
      },
      {
        id: "measuring",
        heading: "Measuring quality per route",
        blocks: [
          {
            type: "p",
            text: "A router changes which model answers, so it can silently change quality. Build an eval set that is labelled by route: run each case through the route your router picks and also through the large model, and compare scores. Watch the cases the router sent to the small model that the large model got right and the small one got wrong; those are your routing errors and your training data for a better classifier.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Log every routing decision so you can evaluate it later",
            source: `import time, json

def log_route(request_id: str, task: str, model: str, escalated: bool,
              in_tok: int, out_tok: int, latency_ms: int, passed_checks: bool):
    print(json.dumps({
        "event": "llm_route",
        "request_id": request_id,
        "task": task,
        "model": model,
        "escalated": escalated,
        "input_tokens": in_tok,
        "output_tokens": out_tok,
        "latency_ms": latency_ms,
        "passed_checks": passed_checks,
        "ts": time.time(),
    }))

# Weekly: sample 200 small-model answers per task, grade them against the
# large model's answer, and alert if any task's win rate drops below target.`,
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you meet routing in real AI products",
        blocks: [
          {
            type: "p",
            text: "Chat products often route by feature: autocomplete and title generation on a small model, the main conversation on a strong one. Coding assistants use fast models for inline completions and stronger ones for multi-file edits. Agent frameworks route sub-steps: a planner on a strong model, simple tool-argument formatting on a small one. LLM gateways expose routing as configuration, so the decision lives in one place instead of being scattered through your codebase.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't let two models produce visibly different formats; share one output schema and system-prompt style across routes.",
              "Don't hard-code model names in twenty files; keep a single routing table you can change without a deploy.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Route by cheap signals first: task type, input size, stakes and user tier.",
      "A cascade tries the small model and escalates when validation fails; track the escalation rate.",
      "Escalated requests pay and wait twice, so a bad router can cost more than no router.",
      "Evaluate quality per route, not just overall.",
      "Keep routing in one table or gateway so you can change it without a deploy.",
    ],
  },

  "system-design-02": {
    minutes: 5,
    intro:
      "Model fallbacks are your plan for when the model you depend on stops answering: an outage, an overload error, a timeout or a regional problem. Instead of showing users an error, your code retries briefly and then sends the request to a backup: a different model, the same model through another cloud, or another provider entirely. Every hosted model has bad hours, and an AI feature that is down is worse than one that is slightly less clever. This deep dive covers what to retry, when to switch, and how to keep backups trustworthy.",
    sections: [
      {
        id: "failure-types",
        heading: "Which failures should trigger a fallback",
        blocks: [
          {
            type: "p",
            text: "Not every error deserves a fallback. The key question is: would the same request succeed somewhere else? Overloads, server errors and timeouts usually would. A malformed request or a prompt that is too long would fail everywhere, so retrying it just wastes time and money.",
          },
          {
            type: "table",
            caption: "A practical classification of errors",
            headers: ["Signal", "Meaning", "Action"],
            rows: [
              ["429 rate limited", "You exceeded your quota", "Wait per `retry-after`, or shift to another model or account"],
              ["500 / 502 / 503", "Provider or proxy trouble", "One quick retry, then fall back"],
              ["Provider overload error", "Capacity problem on their side", "Fall back sooner rather than later"],
              ["Timeout before first token", "Queueing or a stuck connection", "Cancel and fall back"],
              ["400 invalid request", "Your request is wrong", "Do not retry; fix and log"],
              ["401 / 403", "Key or permission problem", "Do not retry; page someone"],
            ],
          },
        ],
      },
      {
        id: "chain-design",
        heading: "Designing the fallback chain",
        blocks: [
          {
            type: "p",
            text: "A fallback chain is an ordered list of targets. Good chains diversify the failure: the first backup should not share the thing that just broke. The same model served through a second cloud protects you from a provider-side outage but keeps behaviour identical. A different model family protects you from a broader incident but changes tone and formatting, so it needs its own evals.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Your API", "Primary", "Cloud B (same)", "Smaller model"],
              highlight: 0,
              steps: [
                { from: 0, to: 1, label: "request, 5s TTFT cap" },
                { from: 1, to: 0, label: "503 overloaded", reply: true },
                { from: 0, to: 0, label: "breaker: count failure for primary" },
                { from: 0, to: 2, label: "same prompt, same schema" },
                { from: 2, to: 0, label: "timeout, no tokens", reply: true },
                { from: 0, to: 3, label: "last resort" },
                { from: 3, to: 0, label: "answer + log model used", reply: true },
              ],
            },
            caption:
              "A three-step chain. Each hop has its own short timeout, and the response records which model actually answered.",
          },
          {
            type: "callout",
            tone: "tip",
            title: "Circuit breakers save latency",
            text: "If the primary failed for most requests in the last minute, every new request still waits for its timeout before falling back. A circuit breaker remembers recent failures and skips the broken target for a cool-down period, then lets a few test requests through to see if it has recovered.",
          },
        ],
      },
      {
        id: "timeouts",
        heading: "Timeouts: the hidden half of fallbacks",
        blocks: [
          {
            type: "p",
            text: "The worst user experience is not an error, it is a spinner that runs for 60 seconds and then fails over. Use two timeouts: a short one for **time to first token** (if nothing has arrived after a few seconds, something is wrong) and a longer one for the **whole response**, scaled to `max_tokens`. Once tokens are streaming to the user, switching models mid-answer is usually worse than letting the stream finish or showing a retry button.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Timeout on the first token, not on the whole answer",
            source: `import asyncio

async def first_token_or_timeout(stream, ttft_timeout: float = 5.0):
    """Wait for the first chunk; raise TimeoutError if the model is silent too long."""
    iterator = stream.__aiter__()
    first = await asyncio.wait_for(iterator.__anext__(), timeout=ttft_timeout)
    return first, iterator  # caller forwards 'first', then keeps reading 'iterator'

async def answer(messages):
    for target in fallback_chain():
        if breaker.is_open(target.name):
            continue
        try:
            stream = await target.open_stream(messages)
            first, rest = await first_token_or_timeout(stream)
            breaker.record_success(target.name)
            return target.name, first, rest
        except (TimeoutError, ProviderOverloaded, ProviderServerError):
            breaker.record_failure(target.name)
    raise AllTargetsFailed()`,
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't retry everything five times with no delay; you multiply load on a provider that is already struggling.",
              "Don't fall back to a model that has never seen your prompts in an eval; it may break your JSON schema.",
              "Don't hide fallbacks from your metrics. If 15% of traffic silently runs on the backup, quality reports lie.",
              "Don't forget data rules: a backup provider in another region may not be allowed for some customers' data.",
            ],
          },
          {
            type: "p",
            text: "Treat the backup path like production code, because one day it is. Many teams send a small, steady share of real traffic through each fallback target, or run the eval suite against every target on each release, so they learn about breakage before an outage forces the switch.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How fallbacks look in real AI products",
        blocks: [
          {
            type: "p",
            text: "Most teams start with an LLM gateway (a library or proxy) that holds the fallback chain, timeouts and breaker state, so application code just asks for a completion. Products with strict uptime promises keep two providers under contract. Some degrade gracefully instead of switching models: a search product might show plain retrieved snippets without an AI summary if every model is down. Decide per feature what 'degraded but working' means.",
          },
        ],
      },
    ],
    takeaways: [
      "Fall back on overloads, server errors and timeouts; never on invalid requests or auth errors.",
      "Choose backups that don't share the failure: another cloud first, another model family later.",
      "Use a short time-to-first-token timeout and a circuit breaker to avoid long waits.",
      "Eval and exercise every fallback target regularly, and log which model answered.",
    ],
  },

  "system-design-03": {
    minutes: 5,
    intro:
      "Semantic caching stores past answers together with an embedding of the question, and reuses an answer when a new question is close enough in meaning. It catches paraphrases that an exact-match cache misses, such as 'how do I reset my password' and 'forgot my password, what now?'. A hit skips the LLM call entirely, which saves money and returns in milliseconds. The risk is real, though: two questions can look alike and need different answers. You need to know where it helps, how to pick a similarity threshold, and how to keep the cache from leaking or going stale.",
    sections: [
      {
        id: "mechanics",
        heading: "How a semantic cache works",
        blocks: [
          {
            type: "p",
            text: "On every request you embed the question, run a nearest-neighbour search over cached questions, and compare the best similarity score to a threshold. Above it, you return the stored answer. Below it, you call the model as usual and store the new question vector, answer and metadata. The cache is just a small vector index with payloads, often in the same vector store or Redis you already run.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Normalise + embed", sub: "lowercase, strip noise" },
                { label: "Vector search", sub: "filter: tenant, prompt version" },
                { label: "Score ≥ threshold?", highlight: true },
                { label: "Return cached answer", sub: "milliseconds, no LLM cost" },
              ],
              edges: ["query vector", "top-1 match", "yes"],
              note: "On a miss: call the LLM, then store question vector, answer and metadata with a TTL.",
            },
            caption:
              "The hit path of a semantic cache. The filter on tenant and prompt version is not optional.",
          },
        ],
      },
      {
        id: "threshold",
        heading: "Picking the threshold with labelled pairs",
        blocks: [
          {
            type: "p",
            text: "The threshold decides everything. Too low and you serve wrong answers; too high and you rarely hit. Don't guess it. Collect a few hundred pairs of real questions, label each pair 'same answer is fine' or 'needs a different answer', compute similarity for every pair, and pick the threshold that keeps false hits near zero.",
          },
          {
            type: "table",
            caption: "Example threshold sweep on labelled pairs (illustrative numbers)",
            headers: ["Threshold", "Hit rate on traffic", "Wrong-answer hits", "Verdict"],
            rows: [
              ["0.85", "38%", "4.1%", "Too risky"],
              ["0.90", "27%", "1.2%", "Still risky for support"],
              ["0.93", "19%", "0.3%", "Reasonable for FAQ traffic"],
              ["0.97", "6%", "0.0%", "Safe but barely useful"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Negations and entities fool embeddings",
            text: "'Cancel my order' and 'don't cancel my order', or 'refund policy in Germany' and 'refund policy in France', can score very high. Add cheap guards: refuse a hit when the questions contain different numbers, dates, product names or negation words.",
          },
        ],
      },
      {
        id: "scope",
        heading: "Scoping keys: tenant, prompt version, freshness",
        blocks: [
          {
            type: "p",
            text: "A cached answer is only valid in the context that produced it. Put every part of that context into the filter: tenant or user (for anything personal), prompt or system version, model, language, and the version of the documents that answered it. When you re-ingest documents or ship a new prompt, bump the version and old entries become invisible without a risky bulk delete.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Cheap guards before accepting a semantic hit",
            source: `import re

NEGATIONS = {"not", "don't", "dont", "never", "no", "without", "cancel"}

def entities(text: str) -> set[str]:
    # numbers, dates and capitalised words are a crude but useful proxy
    return set(re.findall(r"\\d[\\d./-]*|[A-Z][a-zA-Z]+", text))

def safe_hit(new_q: str, cached_q: str, score: float, threshold: float = 0.93) -> bool:
    if score < threshold:
        return False
    if entities(new_q) != entities(cached_q):
        return False
    neg_new = NEGATIONS & set(new_q.lower().split())
    neg_old = NEGATIONS & set(cached_q.lower().split())
    return neg_new == neg_old`,
          },
        ],
      },
      {
        id: "when-to-use",
        heading: "When it pays off and when it doesn't",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Public FAQ bots, documentation search, product Q&A: many users ask the same few things.",
              "Expensive, deterministic-ish calls such as long summaries of the same public page.",
              "Use an exact-match cache first; it is free of false hits and catches more than you expect.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Multi-turn chats where the answer depends on the conversation so far.",
              "Personal data: account balances, order status, anything that changes per user or per minute.",
              "Creative tasks where users expect a fresh answer every time.",
            ],
          },
          {
            type: "p",
            text: "Remember that every miss now costs an extra embedding call and a vector search. With a low hit rate the cache can add latency and cost on balance. Measure hit rate, false-hit rate (from user feedback or sampled review) and added latency on misses before declaring victory.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Semantic caching in real products",
        blocks: [
          {
            type: "p",
            text: "In practice semantic caches usually sit inside an LLM gateway or a Redis-based library, configured per route. Teams often cache not the final answer but an intermediate result, such as the retrieved chunks for a question, which is safer because the final answer is still generated fresh. Another common pattern is to pre-fill the cache with reviewed answers to the top questions, so the cache serves approved text instead of whatever the model said first.",
          },
        ],
      },
    ],
    takeaways: [
      "A semantic cache returns a stored answer when a new question's embedding is close enough.",
      "Tune the threshold on labelled question pairs; keep false hits near zero.",
      "Scope entries by tenant, prompt version and document version, and give them a TTL.",
      "Guard against negations and differing entities, which embeddings often miss.",
      "Use it for FAQ-like, non-personal traffic; start with an exact-match cache.",
    ],
  },

  "system-design-04": {
    minutes: 5,
    intro:
      "Prefix caching reuses the work a model already did on the beginning of a prompt. Before generating, a transformer processes every input token and stores intermediate keys and values (the KV cache). If the next request starts with exactly the same tokens, say a long system prompt, tool definitions or a contract, that work can be reused instead of recomputed. Providers expose this as prompt caching with discounted cached input tokens; self-hosted servers such as vLLM do it automatically. For an AI engineer it is often the cheapest big win available, but only if you structure prompts for it.",
    sections: [
      {
        id: "mechanics",
        heading: "What actually gets cached",
        blocks: [
          {
            type: "p",
            text: "Processing the input (prefill) produces, for every token and every layer, a key and a value vector. Generation then attends to all of them. These vectors for token 500 depend on tokens 1 to 499, so a cached block is only reusable if **everything before it is identical**. That is why it is called a prefix cache: one changed character early in the prompt invalidates everything after it.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Cache-friendly prompt",
                highlight: true,
                items: [
                  "1. System instructions (fixed)",
                  "2. Tool definitions (fixed)",
                  "3. Long document or handbook (fixed per document)",
                  "4. Conversation history (grows at the end)",
                  "5. New user message + today's date",
                ],
              },
              right: {
                title: "Cache-hostile prompt",
                items: [
                  "1. 'Current time: 14:02:11' at the very top",
                  "2. User name and plan injected into the system prompt",
                  "3. Tools listed in random dictionary order",
                  "4. Retrieved chunks before the fixed instructions",
                  "5. Every request has a unique first 50 tokens",
                ],
              },
              note: "Stable first, variable last. The same content in a different order can mean zero cache hits.",
            },
            caption:
              "The same information arranged two ways. Only the left version lets later requests reuse the expensive prefix.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: handbook assistant",
        blocks: [
          {
            type: "p",
            text: "An HR assistant sends a 50,000-token handbook with every question and gets 20,000 questions a day. Use hypothetical prices: normal input at $3 per million tokens, cache reads at a tenth of that ($0.30), and cache writes at a premium of $3.75. Assume the cache stays warm most of the day, so roughly 200 writes happen per day.",
          },
          {
            type: "table",
            caption: "Daily input cost for the handbook part only (hypothetical prices)",
            headers: ["Scenario", "Calculation", "Per day"],
            rows: [
              ["No caching", "20,000 × 50k tokens × $3/M", "$3,000"],
              ["Cache writes", "200 × 50k × $3.75/M", "$37.50"],
              ["Cache reads", "19,800 × 50k × $0.30/M", "$297"],
              ["With caching", "writes + reads", "≈ $335"],
            ],
          },
          {
            type: "p",
            text: "Latency improves too, because prefill for 50,000 tokens is a large part of time to first token. Real prices, discounts, minimum cacheable lengths and cache lifetimes differ by provider and model, so check the current documentation before you build a business case on them.",
          },
        ],
      },
      {
        id: "using-it",
        heading: "Using it in practice",
        blocks: [
          {
            type: "p",
            text: "With some APIs you mark the end of the cacheable prefix explicitly (Anthropic uses `cache_control` breakpoints); others cache automatically above a minimum length. Either way, verify it works by reading the usage fields of the response. Self-hosted, vLLM's automatic prefix caching hashes fixed-size blocks of tokens and reuses matching blocks across requests on the same server.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Track the cache-hit ratio from response usage",
            source: `def cache_stats(usage) -> dict:
    read = getattr(usage, "cache_read_input_tokens", 0) or 0
    written = getattr(usage, "cache_creation_input_tokens", 0) or 0
    fresh = usage.input_tokens  # tokens processed at the normal price
    total = read + written + fresh
    return {
        "cached_share": round(read / total, 3) if total else 0.0,
        "written": written,
        "fresh": fresh,
    }

# Emit this per request and chart it per feature. A sudden drop to ~0
# usually means someone added a timestamp or user id to the prompt start.`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Why caches silently stop hitting",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't serialise tools or JSON with unstable key order; byte-for-byte identity matters.",
              "Don't put per-request data (time, request id, user name) above the stable part.",
              "Don't assume low-traffic features benefit; caches expire after a period without use.",
              "Don't spread one prefix across many self-hosted replicas randomly; route similar requests to the same replica if you can.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Conversation history caches well",
            text: "In a chat, each turn's prompt is the previous prompt plus new messages. If you only append, the whole earlier conversation is a reusable prefix. Editing or summarising old turns breaks that, so compact history in larger, infrequent steps.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where prefix caching shows up",
        blocks: [
          {
            type: "p",
            text: "Coding agents resend the same large system prompt, tool list and growing file context on every step, so prefix caching is central to their cost. Document Q&A products cache the document once and answer many questions against it. RAG systems benefit less, because retrieved chunks differ per question, but the system prompt and tools before them still cache. Whenever you design a prompt, ask: what is identical across requests, and is it at the top?",
          },
        ],
      },
    ],
    takeaways: [
      "Prefix caching reuses the KV computation for an identical prompt start.",
      "One changed token early in the prompt invalidates everything after it.",
      "Order prompts as stable first, variable last, with deterministic serialisation.",
      "It cuts both input cost and time to first token; verify hits in usage fields.",
      "Cache writes can cost extra and entries expire, so it pays off only with reuse.",
    ],
  },

  "system-design-05": {
    minutes: 5,
    intro:
      "Token budgets are limits on how many tokens a request, a user, a tenant, a feature or an agent run may consume. Tokens are your unit of cost and a big driver of latency, and LLM usage is unusually easy to blow up: one pasted book, one agent stuck in a loop, or one script hammering your endpoint. Budgets turn an open-ended bill into a predictable one and protect other users from a single heavy consumer. You design them at several levels, enforce them in a shared store, and make the user experience around them clear.",
    sections: [
      {
        id: "levels",
        heading: "Budgets live at several levels",
        blocks: [
          {
            type: "table",
            caption: "Typical budget levels and what each protects against",
            headers: ["Level", "Example limit", "Protects against"],
            rows: [
              ["Per response", "`max_tokens` = 800", "Rambling or runaway outputs"],
              ["Per request input", "20k input tokens", "Huge pastes, oversized retrieval"],
              ["Per agent run", "30 steps, 400k tokens, $2", "Loops and endless tool calls"],
              ["Per user per day", "200k tokens", "Abuse, scripts, free-tier drain"],
              ["Per tenant per month", "Plan quota, e.g. 50M tokens", "Unprofitable customers"],
              ["Per feature", "Monthly spend alert", "One feature eating the whole budget"],
            ],
          },
          {
            type: "p",
            text: "The lower levels are enforced inside each call. The upper levels need a counter shared by all your servers, such as Redis or your database, because a user's requests can land on any instance.",
          },
        ],
      },
      {
        id: "reserve-settle",
        heading: "Reserve before, settle after",
        blocks: [
          {
            type: "p",
            text: "You don't know the output length until the model finishes, so a robust pattern is **reserve and settle**. Before the call, count input tokens and reserve input plus `max_tokens` against the budget atomically. After the call, read actual usage from the response and release the unused part. This prevents a burst of parallel requests from all passing the check at once and overshooting the limit.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["API", "Budget store", "Model"],
              steps: [
                { from: 0, to: 0, label: "count input: 3,200 tokens" },
                { from: 0, to: 1, label: "reserve 3,200 + 800 (atomic)" },
                { from: 1, to: 0, label: "ok, 46,000 left today", reply: true },
                { from: 0, to: 2, label: "create(max_tokens=800)" },
                { from: 2, to: 0, label: "answer: 3,200 in / 310 out", reply: true },
                { from: 0, to: 1, label: "settle: release 490 unused" },
              ],
            },
            caption:
              "Reserve the worst case before calling, then settle to the real usage. Concurrent requests can't overspend the budget.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Atomic reservation with a Redis Lua script",
            source: `RESERVE = """
local used = tonumber(redis.call('GET', KEYS[1]) or '0')
local want = tonumber(ARGV[1])
local limit = tonumber(ARGV[2])
if used + want > limit then return -1 end
redis.call('INCRBY', KEYS[1], want)
redis.call('EXPIRE', KEYS[1], 172800)
return limit - used - want
"""

async def reserve(user_id: str, day: str, tokens: int, limit: int) -> int:
    left = await redis.eval(RESERVE, 1, f"tok:{user_id}:{day}", tokens, limit)
    if left < 0:
        raise BudgetExceeded(f"daily limit of {limit:,} tokens reached")
    return left

async def settle(user_id: str, day: str, reserved: int, actual: int):
    await redis.decrby(f"tok:{user_id}:{day}", reserved - actual)`,
          },
        ],
      },
      {
        id: "agents",
        heading: "Agent runs need a total budget",
        blocks: [
          {
            type: "p",
            text: "Agents are where budgets matter most. Each step resends a growing context, so cost per step rises over the run, and a confused agent can repeat the same tool call many times. Give every run hard caps on steps, total tokens and dollars, check them before each model call, and when a cap is hit, stop cleanly with a summary of progress rather than an exception the user never sees.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Truncated outputs are a silent bug",
            text: "If `max_tokens` is too small, the response stops mid-sentence or mid-JSON and the stop reason tells you it hit the limit. Always check the stop reason; for structured output, treat a length stop as a failure to retry with a higher limit or a shorter task.",
          },
        ],
      },
      {
        id: "ux",
        heading: "Budgets are also a product feature",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Show remaining quota before users hit the wall, and say when it resets.",
              "Return a clear status (429 with a message, or a typed error) rather than a generic failure.",
              "Trim before rejecting: drop old turns or low-ranked chunks so a request fits.",
              "Alert yourself at 50%, 80% and 100% of monthly spend per feature and tenant.",
            ],
          },
          {
            type: "p",
            text: "Decide which budgets are soft (warn, log, notify sales) and which are hard (block). A paying enterprise customer who hits a soft limit should trigger a conversation, not an outage in the middle of their workday.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "How budgets appear in real products",
        blocks: [
          {
            type: "p",
            text: "Consumer AI apps show usage limits per plan and time window. Developer platforms let you cap spend per project and per API key. Internal tools often add a per-team monthly budget so one team's experiment doesn't consume another team's allowance. In each case the same mechanics apply: count before, record after, enforce in one shared place, and expose the numbers to whoever pays.",
          },
        ],
      },
    ],
    takeaways: [
      "Set budgets per response, per request, per agent run, per user, per tenant and per feature.",
      "Reserve input plus max_tokens atomically before the call, then settle to real usage.",
      "Agent runs need hard caps on steps, tokens and dollars.",
      "Check the stop reason; a length stop is a truncated answer.",
      "Make limits visible and understandable to users.",
    ],
  },

  "system-design-06": {
    minutes: 5,
    intro:
      "Streaming sends the model's output to the user piece by piece as it is generated, instead of waiting for the full answer. A 600-token answer might take many seconds to generate, but with streaming the user starts reading after the first token arrives. Total work is the same; perceived speed is completely different. Streaming is not a checkbox, though: it affects your backend, proxies, UI rendering, error handling, moderation and billing. This deep dive follows a token from the model to the screen and covers the decisions you make along the way.",
    sections: [
      {
        id: "pipeline",
        heading: "The path of a token",
        blocks: [
          {
            type: "p",
            text: "The provider streams events over HTTP, usually as Server-Sent Events (SSE): a long-lived response where the server writes small `data:` lines as they become available. Your backend reads those events, forwards text deltas to the browser (again over SSE or a streamed fetch response), and the UI appends them. Every hop must pass chunks through immediately; one layer that buffers turns your stream back into a single delayed blob.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Model provider", sub: "SSE events: deltas, usage, stop" },
                { label: "Your backend", sub: "auth, logging, forward chunks", highlight: true },
                { label: "Proxy / CDN", sub: "must not buffer" },
                { label: "Browser UI", sub: "append, render Markdown" },
              ],
              edges: ["text deltas", "SSE", "chunks"],
              note: "A cancel travels the other way: browser closes, backend aborts the upstream call.",
            },
            caption:
              "Each hop forwards small chunks as soon as they arrive. Cancellation must flow back to the provider so you stop paying.",
          },
        ],
      },
      {
        id: "wire-format",
        heading: "What the wire looks like",
        blocks: [
          {
            type: "p",
            text: "SSE is plain text, which makes it easy to debug with `curl -N`. Each event is one or more `field: value` lines followed by a blank line. Sending typed events, not just raw text, lets the UI handle status updates, citations and errors in the same stream.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "A typed SSE stream from your backend to the browser",
            source: `$ curl -N -X POST https://api.example.com/v1/chat -d '{"q":"What is our refund window?"}'

event: status
data: {"stage":"retrieving"}

event: delta
data: {"text":"Refunds are possible within "}

event: delta
data: {"text":"30 days of delivery"}

event: citation
data: {"doc_id":"policy-7","page":2}

event: done
data: {"input_tokens":1840,"output_tokens":96,"stop_reason":"end_turn"}`,
          },
          {
            type: "callout",
            tone: "tip",
            title: "Disable buffering explicitly",
            text: "Reverse proxies and some hosting platforms buffer responses by default, and compression middleware can hold bytes until a block fills. Set the response type to `text/event-stream`, disable proxy buffering for the route, and test through the real production path, not only on localhost.",
          },
        ],
      },
      {
        id: "rendering",
        heading: "Rendering partial output",
        blocks: [
          {
            type: "p",
            text: "Half an answer is often half-valid Markdown: an unclosed code fence, a table missing rows, a link without its closing bracket. Re-parsing the whole text on every chunk with a forgiving Markdown renderer works for most chats. For structured output (JSON for a form or a card), use an incremental parser that exposes completed fields as they finish, or stream a text answer and send structured data as a separate final event.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Throttle UI updates (for example once per animation frame) instead of re-rendering on every tiny delta.",
              "Show a status line during slow pre-steps such as retrieval or tool calls.",
              "Keep the stop button visible while generating, and make it actually stop generation.",
            ],
          },
        ],
      },
      {
        id: "cancellation-errors",
        heading: "Cancellation, errors and guardrails mid-stream",
        blocks: [
          {
            type: "p",
            text: "When the user closes the tab or presses stop, your server sees the client connection end. If you don't abort the upstream request, the model keeps generating and you keep paying for tokens nobody reads. Errors are trickier too: you have already sent a 200 status, so a failure halfway must be signalled inside the stream as an error event that the UI understands.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't log only on success; log the partial text and usage when a stream is aborted or fails.",
              "Don't assume output moderation can run before the user sees text. Either check input up front and run output checks on the accumulated text periodically, or buffer slightly for high-risk features.",
              "Don't retry a half-streamed answer automatically on another model; the user already saw the first half.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Streaming in real AI products",
        blocks: [
          {
            type: "p",
            text: "Chat interfaces stream by default because waiting for the full answer feels broken. Agentic products stream more than text: plans, tool calls and their results, so users can watch progress and interrupt early. Voice assistants stream text into a speech synthesiser sentence by sentence. Background features like nightly summaries don't stream at all, because nobody is watching; there, a simple non-streaming call is easier to retry and validate.",
          },
        ],
      },
    ],
    takeaways: [
      "Streaming improves perceived speed; total generation time stays the same.",
      "Every hop must forward chunks without buffering, including proxies and compression.",
      "Send typed events (status, delta, citation, error, done), not just raw text.",
      "Abort the upstream call when the client disconnects, so you stop paying.",
      "Errors and moderation must be handled inside the stream, after the 200 is sent.",
    ],
  },

  "system-design-07": {
    minutes: 5,
    intro:
      "Time to first token (TTFT) is the time from sending a request to receiving the first output token. With streaming, it is the wait users actually feel: until it passes, they stare at a spinner. In AI products TTFT is rarely just the model; retrieval, reranking, guardrail checks and tool calls often run first. Understanding what makes up TTFT lets you shorten the right piece instead of guessing, and choosing to measure it as a percentile keeps you honest about the slow requests that annoy users most.",
    sections: [
      {
        id: "anatomy",
        heading: "What TTFT is made of",
        blocks: [
          {
            type: "p",
            text: "From the user's point of view, TTFT is everything before text appears. Some parts are yours (pre-processing, retrieval, safety checks), some belong to the model server (queueing and prefill), and some are network. Prefill is the model processing every input token once before it can produce the first output token, so it grows with prompt length.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Network + auth", sub: "client to your API" },
                { label: "Your pre-steps", sub: "retrieval, rerank, guardrails", highlight: true },
                { label: "Queueing", sub: "waiting for capacity" },
                { label: "Prefill", sub: "process all input tokens", highlight: true },
                { label: "First token", sub: "streamed back to the user" },
              ],
              note: "In RAG and agent apps, pre-steps and prefill usually dominate. Measure each segment.",
            },
            caption:
              "TTFT as the user experiences it. Your own pre-steps count just as much as the model's prefill.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example: where did 3.4 seconds go?",
        blocks: [
          {
            type: "p",
            text: "Suppose a RAG assistant has a p95 TTFT of 3.4 seconds. Tracing a slow request with spans for each step might show a breakdown like this (illustrative numbers for one hypothetical system):",
          },
          {
            type: "table",
            caption: "Span breakdown of one slow request, and fixes for each part",
            headers: ["Segment", "Time", "Fix"],
            rows: [
              ["Query rewriting (LLM call)", "700 ms", "Use a small model, or skip it for short queries"],
              ["Vector search + rerank", "900 ms", "Run in parallel with the guardrail check; rerank fewer candidates"],
              ["Input guardrail check", "400 ms", "Run concurrently with retrieval"],
              ["Queueing at provider", "300 ms", "Regional endpoint, higher tier, or capacity"],
              ["Prefill of 24k-token prompt", "1,100 ms", "Fewer chunks, prompt caching of the fixed part"],
            ],
          },
          {
            type: "p",
            text: "Running retrieval and the guardrail in parallel saves the shorter of the two. Cutting retrieved context from 20 to 8 chunks shortens prefill. Caching the static system prompt removes more. None of these needs a different model; most of the time sat in steps around it.",
          },
        ],
      },
      {
        id: "measure",
        heading: "Measuring it properly",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Time each pre-step and the first token in one request",
            source: `import asyncio, time

async def handle(question: str):
    t0 = time.perf_counter()
    spans = {}

    async def timed(name, coro):
        s = time.perf_counter()
        result = await coro
        spans[name] = round((time.perf_counter() - s) * 1000)
        return result

    chunks, verdict = await asyncio.gather(          # independent steps run in parallel
        timed("retrieve", retrieve(question)),
        timed("guardrail", check_input(question)),
    )
    if not verdict.allowed:
        return refuse(verdict)

    async for i, delta in aenumerate(stream_answer(question, chunks)):
        if i == 0:
            spans["ttft_total"] = round((time.perf_counter() - t0) * 1000)
            metrics.histogram("ttft_ms", spans["ttft_total"], tags={"route": "rag"})
        yield delta
    log.info("timings", **spans)`,
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "Report p50 and p95 (or p99), never just the average; a few very slow requests hide in an average.",
              "Break TTFT down by route and by prompt-length bucket; long prompts have longer prefill by nature.",
              "Measure from the client too, since network and proxies add time your server never sees.",
            ],
          },
        ],
      },
      {
        id: "levers",
        heading: "Levers that reduce TTFT",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Shorten or cache the prompt: fewer retrieved chunks, compact tool definitions, a stable cached prefix.",
              "Parallelise independent pre-steps and drop ones that rarely change the outcome.",
              "Use a smaller or faster model for routes where quality allows it.",
              "Choose endpoints close to your servers and users.",
              "For self-hosting: enough replicas to avoid queueing, and chunked prefill so long prompts don't block others.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Reasoning models change the picture",
            text: "Models that think before answering may spend many seconds on hidden or summarised reasoning before the first visible answer token. If you use them, show progress (a status line, streamed thinking summaries if your provider supports it) and reserve them for tasks that need it.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "TTFT in real AI products",
        blocks: [
          {
            type: "p",
            text: "Chat products set an internal TTFT target and treat regressions like outages. Voice assistants are even stricter, because silence on a call feels broken after a very short pause, so they use small models, short prompts and aggressive caching. Agent products accept a longer TTFT for the final answer but stream intermediate status so the user knows work is happening. Whatever the product, TTFT is the latency number to put on your dashboard first.",
          },
        ],
      },
    ],
    takeaways: [
      "TTFT is the wait before the first visible token, the latency users feel most.",
      "It includes your own pre-steps, queueing and prefill, not just the model.",
      "Measure p50 and p95 per route, with a span per step.",
      "Parallelise pre-steps, shorten or cache prompts, and use faster models where possible.",
    ],
  },

  "system-design-08": {
    minutes: 5,
    intro:
      "Throughput is how much work your system finishes per second; latency is how long one request takes. For LLM serving they pull in opposite directions: putting more requests on a GPU at once raises total tokens per second and lowers cost per token, but each request shares compute and gets slower. Every inference deployment sits at some point on that curve, chosen on purpose or by accident. As an AI engineer you need to pick the point per workload, because a chat feature and a nightly enrichment job want very different things from the same hardware.",
    sections: [
      {
        id: "why-tradeoff",
        heading: "Why batching trades latency for throughput",
        blocks: [
          {
            type: "p",
            text: "Generating each token requires reading all the model's weights from GPU memory. For one request at a time, the GPU spends most of its time moving weights rather than computing; decoding is memory-bandwidth bound. Serving several requests in the same step reuses each weight read for all of them, so total throughput rises almost for free at first. As the batch grows, the step gets heavier, compute becomes the limit, and every request's time per output token increases.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Latency-optimised",
                items: [
                  "Few concurrent sequences per GPU",
                  "Fast time per output token for each user",
                  "Low queueing, headroom for bursts",
                  "Higher cost per token, GPUs partly idle",
                ],
              },
              right: {
                title: "Throughput-optimised",
                highlight: true,
                items: [
                  "Many concurrent sequences per GPU",
                  "Each request streams more slowly",
                  "Maximum tokens per second per GPU",
                  "Lowest cost per token, ideal for offline jobs",
                ],
              },
              note: "Same model, same GPU, different settings. Pick per workload, not once for the company.",
            },
            caption: "Two operating points on the same hardware.",
          },
        ],
      },
      {
        id: "numbers",
        heading: "Illustrative numbers for one GPU",
        blocks: [
          {
            type: "p",
            text: "The table shows the shape of the trade-off for a hypothetical model on one GPU. Real values depend heavily on model size, hardware, prompt lengths and serving engine, so benchmark your own setup; the pattern is what matters.",
          },
          {
            type: "table",
            caption: "Hypothetical benchmark: concurrency vs per-user speed vs total throughput",
            headers: ["Concurrent requests", "Tokens/s per user", "Total tokens/s", "p95 TTFT"],
            rows: [
              ["1", "80", "80", "0.2 s"],
              ["8", "65", "520", "0.4 s"],
              ["32", "40", "1,280", "1.1 s"],
              ["128", "15", "1,920", "4.5 s"],
            ],
          },
          {
            type: "p",
            text: "Going from 1 to 32 concurrent requests multiplies throughput by 16 while each user still reads comfortably faster than they could type. Going to 128 gains only another 50% of throughput but makes the chat feel sluggish. For an interactive product you would cap concurrency somewhere in the middle; for a batch job you would push to the right end.",
          },
        ],
      },
      {
        id: "metrics",
        heading: "Name the metrics precisely",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**TTFT**: time to first token, dominated by queueing and prefill.",
              "**TPOT / ITL**: time per output token (inter-token latency), how fast text streams.",
              "**End-to-end latency**: roughly TTFT + output tokens × TPOT.",
              "**Throughput**: output tokens per second (or requests per second) across all users.",
              "**Goodput**: throughput counting only requests that met your latency targets; the honest version.",
            ],
          },
          {
            type: "code",
            lang: "python",
            caption: "Estimate end-to-end latency from the two latency metrics",
            source: `def e2e_seconds(ttft_s: float, tpot_ms: float, output_tokens: int) -> float:
    return ttft_s + output_tokens * tpot_ms / 1000

# Example: chat answer of 400 tokens
print(e2e_seconds(0.4, 15, 400))   # light load:  0.4 + 6.0  = 6.4 s
print(e2e_seconds(1.1, 25, 400))   # heavier load: 1.1 + 10.0 = 11.1 s`,
          },
        ],
      },
      {
        id: "design-choices",
        heading: "Design choices that follow",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Separate interactive and bulk traffic: different deployments, or at least priorities.",
              "Set a latency SLO first (say p95 TTFT under 1 s), then find the highest concurrency that meets it.",
              "Load-test with realistic prompt and output lengths; short synthetic prompts flatter every system.",
              "Autoscale on queue length or KV-cache usage, not only on GPU utilisation.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Averages hide the pain",
            text: "Pushing for maximum average throughput can make tail latency explode, because requests start waiting in queues. Always look at p95 latency alongside throughput when you tune.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "The trade-off with hosted APIs",
        blocks: [
          {
            type: "p",
            text: "When you use a hosted API, the provider makes this trade-off for you, but you still see it. Batch APIs are cheaper precisely because the provider can schedule them at high-throughput operating points without latency promises. Some providers also sell priority or faster tiers at higher prices. Choosing between real-time, batch and priority options per feature is the API-consumer version of the same decision.",
          },
        ],
      },
    ],
    takeaways: [
      "Batching raises throughput and lowers cost per token but slows each request.",
      "Decoding is memory-bound, so moderate batching is nearly free; heavy batching is not.",
      "Track TTFT, time per output token, throughput and goodput separately.",
      "Pick an operating point per workload; keep interactive and bulk traffic apart.",
    ],
  },

  "system-design-09": {
    minutes: 6,
    intro:
      "vLLM is an open-source inference engine and server for running open-weight language models on your own GPUs. It bundles the serving tricks that make self-hosting practical, including continuous batching, PagedAttention memory management, prefix caching, quantization and multi-GPU parallelism, behind an OpenAI-compatible HTTP API. That last part means your existing client code can usually talk to it by changing the base URL. You reach for it when you need data control, a fine-tuned open model, or enough steady volume that owning the serving stack pays off. This deep dive covers what it does, how to size it, and what you take on when you run it.",
    sections: [
      {
        id: "what-it-does",
        heading: "What vLLM does for you",
        blocks: [
          {
            type: "p",
            text: "A naive serving loop processes one request at a time and wastes most of the GPU. vLLM's scheduler instead keeps many sequences running together, adding and removing them at every decoding step, and stores each sequence's KV cache in small blocks so memory isn't wasted. On top of that it handles tokenisation, chat templates, sampling parameters, streaming, structured output and metrics.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "OpenAI-style API", sub: "/v1/chat/completions, streaming" },
                { label: "Scheduler", sub: "continuous batching, priorities", highlight: true },
                { label: "KV block manager", sub: "PagedAttention, prefix cache" },
                { label: "Model workers", sub: "GPUs, tensor parallel" },
              ],
              edges: ["requests", "batch per step", "forward pass"],
            },
            caption:
              "Inside a vLLM server: an API layer on top of a scheduler that packs requests into GPU steps and a block manager for the KV cache.",
          },
        ],
      },
      {
        id: "quickstart",
        heading: "Serving a model and calling it",
        blocks: [
          {
            type: "p",
            text: "The basic workflow is one command to start the server and the regular OpenAI client to call it. The flags below are commonly used ones; names and defaults change between versions, so check the documentation for the version you install.",
          },
          {
            type: "code",
            lang: "bash",
            caption: "Start an OpenAI-compatible server for an open model on two GPUs",
            source: `vllm serve my-org/my-8b-instruct \\
  --tensor-parallel-size 2 \\
  --max-model-len 16384 \\
  --gpu-memory-utilization 0.90 \\
  --enable-prefix-caching \\
  --port 8000

curl http://localhost:8000/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{"model":"my-org/my-8b-instruct","messages":[{"role":"user","content":"Hello"}]}'`,
          },
          {
            type: "code",
            lang: "python",
            caption: "Existing OpenAI-style client code, pointed at your own server",
            source: `from openai import OpenAI

client = OpenAI(base_url="http://vllm.internal:8000/v1", api_key="not-used")
resp = client.chat.completions.create(
    model="my-org/my-8b-instruct",
    messages=[{"role": "user", "content": "Classify: 'My invoice is wrong'"}],
    max_tokens=20,
)
print(resp.choices[0].message.content)`,
          },
        ],
      },
      {
        id: "sizing",
        heading: "Sizing: weights plus KV cache",
        blocks: [
          {
            type: "p",
            text: "GPU memory holds the model weights and, in what remains, the KV cache for all running sequences. Weights are roughly parameters × bytes per parameter: an 8-billion-parameter model in 16-bit precision needs about 16 GB, or about half that with 8-bit quantization. Everything left over becomes KV cache, and the KV cache decides how many sequences you can run at once.",
          },
          {
            type: "table",
            caption: "Rough memory budget on a hypothetical 80 GB GPU (illustrative)",
            headers: ["Item", "Estimate", "Note"],
            rows: [
              ["Usable at 0.90 utilisation", "72 GB", "rest reserved for safety"],
              ["8B weights in 16-bit", "≈ 16 GB", "≈ 8 GB with 8-bit quantization"],
              ["Activations, overhead", "a few GB", "depends on settings"],
              ["Left for KV cache", "≈ 50 GB", "shared by all running sequences"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Set max context to what you need",
            text: "A model may support very long contexts, but if your traffic never exceeds 16k tokens, say so with the max model length setting. It keeps the server from planning for sequences you never send and leaves more room for concurrency.",
          },
        ],
      },
      {
        id: "operations",
        heading: "What you take on when you self-host",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Capacity planning and autoscaling**: GPUs take minutes to start and load weights, so scale on queue depth early.",
              "**Model quirks**: chat templates, tool-call formats and stop tokens differ between open models; run your evals.",
              "**Upgrades**: the engine moves fast; pin versions and re-benchmark before upgrading.",
              "**Observability**: export the server's metrics (queue length, KV usage, TTFT, tokens per second) to your dashboards.",
              "**Redundancy**: at least two replicas behind a load balancer, plus a fallback to a hosted API if you can.",
            ],
          },
          {
            type: "p",
            text: "Alternatives fill similar roles: SGLang, TensorRT-LLM and Hugging Face TGI for GPU servers, llama.cpp and Ollama for laptops and CPUs. They share most core ideas; choose by model support, hardware and your team's experience, and benchmark on your own traffic.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where vLLM fits in real AI products",
        blocks: [
          {
            type: "p",
            text: "Typical uses are a fine-tuned small model for a high-volume narrow task (classification, extraction, routing), on-premises deployments where data may not leave the customer's network, offline batch jobs over millions of documents, and embedding or reranking models next to a RAG system. Many teams run a hybrid: hosted frontier APIs for hard reasoning, a vLLM fleet for the cheap, steady bulk.",
          },
        ],
      },
    ],
    takeaways: [
      "vLLM serves open-weight models with continuous batching, PagedAttention and prefix caching.",
      "Its OpenAI-compatible API lets existing clients switch by changing the base URL.",
      "GPU memory = weights + KV cache; the KV cache sets your concurrency.",
      "Set max model length to real needs and benchmark on your own traffic.",
      "Self-hosting means owning scaling, upgrades, monitoring and on-call.",
    ],
  },

  "system-design-10": {
    minutes: 5,
    intro:
      "Continuous batching (also called in-flight batching) is the scheduling technique that lets an inference server keep its GPU busy even though every request produces a different number of tokens. Instead of forming a batch, running it until the longest request finishes and only then starting the next, the server re-decides who is in the batch at every decoding step. Finished requests leave immediately and waiting ones join. It is the single biggest reason modern LLM servers achieve high throughput, and it shapes how you tune and load-test them.",
    sections: [
      {
        id: "static-problem",
        heading: "The problem with static batching",
        blocks: [
          {
            type: "p",
            text: "In classic deep-learning serving, you collect N requests, run them together, return all results. For LLMs this breaks down because output lengths vary hugely: one request wants a 5-token label, another a 900-token essay. With a static batch, the short request's slot sits empty for hundreds of steps while the long one finishes, and new arrivals wait outside until the whole batch is done.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Static batching",
                items: [
                  "Batch is fixed when it starts",
                  "Short requests idle until the longest finishes",
                  "New requests wait for the next batch",
                  "Slots empty for most of the run",
                ],
              },
              right: {
                title: "Continuous batching",
                highlight: true,
                items: [
                  "Batch is re-formed at every decoding step",
                  "Finished sequences leave immediately",
                  "Waiting requests join as soon as there is room",
                  "GPU stays full while there is demand",
                ],
              },
            },
            caption:
              "The scheduling unit changes from 'one batch' to 'one decoding step'. That alone can multiply throughput on mixed traffic.",
          },
        ],
      },
      {
        id: "walkthrough",
        heading: "A step-by-step walkthrough",
        blocks: [
          {
            type: "p",
            text: "Imagine four slots and requests A (needs 3 tokens), B (8), C (2) and D (5) arriving together, then E and F shortly after. The table tracks which requests occupy slots at each decoding step.",
          },
          {
            type: "table",
            caption: "Slot occupancy per step with continuous batching (toy example)",
            headers: ["Step", "Running", "Event"],
            rows: [
              ["1", "A B C D", "all four start (after their prefill)"],
              ["2", "A B C D", "C finishes after this step"],
              ["3", "A B D E", "E joins C's free slot; A finishes"],
              ["4", "B D E F", "F joins A's free slot"],
              ["5", "B D E F", "D finishes"],
              ["6", "B E F -", "slot free until a new request arrives"],
            ],
          },
          {
            type: "p",
            text: "With static batching, E and F would have waited until B finished after step 8 and a new batch started. Here they start at steps 3 and 4. Their latency drops, and the GPU does useful work in nearly every slot.",
          },
        ],
      },
      {
        id: "prefill-decode",
        heading: "Mixing prefill and decode",
        blocks: [
          {
            type: "p",
            text: "When a new request joins, its whole prompt must be processed (prefill) before it can decode. A 30,000-token prefill is heavy and, if done in one go, stalls the decoding of every other request for that step, which users see as a pause in their stream. **Chunked prefill** splits long prompts into pieces processed alongside regular decode steps, keeping streams smooth. Engines expose a per-step token budget that controls how much prefill work can be mixed in.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Max concurrent sequences**: too low leaves the GPU idle; too high runs out of KV-cache memory.",
              "**Max tokens per step**: limits how much work one scheduling step can do, trading prefill speed for decode smoothness.",
              "**Preemption**: when KV memory runs out, the engine pauses some sequences and recomputes or swaps them later. Occasional preemption is fine; constant preemption means you are overloaded.",
            ],
          },
        ],
      },
      {
        id: "load-testing",
        heading: "Load-testing a continuously batched server",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Fire concurrent streaming requests and record TTFT and throughput",
            source: `import asyncio, time
from openai import AsyncOpenAI

client = AsyncOpenAI(base_url="http://localhost:8000/v1", api_key="x")

async def one(prompt: str, max_tokens: int):
    t0 = time.perf_counter(); ttft = None; n = 0
    stream = await client.chat.completions.create(
        model="my-org/my-8b-instruct", stream=True, max_tokens=max_tokens,
        messages=[{"role": "user", "content": prompt}])
    async for chunk in stream:
        if chunk.choices and chunk.choices[0].delta.content:
            ttft = ttft or time.perf_counter() - t0
            n += 1
    return ttft, n, time.perf_counter() - t0

async def run(concurrency: int, prompts: list[tuple[str, int]]):
    sem = asyncio.Semaphore(concurrency)
    async def guarded(p): 
        async with sem: return await one(*p)
    start = time.perf_counter()
    results = await asyncio.gather(*(guarded(p) for p in prompts))
    wall = time.perf_counter() - start
    ttfts = sorted(r[0] for r in results)
    print(concurrency, "p95 ttft", round(ttfts[int(len(ttfts) * .95)], 2),
          "chunks/s", round(sum(r[1] for r in results) / wall))`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "One user at a time shows nothing",
            text: "Continuous batching only helps when many requests are in flight. Testing with a single sequential client measures single-request latency and makes the server look far less capable than it is. Use realistic concurrency and a realistic mix of prompt and output lengths.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Why it matters even if you use APIs",
        blocks: [
          {
            type: "p",
            text: "Every major hosted LLM API runs some form of continuous batching behind the scenes; it is part of why per-token prices can be low. When you self-host with vLLM, SGLang, TGI or TensorRT-LLM, it is on by default. Your job is to feed it enough concurrent traffic, set memory and concurrency limits sensibly, and watch queue length, preemptions and latency percentiles as load grows.",
          },
        ],
      },
    ],
    takeaways: [
      "Continuous batching re-forms the batch at every decoding step.",
      "Finished requests free their slot at once; waiting requests join immediately.",
      "Chunked prefill stops long prompts from stalling everyone else's stream.",
      "Tune max concurrent sequences against KV memory and watch preemptions.",
      "Benefits appear only under concurrent load; test that way.",
    ],
  },

  "system-design-11": {
    minutes: 5,
    intro:
      "PagedAttention is a way of storing the KV cache, the per-token memory a model keeps while generating, in small fixed-size blocks instead of one big contiguous chunk per request. It borrows the idea of virtual memory pages from operating systems: a request's cache looks continuous to the model but is scattered across physical blocks tracked in a table. It was introduced with vLLM and is now a standard idea in LLM serving. It matters to you because KV-cache memory, not compute, is often what limits how many users one GPU can serve.",
    sections: [
      {
        id: "kv-cache",
        heading: "Why the KV cache is the bottleneck",
        blocks: [
          {
            type: "p",
            text: "To generate token n+1, the model attends to the keys and values of all previous tokens in every layer. Recomputing them each step would be wasteful, so they are cached. The cache grows by one entry per layer with every token, and its size per token is fixed by the model's architecture. For long contexts and many concurrent users it can easily exceed the size of the model weights.",
          },
          {
            type: "code",
            lang: "python",
            caption: "KV cache size per token for a hypothetical 8B-class model",
            source: `layers, kv_heads, head_dim = 32, 8, 128   # grouped-query attention: few KV heads
bytes_per_value = 2                         # 16-bit
per_token = 2 * layers * kv_heads * head_dim * bytes_per_value   # 2 = keys and values
print(per_token)                     # 131072 bytes = 128 KiB per token

context = 16_000
per_sequence_gb = per_token * context / 1024**3
print(round(per_sequence_gb, 2))     # ~1.95 GB for one full 16k-token sequence

kv_budget_gb = 50
print(int(kv_budget_gb / per_sequence_gb))   # ~25 full-length sequences fit at once`,
          },
        ],
      },
      {
        id: "the-waste",
        heading: "How contiguous allocation wastes memory",
        blocks: [
          {
            type: "p",
            text: "Older servers reserved one contiguous region per request, sized for the maximum possible length, because they couldn't know how long the answer would be. A request that ends after 300 tokens still held space for 16,000. On top of that, regions of different sizes left gaps between them (fragmentation). Most of the reserved KV memory never held a real token, which directly capped the batch size.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Contiguous per request",
                items: [
                  "Reserve max length up front for every request",
                  "Unused tail is wasted until the request ends",
                  "Gaps between regions (fragmentation)",
                  "Fewer requests fit, smaller batches",
                ],
              },
              right: {
                title: "Paged (PagedAttention)",
                highlight: true,
                items: [
                  "Small fixed-size blocks, allocated as tokens arrive",
                  "Waste limited to the last, partly filled block",
                  "Any free block can be used, no fragmentation gaps",
                  "Identical prefixes can share the same blocks",
                ],
              },
            },
            caption:
              "Paging turns KV memory from a few big reservations into a pool of small blocks, so far more sequences fit on the same GPU.",
          },
        ],
      },
      {
        id: "mechanics",
        heading: "Block tables in action",
        blocks: [
          {
            type: "p",
            text: "Each sequence has a block table mapping its logical blocks (tokens 0-15, 16-31, ...) to physical blocks anywhere in GPU memory. The attention kernel reads through this table, so the model never needs the blocks to be adjacent. When a sequence fills its last block, the manager hands it a new free one; when it finishes, all its blocks return to the pool immediately.",
          },
          {
            type: "table",
            caption: "Toy block tables with 16 tokens per block",
            headers: ["Sequence", "Tokens so far", "Logical blocks", "Physical blocks"],
            rows: [
              ["A", "40", "0, 1, 2", "7, 2, 19"],
              ["B", "17", "0, 1", "4, 11"],
              ["C (same system prompt as A)", "35", "0, 1, 2", "7, 2, 23"],
            ],
          },
          {
            type: "p",
            text: "Sequences A and C share physical blocks 7 and 2 because their first 32 tokens are identical. That is how prefix caching falls out of paging naturally: shared blocks are reference-counted, and a block is copied only if one sequence needs to change it (copy-on-write). The same mechanism makes parallel sampling and beam search cheap, since candidates share their common history.",
          },
        ],
      },
      {
        id: "tuning",
        heading: "What this means when you tune a server",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Watch KV-cache usage and preemption metrics; they tell you when memory, not compute, is the limit.",
              "Keep max model length close to real needs, so the scheduler can admit more sequences.",
              "Consider KV-cache quantization if your engine and model support it; it trades a little accuracy for more capacity.",
              "Size GPUs using your real prompt plus output lengths, not the average of a toy benchmark.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Out of blocks means preemption",
            text: "When no free blocks remain, the scheduler must pause some sequences: drop their cache and recompute later, or swap it to CPU memory. Users see stalls. Frequent preemption is a signal to lower concurrency, shorten contexts, or add GPUs.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you see PagedAttention's effects",
        blocks: [
          {
            type: "p",
            text: "You rarely touch PagedAttention directly; it is inside vLLM and has influenced most other serving engines. You feel it as capacity: how many chat sessions one GPU sustains, how many parallel samples an eval or generation job can draw, and how cheaply a shared system prompt is reused. When someone asks why self-hosted throughput doubled after switching engines, smarter KV memory management is often a large part of the answer.",
          },
        ],
      },
    ],
    takeaways: [
      "The KV cache grows with every token and often limits concurrency more than compute.",
      "PagedAttention stores it in small fixed-size blocks mapped by a block table.",
      "Waste shrinks to the last partial block, so many more sequences fit.",
      "Shared prefixes can share blocks, which enables prefix caching and cheap parallel sampling.",
      "Preemption metrics tell you when KV memory has run out.",
    ],
  },

  "system-design-12": {
    minutes: 5,
    intro:
      "Speculative decoding speeds up text generation by letting a cheap proposer guess several tokens ahead, then having the large model check all the guesses in a single forward pass. Correct guesses are accepted in bulk, and the first wrong one is replaced by the large model's own token. With the standard acceptance rule the output follows the same distribution as the large model alone, so quality is unchanged; only speed improves. For AI engineers it is a serving-side lever for faster streaming, especially at low concurrency.",
    sections: [
      {
        id: "why-it-works",
        heading: "Why verifying is cheaper than generating",
        blocks: [
          {
            type: "p",
            text: "Normal decoding produces one token per forward pass of the big model, and each pass must read all the weights from memory. At small batch sizes the GPU has spare compute during that pass. Speculative decoding uses the spare compute: scoring five proposed tokens in one pass costs about the same wall-clock time as generating one, because the expensive part (reading weights) happens once either way.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Draft model", "Target model", "Output"],
              steps: [
                { from: 0, to: 0, label: "propose 4 tokens: 'is', 'due', 'on', 'Friday'" },
                { from: 0, to: 1, label: "verify all 4 in one pass" },
                { from: 1, to: 1, label: "accept 'is', 'due'; reject 'on'" },
                { from: 1, to: 2, label: "'is due' + own token 'by'" },
                { from: 2, to: 0, label: "continue from 'by'", reply: true },
              ],
            },
            caption:
              "One round: the draft guesses four tokens, the target accepts the correct prefix and adds one token of its own. Three tokens for roughly one big-model pass.",
          },
        ],
      },
      {
        id: "expected-speedup",
        heading: "How much faster? Acceptance rate decides",
        blocks: [
          {
            type: "p",
            text: "If the draft proposes k tokens and each is accepted with probability α (assumed independent for a rough estimate), the expected number of tokens produced per big-model pass is (1 − α^(k+1)) / (1 − α). The real speedup is lower because the draft also costs time.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Rough estimate of tokens per target pass and net speedup",
            source: `def tokens_per_pass(alpha: float, k: int) -> float:
    return (1 - alpha ** (k + 1)) / (1 - alpha)

def speedup(alpha: float, k: int, draft_cost: float) -> float:
    # draft_cost: time of one draft step relative to one target step
    return tokens_per_pass(alpha, k) / (1 + k * draft_cost)

for alpha in (0.5, 0.7, 0.85):
    print(alpha, round(tokens_per_pass(alpha, 4), 2), round(speedup(alpha, 4, 0.05), 2))
# 0.5  -> 1.94 tokens/pass, ~1.6x
# 0.7  -> 2.77 tokens/pass, ~2.3x
# 0.85 -> 3.71 tokens/pass, ~3.1x`,
          },
          {
            type: "p",
            text: "Predictable text (code with boilerplate, JSON, rewriting a given document, quoting from context) has high acceptance. Creative or unusual text has low acceptance, and the extra work can even make things slower.",
          },
        ],
      },
      {
        id: "proposers",
        heading: "Kinds of proposers",
        blocks: [
          {
            type: "table",
            caption: "Common ways to produce draft tokens",
            headers: ["Proposer", "How it guesses", "Good for"],
            rows: [
              ["Small draft model", "A smaller model from the same family, same tokenizer", "General text when a matching small model exists"],
              ["Extra prediction heads", "Light heads on the target model predict several tokens ahead (e.g. Medusa, EAGLE)", "No separate model to host"],
              ["N-gram / prompt lookup", "Copies likely continuations from the prompt itself", "Editing, summarising, RAG answers that quote context"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "The draft must match",
            text: "A draft model needs the same tokenizer as the target and must be much faster, otherwise proposals can't be verified token for token or the draft time eats the gain. Always benchmark on your real prompts before turning it on in production.",
          },
        ],
      },
      {
        id: "trade-offs",
        heading: "Trade-offs at scale",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Batch size**: at high concurrency the GPU is already compute-busy, so spare capacity for verification shrinks and gains fall.",
              "**Memory**: a draft model needs its own weights and KV cache, reducing room for user sequences.",
              "**Latency vs throughput**: it mainly improves time per output token for each user, which matters most for interactive, low-concurrency serving.",
              "**Correctness**: with the standard rejection-sampling rule, outputs are distributed like the target model's; looser 'accept if close' variants trade exactness for speed.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Where you meet speculative decoding",
        blocks: [
          {
            type: "p",
            text: "Self-hosted engines such as vLLM, SGLang and TensorRT-LLM support several speculation methods you can enable and tune. Code editors that rewrite a file benefit a lot, because most of the output repeats the input; some APIs expose 'predicted output' style features built on the same idea. Hosted providers may use speculation internally to speed up streaming. When you see a model stream unusually fast on predictable output, this is often why.",
          },
        ],
      },
    ],
    takeaways: [
      "A cheap proposer guesses k tokens; the target model verifies them in one pass.",
      "With proper acceptance, output quality matches the target model alone.",
      "Speedup depends on acceptance rate, draft cost and how busy the GPU already is.",
      "It shines on predictable output (code edits, JSON, quoting context) at low concurrency.",
    ],
  },

  "system-design-13": {
    minutes: 6,
    intro:
      "Every team using LLMs eventually asks: should we keep paying per token, or rent GPUs and run an open model ourselves? Hosted APIs have no fixed cost and scale to zero; self-hosting has a fixed hourly cost whose per-token price depends entirely on how busy the GPUs are. The honest comparison includes utilisation, redundancy, engineering time and quality, not just a token price next to a GPU price. This deep dive gives you a method to run the numbers and the situations where each side wins.",
    sections: [
      {
        id: "cost-models",
        heading: "Two different cost shapes",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Hosted API",
                items: [
                  "Pay per input and output token",
                  "Zero cost when idle, scales instantly",
                  "Access to frontier models",
                  "Provider runs serving, scaling, upgrades",
                  "Data leaves your network (subject to contracts)",
                ],
              },
              right: {
                title: "Self-hosted on rented GPUs",
                items: [
                  "Pay per GPU hour, busy or idle",
                  "Cost per token falls as utilisation rises",
                  "Open-weight models only, often smaller",
                  "You run capacity, upgrades and on-call",
                  "Full control over data and latency",
                ],
              },
              note: "API cost grows linearly with volume; GPU cost moves in steps, one more GPU at a time.",
            },
            caption: "Hosted APIs are a variable cost; self-hosting is mostly a fixed cost you must keep busy.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example with hypothetical prices",
        blocks: [
          {
            type: "p",
            text: "A classification feature processes 3 billion tokens per month (mostly input). Option A: a small hosted model at a hypothetical blended $0.40 per million tokens. Option B: a fine-tuned open 8B model on rented GPUs at a hypothetical $2.50 per GPU hour, where your benchmark shows one GPU sustains 2,500 tokens per second at acceptable latency.",
          },
          {
            type: "table",
            caption: "Monthly comparison (all prices and throughput figures are hypothetical)",
            headers: ["Item", "Calculation", "Monthly"],
            rows: [
              ["API cost", "3,000M tokens × $0.40/M", "$1,200"],
              ["GPU capacity needed at 100% use", "3e9 / (2,500 × 3,600 × 730) ≈ 0.46 GPU", "-"],
              ["Realistic: 2 GPUs (redundancy, peaks)", "2 × $2.50 × 730 h", "$3,650"],
              ["Engineering + on-call share", "say 0.2 of an engineer", "far more than the GPUs"],
            ],
          },
          {
            type: "p",
            text: "At this volume the API wins clearly, even before counting people. Now multiply the volume by 20 (60 billion tokens): the API costs $24,000, while about 10 GPUs at full use, say 14 with headroom, cost around $25,500 before engineering. Still roughly even. Self-hosting starts to win only with very high, steady volume, cheaper GPU contracts, or an API price that is high for your use case.",
          },
        ],
      },
      {
        id: "calculator",
        heading: "A small calculator you can reuse",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Effective self-hosted cost per million tokens at a given utilisation",
            source: `def self_hosted_per_million(gpu_hourly: float, tokens_per_s: float,
                             utilisation: float, replicas_overhead: float = 1.3) -> float:
    """utilisation: average share of capacity actually used (nights, weekends, peaks)."""
    tokens_per_hour = tokens_per_s * 3600 * utilisation
    return gpu_hourly * replicas_overhead / tokens_per_hour * 1_000_000

for u in (0.15, 0.35, 0.70):
    print(f"utilisation {u:.0%}: \${self_hosted_per_million(2.50, 2500, u):.2f} per M tokens")
# utilisation 15%: $2.41 per M tokens
# utilisation 35%: $1.03 per M tokens
# utilisation 70%: $0.52 per M tokens`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Utilisation is the whole game",
            text: "Benchmarks report throughput at full load. Real traffic has nights, weekends and spikes you must provision for. A GPU that is busy 20% of the time costs five times more per token than the benchmark suggests.",
          },
        ],
      },
      {
        id: "when-self-host",
        heading: "When self-hosting does make sense",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Steady, very high volume on a narrow task that a small fine-tuned model handles well.",
              "Hard data-residency or air-gapped requirements that hosted contracts can't satisfy.",
              "Strict latency control, or models you have customised beyond what APIs offer.",
              "Offline bulk jobs you can schedule to keep GPUs near full utilisation.",
            ],
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't compare against GPU prices at 100% utilisation.",
              "Don't ignore quality: a cheaper model that answers worse costs you in support tickets and churn.",
              "Don't decide once; API prices and open models change quickly, so re-run the numbers regularly.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "How teams actually split the work",
        blocks: [
          {
            type: "p",
            text: "Most production systems end up hybrid. Hard reasoning, long-context and low-volume features stay on hosted frontier APIs. High-volume narrow tasks such as embeddings, classification, moderation or extraction move to self-hosted or dedicated capacity once volume justifies it. Many teams take a middle path first: managed endpoints for open models, where someone else runs the servers but you pay per hour or per token for a model you choose.",
          },
        ],
      },
    ],
    takeaways: [
      "APIs are a variable per-token cost; self-hosting is a fixed per-hour cost.",
      "Self-hosted cost per token depends mostly on real utilisation.",
      "Include redundancy, engineering and on-call time, not just GPU hours.",
      "Self-hosting tends to win only with steady high volume, narrow tasks or strict data needs.",
      "Re-check the comparison regularly as prices and models change.",
    ],
  },

  "system-design-14": {
    minutes: 5,
    intro:
      "Batch inference is processing large amounts of model work offline, when nobody is waiting for each individual answer. Instead of thousands of separate real-time calls, you submit one job and collect results later. Provider batch APIs offer a discount (the concept card notes roughly half price) and their own rate limits in exchange for results within a time window of up to about a day. Self-hosted, batch jobs let GPUs run at maximum throughput. Many valuable AI jobs are batch-shaped: enriching a catalogue, classifying a ticket backlog, running eval suites, generating synthetic data.",
    sections: [
      {
        id: "mechanics",
        heading: "How a batch job flows",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Build requests", sub: "one per item, with custom_id" },
                { label: "Submit batch", sub: "one API call or uploaded file" },
                { label: "Provider processes", sub: "within the batch window", highlight: true },
                { label: "Fetch results", sub: "match by custom_id" },
                { label: "Retry failures", sub: "errored or expired items only" },
              ],
              edges: ["JSONL / list", "poll status", "ended", "resubmit"],
            },
            caption:
              "A batch is a list of independent requests. The custom id is how you join each result back to your own data.",
          },
          {
            type: "p",
            text: "Each request in a batch is a normal model request plus an id you choose. Results come back as a list in no guaranteed order, each marked as succeeded, errored, cancelled or expired. You store the batch id, poll until processing ends, then write results to your database by custom id.",
          },
        ],
      },
      {
        id: "example",
        heading: "A worked example: classifying 20,000 tickets",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Submit, poll and collect with Anthropic's Message Batches API",
            source: `import time
from anthropic import Anthropic

client = Anthropic()
tickets = load_tickets()   # [{"id": "T-1001", "text": "..."}, ...]

batch = client.messages.batches.create(requests=[
    {
        "custom_id": t["id"],
        "params": {
            "model": "claude-haiku-5-5",
            "max_tokens": 50,
            "system": "Classify the ticket as billing, bug, feature or other. Reply with one word.",
            "messages": [{"role": "user", "content": t["text"]}],
        },
    }
    for t in tickets
])
save_batch_id(batch.id)

while client.messages.batches.retrieve(batch.id).processing_status != "ended":
    time.sleep(60)

failed = []
for item in client.messages.batches.results(batch.id):
    if item.result.type == "succeeded":
        save_label(item.custom_id, item.result.message.content[0].text.strip())
    else:
        failed.append(item.custom_id)          # errored or expired: resubmit later
print(f"{len(failed)} items to retry")`,
          },
          {
            type: "p",
            text: "Back-of-the-envelope with hypothetical prices: 20,000 tickets × 600 input tokens = 12 million input tokens. At a real-time price of, say, $1 per million input tokens that is $12, and around half with a batch discount. Small numbers here, but the same job over 10 million documents turns a large bill into a much smaller one.",
          },
        ],
      },
      {
        id: "design",
        heading: "Designing batch pipelines",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Run 50-100 items in real time first and check the outputs; a wrong prompt multiplied by 20,000 is expensive.",
              "Make custom ids meaningful and unique (`ticket-T-1001-v3`), so reruns and joins are easy.",
              "Persist the batch id immediately, so a crashed poller can resume instead of resubmitting.",
              "Write results idempotently, keyed by custom id, so processing the results twice is harmless.",
              "Collect failures and resubmit them as a smaller batch, with a cap on attempts.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Combine with prompt caching",
            text: "Batch requests often share a long identical system prompt or instruction block. Where the provider supports caching inside batches, keep that shared part byte-identical at the start of every request to save further.",
          },
        ],
      },
      {
        id: "when-not",
        heading: "When batch is the wrong tool",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Anything a user is actively waiting for; results can take hours.",
              "Multi-step workflows where step 2 depends on step 1's answer; each step becomes its own batch and the delays add up.",
              "Tiny jobs where the engineering effort outweighs a few dollars of savings.",
            ],
          },
          {
            type: "p",
            text: "If work is offline but needs results within minutes, use a queue with workers calling the real-time API at a controlled rate instead. That is the async job pipeline pattern, and the two combine well: a pipeline step can itself submit a batch and wait for it.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Batch inference in real AI products",
        blocks: [
          {
            type: "p",
            text: "Typical batch workloads are nightly enrichment of new content (summaries, tags, embeddings), re-embedding a whole corpus after switching embedding models, running large eval suites before a release, labelling data with an LLM judge, and generating synthetic training data. Self-hosted, the same jobs run through an offline inference mode at the largest batch size the GPU allows, on capacity that would otherwise sit idle at night.",
          },
        ],
      },
    ],
    takeaways: [
      "Batch APIs trade a delay of up to about a day for a lower price and separate limits.",
      "Every request carries a custom id that you use to join results back.",
      "Test a small sample in real time before submitting thousands of items.",
      "Persist batch ids, write results idempotently and resubmit only failures.",
      "Never use batch for work a user is waiting on.",
    ],
  },

  "system-design-15": {
    minutes: 5,
    intro:
      "An async job pipeline moves long or heavy AI work out of the web request and into a queue processed by background workers. Ingesting a 300-page PDF, running an agent for ten minutes or transcribing an hour of audio cannot live inside an HTTP request that times out after seconds. Instead the API accepts the job, returns an id right away, and workers carry out the steps (parse, chunk, embed, index), reporting progress as they go. Most serious AI backends have this shape, and getting retries and idempotency right is what makes them reliable.",
    sections: [
      {
        id: "shape",
        heading: "The shape of an async pipeline",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Client", "API", "Queue", "Worker"],
              highlight: 3,
              steps: [
                { from: 0, to: 1, label: "POST /documents (file)" },
                { from: 1, to: 2, label: "enqueue job 812" },
                { from: 1, to: 0, label: "202 Accepted, job 812", reply: true },
                { from: 2, to: 3, label: "deliver job 812" },
                { from: 3, to: 3, label: "parse → chunk → embed → index" },
                { from: 3, to: 1, label: "progress: 3 / 4 steps" },
                { from: 0, to: 1, label: "GET /jobs/812 (or SSE)" },
                { from: 1, to: 0, label: "done, 412 chunks", reply: true },
              ],
            },
            caption:
              "The request returns in milliseconds with a job id. The heavy work happens in a worker, and the client follows progress separately.",
          },
          {
            type: "p",
            text: "The API's job is only to validate input, store the file in object storage, create a job record and enqueue a message. Workers pick up messages, run each step, update the job record and either enqueue the next step or mark the job done. Clients poll a status endpoint, subscribe to server-sent events, or receive a webhook.",
          },
        ],
      },
      {
        id: "steps",
        heading: "Idempotent steps with stored progress",
        blocks: [
          {
            type: "p",
            text: "Workers crash, deploys restart them, and queues deliver some messages more than once. So every step must be safe to run twice, and the job must remember which steps are finished. Then a retry resumes at the failed step instead of paying again to embed a document that was already embedded.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A resumable ingestion job: each step skips itself if already done",
            source: `STEPS = ["parse", "chunk", "embed", "index"]

def run_job(job_id: str):
    job = db.jobs.get(job_id)
    for step in STEPS:
        if step in job.completed_steps:
            continue                                   # resume after a crash
        db.jobs.update(job_id, status="running", current_step=step)
        try:
            output_ref = HANDLERS[step](job.document_id, job.artifacts)
        except RetryableError:
            raise                                      # queue retries with backoff
        except Exception as e:
            db.jobs.update(job_id, status="failed", error=str(e)[:500])
            return
        # store a reference (e.g. object-storage key), not the big payload itself
        job.artifacts[step] = output_ref
        job.completed_steps.append(step)
        db.jobs.update(job_id, artifacts=job.artifacts, completed_steps=job.completed_steps)
    db.jobs.update(job_id, status="done")

# The 'embed' handler upserts vectors keyed by (document_id, chunk_index),
# so running it twice overwrites instead of duplicating.`,
          },
        ],
      },
      {
        id: "tools",
        heading: "Choosing the machinery",
        blocks: [
          {
            type: "table",
            caption: "Common options, from simple to durable",
            headers: ["Option", "Good for", "You still build"],
            rows: [
              ["Task queue (Celery, RQ, BullMQ, cloud queues)", "Independent jobs, simple chains", "Progress tracking, step resumption"],
              ["Database table as a queue", "Low volume, few moving parts", "Locking, retries, visibility timeouts"],
              ["Durable workflow engine (Temporal, Inngest, Hatchet)", "Long, multi-step, failure-prone flows", "Mostly business logic; retries and state are built in"],
            ],
          },
          {
            type: "list",
            style: "do",
            items: [
              "Retry transient failures (rate limits, timeouts) with exponential backoff and a maximum attempt count.",
              "Send permanently failing jobs to a dead-letter queue and alert on it.",
              "Give each job type its own queue, so a flood of bulk jobs doesn't block urgent ones.",
            ],
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes that hurt in production",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't pass a 50 MB parsed document through the queue; store it and pass a reference.",
              "Don't let workers call the model provider at unlimited concurrency; they will hit rate limits and starve the interactive product.",
              "Don't show users only 'processing...'; record and display the current step so stuck and slow are distinguishable.",
              "Don't forget cancellation: if a user deletes a document mid-ingestion, the job should stop and clean up.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Timeouts per step",
            text: "Give each step a realistic timeout and a heartbeat for long steps. A worker that died silently should release its job, so another worker can pick it up, instead of leaving the job 'running' forever.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Async pipelines in real AI products",
        blocks: [
          {
            type: "p",
            text: "Document upload in a RAG product is the classic case: the file appears immediately with a 'processing' badge that turns into 'ready'. Deep-research and long agent features run as jobs with streamed progress and a notification at the end. Meeting tools transcribe and summarise recordings after the call. In each case the web layer stays fast and stateless, while workers do the slow, retryable, expensive work.",
          },
        ],
      },
    ],
    takeaways: [
      "Return a job id immediately and do heavy AI work in background workers.",
      "Make every step idempotent and store progress so retries resume, not restart.",
      "Pass references to stored data between steps, not large payloads.",
      "Limit worker concurrency against provider rate limits and separate queues by priority.",
      "Show real progress per step and handle cancellation.",
    ],
  },

  "system-design-16": {
    minutes: 5,
    intro:
      "Model providers cap how much you can send: requests per minute, input and output tokens per minute, sometimes daily totals, set per organisation, per model and per usage tier. Go over and you receive 429 errors. In development you never notice; at launch, during a demo or when a bulk job starts, these limits become the first thing that breaks. Handling them well means knowing your limits, shaping your traffic to fit them, retrying politely and giving interactive users priority over background work.",
    sections: [
      {
        id: "how-limits-work",
        heading: "How provider limits work",
        blocks: [
          {
            type: "p",
            text: "Most providers measure several dimensions at once, and whichever you exhaust first stops you. They usually enforce limits continuously rather than resetting at the top of each minute, so a burst at the start of a minute can be rejected even if your per-minute total looks fine. Responses carry headers with remaining capacity and reset times, and a 429 typically includes a `retry-after` header telling you how long to wait.",
          },
          {
            type: "table",
            caption: "Which limit you hit first depends on the workload (hypothetical limits: 1,000 RPM, 400k input TPM, 80k output TPM)",
            headers: ["Workload", "Per request", "Binding limit", "Max requests/min"],
            rows: [
              ["Short chat turns", "800 in / 150 out", "RPM", "1,000"],
              ["RAG answers", "6,000 in / 300 out", "Input TPM", "≈ 66"],
              ["Long report generation", "2,000 in / 4,000 out", "Output TPM", "20"],
            ],
          },
          {
            type: "p",
            text: "The RAG row shows why token limits surprise people: 66 requests per minute is barely more than one per second, far below the request limit. Compute the binding limit for each feature before launch, using real prompt sizes from your logs.",
          },
        ],
      },
      {
        id: "client-side-limiting",
        heading: "Limit yourself before the provider does",
        blocks: [
          {
            type: "p",
            text: "Rather than discovering limits through 429s, keep your own token bucket per provider, model and limit type, shared across all workers in Redis or a gateway. Before each call, take the estimated tokens from the bucket; if it is empty, wait or queue. Update your view of remaining capacity from response headers.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A simple token bucket for input tokens per minute (single process version)",
            source: `import asyncio, time

class TokenBucket:
    def __init__(self, per_minute: int):
        self.capacity = per_minute
        self.tokens = float(per_minute)
        self.rate = per_minute / 60.0          # refill per second
        self.updated = time.monotonic()
        self.lock = asyncio.Lock()

    async def take(self, n: int):
        async with self.lock:
            while True:
                now = time.monotonic()
                self.tokens = min(self.capacity, self.tokens + (now - self.updated) * self.rate)
                self.updated = now
                if self.tokens >= n:
                    self.tokens -= n
                    return
                await asyncio.sleep((n - self.tokens) / self.rate)

input_tpm = TokenBucket(per_minute=360_000)    # stay ~10% under the real limit

async def call_model(messages, est_input_tokens: int):
    await input_tpm.take(est_input_tokens)
    return await provider.create(messages=messages)`,
          },
        ],
      },
      {
        id: "retries",
        heading: "Retrying 429s without making it worse",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "429 received" },
                { label: "retry-after?", sub: "use it if present", highlight: true },
                { label: "Backoff + jitter", sub: "1s, 2s, 4s ... random spread" },
                { label: "Retry or reroute", sub: "max attempts, then other model" },
              ],
              edges: ["read headers", "else", "wait"],
              note: "Interactive requests give up or reroute fast; background jobs can wait longer.",
            },
            caption:
              "Polite retries: honour the server's hint, spread retries randomly, and cap attempts.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Synchronised retries cause storms",
            text: "If 200 workers hit a 429 and all retry after exactly one second, they collide again. Jitter (a random part of the delay) spreads them out. Retrying instantly in a tight loop is the fastest way to stay rate limited.",
          },
        ],
      },
      {
        id: "priorities",
        heading: "Protect interactive traffic",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Split capacity: reserve a share of each limit for user-facing requests and let batch jobs use the rest.",
              "Run background work through a queue with a controlled send rate, not unlimited parallel workers.",
              "Move offline work to batch APIs, which usually have separate limits.",
              "Spread load across models, regions or providers where your evals allow it.",
              "Use prompt caching; depending on the provider, cached input may count less against limits.",
              "Ask for higher tiers or limits well before a launch, not during it.",
            ],
          },
          {
            type: "p",
            text: "Per-tenant limits inside your own product are the mirror image: without them, one customer's bulk import consumes your provider quota and every other customer sees errors. Your limits should sit below the provider's, split fairly across tenants and features.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Rate limits in real AI products",
        blocks: [
          {
            type: "p",
            text: "Teams usually centralise all model calls in one gateway service that owns the buckets, retries, priorities and usage dashboards. Launch checklists include a load test against the real provider at expected peak, and alerts fire on rising 429 rates long before users complain. When a big customer onboards, someone checks whether their expected volume fits the current tier.",
          },
        ],
      },
    ],
    takeaways: [
      "Providers cap requests and input and output tokens per minute; the first one exhausted stops you.",
      "Compute the binding limit per feature from real prompt sizes.",
      "Limit yourself with a shared token bucket before the provider rejects you.",
      "Honour retry-after, use exponential backoff with jitter, and cap attempts.",
      "Give interactive traffic priority and move bulk work to queues or batch APIs.",
    ],
  },

  "system-design-17": {
    minutes: 6,
    intro:
      "Multi-tenant design means many customers (tenants) share one system while each sees only their own data and gets fair use of capacity. Shared infrastructure keeps costs low; isolation keeps customers' trust. In AI products, isolation reaches far beyond database rows: vector indexes, caches, prompts, fine-tuned models, uploaded files, logs and traces can all leak data across tenants if any one of them forgets the tenant. You also need per-tenant limits, cost tracking and deletion. One missing filter can become a serious data leak, so you design tenancy in from the start.",
    sections: [
      {
        id: "isolation-models",
        heading: "Isolation models",
        blocks: [
          {
            type: "table",
            caption: "From most shared to most isolated",
            headers: ["Model", "How", "Pros", "Cons"],
            rows: [
              ["Shared tables", "`tenant_id` on every row, row-level security", "Cheapest, simplest ops", "Every query must be scoped correctly"],
              ["Schema or database per tenant", "Separate schema or DB, shared servers", "Stronger isolation, easy per-tenant export", "Migrations across many schemas"],
              ["Dedicated deployment", "Own stack per tenant, maybe own cloud account", "Strongest isolation, custom regions", "Expensive, many deployments to run"],
            ],
          },
          {
            type: "p",
            text: "Many products mix them: shared tables for small customers, dedicated deployments for large enterprises with strict requirements. Whatever you choose, carry the tenant id explicitly through every layer, from the authenticated request to the worker that embeds a document.",
          },
        ],
      },
      {
        id: "ai-surfaces",
        heading: "Every AI layer needs the tenant",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Auth token", sub: "tenant_id from identity, not input" },
                { label: "Request context", sub: "tenant passed to every call" },
                { label: "Retrieval + caches", sub: "filter or namespace per tenant", highlight: true },
                { label: "LLM call", sub: "tenant prompt, model, budget" },
                { label: "Logs + costs", sub: "tagged with tenant_id" },
              ],
              edges: ["verified", "scoped", "context"],
            },
            caption:
              "The tenant id is derived from authentication and travels through retrieval, caching, model calls and logging. Never accept it from the request body.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Vector search**: a mandatory tenant filter or a namespace or collection per tenant.",
              "**Caches**: tenant in every cache key, exact or semantic.",
              "**Files and object storage**: per-tenant prefixes with access policies.",
              "**Prompts and models**: tenant-specific instructions or fine-tunes selected by tenant, never shared by accident.",
              "**Logs and traces**: tenant-tagged, with retention and deletion that follow the contract.",
            ],
          },
        ],
      },
      {
        id: "enforcement",
        heading: "Enforce isolation in the data layer",
        blocks: [
          {
            type: "p",
            text: "Relying on every developer to remember `WHERE tenant_id = ...` will fail eventually. Push enforcement down: database row-level security, a repository layer that cannot query without a tenant, and vector-store wrappers that inject the filter. Then a forgotten filter produces an empty result instead of a leak.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "PostgreSQL row-level security on a chunks table (works with pgvector)",
            source: `ALTER TABLE chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE chunks FORCE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON chunks
  USING (tenant_id = current_setting('app.tenant_id')::uuid);

-- Per request, inside a transaction, set from the authenticated identity:
SET LOCAL app.tenant_id = '2f6c1c1e-6c1b-4a8e-9d6f-1a2b3c4d5e6f';

-- This similarity search can now only see the current tenant's rows:
SELECT id, content
FROM chunks
ORDER BY embedding <=> $1
LIMIT 8;`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Test for leaks on purpose",
            text: "Add automated tests that create two tenants with similar documents and assert that tenant A's searches, answers, caches and exports never contain tenant B's data. Run them on every change to retrieval or caching code.",
          },
        ],
      },
      {
        id: "fairness-costs",
        heading: "Noisy neighbours and cost attribution",
        blocks: [
          {
            type: "p",
            text: "Shared capacity means one tenant's bulk import can slow everyone. Give each tenant its own rate limits and token budgets, use fair queuing in background workers (round-robin across tenants instead of first-in-first-out), and reserve capacity for interactive traffic. Record tokens, model and cost per request tagged with tenant and feature, so you know which customers are profitable and can bill usage accurately.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Per-tenant dashboards for usage, cost, latency and error rate.",
              "Tenant-aware evals for customers with custom prompts or data.",
              "A tested deletion path that removes a tenant's rows, vectors, files, caches and logs.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "Multi-tenancy in real AI products",
        blocks: [
          {
            type: "p",
            text: "B2B AI assistants, enterprise search and document platforms are all multi-tenant. Their sales conversations often turn on isolation: where data is stored, whether it trains any model, how deletion works, and whether a dedicated deployment is available. Designing tenancy cleanly from day one makes those answers easy; retrofitting it after launch is one of the most painful migrations a team can face.",
          },
        ],
      },
    ],
    takeaways: [
      "Choose an isolation model per customer segment: shared rows, separate schemas or dedicated stacks.",
      "Derive the tenant from authentication and carry it through every layer.",
      "Vector search, caches, files, prompts and logs all need tenant scoping.",
      "Enforce isolation in the data layer and test for cross-tenant leaks.",
      "Add per-tenant limits, fair queuing and cost attribution.",
    ],
  },

  "system-design-18": {
    minutes: 5,
    intro:
      "RAG and fine-tuning are the two main ways to make a general model work for your domain, and they solve different problems. RAG retrieves relevant documents at question time and puts them into the prompt: it gives the model knowledge. Fine-tuning trains the model on examples and changes its weights: it gives the model behaviour, such as a style, a format or a narrow skill. Picking the wrong one is a common, expensive mistake, typically fine-tuning in the hope of teaching facts. This deep dive helps you diagnose which problem you have.",
    sections: [
      {
        id: "what-each-changes",
        heading: "What each approach actually changes",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "RAG",
                highlight: true,
                items: [
                  "Changes the prompt, not the model",
                  "Knowledge updates the moment documents change",
                  "Can cite sources and respect per-user permissions",
                  "Quality limited by retrieval and chunking",
                  "Longer prompts: more tokens per request",
                ],
              },
              right: {
                title: "Fine-tuning",
                items: [
                  "Changes the model's weights",
                  "Teaches style, format, tone or a narrow task",
                  "Can let a small model replace a large one",
                  "Facts get stale and can't be cited",
                  "Needs training data, evals and retraining cycles",
                ],
              },
              note: "Knowledge problem: RAG. Behaviour problem: fine-tuning. Often both.",
            },
            caption: "RAG supplies information at query time; fine-tuning shapes how the model behaves.",
          },
        ],
      },
      {
        id: "diagnose",
        heading: "Diagnose the failure first",
        blocks: [
          {
            type: "p",
            text: "Before choosing, look at where your current system fails. Collect 50 to 100 bad outputs and label why each is bad. The labels usually point clearly at one approach, or reveal that better prompting is enough.",
          },
          {
            type: "table",
            caption: "Map observed failures to the right fix",
            headers: ["Observed failure", "Likely fix"],
            rows: [
              ["Doesn't know our product, policies or recent changes", "RAG"],
              ["Must answer from each user's own documents", "RAG (with access control)"],
              ["Answers need citations users can check", "RAG"],
              ["Right facts, wrong tone or format, inconsistently", "Better prompt and examples first, then fine-tuning"],
              ["Narrow high-volume task is too expensive on a large model", "Fine-tune (or distil into) a small model"],
              ["Domain jargon or classification labels misunderstood", "Few-shot prompting, then fine-tuning"],
              ["Retrieved the wrong documents", "Fix retrieval: chunking, hybrid search, reranking"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Fine-tuning doesn't fix bad retrieval",
            text: "If the right chunk never reaches the prompt, no amount of training on answers will make the model reliably correct. It may sound more confident, which is worse. Measure retrieval quality separately from answer quality.",
          },
        ],
      },
      {
        id: "path",
        heading: "A sensible order of work",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Write a strong prompt with clear instructions and a few examples; build an eval set.",
              "Add RAG for any knowledge the model lacks; tune chunking, search and reranking against the eval.",
              "If behaviour still misses (format, tone, a narrow skill), collect high-quality examples, ideally from real traffic you corrected.",
              "Fine-tune, compare against the prompt-only baseline on the same eval, and keep RAG for facts.",
              "Re-run evals whenever documents, prompts or base models change.",
            ],
          },
          {
            type: "code",
            lang: "json",
            caption: "Fine-tuning data teaches behaviour: here, a fixed triage format (chat-style JSONL, one line shown)",
            source: `{"messages": [
  {"role": "system", "content": "Triage support emails. Output JSON with category, urgency, summary."},
  {"role": "user", "content": "Our whole team is locked out since the SSO change this morning!!"},
  {"role": "assistant", "content": "{\\"category\\": \\"access\\", \\"urgency\\": \\"high\\", \\"summary\\": \\"Team-wide login failure after SSO change\\"}"}
]}`,
          },
        ],
      },
      {
        id: "combining",
        heading: "Combining both",
        blocks: [
          {
            type: "p",
            text: "The strongest systems often use both. A fine-tuned model can be better at using retrieved context: citing correctly, saying 'not in the documents' instead of guessing, and following your answer format. RAG keeps it current. Another common combination is fine-tuning a small model for retrieval-side tasks such as query rewriting, routing or reranking, while a large hosted model writes the final answer.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Don't fine-tune on your knowledge base to 'make the model know it'; it will blend and misremember facts.",
              "Don't skip the prompt-only baseline; without it you can't tell whether fine-tuning helped.",
              "Don't forget the cost of keeping a fine-tune current as base models improve.",
            ],
          },
        ],
      },
      {
        id: "in-products",
        heading: "What you see in real AI products",
        blocks: [
          {
            type: "p",
            text: "Company knowledge assistants, customer support bots and document Q&A are RAG products at heart, because facts change and answers need sources and permissions. Fine-tuning shows up where volume is high and the task is narrow: classification, extraction into a fixed schema, consistent brand voice, or code completion in a house style. When a team says 'we fine-tuned it on our docs', ask what eval showed it beat RAG.",
          },
        ],
      },
    ],
    takeaways: [
      "RAG adds knowledge at query time; fine-tuning changes behaviour in the weights.",
      "Use RAG for fresh, private, permissioned or citable facts.",
      "Use fine-tuning for style, format or a narrow task, often to use a smaller model.",
      "Diagnose failures first; many are fixed by prompting or better retrieval.",
      "Combining both is common and often strongest.",
    ],
  },

  "system-design-19": {
    minutes: 5,
    intro:
      "Context window management is deciding what goes into each model call: instructions, tool definitions, retrieved documents, conversation history, tool results and working notes. A larger window doesn't remove the decision. More tokens cost more, take longer to prefill, and can lower quality when the relevant facts are buried among irrelevant ones. In chat apps and especially agents, the context grows every turn, so you need explicit rules for what to keep, what to shrink and what to drop. This deep dive treats the context as a budget you allocate on purpose.",
    sections: [
      {
        id: "budget",
        heading: "Treat the window as a budget",
        blocks: [
          {
            type: "p",
            text: "Give each part of the context a share and a priority. When the total exceeds your target (usually far below the model's maximum), shrink the lowest-priority parts first. Pinned facts the conversation depends on, such as the user's constraints, should never be dropped silently.",
          },
          {
            type: "table",
            caption: "Example allocation for a 32k-token target in a support agent (illustrative)",
            headers: ["Part", "Budget", "Priority", "When over budget"],
            rows: [
              ["System prompt + tools", "4k", "Fixed", "Never trimmed; keep stable for caching"],
              ["Pinned facts (user, constraints)", "1k", "Highest", "Never dropped"],
              ["Retrieved chunks", "10k", "High", "Fewer, reranked, deduplicated chunks"],
              ["Recent turns", "8k", "High", "Keep last N turns verbatim"],
              ["Older history", "4k", "Medium", "Replace with a running summary"],
              ["Tool outputs", "4k", "Medium", "Truncate, keep only relevant fields"],
              ["Answer headroom (max_tokens)", "1k+", "Reserved", "Must always fit"],
            ],
          },
        ],
      },
      {
        id: "techniques",
        heading: "Techniques to keep context lean",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Collect candidates", sub: "history, chunks, tool results" },
                { label: "Filter + rank", sub: "relevance, recency, dedupe" },
                { label: "Compress", sub: "summarise old turns, cut tool output", highlight: true },
                { label: "Assemble", sub: "stable prefix first, then variable" },
              ],
              edges: ["score", "fit budget", "order"],
            },
            caption: "Building each call's context: choose, shrink, then order so the stable part stays cacheable.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Sliding window**: keep the last N turns verbatim; simple and predictable.",
              "**Running summary**: compact older turns into a summary, updated every few turns rather than every turn.",
              "**Retrieval over history**: store past messages or memories and fetch only those relevant to the current question.",
              "**Tool-output trimming**: return only needed fields from APIs; store full results and give the model a reference it can ask for.",
              "**Chunk hygiene**: deduplicate near-identical chunks and rerank so fewer, better chunks go in.",
            ],
          },
        ],
      },
      {
        id: "example",
        heading: "A worked example: compacting chat history",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Keep pinned facts and recent turns; summarise the rest when over budget",
            source: `def build_messages(state, new_user_msg: str, budget: int = 24_000) -> list[dict]:
    recent = state.turns[-8:]                       # last 8 messages verbatim
    older = state.turns[:-8]

    if count_tokens(older) + count_tokens(recent) > budget and older:
        # compact in one larger step, then keep appending (cache-friendly)
        state.summary = summarise(state.summary, older,
                                  instructions="Keep decisions, numbers, names, open tasks.")
        state.turns = recent
        older = []

    context = [{"role": "user", "content": f"Known facts (always true):\\n{state.pinned_facts}"}]
    if state.summary:
        context.append({"role": "user", "content": f"Summary of earlier conversation:\\n{state.summary}"})
    return context + older + recent + [{"role": "user", "content": new_user_msg}]`,
          },
          {
            type: "callout",
            tone: "warn",
            title: "Summaries forget details",
            text: "A summary can quietly drop the one constraint that mattered, such as an allergy, a budget or a deadline. Extract such facts into a pinned section that is never summarised, and test long conversations in your evals.",
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Common mistakes",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Don't fill the window just because it fits; measure whether answers actually improve.",
              "Don't rewrite early context on every turn; it breaks prefix caching and raises cost.",
              "Don't paste raw 50k-token tool outputs into an agent's context.",
              "Don't forget to reserve room for the answer; an over-full prompt leaves no space for output.",
            ],
          },
          {
            type: "p",
            text: "Plot answer quality against context size on your eval set. Often quality rises up to a point and then flattens or drops as noise grows, while cost keeps rising. That curve tells you your real budget.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "Context management in real AI products",
        blocks: [
          {
            type: "p",
            text: "Long-running coding and research agents compact their history automatically when they near a limit, and some keep notes in files or memory stores instead of in the context. Chat apps keep recent turns plus summaries. RAG products tune how many chunks to include per question. In all of them, the context builder is a component you design, test and version like any other part of the system.",
          },
        ],
      },
    ],
    takeaways: [
      "Allocate the context window like a budget with priorities per part.",
      "Keep recent turns verbatim, summarise older ones, and pin critical facts.",
      "Trim tool outputs and send fewer, better retrieved chunks.",
      "Compact in large, infrequent steps to keep the prefix cacheable.",
      "Measure quality against context size; more is not automatically better.",
    ],
  },

  "system-design-20": {
    minutes: 6,
    intro:
      "Cost optimization for LLM systems is not one trick but a sequence of levers: shorter prompts and capped outputs, prompt caching, routing to smaller models, response caching, batch processing, leaner retrieval, bounded agents and, at large volume, fine-tuned or self-hosted models. Each lever removes a share of what remains, so their effects multiply. The discipline that makes it work is measurement before and evals after: you need to know where the money goes, and you need proof that cheaper didn't quietly become worse. This deep dive ties the individual system-design concepts into one practical playbook.",
    sections: [
      {
        id: "measure-first",
        heading: "Measure where the money goes",
        blocks: [
          {
            type: "p",
            text: "Tag every model call with feature, route, model, tenant, input tokens (fresh and cached), output tokens and computed cost. Then rank features by monthly spend. Usually a few features dominate, and inside them one component (a huge system prompt, too many retrieved chunks, agent loops) dominates the tokens.",
          },
          {
            type: "table",
            caption: "Example cost breakdown for one month (hypothetical numbers)",
            headers: ["Feature", "Requests", "Avg tokens in / out", "Share of spend", "Main driver"],
            rows: [
              ["Support agent", "400k", "18k / 600", "58%", "Agent steps resend long context"],
              ["Document Q&A", "250k", "9k / 400", "24%", "20 retrieved chunks per question"],
              ["Ticket tagging", "1.2M", "1k / 20", "11%", "Large model for a simple task"],
              ["Weekly reports", "3k", "40k / 3k", "7%", "Runs in real time, nobody waits"],
            ],
          },
          {
            type: "p",
            text: "Also compute **cost per successful outcome**, such as cost per resolved ticket. A change that halves cost per call but doubles retries or human escalations has not saved anything.",
          },
        ],
      },
      {
        id: "levers",
        heading: "The levers, ordered by effort",
        blocks: [
          {
            type: "table",
            caption: "Typical levers and when to pull them",
            headers: ["Lever", "Effort", "Fits", "Watch out for"],
            rows: [
              ["Trim prompts, cap max_tokens", "Low", "Everything", "Truncated answers, lost instructions"],
              ["Prompt / prefix caching", "Low", "Long stable prefixes", "Prefix changes breaking hits"],
              ["Fewer, reranked chunks", "Low-medium", "RAG", "Recall dropping"],
              ["Route to smaller models", "Medium", "Simple, high-volume tasks", "Quality on the cheap path"],
              ["Exact / semantic caching", "Medium", "Repeated questions", "Stale or wrong hits"],
              ["Batch APIs", "Medium", "Offline jobs", "Hours of delay"],
              ["Bound agent steps", "Medium", "Agents", "Unfinished tasks"],
              ["Fine-tune / self-host", "High", "Very high steady volume", "Ops cost, quality, upkeep"],
            ],
          },
        ],
      },
      {
        id: "multiply",
        heading: "Savings multiply, they don't add",
        blocks: [
          {
            type: "p",
            text: "If trimming saves 20% and caching saves 25%, the total is not 45%. Caching saves 25% of what is left after trimming, so you keep 0.80 × 0.75 = 60% of the original cost: a 40% saving. Estimating this way stops you from over-promising, and shows that the later levers act on a smaller base.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Baseline", sub: "$10,000 / month (example)" },
                { label: "Trim + cap", sub: "× 0.80 → $8,000" },
                { label: "Prompt caching", sub: "× 0.75 → $6,000" },
                { label: "Routing", sub: "× 0.50 → $3,000", highlight: true },
                { label: "Batch reports", sub: "× 0.95 → $2,850" },
              ],
              edges: ["evals pass", "evals pass", "evals pass", "evals pass"],
              note: "Hypothetical figures. Every arrow is gated by an eval run.",
            },
            caption:
              "Applying levers in sequence: each multiplies the remaining cost, and each step ships only after evals confirm quality held.",
          },
        ],
      },
      {
        id: "guardrails",
        heading: "Keep quality honest",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Record the current cost and quality on a fixed eval set as the baseline.",
              "Apply one lever at a time behind a flag.",
              "Re-run the eval set; compare quality and cost per successful outcome.",
              "Roll out gradually and watch user-facing signals: thumbs down, retries, escalations.",
              "Keep the old path available until the new one has proven itself.",
            ],
          },
          {
            type: "callout",
            tone: "tip",
            title: "Engineering time is a cost too",
            text: "Two days of work to save $50 a month is rarely worth it; two days to save thousands usually is. Rank levers by expected saving divided by effort, and revisit the list when traffic or provider prices change.",
          },
        ],
      },
      {
        id: "in-products",
        heading: "What this looks like in a real team",
        blocks: [
          {
            type: "p",
            text: "Mature AI teams have a cost dashboard per feature and tenant, a budget owner for each feature, and cost checks in their release process alongside eval checks. New features launch on a capable model to learn what good looks like, then move down the levers once traffic and evals exist. The aim is not the cheapest possible system, but the cheapest one that still meets the quality bar your users notice.",
          },
        ],
      },
    ],
    takeaways: [
      "Measure cost per feature, tenant and successful outcome before optimizing.",
      "Start with low-effort levers: trimming, output caps and prompt caching.",
      "Savings multiply: each lever acts on what the previous ones left.",
      "Gate every change with evals so cheaper never silently means worse.",
      "Weigh engineering effort against expected savings.",
    ],
  },
};

export default deepDives;
