import type { CustomQuiz } from "../types";

/**
 * HTTP and Status Codes (backend-02): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, MDN (HTTP response status codes), RFC 9110 (HTTP Semantics).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A request arrives with a correctly signed JWT whose exp claim passed ten minutes ago. Which status code should your API return?",
      options: [
        "400 Bad Request, because the token field is malformed",
        "401 Unauthorized, so the client refreshes the token or logs in",
        "403 Forbidden, because the user is not allowed to call this",
        "410 Gone, because the session no longer exists on the server",
      ],
      correctAnswer: 1,
      explanation:
        "An expired, missing or invalid credential means the caller is not authenticated (401); the right client reaction is to refresh the token or log in again.",
    },
    {
      prompt:
        "A logged-in user on the free plan calls an endpoint that only paid plans may use. Why is 403 the right code rather than 401?",
      options: [
        "403 can be cached by browsers, while 401 responses are never cached",
        "401 is only for requests sent without any Authorization header at all",
        "403 tells the client to retry later with exponential backoff",
        "The user is known; logging in again will not grant the permission",
      ],
      correctAnswer: 3,
      explanation:
        "401 asks 'who are you?' and is fixed by authenticating; 403 means the identity is known but not allowed, so re-authenticating would not change the outcome.",
    },
    {
      prompt:
        "A FastAPI endpoint receives a body that is valid JSON but is missing the required field question. What status does FastAPI return by default?",
      options: [
        "400 Bad Request, since any client mistake maps to 400",
        "500 Internal Server Error, since the handler raised a KeyError",
        "422 Unprocessable Content, with a list of field errors",
        "404 Not Found, since no route matches that body shape",
      ],
      correctAnswer: 2,
      explanation:
        "FastAPI validates the parsed body against the Pydantic model and returns 422 with precise field errors; 400 is better kept for input that makes no sense at all.",
    },
    {
      prompt:
        "Your client receives these responses from an API. Which pair should it retry automatically, with backoff?",
      options: [
        "429 Too Many Requests and 503 Service Unavailable",
        "400 Bad Request and 422 Unprocessable Content errors",
        "401 Unauthorized and 403 Forbidden",
        "404 Not Found and 409 Conflict",
      ],
      correctAnswer: 0,
      explanation:
        "429 means the timing is wrong and 503 means the server is temporarily unable; both may succeed later, whereas the other 4xx repeat the same mistake.",
    },
    {
      prompt:
        "A client retries a payment with the same Idempotency-Key while the first request using that key is still being processed. What status fits best for the second request?",
      options: [
        "201 Created, returning the payment the first request will create",
        "429 Too Many Requests, because the client sent two requests quickly",
        "409 Conflict, because it clashes with an operation still in progress",
        "500 Internal Server Error, because the key table is locked",
      ],
      correctAnswer: 2,
      explanation:
        "409 signals a clash with the current state of the resource; the client can wait and retry to receive the stored result once the first request finishes.",
    },
  ],
  [
    {
      prompt:
        "Your backend calls a model provider that answers 529 (overloaded). What should your own API return to its clients?",
      options: [
        "200 OK with an empty answer, so the chat UI does not show an error",
        "400 Bad Request, because the prompt probably caused the overload",
        "502 Bad Gateway with the provider's raw error body copied verbatim",
        "503 Service Unavailable, ideally with Retry-After, so clients back off",
      ],
      correctAnswer: 3,
      explanation:
        "The failure is temporary and not the client's fault; mapping provider 429/529/503 to your own 503 tells clients to wait and retry instead of fixing their input.",
    },
    {
      prompt:
        "Your retry policy would wait 2 seconds after a failure, but the 429 response carries Retry-After: 30. When should the client send the next attempt?",
      options: [
        "After at least 30 seconds, honouring the server's header",
        "After 2 seconds, because the client's policy takes priority",
        "After 32 seconds, adding the header to the backoff delay",
        "Immediately, because Retry-After only applies to 503",
      ],
      correctAnswer: 0,
      explanation:
        "Retry-After is the server telling you when capacity returns; retrying earlier just earns another 429, so the header sets the minimum wait.",
    },
    {
      prompt:
        "DELETE /v1/documents/42 succeeds and there is nothing useful to send back. Which response is most conventional?",
      options: [
        "200 OK with the body {\"deleted\": false}",
        "204 No Content with an empty body",
        "202 Accepted with a Location header",
        "410 Gone with the deleted document",
      ],
      correctAnswer: 1,
      explanation:
        "204 means the request succeeded and there is intentionally no body; 202 would mean the deletion was only queued.",
    },
    {
      prompt:
        "Reading this client: RETRYABLE = {429, 500, 502, 503, 504, 529}; on success it returns resp.json(); on a code in RETRYABLE it raises TransientError; otherwise it raises PermanentError. What happens when the tool API answers 422?",
      options: [
        "TransientError is raised and the retry layer tries again with backoff",
        "resp.json() is returned, because 422 still carries a JSON body",
        "PermanentError is raised at once, since resending the same input fails",
        "The client sleeps for Retry-After seconds, then sends the request again",
      ],
      correctAnswer: 2,
      explanation:
        "422 is not in RETRYABLE and is not a success, so the code raises PermanentError; a validation failure will fail identically on every retry.",
    },
    {
      prompt:
        "Long LLM generations on your API sometimes return 504 Gateway Timeout after 60 seconds, yet your logs show the handler still running and finishing later. What is the most likely cause and fix?",
      options: [
        "The model rejected the prompt; validate input length before calling it",
        "The proxy's idle timeout cut the response; stream it or use a background job",
        "The handler raised an exception; wrap the model call in try/except",
        "The database pool is exhausted; raise the maximum pool size",
      ],
      correctAnswer: 1,
      explanation:
        "A gateway returns 504 when the upstream does not answer within its timeout, even though your code keeps running; streaming early bytes or moving the work to a job avoids it.",
    },
  ],
  [
    {
      prompt:
        "An SSE chat endpoint has sent 200 OK and 300 tokens when the model provider fails. How should the server report the failure?",
      options: [
        "Change the response status to 502 before closing the connection",
        "Close the connection silently; the client will infer an error from the status",
        "Send an explicit error event inside the stream, then end it",
        "Return a second HTTP response with status 500 on the same stream",
      ],
      correctAnswer: 2,
      explanation:
        "The status line went out before the first token and cannot change, so failures mid-stream must travel as events; the client treats a stream without done as interrupted.",
    },
    {
      prompt:
        "A batch script retries every non-2xx response five times. Why is that harmful for a 400 Bad Request from a provider?",
      options: [
        "400 responses are billed at a higher rate than successful requests",
        "Providers treat a retried 400 as a new request and process it twice",
        "The fifth retry of a 400 is automatically escalated to a 500",
        "The same malformed request fails every time and can get your key flagged",
      ],
      correctAnswer: 3,
      explanation:
        "A 4xx other than 429 means the request itself is wrong, so repeats fail identically, waste quota and can look like abuse; fix the input instead.",
    },
    {
      prompt:
        "Which pairing of server-side situation and status code is correct?",
      options: [
        "A KeyError bug in your handler → 503; the model provider is down → 500",
        "A KeyError bug in your handler → 500; the model provider is down → 503",
        "A KeyError bug in your handler → 422; the model provider is down → 504",
        "A KeyError bug in your handler → 400; the model provider is down → 429",
      ],
      correctAnswer: 1,
      explanation:
        "500 means an unhandled failure in your own code, while 503 says the service is temporarily unable to handle the request, such as when a dependency is unavailable.",
    },
    {
      prompt:
        "What should the body of a 500 response from a public API contain?",
      options: [
        "A generic message plus a request id that links to the server logs",
        "The full Python traceback, so client developers can report the bug",
        "The failing SQL query, so the client can correct its parameters",
        "Nothing at all, because 5xx responses must not include a body",
      ],
      correctAnswer: 0,
      explanation:
        "5xx bodies should hide internals that help attackers, while a request id lets support jump straight to the matching log lines.",
    },
    {
      prompt:
        "A client sends GET /v1/documents/42 with If-None-Match set to the ETag it received earlier, and the document has not changed. What should the server return?",
      options: [
        "200 OK with the full document again",
        "204 No Content with the new ETag",
        "412 Precondition Failed with no body",
        "304 Not Modified with no body",
      ],
      correctAnswer: 3,
      explanation:
        "A matching ETag on a conditional GET means the client's cached copy is still current, so 304 tells it to reuse the cache without resending the body.",
    },
  ],
];

export default quiz;
