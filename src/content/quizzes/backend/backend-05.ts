import type { CustomQuiz } from "../types";

/**
 * WebSockets (backend-05): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, FastAPI docs (WebSockets), RFC 6455 (The WebSocket Protocol).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A browser opens a WebSocket by sending GET /v1/chat with Upgrade: websocket and a Sec-WebSocket-Key. What does a server that accepts reply?",
      options: [
        "101 Switching Protocols, after which the TCP connection speaks WebSocket frames",
        "200 OK with Content-Type: text/event-stream, then a stream of data: lines",
        "201 Created with a Location header pointing at the new socket resource",
        "426 Upgrade Required, telling the client to retry the handshake over HTTP/2",
      ],
      correctAnswer: 0,
      explanation:
        "The handshake is an ordinary HTTP request answered with 101; from then on the same connection carries WebSocket frames in both directions.",
    },
    {
      prompt:
        "What can a WebSocket do that a Server-Sent Events stream cannot?",
      options: [
        "Deliver text to the browser before the full answer has been generated",
        "Survive passing through ordinary HTTP load balancers and proxies",
        "Let client and server each send messages at any time on one connection",
        "Reconnect automatically in the browser and resume from the last event id",
      ],
      correctAnswer: 2,
      explanation:
        "WebSockets are full-duplex; SSE is server-to-client only. Incremental delivery works with both, and automatic reconnect with Last-Event-ID is actually an SSE feature.",
    },
    {
      prompt:
        "A WebSocket has no URLs, methods or status codes per message. How should you structure the traffic on it?",
      options: [
        "Send raw strings and let each side guess the meaning from their content",
        "Use small typed JSON messages with a type, an optional id and a payload",
        "Open a separate socket for every kind of action the client can take",
        "Wrap each message in a full HTTP request so routers can dispatch it",
      ],
      correctAnswer: 1,
      explanation:
        "A WebSocket is a pipe, not an API, so you design the protocol: a type to route on, an id to correlate replies, and a payload you validate like a request body.",
    },
    {
      prompt:
        "The browser's WebSocket API cannot set an Authorization: Bearer header. Which approach authenticates the connection safely?",
      options: [
        "Accept every connection and trust the user id sent inside each later message",
        "Put the user's long-lived refresh token in the query string of the socket URL",
        "Skip authentication, because the handshake already proves the origin",
        "Get a short-lived, single-use ticket over authenticated HTTP and send it on connect",
      ],
      correctAnswer: 3,
      explanation:
        "A ticket obtained through a normal authenticated request and valid only briefly and once avoids exposing long-lived credentials in URLs; secure cookies plus an Origin check also work.",
    },
    {
      prompt:
        "A voice assistant must send microphone audio up and play synthesised audio down during one session. What does WebSocket framing offer for this?",
      options: [
        "Automatic transcoding of audio to text before it reaches your server",
        "Guaranteed delivery even when the TCP connection is dropped mid-sentence",
        "Binary frames in both directions alongside JSON text frames for control",
        "A built-in per-message status code that reports audio decoding errors",
      ],
      correctAnswer: 2,
      explanation:
        "WebSockets carry both text and binary frames either way, so audio chunks and JSON control messages can share one connection; SSE is text-only and one-way.",
    },
  ],
  [
    {
      prompt:
        "Your API runs on six servers. A background worker finishes a job and must notify a user whose WebSocket is open on one of them. How is this usually done?",
      options: [
        "The worker opens its own WebSocket to the user's browser",
        "The worker writes the message to the database and the browser polls it",
        "The load balancer copies every worker message to all six servers' sockets",
        "Publish to Redis pub/sub; whichever server holds the socket delivers it",
      ],
      correctAnswer: 3,
      explanation:
        "A socket lives in one server's memory, so a shared pub/sub layer lets any producer reach it without knowing which server holds the connection.",
    },
    {
      prompt:
        "Reading this handler: on {\"type\": \"ask\"} it runs task = asyncio.create_task(stream_answer(ws, text)); on {\"type\": \"stop\"} it calls task.cancel() and sends {\"type\": \"stopped\"}. Why is the answer run as a task rather than awaited directly?",
      options: [
        "Tasks run on a separate CPU core, so the answer is generated faster",
        "So the receive loop keeps reading and can see the stop message mid-answer",
        "Because await is not allowed inside a WebSocket handler in FastAPI",
        "So the answer survives the client disconnecting and is cached for later",
      ],
      correctAnswer: 1,
      explanation:
        "If the handler awaited the full answer, it could not receive the next message until it finished; a task lets the loop keep reading so the user can interrupt.",
    },
    {
      prompt:
        "Your feature only streams LLM tokens from server to client, and the user's next question is a normal request. Why do the course materials recommend SSE over WebSockets here?",
      options: [
        "It stays plain HTTP, so normal auth headers, proxies and logs just work",
        "SSE delivers tokens with lower latency because it skips TCP entirely",
        "WebSockets cannot carry UTF-8 text, so tokens would need base64 encoding",
        "SSE connections can be shared by many users, cutting server memory use",
      ],
      correctAnswer: 0,
      explanation:
        "When data only flows server to client, SSE avoids a custom protocol, custom auth and stateful socket scaling while giving the same incremental delivery.",
    },
    {
      prompt:
        "A client sends two ask messages quickly on one socket, and the answers' chunks interleave. What lets the client tell which chunk belongs to which question?",
      options: [
        "The WebSocket protocol numbers frames per request automatically",
        "The order of frames, since answers can never be produced concurrently",
        "A client-chosen id in each request, echoed in every reply message",
        "A separate status code the server attaches to each frame it sends",
      ],
      correctAnswer: 2,
      explanation:
        "There is no request-response pairing on a socket, so your protocol needs a correlation id that the server copies into each related message.",
    },
    {
      prompt:
        "A user authenticates when the socket opens. An hour later an admin removes their access to project 9, but the socket is still open. What should the server do?",
      options: [
        "Nothing until reconnect, because the handshake already authorised the user",
        "Check permissions on each message, so requests for project 9 are refused",
        "Close every socket on the server whenever any permission changes",
        "Ask the browser to re-send the original handshake headers each minute",
      ],
      correctAnswer: 1,
      explanation:
        "Messages arrive outside the normal request flow, so authenticating once at connect is not enough; each action must be authorised against current permissions.",
    },
  ],
  [
    {
      prompt:
        "Chat sockets on mobile keep dying after about 60 seconds without traffic, with no close frame received. What is the standard remedy?",
      options: [
        "Switch the socket from text frames to binary frames to avoid proxy filtering",
        "Raise the server's maximum message size so the connection stays valid",
        "Send heartbeat pings at a fixed interval and drop peers that stop answering",
        "Open a second backup socket per user so that one of them always survives",
      ],
      correctAnswer: 2,
      explanation:
        "Load balancers and mobile networks silently close idle connections; periodic pings keep them active and reveal dead peers so both sides can reconnect.",
    },
    {
      prompt:
        "Every deploy, all users briefly lose their live agent progress view. What should the design assume?",
      options: [
        "Rolling restarts close sockets, so clients reconnect and resume from the last id",
        "A deploy should never touch sockets; route them around restarted servers forever",
        "Users should refresh the page manually after each deploy notification",
        "The server should hold deploys until every connected user has gone idle",
      ],
      correctAnswer: 0,
      explanation:
        "Restarts necessarily drop the sockets on that server, so clients must reconnect with backoff and send the last message id they saw to resume.",
    },
    {
      prompt:
        "Your WebSocket server accepts connections and waits for the first message to carry a token, with no time limit. What attack does this invite?",
      options: [
        "Replaying old tokens to read another user's messages",
        "Injecting SQL through the token field of the first message",
        "Downgrading the connection to plain HTTP to steal the token in transit",
        "Exhausting the server with many idle, unauthenticated sockets",
      ],
      correctAnswer: 3,
      explanation:
        "Each open socket costs memory and a file descriptor; closing connections that do not authenticate quickly stops attackers from tying them up cheaply.",
    },
    {
      prompt:
        "A client on a slow network cannot read messages as fast as your server streams tokens to it, and server memory keeps growing. What is this and how do you handle it?",
      options: [
        "A deadlock; restart the event loop whenever memory crosses a threshold",
        "Backpressure; cap the outgoing queue and disconnect clients far behind",
        "A memory leak in JSON encoding; switch the protocol to binary frames",
        "Head-of-line blocking; open more sockets per client to spread the load",
      ],
      correctAnswer: 1,
      explanation:
        "Unread messages pile up in buffers when the consumer is slower than the producer; bounding the queue and dropping laggards keeps one client from exhausting memory.",
    },
    {
      prompt:
        "After a deploy, 50,000 clients all try to reconnect at the same instant and overload the new servers. What client behaviour prevents this?",
      options: [
        "Reconnecting immediately and retrying every 100 ms until it works",
        "Waiting for the user to click a reconnect button before trying again",
        "Falling back to SSE for the first minute after every disconnect",
        "Reconnecting with exponential backoff plus random jitter",
      ],
      correctAnswer: 3,
      explanation:
        "Backoff spreads retries over time and jitter desynchronises the clients, so the reconnect wave arrives gradually instead of as a thundering herd.",
    },
  ],
];

export default quiz;
