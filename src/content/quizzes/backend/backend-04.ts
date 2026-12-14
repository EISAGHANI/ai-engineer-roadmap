import type { CustomQuiz } from "../types";

/**
 * Streaming with SSE (backend-04): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, MDN (Using server-sent events), the HTML Living Standard (EventSource).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A FastAPI generator streams text/event-stream. Which yield produces one complete, correctly terminated SSE event?",
      options: [
        "yield f\"{text}\\n\"",
        "yield f\"data: {text}\\n\\n\"",
        "yield f\"event: {text}\"",
        "yield f\"data={text};\\n\\n\"",
      ],
      correctAnswer: 1,
      explanation:
        "Each SSE event is one or more field lines such as data: followed by a blank line; the double newline is what tells the browser the event is complete.",
    },
    {
      prompt:
        "A model needs 8 seconds to generate a full answer, and its first token arrives after 0.4 seconds. With SSE streaming instead of one JSON response, when does the user first see text?",
      options: [
        "After about 8 seconds, since SSE only changes how the bytes are framed",
        "After about 4.2 seconds, halfway through the generation",
        "After about 8.4 seconds, since streaming adds per-event overhead",
        "After about 0.4 seconds, at the time to first token",
      ],
      correctAnswer: 3,
      explanation:
        "Streaming forwards each chunk as soon as it exists, so perceived latency drops from the full 8 s generation to the 0.4 s time to first token.",
    },
    {
      prompt:
        "Your chat endpoint is POST /v1/chat with a JSON body and an Authorization: Bearer header. Why do most frontends read it with fetch and a stream reader instead of the browser's EventSource?",
      options: [
        "EventSource only issues GET requests and cannot set custom headers",
        "EventSource cannot parse JSON, so every data: line must be plain text",
        "EventSource closes the connection after the first event it receives",
        "EventSource only works over WebSocket upgrades, not plain HTTP",
      ],
      correctAnswer: 0,
      explanation:
        "The built-in EventSource supports only GET without custom headers, so POST bodies and bearer tokens need fetch with a ReadableStream (or a small helper library).",
    },
    {
      prompt:
        "The server tags each event with id: 17, id: 18 and so on, and the connection drops after event 42. How can the stream resume without repeating text?",
      options: [
        "The browser replays events 1 to 42 from its cache, then asks for new ones",
        "The server keeps the TCP socket open, so the drop never reaches the app",
        "On reconnect the client sends Last-Event-ID: 42 and the server continues after it",
        "The client must send a new POST with the full prompt, so the answer restarts",
      ],
      correctAnswer: 2,
      explanation:
        "The id: field records the position, and a reconnecting client sends it back as the Last-Event-ID header so a server that kept the events can continue from there.",
    },
    {
      prompt:
        "In an SSE-based chat, how does the user's next question reach the server while answers are streamed?",
      options: [
        "As a new, ordinary HTTP request, because SSE only carries server-to-client data",
        "As a data: line that the browser writes back up the open event stream",
        "As a ping comment that the server parses as the next user message",
        "As a WebSocket frame, because SSE upgrades the connection automatically",
      ],
      correctAnswer: 0,
      explanation:
        "SSE is one-way; the client sends input with normal requests, which is why it suits token streams and progress updates but not live two-way audio.",
    },
  ],
  [
    {
      prompt:
        "An endpoint yields f\"data: {text}\\n\\n\" for each model chunk. Answers containing code blocks arrive broken in the UI. What is the cause and the fix?",
      options: [
        "Code blocks are too long for one event; split each chunk into single characters",
        "The browser strips backticks from event streams; base64-encode each chunk",
        "A newline inside a chunk ends or splits the event; send JSON per event instead",
        "SSE only allows ASCII text; transliterate the code before sending it",
      ],
      correctAnswer: 2,
      explanation:
        "Newlines are part of the event framing, so raw text containing them corrupts events; json.dumps escapes newlines and keeps each event one data: line.",
    },
    {
      prompt:
        "Your agent stream must carry text deltas, tool-call progress, errors and a final usage summary. What is the cleanest way to let the frontend handle them differently?",
      options: [
        "Open a separate SSE connection for each of the four kinds of message",
        "Name each event with an event: line, such as delta, tool, error and done",
        "Prefix every data: line with a number from 1 to 4 for the message kind",
        "Send all four kinds as plain text and let the frontend guess with regexes",
      ],
      correctAnswer: 1,
      explanation:
        "The event: field gives each message a type the client can route on, while one JSON object per data: line carries the payload.",
    },
    {
      prompt:
        "Which feature is the clearest reason to choose WebSockets over SSE?",
      options: [
        "Streaming LLM tokens to a chat window as they are generated",
        "Showing 'searching documents' and 'calling tool' steps of an agent",
        "Reporting the progress of a long document-ingestion job",
        "A voice agent receiving live microphone audio while it speaks",
      ],
      correctAnswer: 3,
      explanation:
        "Live audio flows continuously from client to server during the session, which needs a two-way channel; the other cases are server-to-client and fit SSE.",
    },
    {
      prompt:
        "During a 45-second tool call, no tokens are produced and the load balancer closes idle connections after 30 seconds. What keeps the stream alive?",
      options: [
        "Sending a comment line such as : ping every 15 seconds or so",
        "Setting retry: 45000 so the browser waits longer before closing",
        "Sending one empty data: line once the tool call has finished",
        "Switching the response content type to application/json",
      ],
      correctAnswer: 0,
      explanation:
        "Clients ignore comment lines, but they are bytes on the wire that reset idle timers; retry: only controls the browser's reconnect delay.",
    },
    {
      prompt:
        "When should the server save a streamed assistant answer to the conversation history?",
      options: [
        "Only once the client sends an acknowledgement that it displayed the whole answer",
        "Before the first token, using the prompt as a placeholder answer",
        "When the stream finishes or is cut off, whether or not the client saw it",
        "Never; the frontend stores the text and uploads it with the next question",
      ],
      correctAnswer: 2,
      explanation:
        "Saving server-side when generation ends (or is interrupted) keeps history complete even if the tab closed, so you do not lose an answer you already paid for.",
    },
  ],
  [
    {
      prompt:
        "Locally the answer streams word by word, but behind nginx in production users see nothing for 10 seconds and then the whole answer at once. What is the most likely cause?",
      options: [
        "The browser's EventSource batches events until the connection closes",
        "nginx is using HTTP/2, which does not support text/event-stream",
        "The model provider disables streaming for production API keys",
        "The proxy buffers the response; disable buffering for this route",
      ],
      correctAnswer: 3,
      explanation:
        "nginx buffers proxied responses by default, holding chunks until the end; proxy_buffering off or the X-Accel-Buffering: no header lets each event through at once.",
    },
    {
      prompt:
        "Users often close the tab mid-answer, yet your token bill shows every answer generated to its full length. What fix addresses this?",
      options: [
        "Lower max_tokens for all users so that abandoned answers cost less",
        "Check for client disconnect in the generator and stop the upstream stream",
        "Add a retry: field so the browser reconnects and reads the remaining text",
        "Send a done event earlier so the browser closes the stream faster",
      ],
      correctAnswer: 1,
      explanation:
        "If nobody checks request.is_disconnected (or handles cancellation), the server keeps pulling tokens that no one will read; stopping the upstream stream stops the spend.",
    },
    {
      prompt:
        "A client's stream ends after 120 tokens with no done event and no error event. How should the client interpret it?",
      options: [
        "As a complete answer, since the server closed the connection cleanly",
        "As a rate-limit response that must be retried after 60 seconds",
        "As an interrupted answer, and offer a retry or mark it incomplete",
        "As a duplicate stream that should be discarded entirely",
      ],
      correctAnswer: 2,
      explanation:
        "Because the 200 was sent at the start, only an explicit done event proves completion; an end without it means the stream was cut off.",
    },
    {
      prompt:
        "After a gzip compression middleware is added to the API, the chat stream starts arriving in large bursts several seconds apart. What is the fix?",
      options: [
        "Disable compression for the streaming route so chunks are flushed as they come",
        "Increase the gzip compression level so each burst arrives sooner",
        "Switch the stream to binary frames so gzip treats them as already compressed",
        "Add a Content-Length header so the middleware knows when it should flush",
      ],
      correctAnswer: 0,
      explanation:
        "Compressors collect output into blocks before emitting them, which batches small events; excluding the stream route restores per-token delivery.",
    },
    {
      prompt:
        "Why should an SSE endpoint check authentication, input validation and rate limits before it yields the first event?",
      options: [
        "SSE events cannot carry JSON, so error details must be sent as headers",
        "The browser refuses to keep open an event stream that contains error events",
        "Proxies drop streams whose first event arrives later than one second",
        "Once the first byte is out the 200 is sent, so 401, 422 or 429 is impossible",
      ],
      correctAnswer: 3,
      explanation:
        "Once streaming starts the status code is fixed; failing early lets you return a proper 4xx that clients, retries and monitoring understand.",
    },
  ],
];

export default quiz;
