import type { CustomQuiz } from "../types";

/**
 * Streaming Responses (system-design-06): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/system-design.ts,
 * the system-design-06 deep dive (path of a token, SSE wire format, buffering, partial rendering,
 * cancellation, errors and guardrails mid-stream), Anthropic Claude Docs (Streaming messages).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt: "What does streaming a model's answer actually change compared with returning it in one response?",
      options: [
        "It shortens total generation time, because the model emits smaller chunks faster",
        "It lowers the cost per request, because streamed tokens are billed at a discount",
        "Users start reading after the first token, while total generation time stays the same",
        "It lets the model see the user's reaction mid-answer and adjust the rest accordingly",
      ],
      correctAnswer: 2,
      explanation:
        "The total work is unchanged; streaming moves the moment the user sees text from the end of generation to the time to first token, which changes perceived speed.",
    },
    {
      prompt: "How are tokens usually delivered with Server-Sent Events (SSE)?",
      options: [
        "As a WebSocket session in which the client must acknowledge each token it receives",
        "Over one long-lived HTTP response of small 'data:' lines, each ended by a blank line",
        "As a series of short HTTP requests that the browser polls every hundred milliseconds",
        "As a single gzip-compressed JSON array that the browser unpacks once it has fully arrived",
      ],
      correctAnswer: 1,
      explanation:
        "SSE is plain text over a single held-open HTTP response, which also makes it easy to debug with curl -N.",
    },
    {
      prompt:
        "A user closes the browser tab halfway through a long streamed answer, and the server does nothing special. What happens?",
      options: [
        "The provider detects the closed tab directly and stops generating at no cost",
        "The browser keeps the connection open in the background until the answer ends",
        "The answer is cached and delivered the next time the user opens the application",
        "Generation continues upstream and you keep paying for tokens nobody reads",
      ],
      correctAnswer: 3,
      explanation:
        "Your server sees the client connection end, but unless it aborts the upstream request, generation and billing continue for nobody.",
    },
    {
      prompt:
        "A stream fails halfway because the provider errors. Why can't the server simply return an HTTP 500 at that point?",
      options: [
        "The 200 status and headers were already sent, so the error must go as an event in the stream",
        "Browsers ignore status codes on streamed responses, so they treat any error as a success",
        "SSE does not allow responses with a 500 status, so the connection would hang indefinitely",
        "HTTP/2 merges all status codes of a streamed response into the last frame it receives",
      ],
      correctAnswer: 0,
      explanation:
        "Once streaming starts, the status line is gone; failures mid-answer must be signalled inside the stream as an error event the UI understands.",
    },
    {
      prompt:
        'A Next.js route does `const stream = client.messages.stream({...}); req.signal.addEventListener("abort", () => stream.abort());`. What does the second line achieve?',
      options: [
        "It restarts the stream on a backup model whenever the provider aborts the request",
        "It lets the user resume the same answer later from where the connection dropped",
        "When the client disconnects, it cancels the provider stream so generation stops",
        "It aborts the request if the provider has not sent a first token within the timeout",
      ],
      correctAnswer: 2,
      explanation:
        "req.signal fires when the client goes away; wiring it to stream.abort() propagates cancellation upstream so you stop paying for unread tokens.",
    },
  ],
  [
    {
      prompt:
        "A chat UI re-renders Markdown on every tiny token delta and flickers on half-finished code fences and tables. What is a good approach?",
      options: [
        "Re-parse the accumulated text with a forgiving renderer, throttled to once per frame",
        "Buffer the whole answer on the server and send it only after the final token arrives",
        "Strip all Markdown from the stream and display plain text until generation completes",
        "Ask the model to emit HTML instead of Markdown, since HTML is always valid when cut",
      ],
      correctAnswer: 0,
      explanation:
        "Partial output is often half-valid Markdown; a forgiving re-parse of the whole text, throttled to animation frames, renders smoothly without losing streaming.",
    },
    {
      prompt:
        "A feature streams a JSON object that fills a form on screen. How should the client handle the partial JSON?",
      options: [
        "Call JSON.parse on every chunk and skip chunks that throw a parse error",
        "Disable streaming for JSON, because partial structured output cannot be shown",
        "Ask the model to repeat the complete object after every new field it generates",
        "Use an incremental parser, or stream text and send the data as a final event",
      ],
      correctAnswer: 3,
      explanation:
        "Naive parsing of partial JSON breaks; an incremental parser exposes completed fields as they finish, or the structured data can arrive as a separate final event.",
    },
    {
      prompt:
        "Why do many backends send typed SSE events (status, delta, citation, error, done) instead of only raw text deltas?",
      options: [
        "Typed events compress better, so they reduce bandwidth for long streamed answers",
        "The UI can show progress, citations and errors from the same stream unambiguously",
        "Browsers require an event type on every SSE message or they close the connection",
        "Providers bill raw text deltas at a higher rate than typed events with metadata",
      ],
      correctAnswer: 1,
      explanation:
        "With only raw text, the client cannot tell answer text from a status line or an error; typed events let one stream carry all of them.",
    },
    {
      prompt:
        "Output moderation is required for a feature, but tokens reach users as they are generated. Which approach is reasonable?",
      options: [
        "Run moderation on the final text only, since users rarely read the first few tokens",
        "Skip output moderation entirely for streamed features and rely on input checks only",
        "Check input up front and check accumulated output periodically, or buffer a little",
        "Moderate each single token as it arrives, since a harmful answer starts with a bad token",
      ],
      correctAnswer: 2,
      explanation:
        "Output checks cannot all run before users see text; combine an upfront input check with periodic checks on the accumulated output, or small buffering for high-risk features.",
    },
    {
      prompt: "A nightly job writes summaries of the day's tickets into a database. Should it stream?",
      options: [
        "No; nobody is watching, and a plain call is easier to retry and validate",
        "Yes; streaming lowers the cost of each summary by roughly a half",
        "Yes; streaming is required for answers longer than a few hundred tokens",
        "No; streaming APIs refuse requests that come from server-side jobs",
      ],
      correctAnswer: 0,
      explanation:
        "Streaming helps perceived speed for a watching user; for background work it adds complexity without benefit.",
    },
  ],
  [
    {
      prompt:
        "Streaming works on localhost, but in production the whole answer appears at once after a long wait. What is the most likely cause?",
      options: [
        "The production model is larger, so it no longer supports token-by-token streaming",
        "The browser disables SSE for sites served over HTTPS in production environments",
        "Production has more users, so the provider batches their tokens into one response",
        "A reverse proxy or compression layer buffers the response before forwarding it",
      ],
      correctAnswer: 3,
      explanation:
        "Every hop must forward chunks immediately; set text/event-stream, disable proxy buffering for the route and test through the real production path.",
    },
    {
      prompt:
        "The cost dashboard undercounts spend; investigation shows usage is logged only after a stream completes. Which streams are missing?",
      options: [
        "Streams with a very short time to first token, which skip the usage step",
        "Streams the user aborted or that failed midway, so no success log ever ran",
        "Streams that used prompt caching, since cached tokens are excluded from usage",
        "Streams longer than max_tokens, whose usage is reported in a separate invoice",
      ],
      correctAnswer: 1,
      explanation:
        "Aborted and failed streams still consumed tokens; log partial text and usage when a stream ends for any reason, not only on success.",
    },
    {
      prompt:
        "Halfway through a streamed answer the provider fails. A developer proposes retrying automatically on another model and streaming its full answer. What is the problem?",
      options: [
        "The user already saw the first half, which may not match the new model's answer",
        "Backup models cannot accept the same prompt as the primary while a stream is open",
        "Retries on another model always cost twice as much as the original request did",
        "The new answer would arrive faster than the first one and confuse the frontend",
      ],
      correctAnswer: 0,
      explanation:
        "Silently stitching or replacing a half-shown answer confuses users; show an error with a retry option instead, and keep automatic fallbacks before the first token.",
    },
    {
      prompt:
        "Time to first token is 0.5 s and the model generates 600 output tokens at 50 tokens/s. Roughly when does the user first see text with streaming, and without it?",
      options: [
        "At 0.5 s with streaming, and at 12 s without",
        "At 12.5 s in both cases, since the work is equal",
        "At 0.5 s with streaming, and at 12.5 s without",
        "At 0.02 s with streaming, and at 12.5 s without",
      ],
      correctAnswer: 2,
      explanation:
        "Generation takes 600 / 50 = 12 s after the first token, so the full answer is ready at 0.5 + 12 = 12.5 s; streaming shows text at the 0.5 s TTFT.",
    },
    {
      prompt:
        "An agent spends about 8 seconds on retrieval and tool calls before its first answer token. Users think it has frozen. What helps most?",
      options: [
        "Lower max_tokens so the final answer is shorter and finishes sooner",
        "Switch from SSE to WebSockets, which deliver tokens with less latency",
        "Return the answer without streaming so the wait feels more deliberate",
        "Stream status events for each step, so the user can see work happening",
      ],
      correctAnswer: 3,
      explanation:
        "Streaming is not only answer text: status lines, plans and tool calls tell users progress is being made and let them interrupt early.",
    },
  ],
];

export default quiz;
