import type { CustomQuiz } from "../types";

/**
 * REST APIs (backend-01): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend-01.ts, FastAPI docs (First Steps), RFC 9110 (HTTP Semantics: safe and
 * idempotent methods), RFC 9457 (Problem Details).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "A mobile client's request times out and it cannot tell whether the server processed it. Without any extra machinery such as idempotency keys, which request is safe to simply send again?",
      options: [
        "POST /v1/documents with the same title and text, creating the document",
        "POST /v1/payments with the same amount, charging the saved card",
        "PATCH /v1/counters/7 with the body {\"increment\": 1}",
        "PUT /v1/documents/42 with the complete new version of the document",
      ],
      correctAnswer: 3,
      explanation:
        "PUT replaces the resource with the same full state each time, so repeating it has the same effect; the POSTs create or charge twice and the increment PATCH adds twice.",
    },
    {
      prompt:
        "A document has the fields title, text and tags. A client sends PUT /v1/documents/42 with only {\"title\": \"Q3 final\"} to a server that follows PUT semantics strictly. What should happen to text and tags?",
      options: [
        "They keep their stored values, because PUT only touches fields present in the body",
        "They are cleared or the request is rejected, because PUT sends the full replacement",
        "They are merged with the new title and the server responds 201 Created",
        "They are copied into a new version while the old version stays readable at /v1/documents/42",
      ],
      correctAnswer: 1,
      explanation:
        "PUT replaces the whole representation, so omitted fields are reset (or the server rejects the incomplete body); PATCH is the method for changing only some fields.",
    },
    {
      prompt:
        "Your API runs as ten identical copies behind a round-robin load balancer, and consecutive requests from one user land on different copies. What property of REST makes this work?",
      options: [
        "Each request carries its own credentials and ids, so no copy needs memory of earlier calls",
        "Each copy caches the user's last request in RAM and forwards misses to its neighbours",
        "The load balancer pins every user to one copy for the lifetime of their access token",
        "HTTP keep-alive guarantees a client's requests all reuse the same server connection",
      ],
      correctAnswer: 0,
      explanation:
        "Statelessness means every request is self-contained (token in Authorization, resources by id), so any copy can answer it; durable state lives in the database, not in server memory.",
    },
    {
      prompt: "Which request is the RESTful way to add a new message to chat 7?",
      options: [
        "GET /v1/addMessage?chat=7&text=hello",
        "POST /v1/chats/7/createMessage",
        "POST /v1/chats/7/messages",
        "PUT /v1/messages/new?chat_id=7",
      ],
      correctAnswer: 2,
      explanation:
        "The path names the collection (messages belonging to chat 7) and the method carries the action; verbs in the path and GET for writes break the uniform interface.",
    },
    {
      prompt:
        "A POST /v1/documents call successfully creates document 42 and returns its JSON. Which response best follows HTTP conventions?",
      options: [
        "200 OK with the JSON and a Content-Location of the collection",
        "201 Created with the JSON and a Location: /v1/documents/42 header",
        "202 Accepted with the JSON and a Retry-After header for the client",
        "204 No Content and a Location: /v1/documents/42 header",
      ],
      correctAnswer: 1,
      explanation:
        "201 Created signals that a new resource exists, and the Location header tells the client its URL; 202 is for queued work and 204 carries no body.",
    },
  ],
  [
    {
      prompt:
        "You need an endpoint that re-runs ingestion for an existing document, which is not a simple create, read, update or delete. Which design do most large APIs use?",
      options: [
        "GET /v1/documents/42?reindex=true, so the action stays cacheable",
        "PUT /v1/documents/42 with a body field action set to \"reindex\"",
        "POST /v1/documents/42/reindex, modelling the action as a sub-resource",
        "DELETE /v1/documents/42, then recreating the document with POST",
      ],
      correctAnswer: 2,
      explanation:
        "A POST to an action sub-resource is the pragmatic, widely used exception for non-CRUD operations; GET must stay safe and overloading PUT hides the action.",
    },
    {
      prompt:
        "Mobile apps already in users' hands call GET /v1/documents/42. Which change can you ship inside /v1 without breaking any of them?",
      options: [
        "Renaming the response field created to created_at for consistency",
        "Making the optional request field language required on POST",
        "Changing the id field from a number to a string such as \"doc_42\"",
        "Adding a new optional field word_count to the response body",
      ],
      correctAnswer: 3,
      explanation:
        "Additive, optional changes are safe because existing clients ignore unknown fields; renames, new required inputs and type changes break them and need /v2.",
    },
    {
      prompt:
        "Why do well-designed list endpoints return {\"data\": [...], \"next_cursor\": \"...\"} instead of a bare JSON array?",
      options: [
        "Fields like cursors or totals can be added later without breaking clients",
        "Browser JSON parsers reject top-level arrays for security reasons since ES5",
        "An object lets the server gzip the items more efficiently than an array would",
        "HTTP caches can only store JSON responses whose top-level value is an object",
      ],
      correctAnswer: 0,
      explanation:
        "Wrapping the list leaves room for pagination and metadata fields to be added additively, whereas a bare array cannot grow without changing its shape.",
    },
    {
      prompt:
        "Ingesting an uploaded 300-page PDF takes about four minutes, far longer than your gateway's 30-second timeout. How should POST /v1/documents respond?",
      options: [
        "Hold the connection open and return 201 Created after ingestion completes",
        "Return 202 Accepted at once, with a job URL the client can poll for status",
        "Return 200 OK with an empty body and ingest the file lazily on the next GET",
        "Return 503 Service Unavailable with Retry-After until ingestion finishes",
      ],
      correctAnswer: 1,
      explanation:
        "202 Accepted says the work was queued, not finished; returning a job or status URL keeps the request fast and lets the client check progress.",
    },
    {
      prompt:
        "An admin page needs only the documents whose status is failed, newest first. Where do the filter and the sort belong?",
      options: [
        "In a separate collection path such as /v1/failed-documents-newest",
        "In a JSON body attached to the GET request",
        "In custom headers such as X-Filter-Status and X-Sort-Order",
        "In query parameters: /v1/documents?status=failed&sort=-created_at",
      ],
      correctAnswer: 3,
      explanation:
        "The path names the resource and the query string filters or shapes the result; GET bodies have no defined meaning and custom headers are invisible to caches and links.",
    },
  ],
  [
    {
      prompt:
        "An old admin page lists links to GET /v1/documents/{id}/delete. After a search-engine crawler visits the page, many documents are gone. What design rule was broken?",
      options: [
        "GET must be safe; crawlers, caches and prefetchers call it without asking anyone",
        "DELETE endpoints must always return 204 instead of an HTML confirmation page",
        "Every URL must be versioned, or crawlers fall back to an older destructive route",
        "Crawlers send the site's cookies, so all admin routes require a CSRF token on GET",
      ],
      correctAnswer: 0,
      explanation:
        "Clients and intermediaries assume GET has no side effects and call it freely; a destructive action must use DELETE (or POST) so it only happens on purpose.",
    },
    {
      prompt:
        "A handler stores the user's 'current chat id' in a module-level variable set by one request and read by the next. It works locally, but in production with three replicas users see other chats or errors. What is the cause?",
      options: [
        "Module-level variables are reset by FastAPI after every response is sent",
        "Request state is kept in one server's memory, breaking statelessness across replicas",
        "The replicas run different Python versions that serialise the variable differently",
        "The load balancer strips the Authorization header before forwarding the request",
      ],
      correctAnswer: 1,
      explanation:
        "Consecutive requests can hit different replicas, and a process-global is shared by all users on one replica; the chat id must come from the request itself or the database.",
    },
    {
      prompt:
        "Your API answers failures with 200 OK and a body like {\"error\": \"model failed\"}. Users complain of errors, yet dashboards show a 0% error rate. Why?",
      options: [
        "Dashboards only count errors that are logged at the CRITICAL level",
        "The JSON error body is stripped by the load balancer before being logged",
        "Monitoring, retries and clients read the status code, which says success",
        "A 200 response is cached by browsers, so failed requests never reach the server",
      ],
      correctAnswer: 2,
      explanation:
        "Error rates, alerts and retry logic key off the status code; a 200 hides the failure from all of them and forces every client to parse the body.",
    },
    {
      prompt:
        "User A requests GET /v1/documents/981, which exists but belongs to user B. Why do many APIs return 404 here instead of 403?",
      options: [
        "403 is reserved for requests that lack an Authorization header",
        "404 tells clients to retry later, when access may have been granted",
        "403 would force the client to discard its valid access token",
        "404 avoids confirming which ids exist, so attackers cannot probe for them",
      ],
      correctAnswer: 3,
      explanation:
        "A 403 reveals that document 981 exists; answering 404 treats resources the caller may not see as non-existent and stops id enumeration.",
    },
    {
      prompt:
        "Reading this code: DOCS = {1: ..., 2: ...}; create uses doc_id = len(DOCS) + 1; DELETE does DOCS.pop(doc_id, None). A client deletes document 1, then creates a new one. What happens?",
      options: [
        "It overwrites document 2, because len(DOCS) + 1 equals 2",
        "The new document gets id 1, reusing the freed slot",
        "The create fails with 409 Conflict, because id 2 exists",
        "The new document gets id 3, because ids only ever increase",
      ],
      correctAnswer: 0,
      explanation:
        "After the delete len(DOCS) is 1, so the new id is 2 and DOCS[2] is silently replaced; real APIs let the database generate ids (a sequence or UUID).",
    },
  ],
];

export default quiz;
