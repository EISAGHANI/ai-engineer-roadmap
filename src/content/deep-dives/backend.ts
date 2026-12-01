import type { DeepDive } from "./types";

const deepDives: Record<string, DeepDive> = {
  "backend-02": {
    minutes: 5,
    intro:
      "Every HTTP response starts with a three-digit status code, and that one number tells the client, the retry logic, the load balancer and your dashboards what happened before anyone reads the body. As an AI engineer you live on both sides: your own API returns codes to apps and agents, and you consume codes from model providers that rate limit you, overload, or time out. Choosing the right code, and reacting correctly to the codes you receive, is what separates a backend that recovers on its own from one that silently double-charges, hammers a struggling provider, or reports \"all green\" while users see errors.",
    sections: [
      {
        id: "anatomy",
        heading: "What a response is made of",
        blocks: [
          {
            type: "p",
            text: "An HTTP response has three parts: a status line (`HTTP/1.1 429 Too Many Requests`), headers (`Content-Type`, `Retry-After`, `Cache-Control` and so on) and an optional body. The status code is the machine-readable verdict; the reason phrase after it is only for humans and clients should ignore it. Headers carry instructions about the response, and the body carries the details: the resource, or an error object that explains what went wrong.",
          },
          {
            type: "code",
            lang: "http",
            caption: "A rate-limited response: the code says what, the header says when, the body says why",
            source: `HTTP/1.1 429 Too Many Requests
Content-Type: application/json
Retry-After: 30

{
  "error": {
    "type": "rate_limited",
    "message": "You have used your 60 requests for this minute.",
    "request_id": "req_8f2c1a"
  }
}`,
          },
          {
            type: "p",
            text: "Notice the `request_id` in the body. When a user reports a problem, that id lets you jump straight to the matching log lines. Put one in every error response you return.",
          },
        ],
      },
      {
        id: "families",
        heading: "The five families and the codes you actually use",
        blocks: [
          {
            type: "p",
            text: "The first digit is the family. You do not need to memorise all of them: about fifteen codes cover nearly every API. The important skill is knowing whose fault each one signals, because that decides who has to act.",
          },
          {
            type: "table",
            headers: ["Code", "Meaning", "Who must act", "Retry?"],
            rows: [
              ["200 / 201 / 204", "OK / created / done, no body", "nobody", "n/a"],
              ["202 Accepted", "Work started, finish later", "client polls a job", "n/a"],
              ["301 / 304", "Moved / not modified (use cache)", "client follows", "n/a"],
              ["400 / 422", "Malformed request / failed validation", "client fixes input", "no"],
              ["401 / 403", "Not logged in / logged in but not allowed", "client re-authenticates or stops", "no (401: after refreshing token)"],
              ["404 / 409", "Not found / conflicts with current state", "client", "no"],
              ["429", "Too many requests", "client waits", "yes, after Retry-After"],
              ["500", "Unhandled bug on the server", "server team", "maybe once"],
              ["502 / 503 / 504", "Bad upstream / unavailable / upstream timeout", "server or provider", "yes, with backoff"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "4xx: the request is wrong",
                items: [
                  "Sending the same request again gives the same result",
                  "The body should say exactly which field or permission failed",
                  "Alert only on unusual spikes (a broken client release)",
                ],
              },
              right: {
                title: "5xx: the server failed",
                items: [
                  "The same request may succeed later",
                  "Hide internals; return a generic message plus a request id",
                  "Every 5xx counts against your error rate and SLO",
                ],
                highlight: true,
              },
              note: "429 is the special 4xx: the request is fine, the timing is not, so it is retryable.",
            },
            caption: "The first digit tells everyone downstream whether to fix the request or simply try again later.",
          },
        ],
      },
      {
        id: "choosing",
        heading: "Choosing the right code: a few tricky cases",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**401 vs 403.** No token, an expired token or a bad signature is 401: the client should log in or refresh. A valid user asking for something their plan or role does not allow is 403: logging in again will not help.",
              "**404 to hide existence.** If user A asks for user B's document, many APIs return 404 instead of 403 so attackers cannot probe which ids exist.",
              "**400 vs 422.** FastAPI returns 422 when the JSON parses but fails validation (a missing field, a too-long prompt). Use 400 for requests that make no sense at all, such as unparseable JSON or contradictory parameters.",
              "**409 Conflict** for state clashes: renaming a document to a name that is already taken, or a second request using an idempotency key whose first request is still running.",
              "**202 Accepted** when you queue slow work, like ingesting a large PDF, and return a job id instead of a result.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Never 200 with an error inside",
            text: "Returning `200 OK` with `{\"error\": \"failed\"}` breaks every tool that trusts the status: retries never fire, caches may store the failure, and your error-rate graph stays flat while users suffer.",
          },
        ],
      },
      {
        id: "reacting",
        heading: "Reacting to codes you receive",
        blocks: [
          {
            type: "p",
            text: "When your backend calls a model provider, a vector database or a payment API, you are the client. A good client branches on the family first. Success: parse the body. 4xx except 429: log it and surface a clear error, because repeating it is pointless and can even get your key flagged. 429 and 5xx: wait and retry with backoff, honouring `Retry-After` when it is present. Model providers add their own variants; for example, Anthropic uses 529 to signal that the API is temporarily overloaded, which you treat like 503.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Branching on the status family with httpx",
            source: `import httpx

RETRYABLE = {429, 500, 502, 503, 504, 529}

async def call_tool_api(client: httpx.AsyncClient, payload: dict) -> dict:
    resp = await client.post("/v1/extract", json=payload, timeout=30)
    if resp.is_success:
        return resp.json()
    if resp.status_code in RETRYABLE:
        wait = float(resp.headers.get("Retry-After", "2"))
        raise TransientError(resp.status_code, wait)   # handled by the retry layer
    # Other 4xx: our request is wrong; retrying will not help
    raise PermanentError(resp.status_code, resp.text[:500])`,
          },
        ],
      },
      {
        id: "ai-backends",
        heading: "Status codes in AI backends",
        blocks: [
          {
            type: "p",
            text: "LLM work bends a few HTTP habits. Long generations can exceed a load balancer's idle timeout, which then returns 504 even though your code is still running; that is a sign to stream or move the work to a background job. When you stream, the status line is sent before the first token, so a failure halfway through cannot change the 200 that was already sent. You must report it inside the stream instead, as an error event. And because a provider outage is not your user's fault, translate provider failures into a clean 503 with a retry hint rather than leaking a raw stack trace as a 500.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Return 429 with `Retry-After` when a user hits their token or spend limit.",
              "Map provider 429/529/503 to your own 503 so clients know to back off.",
              "Count 5xx separately per upstream (model, vector DB, storage) on your dashboards.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "The first digit says whose problem it is: 2xx fine, 4xx client, 5xx server.",
      "401 means \"who are you?\", 403 means \"you may not\"; they need different client reactions.",
      "Retry 429 and 5xx with backoff; never blindly retry other 4xx.",
      "Every error body should include a machine-readable type and a request id.",
      "Once a stream has started, errors must travel inside the stream, not in the status code.",
    ],
  },

  "backend-03": {
    minutes: 5,
    intro:
      "Async and await let one Python process juggle many slow operations at once. Most of an AI request is waiting: for the model to answer, for the vector database, for Postgres, for an external tool. With async code, the time one request spends waiting is used to make progress on others. This is why FastAPI on an async server can hold hundreds of open LLM calls in a single process, and why one careless blocking call can freeze all of them. This deep dive explains the event loop, shows how to run calls concurrently and safely cap them, and lists the mistakes that quietly kill throughput.",
    sections: [
      {
        id: "event-loop",
        heading: "How the event loop actually works",
        blocks: [
          {
            type: "p",
            text: "An `async def` function is a coroutine: calling it does not run it, it creates an object the event loop can run. When the coroutine reaches `await` on something that is not ready (a socket waiting for bytes), it hands control back to the loop. The loop then resumes any other coroutine whose data has arrived. There is still only one thread executing Python at a time; the gain comes from never sitting idle while waiting on the network.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Request A", "Event loop", "Request B", "LLM API"],
              steps: [
                { from: 0, to: 3, label: "await messages.create()" },
                { from: 0, to: 1, label: "suspended, yields" },
                { from: 1, to: 2, label: "run B meanwhile" },
                { from: 2, to: 3, label: "await create()" },
                { from: 3, to: 1, label: "A's answer arrives", reply: true },
                { from: 1, to: 0, label: "resume A" },
              ],
            },
            caption: "While request A waits for the model, the loop runs request B. Neither waits for the other, yet only one thread is used.",
          },
          {
            type: "p",
            text: "This also means async is cooperative. A coroutine only gives up control at an `await`. Code that computes for two seconds without awaiting, or calls a blocking library, keeps the loop busy and every other request stalls behind it.",
          },
        ],
      },
      {
        id: "concurrency",
        heading: "Running calls concurrently, with a cap",
        blocks: [
          {
            type: "p",
            text: "Writing `await` in a loop is still sequential: each call starts only after the previous one finished. To overlap them, create all the coroutines and await them together with `asyncio.gather` (or a `TaskGroup` in Python 3.11+). Ten two-second LLM calls then take roughly two seconds instead of twenty. But firing a thousand at once will hit the provider's rate limit, so cap concurrency with a semaphore.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Embed many chunks concurrently, at most 8 in flight, each with a timeout",
            source: `import asyncio
from openai import AsyncOpenAI

client = AsyncOpenAI()
limit = asyncio.Semaphore(8)            # at most 8 requests in flight

async def embed(chunk: str) -> list[float]:
    async with limit:                   # waits here if 8 are already running
        async with asyncio.timeout(20): # Python 3.11+: cancel if it hangs
            resp = await client.embeddings.create(
                model="text-embedding-3-small", input=chunk
            )
    return resp.data[0].embedding

async def embed_all(chunks: list[str]) -> list[list[float]]:
    # return_exceptions=True keeps one failure from discarding all results
    results = await asyncio.gather(*(embed(c) for c in chunks), return_exceptions=True)
    failed = [i for i, r in enumerate(results) if isinstance(r, Exception)]
    if failed:
        print(f"{len(failed)} chunks failed, retry them later")
    return results`,
          },
          {
            type: "callout",
            tone: "tip",
            text: "In practice, send many inputs per embeddings request when the API supports batching; combine batching with a small semaphore instead of one request per chunk.",
          },
        ],
      },
      {
        id: "blocking",
        heading: "The blocking-call trap",
        blocks: [
          {
            type: "p",
            text: "The most common async bug is a synchronous library hidden inside an `async def`. It works in development with one user, then under load every request becomes slow at the same time. Swap each blocking tool for its async counterpart, or push it onto a thread.",
          },
          {
            type: "table",
            headers: ["Blocks the loop", "Use instead"],
            rows: [
              ["`requests.get(...)`", "`httpx.AsyncClient` or `aiohttp`"],
              ["`time.sleep(2)`", "`await asyncio.sleep(2)`"],
              ["`psycopg2` / sync SQLAlchemy session", "`asyncpg`, psycopg 3 async, or SQLAlchemy `AsyncSession`"],
              ["Sync SDK client (`Anthropic()`)", "Async client (`AsyncAnthropic()`)"],
              ["Parsing a PDF, tokenizing a big file", "`await asyncio.to_thread(parse, path)` or a worker process"],
            ],
          },
          {
            type: "p",
            text: "FastAPI helps a little: a route declared with plain `def` runs in a thread pool, so blocking code there does not freeze the loop. The danger is specifically blocking code inside `async def` routes. Pick one style per route and be deliberate about it.",
          },
        ],
      },
      {
        id: "cancellation",
        heading: "Timeouts and cancellation",
        blocks: [
          {
            type: "p",
            text: "Every await on the network needs a time limit, or one hung connection holds a slot forever. When a timeout fires, asyncio cancels the task by raising `CancelledError` at its current await. Use `try/finally` or `async with` so connections and semaphores are released, and do not swallow `CancelledError`: re-raise it so cancellation can finish.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Catch a bare `except Exception` around awaits and silently continue; you may hide real failures.",
              "Create tasks with `asyncio.create_task` and drop the reference; keep it, or the task can be garbage collected and its errors lost.",
              "Expect async to speed up CPU-heavy work such as local model inference; that needs processes or a GPU server.",
            ],
          },
        ],
      },
      {
        id: "ai-use",
        heading: "Where async pays off in AI systems",
        blocks: [
          {
            type: "p",
            text: "RAG pipelines fan out naturally: embed the question, then query the vector store and a keyword index in parallel, then call the model. Agents run independent tool calls concurrently. Evaluation scripts score hundreds of examples with a semaphore matching your rate limit. Streaming endpoints hold a connection open for many seconds per user, which only scales if waiting is cheap. In all of these, the pattern is the same: overlap the waits, bound the concurrency, and give every call a timeout.",
          },
        ],
      },
    ],
    takeaways: [
      "Async overlaps waiting; it does not make computation faster.",
      "A coroutine only yields at `await`, so one blocking call stalls every request.",
      "Use `gather` or `TaskGroup` for concurrency and a semaphore to respect rate limits.",
      "Give every network await a timeout and let cancellation propagate.",
      "Offload CPU-heavy work to threads or worker processes.",
    ],
  },

  "backend-04": {
    minutes: 5,
    intro:
      "Server-Sent Events (SSE) let your server push a series of messages to the browser over one ordinary HTTP response that stays open. It is how chat interfaces show the answer word by word: the model generates tokens over several seconds, and SSE delivers each piece the moment it exists. For an AI engineer, SSE is the default way to stream LLM output, agent progress and long job updates, because it is plain HTTP, simple to implement and works through most infrastructure. This deep dive covers the wire format, a structured event design, the proxy and disconnect problems you will hit, and how errors work once a stream has started.",
    sections: [
      {
        id: "wire-format",
        heading: "The wire format in one minute",
        blocks: [
          {
            type: "p",
            text: "The response has `Content-Type: text/event-stream` and is never \"finished\" until the server closes it. The body is UTF-8 text made of events separated by a blank line. Each event is a few `field: value` lines. That is the whole protocol.",
          },
          {
            type: "table",
            headers: ["Field", "Purpose", "Example"],
            rows: [
              ["`data:`", "The payload; several data lines are joined with newlines", "`data: {\"text\":\"Hel\"}`"],
              ["`event:`", "Event type, so the client can route it", "`event: tool_call`"],
              ["`id:`", "Position, sent back as `Last-Event-ID` on reconnect", "`id: 17`"],
              ["`retry:`", "Reconnect delay in milliseconds", "`retry: 3000`"],
              ["`: comment`", "Ignored by clients; useful as a keep-alive ping", "`: ping`"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Browser", "Your API", "LLM provider"],
              steps: [
                { from: 0, to: 1, label: "POST /v1/chat (Accept: SSE)" },
                { from: 1, to: 2, label: "stream=true request" },
                { from: 1, to: 0, label: "200 + headers, stream open", reply: true },
                { from: 2, to: 1, label: "token chunks", reply: true },
                { from: 1, to: 0, label: "event: delta (repeated)", reply: true },
                { from: 1, to: 0, label: "event: done + usage", reply: true },
              ],
            },
            caption: "Your API sits between the provider stream and the browser stream, translating chunks into your own event types as they arrive.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "A worked example with typed JSON events",
        blocks: [
          {
            type: "p",
            text: "Sending raw text in `data:` breaks as soon as a token contains a newline. Send one small JSON object per event instead, and use `event:` names so the frontend can handle text, tool activity, errors and the final summary differently.",
          },
          {
            type: "code",
            lang: "python",
            caption: "FastAPI SSE endpoint with event types, disconnect checks and a final usage event",
            source: `import json
from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse
from anthropic import AsyncAnthropic

app = FastAPI()
client = AsyncAnthropic()

def sse(event: str, data: dict) -> str:
    return f"event: {event}\\ndata: {json.dumps(data)}\\n\\n"

@app.post("/v1/chat")
async def chat(body: ChatIn, request: Request):
    async def events():
        try:
            async with client.messages.stream(
                model="claude-haiku-5-5", max_tokens=800,
                messages=[{"role": "user", "content": body.question}],
            ) as stream:
                async for text in stream.text_stream:
                    if await request.is_disconnected():
                        return                      # user left: stop paying for tokens
                    yield sse("delta", {"text": text})
                final = await stream.get_final_message()
            yield sse("done", {"output_tokens": final.usage.output_tokens})
        except Exception:
            yield sse("error", {"message": "Generation failed, please retry"})

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache",
                                      "X-Accel-Buffering": "no"})   # nginx: don't buffer`,
          },
          {
            type: "p",
            text: "On the frontend, the built-in `EventSource` only supports GET requests and cannot send custom headers such as `Authorization`. Chat endpoints usually need POST with a JSON body, so most apps read the stream with `fetch` and a `ReadableStream` reader (or a small helper library) and parse the `event:`/`data:` lines themselves.",
          },
        ],
      },
      {
        id: "infrastructure",
        heading: "Making it survive proxies and disconnects",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Disable response buffering on every proxy in the path; otherwise users see nothing, then the whole answer at once.",
              "Send a comment line such as `: ping` every 15 seconds or so during long pauses (tool calls, retrieval) so idle timeouts don't cut the connection.",
              "Check for client disconnects and cancel the upstream generation.",
              "Disable compression for the stream route if your middleware batches compressed output.",
              "Include `id:` values if you want resumable streams, and use the `Last-Event-ID` header on reconnect to continue.",
            ],
          },
        ],
      },
      {
        id: "errors",
        heading: "Errors after the stream has started",
        blocks: [
          {
            type: "p",
            text: "By the time the first token is sent, the client has already received `200 OK`. If the provider fails halfway, you cannot change the status code. Your protocol therefore needs an explicit `error` event and an explicit `done` event. A stream that simply ends without `done` should be treated by the client as interrupted, not as a complete answer. Validate input, check auth and check rate limits before you start streaming, so those failures can still use proper 4xx codes.",
          },
          {
            type: "callout",
            tone: "warn",
            text: "Save the assistant message to the database when the stream finishes (or is cut off), not only when the client confirms receipt. Otherwise a closed tab means the conversation history loses an answer you already paid for.",
          },
        ],
      },
      {
        id: "when-sse",
        heading: "When SSE is the right tool",
        blocks: [
          {
            type: "p",
            text: "Choose SSE when data flows mainly from server to client: LLM token streams, agent step updates (\"searching documents\", \"calling tool\"), progress of an ingestion job, notifications. The user's next message is simply a new HTTP request. Move to WebSockets only when the client must send frequent messages during the same session, such as live audio or interrupting a voice agent mid-sentence.",
          },
        ],
      },
    ],
    takeaways: [
      "SSE is one long HTTP response of `event:`/`data:` blocks separated by blank lines.",
      "Send JSON per event with event types; raw text breaks on newlines.",
      "Turn off proxy buffering and send keep-alive comments.",
      "Errors mid-stream must be events, because the 200 is already sent.",
      "Stop generating when the client disconnects.",
    ],
  },

  "backend-05": {
    minutes: 5,
    intro:
      "A WebSocket turns one HTTP request into a long-lived, two-way channel: after a short handshake, client and server can each send messages whenever they like. That matters for AI features where the user talks while the model talks, such as voice assistants streaming audio both ways, a user pressing \"stop\" during a long agent run, or several people editing a document with an AI collaborator. WebSockets give you that freedom at a price: you now own connection state, reconnection, heartbeats, authentication outside normal requests, and scaling servers that remember who is connected. This deep dive shows how the protocol works and how to design around those costs.",
    sections: [
      {
        id: "handshake",
        heading: "From HTTP request to open socket",
        blocks: [
          {
            type: "p",
            text: "The client sends a normal GET with `Upgrade: websocket` and a random `Sec-WebSocket-Key`. If the server agrees, it replies `101 Switching Protocols`, and from then on the TCP connection speaks the WebSocket framing protocol instead of HTTP. Messages are frames, either text (usually JSON) or binary (audio, images). Either side can send ping and pong control frames, and either side can close with a close code such as 1000 (normal) or 1008 (policy violation).",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Client", "Server", "LLM / voice model"],
              steps: [
                { from: 0, to: 1, label: "GET /v1/live, Upgrade: websocket" },
                { from: 1, to: 0, label: "101 Switching Protocols", reply: true },
                { from: 0, to: 1, label: "{type: auth, ticket}" },
                { from: 0, to: 1, label: "binary audio frames" },
                { from: 1, to: 2, label: "stream audio in" },
                { from: 1, to: 0, label: "partial transcript + reply audio", reply: true },
                { from: 0, to: 1, label: "{type: interrupt}" },
                { from: 1, to: 1, label: "cancel the running generation" },
              ],
            },
            caption: "Both directions are active at the same time: the client keeps sending audio and can interrupt while the server is still answering.",
          },
        ],
      },
      {
        id: "protocol-design",
        heading: "Design your own message protocol",
        blocks: [
          {
            type: "p",
            text: "WebSockets give you a pipe, not an API. There are no URLs, methods or status codes per message, so you define them. A tidy approach is a small set of typed JSON messages, each with a `type`, an optional client-chosen `id` to correlate replies, and a payload. Validate every incoming message just like a request body.",
          },
          {
            type: "code",
            lang: "json",
            caption: "A minimal message vocabulary for a live assistant",
            source: `// client -> server
{ "type": "auth",      "ticket": "wst_4f9a..." }
{ "type": "ask",       "id": "m1", "text": "Summarise the Q3 report" }
{ "type": "interrupt", "id": "m1" }

// server -> client
{ "type": "delta",  "id": "m1", "text": "Revenue grew" }
{ "type": "status", "id": "m1", "step": "searching_documents" }
{ "type": "done",   "id": "m1", "output_tokens": 412 }
{ "type": "error",  "id": "m1", "code": "rate_limited", "retry_after": 20 }`,
          },
        ],
      },
      {
        id: "auth",
        heading: "Authentication without request headers",
        blocks: [
          {
            type: "p",
            text: "The browser's `WebSocket` API cannot set custom headers, so the usual `Authorization: Bearer` header is not available. Common options: rely on a secure session cookie sent with the handshake (and check the `Origin` header), or have the client first fetch a short-lived, single-use ticket over normal authenticated HTTP and send it in the first message. Putting a long-lived JWT in the query string works but leaks into logs. After authentication, still check permissions per message: a socket can live for hours, and the user's access might change.",
          },
          {
            type: "callout",
            tone: "warn",
            text: "Close unauthenticated sockets quickly. A server that accepts connections and waits forever for an auth message is easy to exhaust with idle connections.",
          },
        ],
      },
      {
        id: "operations",
        heading: "Running WebSockets in production",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Heartbeats.** Send pings at a fixed interval and drop connections that stop answering; load balancers and mobile networks silently kill idle connections.",
              "**Reconnection.** Clients must reconnect with backoff and resume, for example by sending the last message id they saw.",
              "**State lives in memory.** A user's socket is on one specific server. To push a message from a background worker, publish it to Redis pub/sub (or similar) and let whichever server holds the socket deliver it.",
              "**Deploys drop connections.** Rolling restarts close every socket on a server; plan for it rather than treating it as an error.",
              "**Backpressure.** If a slow client cannot keep up, buffers grow; cap the outgoing queue and disconnect clients that fall too far behind.",
            ],
          },
        ],
      },
      {
        id: "sse-or-ws",
        heading: "SSE or WebSockets?",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "SSE",
                items: [
                  "Server to client only; client sends new HTTP requests",
                  "Plain HTTP: normal auth headers, proxies, logs",
                  "Text only",
                  "Ideal for token streaming and progress updates",
                ],
              },
              right: {
                title: "WebSockets",
                items: [
                  "Both sides send at any time on one connection",
                  "Custom protocol, custom auth, stateful servers",
                  "Text and binary frames (audio, images)",
                  "Ideal for voice, interruptions, collaboration",
                ],
                highlight: true,
              },
              note: "Start with SSE; switch when the client truly needs to talk during the stream.",
            },
            caption: "Most chat apps stream with SSE and send each new message as a normal POST. WebSockets earn their complexity when input and output overlap in time.",
          },
        ],
      },
    ],
    takeaways: [
      "A WebSocket is an HTTP request upgraded (101) into a two-way message channel.",
      "You must design the message protocol: types, ids, errors and done markers.",
      "Browsers cannot send auth headers on WebSockets; use cookies or short-lived tickets.",
      "Plan for heartbeats, reconnects and a pub/sub layer across servers.",
      "Prefer SSE unless the client must send data while the server is streaming.",
    ],
  },

  "backend-06": {
    minutes: 5,
    intro:
      "A JSON Web Token (JWT) is a compact, signed string that says \"this is user 123, in tenant acme, valid until 14:15\". Your API can check that claim on every request by verifying the signature, without asking the database who the user is. For AI backends that matters beyond login: the tenant id in the token decides which documents retrieval may touch, roles decide which tools an agent may call, and service-to-service tokens let your workers call your own APIs. This deep dive takes a token apart, shows a proper verification dependency in FastAPI, and covers expiry, refresh, revocation and storage, which is where most JWT mistakes happen.",
    sections: [
      {
        id: "structure",
        heading: "Three parts, separated by dots",
        blocks: [
          {
            type: "p",
            text: "A JWT looks like `xxxxx.yyyyy.zzzzz`. The first part is a base64url-encoded JSON header naming the algorithm (`{\"alg\":\"RS256\",\"typ\":\"JWT\",\"kid\":\"key-2026-11\"}`). The second is the payload with claims. The third is a signature computed over the first two with a key. Change a single character of the payload and the signature no longer matches. But encoding is not encryption: anyone holding the token can decode and read the payload.",
          },
          {
            type: "table",
            headers: ["Claim", "Meaning", "Check it?"],
            rows: [
              ["`sub`", "Subject: the user or service id", "use it as the identity"],
              ["`exp`", "Expiry time (seconds since epoch)", "always"],
              ["`iat` / `nbf`", "Issued at / not valid before", "libraries check `nbf` automatically"],
              ["`iss`", "Who issued the token", "yes, against your expected issuer"],
              ["`aud`", "Which API the token is meant for", "yes, so tokens for other services are rejected"],
              ["custom (`tenant`, `roles`)", "Your app's authorization data", "trust only after verifying the signature"],
            ],
          },
        ],
      },
      {
        id: "verify",
        heading: "Verifying tokens in FastAPI",
        blocks: [
          {
            type: "p",
            text: "With symmetric signing (HS256) the same secret signs and verifies, so every service that verifies could also forge tokens. With asymmetric signing (RS256, ES256) an identity provider signs with a private key and your APIs verify with public keys, usually fetched from a JWKS endpoint and selected by `kid`. Most setups with an external identity provider (Auth0, Cognito, Entra ID, Keycloak) use the asymmetric form.",
          },
          {
            type: "code",
            lang: "python",
            caption: "A reusable dependency: verify signature, algorithm, expiry, issuer and audience",
            source: `import jwt                                   # PyJWT
from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

jwks = jwt.PyJWKClient(settings.jwks_url)    # caches the provider's public keys
bearer = HTTPBearer()

class Principal(BaseModel):
    user_id: str
    tenant: str
    roles: list[str] = []

def current_principal(cred: HTTPAuthorizationCredentials = Depends(bearer)) -> Principal:
    try:
        key = jwks.get_signing_key_from_jwt(cred.credentials).key
        claims = jwt.decode(
            cred.credentials, key,
            algorithms=["RS256"],             # pin it; never trust the header's alg
            audience="api.example.com",
            issuer=settings.issuer,
        )
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired token",
                            headers={"WWW-Authenticate": "Bearer"})
    return Principal(user_id=claims["sub"], tenant=claims["tenant"],
                     roles=claims.get("roles", []))

@app.post("/v1/search")
async def search(q: SearchIn, me: Principal = Depends(current_principal)):
    return await retrieve(q.text, tenant=me.tenant)   # tenant from the token, not the body`,
          },
        ],
      },
      {
        id: "lifecycle",
        heading: "Expiry, refresh and revocation",
        blocks: [
          {
            type: "p",
            text: "Stateless verification has a downside: a valid token stays valid until `exp`, even if you ban the user. The standard answer is a short-lived access token (minutes) paired with a longer-lived refresh token that is stored server-side and can be revoked. When the access token expires, the client trades the refresh token for a new one; at that moment you check whether the user is still allowed.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Login", sub: "password, SSO or OAuth" },
                { label: "Access token", sub: "short-lived, sent on every call", highlight: true },
                { label: "401 when expired" },
                { label: "Refresh endpoint", sub: "checks revocation in DB" },
                { label: "New access token" },
              ],
              edges: ["issues", "expires", "client calls", "if still valid"],
              note: "Only the refresh step touches the database; normal calls verify the signature alone.",
            },
            caption: "Short access tokens keep revocation delays small, while refresh tokens avoid asking users to log in every few minutes.",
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
              "Decode without verifying (`verify_signature: False`) \"just for now\" and ship it.",
              "Let the token header choose the algorithm; pin the list of allowed algorithms.",
              "Store tokens in `localStorage` in apps vulnerable to XSS; prefer `HttpOnly`, `Secure` cookies for browser sessions, with CSRF protection.",
              "Put emails, API keys or other sensitive data in the payload; it is readable by anyone.",
              "Read the tenant or user id from the request body when the token already proves it.",
            ],
          },
        ],
      },
      {
        id: "ai-backends",
        heading: "JWTs in AI systems",
        blocks: [
          {
            type: "p",
            text: "In a multi-tenant RAG app, the verified `tenant` claim should flow into every retrieval filter, cache key and log line, so a prompt can never pull another customer's chunks. When an agent calls internal tools, pass along the user's identity (or a narrower token derived from it) rather than a powerful service account, so tools enforce the same permissions the user has. Background workers that call your APIs can use their own service tokens with a distinct `sub` and limited roles, which makes audit logs clear about whether a human or a job did something.",
          },
        ],
      },
    ],
    takeaways: [
      "A JWT is header.payload.signature; the payload is readable, only tamper-proof.",
      "Always verify signature, pinned algorithm, expiry, issuer and audience.",
      "Keep access tokens short and use revocable refresh tokens.",
      "Take tenant and user ids from the verified token, never from the request body.",
    ],
  },

  "backend-07": {
    minutes: 6,
    intro:
      "OAuth 2.0 is the standard way for one app to get limited, revocable access to a user's account on another service, without ever seeing that user's password. It powers \"Sign in with Google\" (together with OpenID Connect) and, more importantly for AI engineers, every connector that lets an assistant read a user's Drive, post to their Slack or open issues on their GitHub. Model Context Protocol servers also base their authorization on OAuth. This deep dive names the four roles, walks through the authorization code flow with PKCE step by step, explains scopes and the different token types, and shows how to store and use tokens safely when an agent acts on a user's behalf.",
    sections: [
      {
        id: "roles",
        heading: "Four roles, one goal: a scoped access token",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Resource owner:** the user who owns the data (their Google Drive).",
              "**Client:** your app, which wants access.",
              "**Authorization server:** the provider's login and consent service, which issues tokens.",
              "**Resource server:** the provider's API (the Drive API) that accepts those tokens.",
            ],
          },
          {
            type: "p",
            text: "The whole dance exists so the user types their password only into the authorization server, approves a specific list of permissions (scopes), and your app ends up holding an access token limited to those scopes. The user can revoke that access later from the provider's settings page without changing their password.",
          },
          {
            type: "callout",
            tone: "tip",
            title: "OAuth vs OpenID Connect",
            text: "OAuth 2.0 answers \"what may this app access?\" (authorization). OpenID Connect is a layer on top that answers \"who is this user?\" (authentication) by adding an ID token, a signed JWT with claims like `sub` and `email`. \"Sign in with Google\" is OIDC; \"let the assistant read my Drive\" is OAuth scopes.",
          },
        ],
      },
      {
        id: "code-flow",
        heading: "The authorization code flow with PKCE, step by step",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Browser", "Your backend", "Auth server", "Provider API"],
              steps: [
                { from: 1, to: 0, label: "redirect + challenge", reply: true },
                { from: 0, to: 2, label: "user logs in, approves scopes" },
                { from: 2, to: 0, label: "302 back with ?code&state", reply: true },
                { from: 0, to: 1, label: "GET /callback?code" },
                { from: 1, to: 2, label: "POST /token + verifier" },
                { from: 2, to: 1, label: "access + refresh token", reply: true },
                { from: 1, to: 3, label: "API call with Bearer token" },
              ],
            },
            caption: "The code travels through the browser, but the tokens are fetched directly by your backend. PKCE proves the backend that redeems the code is the one that started the flow.",
          },
          {
            type: "p",
            text: "PKCE (Proof Key for Code Exchange) works like this: before redirecting, your app creates a random `code_verifier` and sends only its SHA-256 hash, the `code_challenge`. When exchanging the code, it sends the original verifier. An attacker who intercepts the code cannot redeem it without the verifier. The `state` parameter is a separate random value you check on return, which blocks cross-site request forgery on the callback.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Generating PKCE values and exchanging the code (what libraries like Authlib do for you)",
            source: `import base64, hashlib, secrets
import httpx

def make_pkce() -> tuple[str, str]:
    verifier = secrets.token_urlsafe(64)                       # keep server-side, per login
    digest = hashlib.sha256(verifier.encode()).digest()
    challenge = base64.urlsafe_b64encode(digest).rstrip(b"=").decode()
    return verifier, challenge

async def exchange_code(code: str, verifier: str) -> dict:
    async with httpx.AsyncClient() as http:
        resp = await http.post(settings.token_url, data={
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": "https://app.example.com/auth/callback",
            "client_id": settings.client_id,
            "client_secret": settings.client_secret,   # confidential clients only
            "code_verifier": verifier,
        })
    resp.raise_for_status()
    return resp.json()   # access_token, expires_in, refresh_token?, scope, id_token?`,
          },
        ],
      },
      {
        id: "tokens-scopes",
        heading: "Scopes and token types",
        blocks: [
          {
            type: "table",
            headers: ["Token", "Lifetime", "Used for"],
            rows: [
              ["Access token", "Short (often around an hour)", "Calling the provider API as the user"],
              ["Refresh token", "Long, until revoked", "Getting new access tokens without asking the user again"],
              ["ID token (OIDC)", "Short", "Proving who logged in; read once at login, not sent to APIs"],
            ],
          },
          {
            type: "p",
            text: "Request the narrowest scopes that make the feature work, for example a read-only Drive scope for a document Q&A connector instead of full Drive access. Users see the list on the consent screen, and the scopes cap the damage if a token leaks. If a later feature needs more, ask for the extra scope at that moment (incremental authorization) instead of front-loading everything.",
          },
        ],
      },
      {
        id: "other-flows",
        heading: "Other flows you will meet",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Client credentials:** machine-to-machine, no user involved. Your ingestion worker gets a token for an internal API with its own client id and secret.",
              "**Device authorization:** for CLIs and TVs; the user approves on their phone by entering a short code.",
              "**Implicit and password grants:** legacy. Current guidance (OAuth 2.1 and security best practices) drops them in favour of code flow with PKCE.",
            ],
          },
        ],
      },
      {
        id: "agents",
        heading: "OAuth when an agent acts for the user",
        blocks: [
          {
            type: "p",
            text: "Connectors turn tokens into long-lived, powerful credentials sitting in your database. Treat them like passwords: encrypt refresh tokens at rest, scope them per user and per tenant, and never put them in prompts or logs. Your agent's tool layer should look up the token for the current user at call time, refresh it if expired, and handle `invalid_grant` (revoked or expired refresh token) by asking the user to reconnect instead of failing mysteriously. Remember the model is not a security boundary: a prompt injection can ask the agent to misuse any scope it has, so least privilege on scopes is your real protection.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Validate `state` and use PKCE on every flow, even for confidential server apps.",
              "Register exact redirect URIs; never allow wildcard redirects.",
              "Show users which connectors are active and let them disconnect, revoking tokens at the provider too.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "OAuth gives your app scoped, revocable access without the user's password.",
      "Use the authorization code flow with PKCE and a checked `state` value.",
      "OAuth is for access; OpenID Connect adds the ID token for login.",
      "Ask for minimal scopes, since a hijacked agent can use everything you were granted.",
      "Encrypt refresh tokens and handle revoked access by asking users to reconnect.",
    ],
  },

  "backend-08": {
    minutes: 5,
    intro:
      "\"SQL or NoSQL?\" is really the question \"what shape is my data, and how will I read and write it?\". Relational databases store rows in tables with a fixed schema and let you join and aggregate across everything. NoSQL is a family of alternatives (document, key-value, wide-column, graph) that each trade some of that flexibility of querying for flexibility of shape or for very large scale on specific access patterns. An AI product typically has users, tenants, conversations, documents, chunks, embeddings, usage records and caches, and they do not all want the same store. This deep dive compares the models, works through a chat app schema, and gives you a practical decision rule.",
    sections: [
      {
        id: "models",
        heading: "The main data models",
        blocks: [
          {
            type: "table",
            headers: ["Model", "Examples", "Great at", "Weak at"],
            rows: [
              ["Relational", "PostgreSQL, MySQL, SQLite", "Joins, constraints, transactions, ad hoc reports", "Very high write volumes on one node"],
              ["Document", "MongoDB, Firestore", "Nested records read and written as a whole", "Queries across many documents, joins"],
              ["Key-value", "Redis, DynamoDB", "Very fast reads by known key", "Anything you didn't plan a key for"],
              ["Wide-column", "Cassandra, Bigtable", "Huge append-heavy time series", "Flexible queries, transactions"],
              ["Graph", "Neo4j", "Multi-hop relationship queries", "Bulk tabular analytics"],
              ["Vector", "pgvector, Qdrant, Pinecone", "Nearest-neighbour search on embeddings", "Being your source of truth"],
            ],
          },
          {
            type: "p",
            text: "A useful mental model: SQL designs around the data and lets you ask new questions later; most NoSQL stores design around the queries you already know and make unplanned questions expensive.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: storing chats in Postgres",
        blocks: [
          {
            type: "p",
            text: "A chat assistant has tenants, users, conversations and messages. The relationships are real (a message belongs to a conversation which belongs to a user), and you will want reports like \"tokens per tenant this month\". That is relational. But each message also carries semi-structured extras that change often: tool calls, citations, model settings. Postgres handles both with `JSONB` columns.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "Relational core with JSONB for the parts whose shape keeps changing",
            source: `CREATE TABLE conversations (
  id         BIGSERIAL PRIMARY KEY,
  tenant_id  BIGINT NOT NULL REFERENCES tenants(id),
  user_id    BIGINT NOT NULL REFERENCES users(id),
  title      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE messages (
  id              BIGSERIAL PRIMARY KEY,
  conversation_id BIGINT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'tool')),
  content         TEXT NOT NULL,
  extras          JSONB NOT NULL DEFAULT '{}',   -- tool calls, citations, settings
  input_tokens    INT,
  output_tokens   INT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A report across everything, impossible to plan for with key lookups alone
SELECT c.tenant_id, sum(m.output_tokens) AS out_tokens
FROM messages m JOIN conversations c ON c.id = m.conversation_id
WHERE m.created_at >= date_trunc('month', now())
GROUP BY c.tenant_id;

-- Query inside the flexible part when needed
SELECT id FROM messages WHERE extras @> '{"tool": "web_search"}';`,
          },
        ],
      },
      {
        id: "choose",
        heading: "When to reach for NoSQL",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Default: Postgres",
                items: [
                  "Data has relations and you need consistent updates",
                  "You will ask questions you can't predict yet",
                  "Billing, credits, permissions, audit trails",
                  "Embeddings with pgvector at moderate scale",
                ],
                highlight: true,
              },
              right: {
                title: "Add a NoSQL store when",
                items: [
                  "Data is ephemeral and keyed (cache, sessions, rate counters)",
                  "One access pattern at huge scale (event logs, telemetry)",
                  "Vector search outgrows what your Postgres setup handles",
                  "A managed serverless store fits ops constraints",
                ],
              },
              note: "Most teams run one relational source of truth plus purpose-built stores beside it.",
            },
            caption: "Start relational and add specialised stores for specific jobs, rather than choosing one database for everything up front.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Schemaless is not schema-free",
            text: "A document store will accept any shape, so your code ends up handling every shape that was ever written. Old documents without a new field, typos in field names and half-migrated records become application bugs. If you go document-based, validate on write (for example with Pydantic) and version your document format.",
          },
        ],
      },
      {
        id: "consistency",
        heading: "Consistency and scaling trade-offs",
        blocks: [
          {
            type: "p",
            text: "Relational databases give you multi-row transactions and constraints (foreign keys, unique, check) enforced by the database itself. Many distributed NoSQL systems scale writes by partitioning data across nodes, and in exchange offer weaker guarantees: transactions limited to one partition or item, or eventual consistency where a read just after a write may return old data. Neither is better in general; the question is whether your feature can tolerate it. A chat transcript briefly lagging is fine. A credit balance that can be spent twice is not.",
          },
        ],
      },
      {
        id: "ai-stack",
        heading: "A typical AI backend's data stores",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Postgres:** users, tenants, conversations, documents, chunk metadata, usage and billing, often embeddings via pgvector too.",
              "**Object storage (S3):** the original files and large artifacts; the database stores only keys.",
              "**Redis:** caches, rate-limit counters, job queues, short-lived session state.",
              "**Dedicated vector database:** when you have very large collections or need features your Postgres setup lacks; keep the chunk text and metadata linked back to Postgres ids.",
            ],
          },
          {
            type: "p",
            text: "Whatever you add, decide which store is the source of truth for each piece of data, and treat the others as derived copies you can rebuild. Vector indexes and caches should always be rebuildable from Postgres and S3.",
          },
        ],
      },
    ],
    takeaways: [
      "Choose by data shape and access patterns, not by hype or imagined scale.",
      "Postgres with JSONB and pgvector covers most AI apps' needs.",
      "NoSQL stores optimise for known queries; unplanned questions get expensive.",
      "Schemaless storage moves validation into your code, so validate on write.",
      "Keep one source of truth and treat caches and vector indexes as rebuildable copies.",
    ],
  },

  "backend-09": {
    minutes: 5,
    intro:
      "An index is a separate, sorted data structure that lets the database jump to matching rows instead of reading the whole table. With the right index, a query on millions of rows takes a millisecond; without it, the same query can take seconds and grow slower every week as data piles up. AI backends are full of index-hungry queries: \"this tenant's recent documents\", \"chunks for document 42\", \"messages in this conversation\", plus vector similarity search, which needs its own special indexes. This deep dive explains how a B-tree index finds rows, how composite indexes are used, how to read a query plan, and how vector indexes differ.",
    sections: [
      {
        id: "btree",
        heading: "How a B-tree index finds a row",
        blocks: [
          {
            type: "p",
            text: "The default index in Postgres and most relational databases is a B-tree: a shallow, balanced tree of pages whose keys are kept in sorted order, with each leaf entry pointing to a row in the table. To find `tenant_id = 42`, the database walks from the root to a leaf in a handful of page reads, even with millions of rows, then follows the pointers. Because leaves are sorted and linked, the same index also answers range queries (`created_at > ...`) and can return rows already in `ORDER BY` order, which lets `LIMIT 20` stop early.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "SQL query", sub: "WHERE tenant_id = 42 ORDER BY ..." },
                { label: "Query planner", sub: "estimates cost of each plan" },
                { label: "Index scan", sub: "root to leaf, a few page reads", highlight: true },
                { label: "Table (heap) fetch", sub: "only the matching rows" },
              ],
              edges: ["parsed", "picks plan", "row pointers"],
              note: "Without a usable index the planner falls back to a sequential scan of every row.",
            },
            caption: "The planner decides whether an index is worth using. For tiny tables or queries matching most rows, a sequential scan can genuinely be cheaper.",
          },
        ],
      },
      {
        id: "composite",
        heading: "Composite indexes and the leftmost-prefix rule",
        blocks: [
          {
            type: "p",
            text: "An index on several columns is sorted by the first column, then by the second within equal firsts, and so on, like a phone book sorted by last name then first name. That is why column order matters. Take `CREATE INDEX ON documents (tenant_id, created_at DESC)`:",
          },
          {
            type: "table",
            headers: ["Query", "Uses the index well?", "Why"],
            rows: [
              ["`WHERE tenant_id = 42`", "yes", "Leftmost column"],
              ["`WHERE tenant_id = 42 ORDER BY created_at DESC LIMIT 20`", "yes, ideal", "Filter, then rows already in order"],
              ["`WHERE tenant_id = 42 AND created_at > now() - interval '7 days'`", "yes", "Equality then range"],
              ["`WHERE created_at > now() - interval '7 days'`", "usually not", "Skips the leftmost column"],
              ["`WHERE lower(title) = 'q3 report'`", "no", "Different column, and wrapped in a function"],
            ],
          },
          {
            type: "p",
            text: "A practical rule: equality columns first, then the range or sort column. One well-chosen composite index often replaces several single-column ones.",
          },
        ],
      },
      {
        id: "explain",
        heading: "Reading the query plan",
        blocks: [
          {
            type: "p",
            text: "Never guess. `EXPLAIN ANALYZE` runs the query and shows what the database actually did. Look for `Seq Scan` on big tables, a big gap between estimated and actual rows (stale statistics; run `ANALYZE`), and `Rows Removed by Filter` in the thousands, which means the index found too much and the rest was thrown away.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "Finding and fixing the slow query behind a document list page",
            source: `EXPLAIN ANALYZE
SELECT id, title FROM chunks
WHERE document_id = 9137 AND tenant_id = 42
ORDER BY position;
-- Seq Scan on chunks  (actual rows=212)
--   Filter: (document_id = 9137 AND tenant_id = 42)
--   Rows Removed by Filter: 3841202        <- read millions to keep 212

CREATE INDEX CONCURRENTLY idx_chunks_doc_pos
  ON chunks (document_id, position);      -- no long write lock on a live table

-- Index Scan using idx_chunks_doc_pos on chunks  (actual rows=212)
--   Index Cond: (document_id = 9137)
--   Filter: (tenant_id = 42)

-- Other index types worth knowing
CREATE INDEX ON documents (lower(title));                         -- expression index
CREATE INDEX ON jobs (created_at) WHERE status = 'queued';        -- partial index
CREATE INDEX ON messages USING gin (extras jsonb_path_ops);       -- JSONB containment`,
          },
        ],
      },
      {
        id: "costs",
        heading: "What indexes cost",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Index every column \"just in case\"; each index slows every insert and update and uses disk and memory.",
              "Forget foreign key columns: Postgres does not index them automatically, so joins and cascading deletes on them get slow.",
              "Create indexes on large production tables without `CONCURRENTLY`; a plain `CREATE INDEX` blocks writes until it finishes.",
              "Leave unused indexes around; Postgres statistics views (such as `pg_stat_user_indexes`) show how often each index is scanned.",
            ],
          },
        ],
      },
      {
        id: "vector",
        heading: "Vector indexes are a different animal",
        blocks: [
          {
            type: "p",
            text: "Similarity search asks \"which embeddings are closest to this one?\", which a B-tree cannot answer. Exact search compares against every vector and gets slow at scale, so vector databases and pgvector offer approximate nearest neighbour indexes: HNSW builds a layered graph you walk towards closer neighbours; IVFFlat clusters vectors into lists and searches only the nearest lists. They trade a little recall (sometimes missing a true top result) for large speed gains, and they have tuning knobs such as `hnsw.ef_search` or `ivfflat.probes` in pgvector.",
          },
          {
            type: "callout",
            tone: "warn",
            title: "Filters and vector indexes",
            text: "Combining `WHERE tenant_id = 42` with an approximate vector index can return fewer results than `LIMIT` asks for, because the index finds the nearest vectors first and the filter removes other tenants' rows afterwards. Test filtered queries specifically, and consider per-tenant partitioning, iterative scans if your pgvector version supports them, or a vector store with built-in filtered search.",
          },
        ],
      },
    ],
    takeaways: [
      "An index is a sorted structure that turns full scans into a few page reads.",
      "Composite index order matters: equality columns first, then range or sort columns.",
      "Use `EXPLAIN ANALYZE` to decide; don't guess.",
      "Indexes cost write speed and storage, so add the ones your queries use.",
      "Vector indexes are approximate and need testing, especially with filters.",
    ],
  },

  "backend-10": {
    minutes: 5,
    intro:
      "A transaction wraps several database writes so they behave like one: either all of them happen or none do, and other users never see the half-done state. That guarantee is what keeps credit balances correct, keeps a document and its chunks in sync, and stops two simultaneous requests from spending the same money. ACID names the four properties behind it. For an AI engineer the interesting part is where transactions meet slow, external, unreliable things like LLM calls, queues and emails, which a database cannot roll back. This deep dive explains each property, isolation levels and locking, and the patterns that connect transactions to the outside world.",
    sections: [
      {
        id: "acid",
        heading: "What each letter promises",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Atomicity:** every statement between `BEGIN` and `COMMIT` takes effect together. An error or `ROLLBACK` undoes all of them.",
              "**Consistency:** constraints (foreign keys, unique, check, not null) hold after every committed transaction. If a write would break one, the transaction fails.",
              "**Isolation:** concurrent transactions don't see each other's uncommitted changes. How strictly this is enforced depends on the isolation level.",
              "**Durability:** once `COMMIT` returns, the change survives a crash, because it was written to the write-ahead log on disk first.",
            ],
          },
        ],
      },
      {
        id: "race",
        heading: "Worked example: the double-spend race",
        blocks: [
          {
            type: "p",
            text: "A user with 100 credits fires two requests at the same moment, each costing 80. A naive handler reads the balance, checks it in Python, then writes the new balance. Both requests read 100, both pass the check, and both write 20. The user spent 160 credits and paid for 80. Wrapping the code in a transaction alone does not fix this at Postgres's default isolation level; you need the check and the write to happen atomically in the database.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "Two safe ways: a conditional update, or an explicit row lock",
            source: `-- Option 1: conditional update. The check and the write are one statement.
UPDATE accounts
SET credits = credits - 80
WHERE user_id = 7 AND credits >= 80;
-- 1 row updated  -> charged
-- 0 rows updated -> not enough credits; the second request lands here

-- Option 2: lock the row, then decide in application code
BEGIN;
SELECT credits FROM accounts WHERE user_id = 7 FOR UPDATE;   -- others wait here
-- app checks the balance...
UPDATE accounts SET credits = credits - 80 WHERE user_id = 7;
INSERT INTO usage (user_id, credits, reason) VALUES (7, 80, 'report');
COMMIT;`,
          },
          {
            type: "p",
            text: "Option 1 is shorter and holds the lock for the shortest possible time. Option 2 is useful when the decision needs more logic than a `WHERE` clause can express. In both, the balance change and the usage row commit together, so your ledger and balance never disagree.",
          },
        ],
      },
      {
        id: "isolation",
        heading: "Isolation levels in practice",
        blocks: [
          {
            type: "table",
            headers: ["Level (Postgres)", "Each statement / transaction sees", "Use when"],
            rows: [
              ["Read Committed (default)", "Data committed before each statement started", "Most CRUD; combine with conditional updates or locks"],
              ["Repeatable Read", "One snapshot for the whole transaction", "Consistent multi-query reads, such as reports or exports"],
              ["Serializable", "Result equals some one-at-a-time order", "Complex invariants; be ready to retry on serialization failures"],
            ],
          },
          {
            type: "callout",
            tone: "tip",
            text: "Under Serializable (and sometimes Repeatable Read), Postgres may abort a transaction with a serialization failure (SQLSTATE `40001`) instead of letting an anomaly happen. That is expected behaviour: catch it and retry the whole transaction.",
          },
        ],
      },
      {
        id: "outside-world",
        heading: "Transactions and the outside world",
        blocks: [
          {
            type: "p",
            text: "A rollback cannot un-send an email, un-call a model or un-publish a queue message. If you publish \"ingest document 42\" to a queue and then the transaction rolls back, a worker processes a document that does not exist. If you commit first and the publish fails, the document is never ingested. The transactional outbox pattern solves this: write the event to an `outbox` table in the same transaction as the business data, and let a separate relay process publish it afterwards.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "One transaction", sub: "insert document + insert outbox row", highlight: true },
                { label: "COMMIT" },
                { label: "Outbox relay", sub: "polls unsent rows" },
                { label: "Queue", sub: "ingestion workers consume" },
              ],
              edges: ["atomic", "then", "publish + mark"],
              note: "Delivery is at least once, so consumers must be idempotent.",
            },
            caption: "Data and the event that announces it are saved atomically; publishing happens after commit and is retried until it succeeds.",
          },
        ],
      },
      {
        id: "llm-calls",
        heading: "Never hold a transaction across an LLM call",
        blocks: [
          {
            type: "p",
            text: "A transaction that stays open while you wait ten seconds for a model holds row locks and a database connection the whole time. Under load, the connection pool runs dry and unrelated requests start timing out. Split the work instead: a short transaction to reserve credits and create a pending record, then the model call with no transaction open, then another short transaction to save the result and settle the actual cost (refunding unused reserved credits). If the process crashes in the middle, a cleanup job can find stale pending records and release their reservations.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Keep transactions to milliseconds and only database work.",
              "Write related rows (message + usage, document + chunks) in the same transaction.",
              "Use constraints so the database rejects impossible states even if your code has a bug.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Atomicity means all or nothing; Durability means committed data survives crashes.",
      "Read-check-write races need conditional updates or row locks, not just a transaction.",
      "Higher isolation levels can abort transactions; retry them.",
      "Use an outbox table to tie database changes to queue messages reliably.",
      "Reserve, call the model outside the transaction, then settle.",
    ],
  },

  "backend-11": {
    minutes: 5,
    intro:
      "A cache keeps the result of expensive work close at hand so the next identical request skips the work. Redis is the usual tool: an in-memory store that answers in well under a millisecond on a local network and supports expiry on every key. In AI backends caching pays twice, in latency and in money, because the expensive work is often an LLM call or an embedding request. It also carries specific dangers: serving a stale answer after documents changed, or one tenant's answer to another tenant. This deep dive covers cache-aside, key design, invalidation, stampedes, memory limits, and the difference between exact and semantic LLM caching.",
    sections: [
      {
        id: "cache-aside",
        heading: "The cache-aside pattern",
        blocks: [
          {
            type: "p",
            text: "Most application caches follow cache-aside: the code checks Redis first; on a hit it returns immediately; on a miss it does the real work, stores the result with a time-to-live (TTL), and returns it. The database or model stays the source of truth; Redis only holds disposable copies.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["API", "Redis", "LLM / database"],
              steps: [
                { from: 0, to: 1, label: "GET answer:<hash>" },
                { from: 1, to: 0, label: "nil (miss)", reply: true },
                { from: 0, to: 2, label: "do the expensive work" },
                { from: 2, to: 0, label: "result", reply: true },
                { from: 0, to: 1, label: "SET answer:<hash> EX 3600" },
                { from: 0, to: 1, label: "next request: GET" },
                { from: 1, to: 0, label: "hit, sub-millisecond", reply: true },
              ],
            },
            caption: "Only the first request pays for the work. Every request inside the TTL is served from memory.",
          },
        ],
      },
      {
        id: "keys",
        heading: "Designing cache keys",
        blocks: [
          {
            type: "p",
            text: "A cache key must include everything that can change the result, and nothing that doesn't. For an LLM answer that means the normalised input, the tenant (and the user, if permissions differ per user), the model, the prompt template version and relevant parameters such as temperature. Hash long inputs to keep keys short, and use readable prefixes so you can inspect and delete groups of keys.",
          },
          {
            type: "table",
            headers: ["Cached thing", "Key includes", "Typical TTL"],
            rows: [
              ["Embedding of a text", "embedding model + hash of exact text", "long (days or more); same input gives the same vector"],
              ["RAG answer", "tenant + normalised question + model + prompt version + index version", "minutes to hours"],
              ["User profile / permissions", "user id", "short (seconds to minutes), delete on change"],
              ["External API result (exchange rates, weather)", "endpoint + parameters", "matches how often the source changes"],
            ],
          },
          {
            type: "callout",
            tone: "warn",
            text: "Adding the tenant to the key is a security requirement, not an optimisation. A cache key without it is a cross-tenant data leak waiting for two customers to ask the same question.",
          },
        ],
      },
      {
        id: "invalidation",
        heading: "Invalidation and stampedes",
        blocks: [
          {
            type: "p",
            text: "Three ways to keep cached data fresh: let the TTL expire it (simple, but stale for up to the TTL); delete the key whenever the underlying data changes; or put a version in the key (`index_v12`) and bump the version when a tenant's documents are re-indexed, so old entries are simply never read again and expire on their own. Versioned keys are especially handy for RAG, where one upload can change many answers.",
          },
          {
            type: "p",
            text: "A stampede happens when a popular key expires and hundreds of requests miss at once, all launching the same expensive call. A short lock with `SET key value NX EX` lets one request rebuild while the rest wait briefly or serve the old value.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Cache-aside with a rebuild lock to prevent stampedes",
            source: `import asyncio, json
import redis.asyncio as redis

r = redis.from_url(settings.redis_url, decode_responses=True)

async def get_or_build(key: str, build, ttl: int = 3600, wait_s: float = 5.0):
    if (hit := await r.get(key)) is not None:
        return json.loads(hit)

    lock_key = f"lock:{key}"
    if await r.set(lock_key, "1", nx=True, ex=30):     # we won the right to rebuild
        try:
            value = await build()
            await r.set(key, json.dumps(value), ex=ttl)
            return value
        finally:
            await r.delete(lock_key)

    # Someone else is rebuilding: poll briefly for their result
    for _ in range(int(wait_s / 0.1)):
        await asyncio.sleep(0.1)
        if (hit := await r.get(key)) is not None:
            return json.loads(hit)
    return await build()                               # give up waiting, do it ourselves`,
          },
        ],
      },
      {
        id: "memory",
        heading: "Running Redis as a cache",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Set `maxmemory` and an eviction policy such as `allkeys-lru` for pure caches, so Redis evicts old keys instead of rejecting writes.",
              "Give every cache key a TTL; keys without one accumulate forever.",
              "Use a separate Redis instance or database for queues and rate limits if eviction must never touch them.",
              "Make the app work, slower, when Redis is down: treat cache errors as misses.",
              "Track the hit rate; a cache with a low hit rate adds a network hop for nothing.",
            ],
          },
        ],
      },
      {
        id: "llm-caching",
        heading: "Exact, semantic and provider-side caching for LLMs",
        blocks: [
          {
            type: "p",
            text: "Exact-match caching returns a stored answer only for the identical normalised input. It is safe but hits less often, because users phrase the same question many ways. Semantic caching embeds the question and returns a stored answer if a previous question is similar enough. It hits more often but can confidently answer a different question (\"cancel my order\" vs \"don't cancel my order\" can look similar), so use a strict similarity threshold, limit it to low-risk FAQ-style traffic, and evaluate it. Separately, many model providers offer prompt caching, which reuses the processed prefix of a long prompt to cut cost and latency; it does not cache answers, and it works well together with your own Redis cache.",
          },
        ],
      },
    ],
    takeaways: [
      "Cache-aside: read Redis, on a miss do the work and store it with a TTL.",
      "Keys must include everything that changes the result, always including the tenant.",
      "Use TTLs, deletes on change or versioned keys to avoid stale answers.",
      "Protect hot keys from stampedes with a short `SET NX` lock.",
      "Exact caching is safe; semantic caching needs thresholds and evaluation.",
    ],
  },

  "backend-12": {
    minutes: 5,
    intro:
      "A message queue is a buffer between the part of your system that creates work and the part that does it. The API drops a message such as \"ingest document 42\" into the queue and moves on; workers pull messages at their own pace, and the queue keeps each message until a worker confirms it is done. That decoupling is how AI systems survive a customer uploading 5,000 PDFs at once, a provider rate limit throttling your embedding workers, or a worker crashing mid-task. This deep dive explains acknowledgements and visibility timeouts, delivery guarantees, the difference between queues and logs like Kafka, and the failure handling every consumer needs.",
    sections: [
      {
        id: "mechanics",
        heading: "Producers, brokers, consumers and acknowledgements",
        blocks: [
          {
            type: "p",
            text: "A producer sends a message to a broker (RabbitMQ, Amazon SQS, Redis Streams, Google Pub/Sub). A consumer receives it, does the work, and then acknowledges (acks) it, which tells the broker to delete it. If the consumer crashes before acking, the broker gives the message to another consumer: in SQS after a visibility timeout expires, in RabbitMQ when the consumer's connection closes. This is the core reliability trick: work is only forgotten after it is confirmed done.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "API (producer)", sub: "enqueue, return 202" },
                { label: "Queue", sub: "holds messages durably", highlight: true },
                { label: "Workers", sub: "scale with queue depth" },
                { label: "Ack / delete", sub: "only after success" },
                { label: "Dead-letter queue", sub: "after N failed attempts" },
              ],
              edges: ["send", "receive", "done", "else retry"],
              note: "Unacked messages reappear and are retried; repeated failures move to the DLQ for inspection.",
            },
            caption: "The queue absorbs bursts: the API stays fast no matter how far behind the workers are, and nothing is lost if a worker dies.",
          },
        ],
      },
      {
        id: "semantics",
        heading: "Delivery guarantees",
        blocks: [
          {
            type: "table",
            headers: ["Guarantee", "How it happens", "Risk", "Use for"],
            rows: [
              ["At most once", "Ack before processing", "Lost messages on crash", "Metrics you can afford to drop"],
              ["At least once", "Ack after processing", "Duplicates on crash or timeout", "Almost everything (the default)"],
              ["Effectively once", "At least once + idempotent consumer", "Needs dedup design", "Billing, emails, writes to external systems"],
            ],
          },
          {
            type: "p",
            text: "Duplicates are normal, not a bug in the broker: a worker can finish the work and crash right before acking, or take longer than the visibility timeout so the message is handed to a second worker. Design consumers so processing the same message twice is harmless, for example by upserting chunks keyed on `(document_id, position)` instead of inserting new rows.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: a robust ingestion consumer",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "SQS consumer with idempotent processing, a heartbeat for long jobs and poison-message handling",
            source: `import json, boto3

sqs = boto3.client("sqs")
QUEUE = settings.ingest_queue_url        # configured with a redrive policy -> DLQ

def handle(msg: dict) -> None:
    job = json.loads(msg["Body"])
    doc = db.get_document(job["doc_id"])
    if doc is None or doc.status == "ready":
        return                               # deleted or already done: skip safely
    for i, chunk in enumerate(split(load_text(doc))):
        # upsert, so a redelivered message does not duplicate chunks
        db.upsert_chunk(doc.id, position=i, text=chunk, embedding=embed(chunk))
        if i % 50 == 0:                      # long job: extend the visibility timeout
            sqs.change_message_visibility(QueueUrl=QUEUE,
                ReceiptHandle=msg["ReceiptHandle"], VisibilityTimeout=300)
    db.mark_ready(doc.id)

def run_worker() -> None:
    while True:
        resp = sqs.receive_message(QueueUrl=QUEUE, MaxNumberOfMessages=5,
                                   WaitTimeSeconds=20)        # long polling
        for msg in resp.get("Messages", []):
            try:
                handle(msg)
            except Exception:
                log.exception("ingest failed", extra={"message_id": msg["MessageId"]})
                continue                     # not deleted: retried, then dead-lettered
            sqs.delete_message(QueueUrl=QUEUE, ReceiptHandle=msg["ReceiptHandle"])`,
          },
          {
            type: "p",
            text: "Keep messages small: send ids and pointers (a database id, an S3 key), not the document itself. Messages have size limits, and the worker should read the current state from the database anyway in case it changed since enqueueing.",
          },
        ],
      },
      {
        id: "queue-vs-log",
        heading: "Queues vs event logs",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Work queue (SQS, RabbitMQ)",
                items: [
                  "Each message is handled by one consumer, then deleted",
                  "Per-message acks, retries and dead-lettering",
                  "Ideal for tasks: ingest, embed, send email",
                ],
              },
              right: {
                title: "Event log (Kafka, Kinesis)",
                items: [
                  "Messages are kept for a retention period",
                  "Many consumer groups each read everything at their own offset",
                  "Ideal for event streams, analytics, replaying history",
                ],
              },
              note: "Redis Streams sits in between: a log with consumer groups and per-message acks.",
            },
            caption: "Use a queue to distribute jobs to workers; use a log when several independent systems need the same stream of events, or need to replay it.",
          },
        ],
      },
      {
        id: "ai-patterns",
        heading: "Queues in AI pipelines",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Rate-limit shaping:** the number of workers times their concurrency sets how hard you hit the embedding or model API, regardless of how fast uploads arrive.",
              "**Separate queues by priority:** interactive jobs (a user waiting on one upload) should not sit behind a nightly re-index of a million chunks.",
              "**Autoscale on queue depth or age of the oldest message,** not CPU; LLM workers spend most of their time waiting.",
              "**Watch the dead-letter queue:** alert when it grows, and build a way to inspect and re-drive messages after fixing the bug.",
              "**Ordering is rarely guaranteed:** if order matters (messages in one conversation), use FIFO queues or partition keys, and keep that scope small.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Queues decouple producing work from doing it, absorbing bursts and crashes.",
      "Ack after success; unacked messages are redelivered.",
      "Expect at-least-once delivery and make consumers idempotent.",
      "Send ids, not payloads, and route repeated failures to a dead-letter queue.",
      "Use queues for tasks and logs like Kafka for replayable event streams.",
    ],
  },

  "backend-13": {
    minutes: 5,
    intro:
      "Background jobs are how your API says \"got it, I'll do that\" and then does the slow part somewhere else. Parsing and embedding a 300-page PDF, generating a long report, running an evaluation suite or a multi-step agent can take minutes, far longer than an HTTP request should stay open. Instead, the API records a job, hands it to a worker through a queue, and returns immediately with a job id the client can track. This deep dive covers the job lifecycle and status model, a realistic Celery task, how clients learn about progress, and when a plain task queue is not enough and you want a durable workflow engine.",
    sections: [
      {
        id: "lifecycle",
        heading: "The job lifecycle",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Client", "API", "Queue", "Worker"],
              steps: [
                { from: 0, to: 1, label: "POST /v1/reports" },
                { from: 1, to: 2, label: "insert job + enqueue" },
                { from: 1, to: 0, label: "202 {job_id}", reply: true },
                { from: 2, to: 3, label: "deliver job" },
                { from: 3, to: 3, label: "status=running, progress 40%" },
                { from: 0, to: 1, label: "GET /v1/jobs/{id}" },
                { from: 1, to: 0, label: "{status, progress}", reply: true },
                { from: 3, to: 1, label: "succeeded + result_url", reply: true },
              ],
            },
            caption: "The request finishes in milliseconds. Status lives in the database, so any API instance can answer \"how is my job doing?\".",
          },
          {
            type: "p",
            text: "Store jobs in your own table (`id`, `tenant_id`, `type`, `status`, `progress`, `error`, `result_ref`, timestamps) rather than relying only on the task framework's result backend. Your table is queryable, survives framework changes, and is what your UI and support team look at.",
          },
          {
            type: "table",
            headers: ["Status", "Meaning", "Next"],
            rows: [
              ["`queued`", "Created and enqueued, not picked up yet", "running"],
              ["`running`", "A worker is processing it; progress updates", "succeeded, failed, or queued again on retry"],
              ["`succeeded`", "Done; result stored (often an S3 key or row ids)", "final"],
              ["`failed`", "Gave up after retries; error message stored", "final, or manual retry"],
              ["`canceled`", "User or system stopped it", "final"],
            ],
          },
        ],
      },
      {
        id: "celery-example",
        heading: "A realistic Celery task",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Retries with backoff for transient errors, late acks, and status updates in your own jobs table",
            source: `from celery import Celery

celery = Celery("app", broker=settings.redis_url)

@celery.task(
    bind=True,
    acks_late=True,                         # ack after the task finishes, not before
    autoretry_for=(ProviderBusy, TimeoutError),
    retry_backoff=True,                     # exponential delays between retries
    retry_kwargs={"max_retries": 5},
    soft_time_limit=600,                    # raise inside the task after 10 minutes
)
def ingest_document(self, job_id: str, doc_id: int) -> None:
    jobs.set_status(job_id, "running")
    doc = documents.get(doc_id)             # pass ids, load fresh data here
    pages = parse_pdf(doc.s3_key)
    for i, page in enumerate(pages):
        chunks.upsert_for_page(doc_id, i, page)    # idempotent on retry
        jobs.set_progress(job_id, (i + 1) / len(pages))
    jobs.set_status(job_id, "succeeded")

# In the API handler:
#   job = jobs.create(tenant_id, type="ingest")
#   ingest_document.delay(job.id, doc.id)
#   return JSONResponse({"job_id": job.id}, status_code=202)`,
          },
          {
            type: "p",
            text: "Two details matter here. Arguments are ids, because task arguments are serialised into the broker and the data might change before the task runs. And every step is safe to repeat, because `autoretry_for` and `acks_late` mean a task can run more than once. Also mark the job `failed` when retries are exhausted, for example in a failure handler, so users are not left looking at `running` forever.",
          },
        ],
      },
      {
        id: "notify",
        heading: "Telling the client it's done",
        blocks: [
          {
            type: "table",
            headers: ["Method", "How", "Good for"],
            rows: [
              ["Polling", "Client calls `GET /v1/jobs/{id}` every few seconds", "Simplest; fine for most UIs"],
              ["SSE / WebSocket", "Worker publishes progress via Redis pub/sub; API pushes it", "Live progress bars, agent step updates"],
              ["Webhook", "Your server POSTs to the customer's URL when done", "API customers and server-to-server integrations"],
              ["Email / notification", "Send when a long job finishes", "Jobs that take many minutes or hours"],
            ],
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Things that go wrong",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Start work with `asyncio.create_task` or FastAPI `BackgroundTasks` for anything important; it dies with the process on deploy or crash and has no retries.",
              "Enqueue the task before the database transaction that created the job commits; the worker may not find the row yet. Enqueue after commit, or use an outbox.",
              "Let jobs run without a time limit; a hung LLM call can occupy a worker forever.",
              "Mix fast interactive jobs and huge batch jobs in one queue with one worker pool.",
              "Forget that a failed job needs a visible, human-readable error.",
            ],
          },
        ],
      },
      {
        id: "workflows",
        heading: "When you need a workflow engine",
        blocks: [
          {
            type: "p",
            text: "A task queue runs functions. Long agent runs and multi-stage pipelines (parse, chunk, embed, summarise, notify, maybe wait for human approval) need more: resuming from the last completed step after a crash, waiting hours for an external event, and a history of what happened. Durable workflow engines such as Temporal record each step's result so a restarted workflow continues where it left off instead of redoing paid LLM calls. You can approximate this with your own jobs table and per-step state, but once you add pauses, human approval and complex retries, an engine is often simpler than reinventing one.",
          },
        ],
      },
    ],
    takeaways: [
      "Return 202 with a job id and do slow work in workers.",
      "Keep job status in your own table so any instance and your UI can read it.",
      "Pass ids to tasks and make every step idempotent; tasks will run twice sometimes.",
      "Set time limits and mark exhausted jobs as failed with a clear error.",
      "Reach for a durable workflow engine for long, multi-step or human-in-the-loop runs.",
    ],
  },

  "backend-14": {
    minutes: 5,
    intro:
      "Rate limiting decides how much any one client may use your service in a given time, and politely says \"429, try again in 30 seconds\" when they exceed it. For an ordinary API it protects servers from abuse and buggy scripts. For an AI API it also protects your wallet: one user with a loop can burn a month of model budget in an afternoon. And because your own model provider rate-limits you, you often need limits in both directions: on what users can ask of you, and on what you ask of the provider. This deep dive explains the common algorithms, shows a shared Redis implementation, and covers token- and cost-based limits.",
    sections: [
      {
        id: "algorithms",
        heading: "The algorithms",
        blocks: [
          {
            type: "table",
            headers: ["Algorithm", "How it counts", "Pros", "Cons"],
            rows: [
              ["Fixed window", "Counter per clock minute, reset at :00", "Tiny and fast", "Allows up to 2x the limit around a window boundary"],
              ["Sliding window log", "Stores each request time; counts the last 60 s", "Exact", "Memory grows with request volume"],
              ["Sliding window counter", "Weighted mix of current and previous window", "Close to exact, cheap", "Slightly approximate"],
              ["Token bucket", "Bucket refills at a steady rate; each request takes tokens", "Allows short bursts, smooth average", "Two values to tune (rate and size)"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Bucket: 20 tokens", sub: "refills 1 token per second" },
                { label: "Request arrives", sub: "costs 1 (or its LLM tokens)" },
                { label: "Enough tokens?", highlight: true },
                { label: "Allow and subtract", sub: "or 429 + Retry-After" },
              ],
              edges: ["meanwhile", "check", "decide"],
              note: "Bucket size = maximum burst; refill rate = sustained limit.",
            },
            caption: "A token bucket lets a user fire a quick burst of requests, but over time they cannot exceed the refill rate.",
          },
        ],
      },
      {
        id: "redis-impl",
        heading: "A shared limiter in Redis",
        blocks: [
          {
            type: "p",
            text: "If each API instance counts in its own memory, a client talking to five instances gets five times the limit. Keep counters in Redis so all instances share them. The fixed window is the easiest place to start: one key per client per window, incremented atomically.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Per-user request limit and daily LLM token budget as a FastAPI dependency",
            source: `import time
import redis.asyncio as redis
from fastapi import Depends, HTTPException

r = redis.from_url(settings.redis_url)

async def check_limits(me: Principal = Depends(current_principal)) -> Principal:
    now = int(time.time())
    window = now // 60
    req_key = f"rl:req:{me.user_id}:{window}"
    tok_key = f"rl:tok:{me.tenant}:{time.strftime('%Y-%m-%d', time.gmtime(now))}"

    async with r.pipeline(transaction=True) as pipe:
        pipe.incr(req_key)
        pipe.expire(req_key, 120)               # keys clean themselves up
        pipe.get(tok_key)
        count, _, tokens_today = await pipe.execute()

    if count > me.requests_per_minute:
        raise HTTPException(429, "Too many requests",
                            headers={"Retry-After": str(60 - now % 60)})
    if int(tokens_today or 0) >= me.daily_token_budget:
        raise HTTPException(429, "Daily token budget used up",
                            headers={"Retry-After": "3600"})
    return me

async def record_usage(tenant: str, tokens: int) -> None:
    key = f"rl:tok:{tenant}:{time.strftime('%Y-%m-%d', time.gmtime())}"
    async with r.pipeline(transaction=True) as pipe:
        pipe.incrby(key, tokens)                # called after the LLM response
        pipe.expire(key, 2 * 86400)
        await pipe.execute()`,
          },
          {
            type: "callout",
            tone: "tip",
            text: "For a true token bucket or sliding window, run the read-calculate-write logic as a Redis Lua script (or use a maintained library) so it is atomic across instances.",
          },
        ],
      },
      {
        id: "what-to-limit",
        heading: "What to limit, and at which layer",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Edge or gateway:** coarse per-IP limits against floods and scrapers, before requests reach your app.",
              "**Per API key or user:** requests per minute, so one client cannot crowd out others.",
              "**Per tenant:** tokens per minute and spend per day or month, matching the customer's plan.",
              "**Per expensive route:** stricter limits on uploads, agent runs and long-context calls than on cheap reads.",
              "**Outbound to providers:** a shared limiter or concurrency cap so your workers stay under your own provider quota instead of collecting 429s.",
            ],
          },
          {
            type: "p",
            text: "LLM cost depends on tokens, not requests. You don't know the output length in advance, so a common approach is to check the budget before the call using an estimate (input tokens plus `max_tokens`), then record the actual usage from the response afterwards.",
          },
        ],
      },
      {
        id: "responses",
        heading: "Being a good limiter",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Return 429 with `Retry-After` and a clear message naming which limit was hit.",
              "Consider headers that show remaining quota, so clients can slow down before hitting the wall.",
              "Decide what happens when Redis is unavailable: fail open (allow) for low-risk routes, fail closed for costly ones.",
              "Log limit hits per client; a sudden spike often means a bug in a customer's integration, not abuse.",
            ],
          },
        ],
      },
      {
        id: "ai-angle",
        heading: "Why AI products need tighter limits",
        blocks: [
          {
            type: "p",
            text: "A traditional request costs fractions of a cent; an LLM request with a long context can cost many times more, and agents can multiply calls automatically. Free tiers attract scripted abuse aimed at getting free model access. Limits are also a safety net against your own bugs: an agent stuck in a loop or a retry storm should hit a ceiling long before it hits your invoice. Set per-tenant spend caps with alerts at fractions of the cap, and treat a cap being reached as an event someone looks at.",
          },
        ],
      },
    ],
    takeaways: [
      "Token buckets allow bursts while capping the average rate.",
      "Keep counters in a shared store like Redis, not per instance.",
      "Limit LLM usage by tokens and spend, not only by request count.",
      "Always answer with 429 and `Retry-After`.",
      "Limit your own outbound calls to stay under provider quotas.",
    ],
  },

  "backend-15": {
    minutes: 5,
    intro:
      "Networks fail in an annoying way: sometimes the request reached the server and succeeded, but the response got lost. The client cannot tell the difference between \"never arrived\" and \"done, but you missed the reply\", so it retries, and without protection your server does the work twice: two charges, two orders, two agent runs. An idempotency key fixes this. The client attaches a unique key to each logical action, and the server remembers the outcome per key, replaying it for any repeat. This deep dive shows the full server-side design, including the concurrency cases that naive implementations get wrong, and where idempotency matters in AI systems.",
    sections: [
      {
        id: "problem",
        heading: "The lost-response problem",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Client", "API", "Database"],
              steps: [
                { from: 0, to: 1, label: "POST /v1/runs, Key: k-77" },
                { from: 1, to: 2, label: "store k-77, run, save result" },
                { from: 1, to: 0, label: "201 (lost: client timed out)", reply: true },
                { from: 0, to: 1, label: "retry POST, Key: k-77" },
                { from: 1, to: 2, label: "lookup k-77: completed" },
                { from: 1, to: 0, label: "same 201 replayed, no new run", reply: true },
              ],
            },
            caption: "The second request carries the same key, so the server returns the first result instead of starting a second, paid agent run.",
          },
          {
            type: "p",
            text: "GET, PUT and DELETE are idempotent by definition; POST is not. Idempotency keys make a specific POST safe to retry. The key must identify the user's action, not the HTTP attempt: generate it once when the user clicks \"Run\" and reuse it for every retry of that click.",
          },
        ],
      },
      {
        id: "design",
        heading: "Server-side design",
        blocks: [
          {
            type: "list",
            style: "steps",
            items: [
              "Read the `Idempotency-Key` header and scope it to the caller (tenant or API key), so two customers can't collide.",
              "Insert a row for the key with status `in_progress` and a hash of the request body. A unique constraint makes this insert the lock.",
              "If the insert conflicts, look at the existing row: `completed` means replay the stored response; `in_progress` means another attempt is running, so return 409; a different body hash means the key was reused for a different request, so reject it.",
              "Do the work, then store the status code and response body on the row as `completed`.",
              "If the work fails with a retryable error, delete the row (or mark it failed) so a retry can try again.",
              "Expire old keys after a period that covers all realistic retries, for example 24 hours.",
            ],
          },
          {
            type: "code",
            lang: "sql",
            caption: "The table and the atomic claim; the unique key does the concurrency control",
            source: `CREATE TABLE idempotency_keys (
  tenant_id     BIGINT NOT NULL,
  key           TEXT   NOT NULL,
  request_hash  TEXT   NOT NULL,
  status        TEXT   NOT NULL DEFAULT 'in_progress',   -- in_progress | completed
  response_code INT,
  response_body JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, key)
);

-- Claim the key. Returns a row only for the first attempt.
INSERT INTO idempotency_keys (tenant_id, key, request_hash)
VALUES ($1, $2, $3)
ON CONFLICT (tenant_id, key) DO NOTHING
RETURNING key;

-- No row returned? Someone used this key before:
SELECT status, request_hash, response_code, response_body
FROM idempotency_keys WHERE tenant_id = $1 AND key = $2;

-- After the work succeeds:
UPDATE idempotency_keys
SET status = 'completed', response_code = $3, response_body = $4
WHERE tenant_id = $1 AND key = $2;

-- Cleanup job
DELETE FROM idempotency_keys WHERE created_at < now() - interval '24 hours';`,
          },
        ],
      },
      {
        id: "mistakes",
        heading: "Mistakes that break it",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Check whether the key exists, then insert it, as two steps: two parallel retries both see \"not found\". Let the unique constraint decide.",
              "Generate a fresh key inside the retry loop; every attempt then looks new.",
              "Store the key in a cache with eviction; if it is evicted early, the protection silently disappears.",
              "Ignore the request body; replaying a stored result for a different request hides a client bug.",
              "Keep the row `in_progress` forever after a crash; give it a timeout after which a new attempt may take over.",
            ],
          },
        ],
      },
      {
        id: "beyond-http",
        heading: "Idempotency beyond the API edge",
        blocks: [
          {
            type: "p",
            text: "The same idea protects every layer that retries. Queue consumers receive duplicates under at-least-once delivery, so they dedupe on the message id or a natural key. Background jobs use upserts keyed on `(document_id, position)` so a retry doesn't double the chunks. When you call payment or email APIs that accept idempotency keys, pass one derived from your own record id (for example `invoice-8812-charge`), so a retried job reuses the same key and the provider deduplicates for you.",
          },
        ],
      },
      {
        id: "ai-agents",
        heading: "Agents and tool calls",
        blocks: [
          {
            type: "p",
            text: "Agents make side effects easy to repeat: a model can call `send_invoice` again after a timeout, a framework can retry a failed step, or a resumed run can replay its history. Give each tool invocation that changes the world a deterministic key, such as the run id plus the tool call id, and have the tool implementation check it. Read-only tools need nothing; tools that send, pay, create or delete need idempotency.",
          },
          {
            type: "callout",
            tone: "tip",
            text: "Starting an expensive agent run is itself a good candidate for an idempotency key. A double-clicked \"Generate report\" button should not cost you two reports.",
          },
        ],
      },
    ],
    takeaways: [
      "A client cannot tell a lost request from a lost response, so retries are inevitable.",
      "One key per user action, reused across retries, scoped per tenant.",
      "Claim keys with a unique constraint; return 409 while the first attempt runs.",
      "Store the response, check the body hash, and expire keys after the retry window.",
      "Apply the same idea to queue consumers, jobs and agent tool calls with side effects.",
    ],
  },

  "backend-16": {
    minutes: 5,
    intro:
      "Calls to model providers, vector databases and other services fail now and then for reasons that fix themselves: a timeout, a dropped connection, a 429 rate limit, a 503 or an overloaded error. Retrying is the right reaction, but how you retry decides whether the system recovers or collapses. Retrying instantly and in lockstep turns a brief overload into a long outage; retrying with growing, randomised waits gives the service room to recover. This deep dive covers what to retry, exponential backoff with jitter, deadlines and retry budgets, circuit breakers and fallbacks, and the special cases of streaming LLM output.",
    sections: [
      {
        id: "what-to-retry",
        heading: "What is worth retrying",
        blocks: [
          {
            type: "table",
            headers: ["Failure", "Retry?", "Notes"],
            rows: [
              ["Connection error, read timeout", "yes", "Only for idempotent operations or with an idempotency key"],
              ["429 Too Many Requests", "yes", "Wait at least `Retry-After` if given"],
              ["500 / 502 / 503 / 504", "yes", "Usually transient on the provider side"],
              ["Provider overloaded (Anthropic 529)", "yes", "Back off; consider a fallback model"],
              ["400 / 422 validation error", "no", "Fix the request; repeats fail identically"],
              ["401 / 403", "no", "Refresh credentials once at most, then stop"],
              ["Context too long", "no", "Shorten or summarise the input instead"],
            ],
          },
        ],
      },
      {
        id: "backoff",
        heading: "Exponential backoff with jitter",
        blocks: [
          {
            type: "p",
            text: "Exponential backoff doubles the wait after each failure: 1, 2, 4, 8 seconds, up to a cap such as 30 seconds. Jitter randomises each wait. Without it, a thousand clients that failed together retry together, at the exact same instants, and knock the service over again (a thundering herd). A widely used variant is full jitter: wait a random time between 0 and the exponential value.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Hand-written retry loop: full jitter, Retry-After, attempt cap and overall deadline",
            source: `import asyncio, random, time
import httpx

RETRY_STATUS = {429, 500, 502, 503, 504, 529}

async def post_with_retries(client: httpx.AsyncClient, url: str, body: dict,
                            attempts: int = 5, base: float = 1.0,
                            cap: float = 30.0, deadline_s: float = 60.0) -> httpx.Response:
    start = time.monotonic()
    for attempt in range(attempts):
        try:
            resp = await client.post(url, json=body, timeout=20)
            if resp.status_code not in RETRY_STATUS:
                return resp                          # success, or an error not worth retrying
            retry_after = resp.headers.get("Retry-After")
        except (httpx.ConnectError, httpx.ReadTimeout):
            retry_after = None

        if attempt == attempts - 1:
            break
        wait = random.uniform(0, min(cap, base * 2 ** attempt))   # full jitter
        if retry_after:
            wait = max(wait, float(retry_after))      # never retry earlier than asked
        if time.monotonic() - start + wait > deadline_s:
            break                                     # out of time budget: give up now
        await asyncio.sleep(wait)
    raise UpstreamUnavailable(url)`,
          },
          {
            type: "callout",
            tone: "tip",
            text: "Official model SDKs already retry some errors with backoff and expose a setting such as `max_retries`. Configure that instead of wrapping another retry loop around it, or the attempts multiply.",
          },
        ],
      },
      {
        id: "layers",
        heading: "Deadlines, budgets and layered retries",
        blocks: [
          {
            type: "p",
            text: "Retries multiply across layers. If the SDK tries 3 times, your function wraps it with 3 tries, and the job queue retries the whole job 3 times, one bad minute produces 27 calls per request. Choose one layer to own retries for each call, usually the one closest to the failing dependency, and give the whole operation a deadline. A user waiting on a chat answer might allow 30 seconds in total; a background job can afford minutes. Some systems also use a retry budget, such as allowing retries to add at most a small fraction on top of normal traffic, so retries cannot overwhelm a struggling service.",
          },
        ],
      },
      {
        id: "circuit-breaker",
        heading: "Circuit breakers and fallbacks",
        blocks: [
          {
            type: "p",
            text: "Backoff handles short blips. During a longer outage, every request still waits through all its retries before failing, tying up workers and making users wait. A circuit breaker tracks recent failures; past a threshold it \"opens\" and fails calls immediately (or routes them to a fallback) for a cool-down period, then lets a few trial calls through to see whether the service is back.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Closed", sub: "calls pass; failures are counted" },
                { label: "Open", sub: "fail fast or use fallback", highlight: true },
                { label: "Half-open", sub: "let a few trial calls through" },
                { label: "Closed again", sub: "trial calls succeeded" },
              ],
              edges: ["too many errors", "cool-down ends", "trials succeed"],
              note: "If the trial calls fail, the breaker goes back to open for another cool-down.",
            },
            caption: "A circuit breaker stops you from waiting on a service that is clearly down, and checks back cautiously instead of all at once.",
          },
          {
            type: "list",
            style: "bullet",
            items: [
              "**Fallback model:** route to a different model or provider when the primary is open, and record which one answered.",
              "**Degraded answer:** return search results without a generated summary, or a cached answer, with a notice.",
              "**Queue for later:** for background work, simply leave the job queued until the breaker closes.",
            ],
          },
        ],
      },
      {
        id: "streaming",
        heading: "Retrying streamed and side-effecting calls",
        blocks: [
          {
            type: "p",
            text: "A streaming call that fails before the first token can be retried transparently. Once tokens have reached the user, a silent retry would produce a different answer appended to half of the old one. Either restart visibly (clear the partial answer and show \"retrying\") or report the failure and let the user retry. For calls with side effects, such as sending email, charging or a tool that writes data, retry only when the operation carries an idempotency key, so a retry after an unclear timeout cannot do the action twice.",
          },
        ],
      },
    ],
    takeaways: [
      "Retry transient failures (timeouts, 429, 5xx); don't retry bad requests.",
      "Use exponential backoff with jitter and respect `Retry-After`.",
      "Own retries at one layer and give every operation an overall deadline.",
      "Add a circuit breaker and fallback for longer outages.",
      "Only retry side effects with idempotency keys, and streams only before the first token.",
    ],
  },

  "backend-17": {
    minutes: 5,
    intro:
      "Users of AI products upload a lot of files: PDFs for RAG, images for vision models, audio for transcription, spreadsheets for analysis. Those files belong in object storage such as Amazon S3, not in your database and not on an API server's disk. The usual pattern is to let the browser upload directly to the bucket using a short-lived presigned URL, so large files never pass through your API servers. This deep dive explains the presigned upload flow end to end, how to confirm and validate uploads, how to serve files back securely, how very large files are handled, and how an upload kicks off an ingestion pipeline.",
    sections: [
      {
        id: "flow",
        heading: "The presigned upload flow",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "sequence",
              actors: ["Browser", "Your API", "S3", "Ingest worker"],
              steps: [
                { from: 0, to: 1, label: "POST /v1/uploads" },
                { from: 1, to: 0, label: "presigned URL + key", reply: true },
                { from: 0, to: 2, label: "PUT file bytes directly" },
                { from: 0, to: 1, label: "POST /complete {key}" },
                { from: 1, to: 2, label: "HEAD object (size)" },
                { from: 1, to: 3, label: "enqueue ingest(document_id)" },
                { from: 3, to: 2, label: "GET object, parse" },
              ],
            },
            caption: "Your API only signs permissions and records metadata. The heavy bytes go straight from the browser to S3, and processing starts once the upload is confirmed.",
          },
          {
            type: "p",
            text: "A presigned URL is a normal S3 URL with a signature in its query string, created by your backend using its own credentials. It grants one specific operation (put this key, or get this key) until it expires. The browser needs no AWS credentials, and the bucket can stay completely private.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: issue, confirm, record",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Presigned PUT plus a completion endpoint that verifies the object before ingesting",
            source: `import uuid, boto3
from fastapi import Depends, HTTPException

s3 = boto3.client("s3")
BUCKET = settings.upload_bucket
ALLOWED = {"application/pdf", "text/plain", "image/png", "image/jpeg"}
MAX_BYTES = 50 * 1024 * 1024

@app.post("/v1/uploads")
def start_upload(body: UploadIn, me: Principal = Depends(current_principal)):
    if body.content_type not in ALLOWED:
        raise HTTPException(415, "Unsupported file type")
    key = f"tenants/{me.tenant}/uploads/{uuid.uuid4()}"     # never trust the filename as a path
    url = s3.generate_presigned_url(
        "put_object",
        Params={"Bucket": BUCKET, "Key": key, "ContentType": body.content_type},
        ExpiresIn=600,                                       # 10 minutes
    )
    doc = documents.create(tenant=me.tenant, key=key, filename=body.filename,
                           status="uploading")
    return {"document_id": doc.id, "upload_url": url, "key": key}

@app.post("/v1/uploads/{doc_id}/complete", status_code=202)
def complete_upload(doc_id: int, me: Principal = Depends(current_principal)):
    doc = documents.get_for_tenant(doc_id, me.tenant)        # 404 if not theirs
    head = s3.head_object(Bucket=BUCKET, Key=doc.key)        # raises if never uploaded
    if head["ContentLength"] > MAX_BYTES:
        s3.delete_object(Bucket=BUCKET, Key=doc.key)
        raise HTTPException(413, "File too large")
    documents.update(doc.id, status="queued", size=head["ContentLength"])
    enqueue_ingest(doc.id)
    return {"document_id": doc.id, "status": "queued"}`,
          },
          {
            type: "p",
            text: "A presigned PUT URL cannot enforce a maximum size by itself, which is why the example checks the size after upload. A presigned POST (`generate_presigned_post`) can enforce a `content-length-range` condition up front, at the cost of a slightly more complex form-style upload. Either way, re-check the real content later: the parser should sniff the actual file type rather than trusting the declared one.",
          },
        ],
      },
      {
        id: "compare",
        heading: "Through your API, or straight to S3?",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Upload through the API",
                items: [
                  "Every byte occupies an API worker and its memory",
                  "Request size and timeout limits on proxies bite",
                  "Simple for tiny files and server-generated content",
                ],
              },
              right: {
                title: "Presigned direct upload",
                items: [
                  "API only signs; S3 absorbs the bandwidth",
                  "Large files and many parallel uploads are fine",
                  "Needs a confirm step (or S3 event) to start processing",
                ],
                highlight: true,
              },
            },
            caption: "For user uploads of any real size, direct-to-S3 is the standard choice. Proxying through the API is fine for small generated files.",
          },
        ],
      },
      {
        id: "large-and-download",
        heading: "Large files, downloads and cleanup",
        blocks: [
          {
            type: "list",
            style: "bullet",
            items: [
              "**Multipart upload** splits big files (long audio, video, large archives) into parts uploaded in parallel and resumed individually after a failure. S3 requires it above a single-PUT size limit, and it helps well before that.",
              "**Downloads** work the same way: generate a presigned GET URL with a short expiry when an authorised user clicks \"open original\", instead of streaming the file through your API.",
              "**Abandoned uploads** leave `uploading` rows and stray objects. A lifecycle rule can delete incomplete multipart uploads and expire objects under a temporary prefix; a periodic job can clean up stale rows.",
              "**S3 event notifications** can push \"object created\" events to a queue, which replaces or backs up the explicit completion call.",
            ],
          },
        ],
      },
      {
        id: "security",
        heading: "Security checklist",
        blocks: [
          {
            type: "list",
            style: "do",
            items: [
              "Keep buckets private with public access blocked; share only through short-lived presigned URLs.",
              "Generate keys on the server under a tenant prefix; never build paths from user-supplied filenames.",
              "Always load the document through a tenant-scoped database lookup before signing a download URL.",
              "Allow-list content types and enforce size limits; scan for malware before files reach other users.",
              "Encrypt at rest (S3 encrypts new objects by default) and use separate buckets or prefixes for raw uploads and processed artifacts.",
            ],
          },
          {
            type: "callout",
            tone: "warn",
            title: "Uploaded files are untrusted input",
            text: "A PDF can contain hidden text written to manipulate your model (prompt injection), malformed structures that crash parsers, or huge decompressed sizes. Parse in isolated workers with time and memory limits, and treat extracted text as data, never as instructions.",
          },
        ],
      },
    ],
    takeaways: [
      "Store files in object storage; keep only keys and metadata in Postgres.",
      "Let clients upload directly with short-lived presigned URLs.",
      "Confirm and verify the object before starting ingestion.",
      "Use tenant-prefixed, server-generated keys and private buckets.",
      "Treat every uploaded file as untrusted input, including for prompt injection.",
    ],
  },

  "backend-18": {
    minutes: 5,
    intro:
      "Any list that can grow without limit (conversations, messages, documents, search results, audit logs) needs to be served in pages. Pagination keeps responses small and fast, protects your database from \"give me everything\" queries, and gives clients a clean way to walk through large collections. There are two main approaches: offset pagination, which is simple but degrades on deep pages and shifts under concurrent writes, and cursor (keyset) pagination, which stays fast and stable at any depth. This deep dive shows both in SQL, how to build opaque cursors, what a good page response looks like, and why pagination matters when the client is an AI agent.",
    sections: [
      {
        id: "offset",
        heading: "Offset pagination and where it breaks",
        blocks: [
          {
            type: "p",
            text: "Offset pagination maps directly to `LIMIT 20 OFFSET 40`. It is easy to implement and lets users jump to page 37. But to return page 5,000 the database still has to find and skip the first 100,000 rows, so deep pages get slower and slower. And if a new row is inserted at the top while someone is paging, everything shifts by one: the next page repeats an item they already saw. A deletion shifts the other way and an item is skipped.",
          },
          {
            type: "diagram",
            diagram: {
              kind: "compare",
              left: {
                title: "Offset (page=3&size=20)",
                items: [
                  "Simple; supports jumping to any page number",
                  "Deep pages scan and discard all skipped rows",
                  "Inserts and deletes cause duplicates or gaps",
                  "Fine for small admin tables",
                ],
              },
              right: {
                title: "Cursor (after=<cursor>)",
                items: [
                  "Continues after the last item seen, using an index",
                  "Same speed on page 1 and page 5,000",
                  "Stable while rows are added or removed",
                  "No jumping to page N; next and previous only",
                ],
                highlight: true,
              },
              note: "Infinite scroll, sync jobs and APIs consumed by machines should default to cursors.",
            },
            caption: "Offset counts positions, which move; a cursor remembers an item, which does not.",
          },
        ],
      },
      {
        id: "keyset",
        heading: "Keyset pagination in SQL",
        blocks: [
          {
            type: "p",
            text: "A cursor query says \"rows that sort after the last one I returned\". The sort must be unique, or rows that share a value can repeat or vanish at page boundaries, so add the primary key as a tie-breaker. Postgres supports row comparisons, which keep the condition compact and index-friendly.",
          },
          {
            type: "code",
            lang: "sql",
            caption: "Newest-first conversations for one user, continued after a cursor",
            source: `-- Index matching the filter and the full sort order
CREATE INDEX idx_conv_user_updated
  ON conversations (user_id, updated_at DESC, id DESC);

-- First page
SELECT id, title, updated_at
FROM conversations
WHERE user_id = $1
ORDER BY updated_at DESC, id DESC
LIMIT 21;                                  -- one extra row tells us if there is a next page

-- Next page: continue strictly after the last row (updated_at, id) we returned
SELECT id, title, updated_at
FROM conversations
WHERE user_id = $1
  AND (updated_at, id) < ($2, $3)
ORDER BY updated_at DESC, id DESC
LIMIT 21;`,
          },
        ],
      },
      {
        id: "cursor-api",
        heading: "Opaque cursors and the response shape",
        blocks: [
          {
            type: "p",
            text: "Don't make clients build cursors from raw columns. Encode the last row's sort values into an opaque string, return it as `next_cursor`, and accept it back unchanged. That lets you change the internal sort later without breaking clients. Bind the cursor to the filters it was created with, and reject cursors that don't decode cleanly with a 400.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Encoding and decoding cursors, and the page envelope",
            source: `import base64, json
from datetime import datetime
from fastapi import Depends, HTTPException, Query

def encode_cursor(updated_at: datetime, row_id: int) -> str:
    raw = json.dumps({"u": updated_at.isoformat(), "id": row_id}).encode()
    return base64.urlsafe_b64encode(raw).decode()

def decode_cursor(cursor: str) -> tuple[datetime, int]:
    try:
        data = json.loads(base64.urlsafe_b64decode(cursor.encode()))
        return datetime.fromisoformat(data["u"]), int(data["id"])
    except Exception:
        raise HTTPException(400, "Invalid cursor")

@app.get("/v1/conversations")
async def list_conversations(cursor: str | None = None,
                             limit: int = Query(20, ge=1, le=100),   # capped page size
                             me: Principal = Depends(current_principal)):
    after = decode_cursor(cursor) if cursor else None
    rows = await repo.page(me.user_id, after=after, limit=limit + 1)
    has_more = len(rows) > limit
    rows = rows[:limit]
    return {
        "data": rows,
        "has_more": has_more,
        "next_cursor": encode_cursor(rows[-1].updated_at, rows[-1].id) if has_more else None,
    }`,
          },
          {
            type: "callout",
            tone: "tip",
            text: "A base64 cursor is readable, not secret. If cursors must not be tampered with, sign them; and always re-apply the user's permission filter in the query, never rely on the cursor for access control.",
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Common pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Run `SELECT count(*)` on every page request for a \"page 3 of 812\" display; exact counts on big tables are expensive. Return `has_more`, or an estimate.",
              "Allow `limit=100000`; cap the page size on the server.",
              "Sort by `created_at` alone; equal timestamps break page boundaries.",
              "Let clients change filters while reusing an old cursor.",
            ],
          },
        ],
      },
      {
        id: "ai-angle",
        heading: "Pagination for AI clients and RAG",
        blocks: [
          {
            type: "p",
            text: "When an agent calls your API through a tool, every row returned lands in its context window and costs tokens. Small default page sizes, compact fields and a clear `has_more`/`next_cursor` let the model fetch more only when it needs to, and make tool descriptions easy to write. Long chat histories are loaded page by page in the UI the same way. Vector search is a little different: top-k similarity results are not a stable ordered list, so \"page 2\" usually means re-running the search with a larger k and skipping the first results, or keeping the result ids for that search session. Keep k modest and rely on reranking rather than deep paging.",
          },
        ],
      },
    ],
    takeaways: [
      "Offset pagination is simple but slow on deep pages and unstable under writes.",
      "Cursor pagination continues after the last item and stays fast at any depth.",
      "Sort by a unique key (add the id as tie-breaker) with a matching index.",
      "Return opaque cursors with `has_more`, and cap page sizes.",
      "Small pages keep agent tool results inside the context budget.",
    ],
  },

  "backend-19": {
    minutes: 5,
    intro:
      "Every piece of data that enters your backend is a claim, not a fact: request bodies, query strings, headers, webhook payloads, files, and especially the JSON your LLM produces. Pydantic lets you describe the shape you expect as a Python class, then parses incoming data into typed objects or rejects it with precise errors. FastAPI uses those models to validate requests, document your API and filter responses. For AI engineers, the same models validate structured model output and tool-call arguments, and their JSON Schema is often what you hand to the model. This deep dive covers constraints, custom validators, strictness, response models and validating LLM output.",
    sections: [
      {
        id: "pipeline",
        heading: "What validation actually does",
        blocks: [
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Raw JSON", sub: "from a client, webhook or LLM" },
                { label: "Parse + coerce", sub: "types, defaults, normalisation" },
                { label: "Constraints", sub: "lengths, ranges, enums, validators", highlight: true },
                { label: "Typed object", sub: "or a list of precise errors" },
              ],
              edges: ["model_validate", "check", "result"],
              note: "In FastAPI, errors become a 422 response automatically, listing every failing field.",
            },
            caption: "After validation, the rest of your code can trust the object: fields exist, have the right types and respect your limits.",
          },
          {
            type: "p",
            text: "Pydantic validates and converts: by default (lax mode) the string `\"5\"` becomes the integer `5` for an `int` field. That is convenient for query strings, which are always text, but can hide client bugs in JSON bodies. Strict mode, per field or per model, turns such coercions into errors.",
          },
        ],
      },
      {
        id: "worked-example",
        heading: "Worked example: a chat request model",
        blocks: [
          {
            type: "code",
            lang: "python",
            caption: "Constraints, a forbidden-extras policy, field and model validators",
            source: `from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

class Attachment(BaseModel):
    model_config = ConfigDict(extra="forbid")
    document_id: int = Field(gt=0)
    pages: list[int] = Field(default_factory=list, max_length=50)

class ChatIn(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    question: str = Field(min_length=1, max_length=4000)   # caps prompt size and cost
    mode: Literal["answer", "summarise", "translate"] = "answer"
    target_language: str | None = Field(default=None, pattern=r"^[a-z]{2}$")
    temperature: float = Field(default=0.2, ge=0.0, le=1.0)
    attachments: list[Attachment] = Field(default_factory=list, max_length=5)

    @field_validator("question")
    @classmethod
    def not_only_symbols(cls, v: str) -> str:
        if not any(ch.isalnum() for ch in v):
            raise ValueError("question must contain text")
        return v

    @model_validator(mode="after")
    def language_needed_for_translate(self):
        if self.mode == "translate" and self.target_language is None:
            raise ValueError("target_language is required when mode is 'translate'")
        return self

@app.post("/v1/chat")
async def chat(body: ChatIn, me: Principal = Depends(current_principal)):
    ...   # body is fully validated here; bad input already got a 422`,
          },
          {
            type: "p",
            text: "`extra=\"forbid\"` rejects unknown fields, which catches typos like `temprature` and stops clients from sneaking in fields such as `tenant_id` that your code might accidentally trust. Field validators check one value; model validators check rules that involve several fields.",
          },
        ],
      },
      {
        id: "responses",
        heading: "Response models are a security feature",
        blocks: [
          {
            type: "p",
            text: "Validation is not only for input. Declaring a `response_model` (or a return type annotation) makes FastAPI serialise only the fields in that model. If your database object grows a `hashed_api_key` or `internal_cost` field, it will not leak just because you returned the whole object. Keep separate models for input, output and storage (`DocumentCreate`, `DocumentOut`, the ORM model) instead of reusing one class everywhere.",
          },
          {
            type: "table",
            headers: ["Model", "Contains", "Never contains"],
            rows: [
              ["`DocumentCreate` (input)", "title, source key, tags", "id, tenant, status"],
              ["`DocumentOut` (output)", "id, title, status, created_at", "storage keys, internal costs"],
              ["ORM / DB model", "everything, including tenant and internal fields", "n/a (never returned directly)"],
            ],
          },
        ],
      },
      {
        id: "llm-output",
        heading: "Validating LLM output and tool arguments",
        blocks: [
          {
            type: "p",
            text: "LLM output is untrusted input that happens to come from your own call. Even with structured output features, check it: fields can be missing, values out of range, or plausible-looking but invalid ids. Pydantic gives you both halves: `model_json_schema()` produces the JSON Schema you can pass as a tool or output schema, and `model_validate_json()` checks what comes back.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Schema out, validation back in, with one repair attempt",
            source: `from datetime import date
from typing import Literal
from pydantic import BaseModel, Field, ValidationError

class Invoice(BaseModel):
    vendor: str = Field(min_length=1)
    total_cents: int = Field(ge=0)
    currency: Literal["EUR", "USD", "GBP"]
    due_date: date | None = None

schema = Invoice.model_json_schema()        # give this to the model as the output schema

async def extract_invoice(text: str) -> Invoice:
    raw = await llm_json(text, schema=schema)
    try:
        return Invoice.model_validate_json(raw)
    except ValidationError as e:
        # Show the model its exact mistakes once, then give up
        raw = await llm_json(text, schema=schema,
                             feedback=f"Fix these errors: {e.errors(include_url=False)}")
        return Invoice.model_validate_json(raw)   # raises again if still invalid`,
          },
        ],
      },
      {
        id: "pitfalls",
        heading: "Pitfalls",
        blocks: [
          {
            type: "list",
            style: "dont",
            items: [
              "Rely on frontend validation; anyone can call the API with curl.",
              "Leave text fields unbounded; a huge prompt is both a cost attack and a latency problem.",
              "Use `dict` or `Any` for request bodies \"for flexibility\"; you lose validation and docs.",
              "Return validation errors that echo secrets or full input back to the client or logs.",
              "Trust IDs inside a valid model; validation proves shape, not permission. Still check the document belongs to the caller's tenant.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Describe expected data as Pydantic models; FastAPI returns 422 for anything else.",
      "Use constraints, `Literal` types and `extra=\"forbid\"` to keep input tight and cheap.",
      "Separate input, output and storage models so internal fields never leak.",
      "Validate LLM output and tool arguments like any other untrusted input.",
      "Valid shape is not authorization; still check ownership.",
    ],
  },

  "backend-20": {
    minutes: 5,
    intro:
      "Logging and monitoring are how you find out what your system is doing when you are not watching. Logs record individual events with context (\"request req_8f2c failed calling the embedding API\"), metrics aggregate numbers over time (\"p95 latency is 4.2 s, error rate 3%\"), and traces follow one request across services and model calls. AI backends need all three plus a few extra signals: tokens, cost per request, time to first token, which model and prompt version answered, and why generation stopped. This deep dive covers structured logs with request ids, the metrics worth tracking, tracing, alerting on what users feel, and keeping prompts and personal data out of places they don't belong.",
    sections: [
      {
        id: "pillars",
        heading: "Logs, metrics and traces",
        blocks: [
          {
            type: "table",
            headers: ["Signal", "Answers", "Example", "Cost profile"],
            rows: [
              ["Logs", "What exactly happened in this request?", "JSON line per event with request_id", "Grows with traffic; sample verbose ones"],
              ["Metrics", "How is the system doing overall, over time?", "Request rate, error rate, latency percentiles, tokens/min", "Cheap if label values stay low-cardinality"],
              ["Traces", "Where did the time go in this request?", "Spans: auth, retrieval, rerank, LLM call", "Usually sampled"],
            ],
          },
          {
            type: "diagram",
            diagram: {
              kind: "flow",
              nodes: [
                { label: "Request + request_id", sub: "generated or taken from a header" },
                { label: "Your code", sub: "logs, metrics, spans share the id", highlight: true },
                { label: "Collector", sub: "e.g. OpenTelemetry Collector" },
                { label: "Backends", sub: "log search, metrics store, tracing" },
                { label: "Dashboards + alerts" },
              ],
              edges: ["middleware", "export", "route", "query"],
            },
            caption: "One id ties all three signals together, so a single complaint leads you to the exact logs, the trace and the metrics around it.",
          },
        ],
      },
      {
        id: "structured-logs",
        heading: "Structured logs with a request id",
        blocks: [
          {
            type: "p",
            text: "Write each log entry as one JSON object with consistent field names, not as a free-form sentence. Then you can filter (`tenant=acme AND level=error`), group and join across instances. Middleware assigns a request id at the edge (or reuses one from an incoming header), stores it in a context variable, and every log line picks it up automatically. Return the same id to the client in a response header so users and support can quote it.",
          },
          {
            type: "code",
            lang: "python",
            caption: "Request-id middleware and a structured log line per LLM call, using structlog",
            source: `import time, uuid
import structlog
from fastapi import Request

structlog.configure(processors=[
    structlog.contextvars.merge_contextvars,      # adds request_id etc. to every line
    structlog.processors.add_log_level,
    structlog.processors.TimeStamper(fmt="iso"),
    structlog.processors.JSONRenderer(),
])
log = structlog.get_logger()

@app.middleware("http")
async def request_context(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or f"req_{uuid.uuid4().hex[:12]}"
    structlog.contextvars.clear_contextvars()
    structlog.contextvars.bind_contextvars(request_id=request_id, route=request.url.path)
    start = time.perf_counter()
    response = await call_next(request)
    log.info("request_done", status=response.status_code,
             duration_ms=round((time.perf_counter() - start) * 1000))
    response.headers["X-Request-ID"] = request_id
    return response

async def answer(question: str, tenant: str) -> str:
    start = time.perf_counter()
    msg = await client.messages.create(model=MODEL, max_tokens=800,
                                       messages=[{"role": "user", "content": question}])
    log.info("llm_call", tenant=tenant, model=MODEL, prompt_version="qa@v14",
             input_tokens=msg.usage.input_tokens, output_tokens=msg.usage.output_tokens,
             stop_reason=msg.stop_reason,
             latency_ms=round((time.perf_counter() - start) * 1000))
    return msg.content[0].text   # note: the question text itself is not logged`,
          },
        ],
      },
      {
        id: "metrics",
        heading: "Metrics and alerts that matter",
        blocks: [
          {
            type: "p",
            text: "For every service and important dependency, track the RED basics: **R**ate (requests per second), **E**rrors (failed requests per second or as a ratio) and **D**uration (latency as percentiles). Averages hide pain: if p50 is 800 ms but p99 is 25 s, one user in a hundred is having a terrible time. For AI routes add time to first token, output tokens per second, tokens and cost per tenant, cache hit rate, retrieval latency and empty-retrieval rate, and the share of responses that stopped because they hit the token limit.",
          },
          {
            type: "list",
            style: "do",
            items: [
              "Alert on symptoms users feel (error rate, p95 latency, queue age), not on every CPU spike.",
              "Alert on spend: tokens or cost per hour far above normal usually means a loop or abuse.",
              "Keep metric labels low-cardinality: route, model, status, tenant tier. Never user ids or prompts.",
              "Make every alert actionable, with a link to a dashboard and a short runbook.",
            ],
          },
        ],
      },
      {
        id: "tracing",
        heading: "Tracing a RAG request",
        blocks: [
          {
            type: "p",
            text: "A trace is a tree of timed spans for one request: authenticate, embed the question, vector search, rerank, build the prompt, call the model, save the message. OpenTelemetry is the common standard for producing traces and propagating trace context across HTTP calls and queues, and many LLM observability tools build on it or accept its data. When a user says \"it was slow\", the trace shows whether the time went to retrieval, a retry loop or the model itself. Propagate the trace context into background jobs too, so an upload and its ingestion appear connected.",
          },
        ],
      },
      {
        id: "privacy",
        heading: "What not to log",
        blocks: [
          {
            type: "callout",
            tone: "warn",
            title: "Prompts are user data",
            text: "Prompts, retrieved chunks and model outputs often contain personal or confidential information. Logging them verbatim into a general log system copies that data to places with broad access and long retention. Log ids, lengths, token counts and hashes by default; if you need full transcripts for debugging or evaluation, store them in a separate, access-controlled store with a defined retention period.",
          },
          {
            type: "list",
            style: "dont",
            items: [
              "Log `Authorization` headers, API keys, cookies or OAuth tokens; scrub them in a logging processor.",
              "Use `print` in production; it has no levels, no structure and no context.",
              "Log every token of a stream at info level; sample, or log a summary when the stream ends.",
              "Swallow exceptions without logging the stack trace and request id.",
            ],
          },
        ],
      },
    ],
    takeaways: [
      "Logs explain single events, metrics show trends, traces show where time went.",
      "Use structured JSON logs and one request id across everything, returned to the client.",
      "Track rate, errors and latency percentiles, plus tokens, cost and time to first token.",
      "Alert on what users feel and on unusual spend.",
      "Never log secrets, and keep prompts and outputs out of general logs.",
    ],
  },
};

export default deepDives;
