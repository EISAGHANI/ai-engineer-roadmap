import type { DeepDive } from "./types";

/** REST APIs: the full explanation for the standalone concept page. */
const deepDive: DeepDive = {
  minutes: 12,
  intro:
    "REST (Representational State Transfer) is a style for designing web APIs around resources. Instead of inventing a new function name for every action, you give each thing in your system an address (a URL) and use the small, fixed set of HTTP methods to read and change it. Almost every AI product you will build is a REST API with a model behind it: the chat app calls `POST /v1/chats/42/messages`, the admin page calls `GET /v1/documents?status=failed`. This page walks through how a request is built, how to design clean URLs, which status codes to return, and how to shape lists, errors and versions so clients can rely on you.",
  sections: [
    {
      id: "big-picture",
      heading: "The big picture: clients, resources and representations",
      blocks: [
        {
          type: "p",
          text: "A REST API sits between clients (a browser, a mobile app, another service, an AI agent) and your data. The client never touches the database. It sends an HTTP request that names a resource and an action, and the server answers with a status code and a representation of that resource, usually JSON.",
        },
        {
          type: "figure",
          figure: "RestRequestFlow",
          caption:
            "One round trip: the client sends a method, URL, headers and an optional body; the API checks it, talks to the database, and returns a status code plus JSON.",
        },
        {
          type: "p",
          text: "A resource is any noun your users care about: a document, a user, a chat, a message, a billing invoice. The representation is the JSON you send back. The same document can be represented differently for different clients (a short version in a list, the full version on its own page), but the URL identifies the thing itself.",
        },
        {
          type: "list",
          style: "bullet",
          items: [
            "**Resources have addresses.** `/v1/documents/42` always means document 42.",
            "**A uniform interface.** The same few methods (GET, POST, PUT, PATCH, DELETE) work on every resource, so clients don't need a manual for each endpoint.",
            "**Stateless requests.** Every request carries everything the server needs (who you are, what you want). The server does not remember earlier requests between calls.",
            "**Standard status codes** tell the client what happened without reading the body.",
          ],
        },
      ],
    },
    {
      id: "anatomy",
      heading: "Anatomy of a request",
      blocks: [
        {
          type: "p",
          text: "Every REST call is an ordinary HTTP request. It has four parts: a method, a URL, headers and (sometimes) a body. Knowing each part well is most of REST.",
        },
        {
          type: "figure",
          figure: "UrlAnatomy",
          caption:
            "The parts of a URL. The path names the resource; the query string filters or shapes the result but does not name a different thing.",
        },
        {
          type: "p",
          text: "Here is the raw text of a request that creates a document and the response the server sends back. Tools like `curl -v` or the Network tab in your browser show exactly this.",
        },
        {
          type: "code",
          lang: "http",
          caption: "Request: create a document",
          source:
            'POST /v1/documents HTTP/1.1\nHost: api.example.com\nAuthorization: Bearer eyJhbGciOi...\nContent-Type: application/json\nIdempotency-Key: 6f1c2b0e-8d3a-4c55-9a7e-2d1f0b9c4e11\n\n{\n  "title": "Q3 board report",\n  "source_url": "https://files.example.com/q3.pdf"\n}',
        },
        {
          type: "code",
          lang: "http",
          caption: "Response: 201 Created, with the new resource and its address",
          source:
            'HTTP/1.1 201 Created\nContent-Type: application/json\nLocation: /v1/documents/42\n\n{\n  "id": 42,\n  "title": "Q3 board report",\n  "status": "processing",\n  "created_at": "2026-12-01T14:02:11Z"\n}',
        },
        {
          type: "table",
          caption: "Headers you will use in almost every API",
          headers: ["Header", "Direction", "What it does"],
          rows: [
            ["`Authorization`", "request", "Proves who is calling, e.g. `Bearer <token>`."],
            ["`Content-Type`", "both", "Format of the body, usually `application/json`."],
            ["`Accept`", "request", "Formats the client can read, e.g. `application/json` or `text/event-stream`."],
            ["`Location`", "response", "URL of a newly created resource (with 201) or a job (with 202)."],
            ["`Retry-After`", "response", "How many seconds to wait after 429 or 503."],
            ["`ETag` / `If-Match`", "both", "Version of a resource, used for caching and safe updates."],
          ],
        },
      ],
    },
    {
      id: "methods",
      heading: "Methods: what each verb means",
      blocks: [
        {
          type: "p",
          text: "The method says what you want to do with the resource. Two properties matter a lot in practice. A **safe** method never changes data, so caches, crawlers and link prefetchers may call it freely. An **idempotent** method has the same effect whether you send it once or five times, so it is safe to retry after a timeout.",
        },
        {
          type: "table",
          caption: "The five methods you need",
          headers: ["Method", "Meaning", "Example", "Safe", "Idempotent", "Typical success"],
          rows: [
            ["GET", "Read", "`GET /v1/documents/42`", "yes", "yes", "200 OK"],
            ["POST", "Create, or start an action", "`POST /v1/documents`", "no", "no*", "201 Created / 202 Accepted"],
            ["PUT", "Replace the whole resource", "`PUT /v1/documents/42`", "no", "yes", "200 OK"],
            ["PATCH", "Change some fields", "`PATCH /v1/documents/42`", "no", "usually", "200 OK"],
            ["DELETE", "Remove", "`DELETE /v1/documents/42`", "no", "yes", "204 No Content"],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "*Making POST safe to retry",
          text: "POST is not idempotent: sending it twice creates two documents or charges a card twice. Let clients send an `Idempotency-Key` header with a unique value per user action, store it with the result, and return the stored result when the same key arrives again.",
        },
        {
          type: "p",
          text: "PUT and PATCH are often confused. PUT sends the complete new version: any field you leave out is reset. PATCH sends only the fields that change. Most APIs offer PATCH for edits because clients rarely want to resend everything.",
        },
        {
          type: "code",
          lang: "http",
          caption: "PATCH changes only the title; every other field stays as it is",
          source:
            'PATCH /v1/documents/42 HTTP/1.1\nContent-Type: application/json\n\n{ "title": "Q3 board report (final)" }',
        },
      ],
    },
    {
      id: "urls",
      heading: "Designing resource URLs",
      blocks: [
        {
          type: "p",
          text: "Good URLs read like a map of your data. Use plural nouns for collections, an id for one item, and nest only when the child truly belongs to the parent. The action is in the method, never in the path.",
        },
        {
          type: "figure",
          figure: "ResourceTree",
          caption:
            "Collections and items. A chat belongs to a user, and messages belong to a chat, so nesting them makes sense. Keep nesting to one or two levels.",
        },
        {
          type: "list",
          style: "do",
          items: [
            "`GET /v1/documents` lists documents; `GET /v1/documents/42` reads one.",
            "`POST /v1/chats/7/messages` adds a message to chat 7.",
            "`GET /v1/documents?status=failed&sort=-created_at` filters and sorts with query parameters.",
            "Lowercase, hyphenated paths: `/v1/api-keys`, not `/v1/APIKeys`.",
          ],
        },
        {
          type: "list",
          style: "dont",
          items: [
            "`POST /v1/getDocument` or `GET /v1/deleteDocument?id=42`: verbs in the path, wrong methods.",
            "`/v1/document/42` in one place and `/v1/documents/42` in another: pick plural and stick to it.",
            "`/v1/users/7/chats/3/messages/9/attachments/2`: nesting this deep is hard to use; expose `/v1/attachments/2` too.",
          ],
        },
        {
          type: "p",
          text: "Some operations are not simple create-read-update-delete, for example re-running document ingestion or cancelling a job. Model them as a sub-resource that you create: `POST /v1/documents/42/reindex` or `POST /v1/jobs/9/cancel`. It is a pragmatic exception that most large APIs use.",
        },
      ],
    },
    {
      id: "responses",
      heading: "Responses, status codes and errors",
      blocks: [
        {
          type: "p",
          text: "Clients should be able to decide what to do from the status code alone: show the result, ask the user to fix the input, log in again, wait and retry, or report a bug. Return the code that matches what actually happened.",
        },
        {
          type: "table",
          caption: "The status codes a typical API returns",
          headers: ["Code", "Name", "Use it when"],
          rows: [
            ["200", "OK", "A read or update succeeded and you return data."],
            ["201", "Created", "A POST created a resource; include `Location`."],
            ["202", "Accepted", "Work was queued (long ingestion, agent run); return a job URL."],
            ["204", "No Content", "Success with nothing to return, e.g. DELETE."],
            ["400 / 422", "Bad Request / Unprocessable", "The input is malformed or fails validation."],
            ["401", "Unauthorized", "No valid credentials: the client must log in."],
            ["403", "Forbidden", "Logged in, but not allowed to do this."],
            ["404", "Not Found", "The resource does not exist (or the caller may not know it exists)."],
            ["409", "Conflict", "The request clashes with the current state, e.g. a duplicate."],
            ["429", "Too Many Requests", "Rate limit hit; send `Retry-After`."],
            ["500 / 503", "Server Error / Unavailable", "Your bug, or a dependency such as the model provider is down."],
          ],
        },
        {
          type: "p",
          text: "Errors deserve a consistent shape so clients can show useful messages. A widely used standard is Problem Details (RFC 9457): a JSON object with a type, a human-readable title and detail, and any extra fields you need.",
        },
        {
          type: "code",
          lang: "http",
          caption: "A validation error the client can show next to the right field",
          source:
            'HTTP/1.1 422 Unprocessable Content\nContent-Type: application/problem+json\n\n{\n  "type": "https://api.example.com/errors/validation",\n  "title": "Your request has invalid fields",\n  "status": 422,\n  "errors": [\n    { "field": "title", "message": "Title must be 1-200 characters." }\n  ]\n}',
        },
        {
          type: "callout",
          tone: "warn",
          title: "Never answer an error with 200",
          text: 'Returning `200 OK` with `{"error": "..."}` hides failures from monitoring, makes retries impossible and forces every client to parse the body to find out whether it worked.',
        },
      ],
    },
    {
      id: "stateless",
      heading: "Statelessness and authentication",
      blocks: [
        {
          type: "p",
          text: "Stateless means the server keeps no conversation memory between requests. Every request brings its own credentials, usually a token in the `Authorization` header. This is what lets you run ten copies of your API behind a load balancer: any copy can answer any request.",
        },
        {
          type: "figure",
          figure: "StatelessRequests",
          caption:
            "Because each request carries its own token, the load balancer can send consecutive requests to different servers and every server can answer.",
        },
        {
          type: "p",
          text: "Stateless does not mean your app has no state. Chats, documents and progress live in the database, and the client refers to them by id. What the server must not rely on is memory of the previous request, such as a variable set during the last call.",
        },
      ],
    },
    {
      id: "lists",
      heading: "Lists: pagination, filtering and sorting",
      blocks: [
        {
          type: "p",
          text: "Any collection can grow to millions of rows, so never return all of it. Return a page of items plus a way to get the next page. Cursor pagination is the robust choice: the response includes an opaque cursor that points after the last item, and the client sends it back.",
        },
        {
          type: "code",
          lang: "http",
          caption: "Request the first 20 failed documents, newest first",
          source: "GET /v1/documents?status=failed&sort=-created_at&limit=20 HTTP/1.1",
        },
        {
          type: "code",
          lang: "json",
          caption: "The response carries the items and the cursor for the next page",
          source:
            '{\n  "data": [\n    { "id": 97, "title": "Contract A", "status": "failed" },\n    { "id": 95, "title": "Invoice 2211", "status": "failed" }\n  ],\n  "next_cursor": "eyJpZCI6OTV9",\n  "has_more": true\n}',
        },
        {
          type: "list",
          style: "bullet",
          items: [
            "Cap `limit` on the server (for example at 100) so one request cannot pull the whole table.",
            "Sort by a unique key, or add the id as a tie-breaker, so items never repeat or vanish between pages.",
            "Wrap lists in an object (`data`, `next_cursor`) rather than returning a bare array; you can add fields later without breaking clients.",
          ],
        },
      ],
    },
    {
      id: "versioning",
      heading: "Versioning and evolving an API",
      blocks: [
        {
          type: "p",
          text: "Once a client depends on your response shape, changing it breaks them. Put a version in the path (`/v1/...`) from day one. Inside a version, only make additive changes: new optional fields, new endpoints, new optional query parameters. Renaming or removing a field, or changing its type, needs `/v2`.",
        },
        {
          type: "table",
          headers: ["Change", "Safe inside v1?"],
          rows: [
            ["Add a new optional field to a response", "yes"],
            ["Add a new endpoint", "yes"],
            ["Add an optional query parameter", "yes"],
            ["Rename or remove a response field", "no, needs v2"],
            ["Make an optional request field required", "no, needs v2"],
            ["Change a field's type (number to string)", "no, needs v2"],
          ],
        },
      ],
    },
    {
      id: "fastapi",
      heading: "A complete example in FastAPI",
      blocks: [
        {
          type: "p",
          text: "FastAPI turns type hints into validation, documentation and the right status codes. This small documents API uses everything from this page: plural resources, the right methods, 201 with `Location`, 404 for missing items, PATCH for partial updates and cursor pagination.",
        },
        {
          type: "code",
          lang: "python",
          caption: "documents_api.py: run with `uvicorn documents_api:app --reload`",
          source:
            'from fastapi import FastAPI, HTTPException, Query, Response\nfrom pydantic import BaseModel, Field\n\napp = FastAPI(title="Documents API", version="1.0.0")\nDOCS: dict[int, dict] = {}\n\nclass DocumentIn(BaseModel):\n    title: str = Field(min_length=1, max_length=200)\n    text: str\n\nclass DocumentPatch(BaseModel):\n    title: str | None = Field(default=None, min_length=1, max_length=200)\n    text: str | None = None\n\n@app.get("/v1/documents")\ndef list_documents(limit: int = Query(20, le=100), after: int = 0):\n    ids = sorted(i for i in DOCS if i > after)[:limit]\n    data = [DOCS[i] for i in ids]\n    has_more = bool(ids) and max(DOCS) > ids[-1]\n    return {"data": data, "next_cursor": ids[-1] if has_more else None, "has_more": has_more}\n\n@app.post("/v1/documents", status_code=201)\ndef create_document(doc: DocumentIn, response: Response):\n    doc_id = max(DOCS, default=0) + 1\n    DOCS[doc_id] = {"id": doc_id, **doc.model_dump()}\n    response.headers["Location"] = f"/v1/documents/{doc_id}"\n    return DOCS[doc_id]\n\n@app.get("/v1/documents/{doc_id}")\ndef get_document(doc_id: int):\n    if doc_id not in DOCS:\n        raise HTTPException(404, "Document not found")\n    return DOCS[doc_id]\n\n@app.patch("/v1/documents/{doc_id}")\ndef update_document(doc_id: int, patch: DocumentPatch):\n    if doc_id not in DOCS:\n        raise HTTPException(404, "Document not found")\n    DOCS[doc_id].update(patch.model_dump(exclude_unset=True))\n    return DOCS[doc_id]\n\n@app.delete("/v1/documents/{doc_id}", status_code=204)\ndef delete_document(doc_id: int):\n    DOCS.pop(doc_id, None)   # deleting twice is fine: DELETE is idempotent',
        },
        {
          type: "p",
          text: "Start it and open `/docs`: FastAPI publishes an OpenAPI schema and an interactive page where you can try every endpoint. Clients in other languages can generate SDKs from the same schema.",
        },
        {
          type: "code",
          lang: "bash",
          caption: "Try it from the terminal",
          source:
            'curl -i -X POST localhost:8000/v1/documents \\\n  -H "Content-Type: application/json" \\\n  -d \'{"title": "Notes", "text": "REST is resources + methods."}\'\n\ncurl -i "localhost:8000/v1/documents?limit=10"\ncurl -i -X PATCH localhost:8000/v1/documents/1 -H "Content-Type: application/json" -d \'{"title": "Notes v2"}\'\ncurl -i -X DELETE localhost:8000/v1/documents/1',
        },
        {
          type: "code",
          lang: "typescript",
          caption: "Calling the API from a web app",
          source:
            'async function createDocument(title: string, text: string) {\n  const res = await fetch("/v1/documents", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ title, text }),\n  });\n  if (res.status === 422) throw new Error("Please check the form fields.");\n  if (!res.ok) throw new Error(`Request failed: ${res.status}`);\n  return (await res.json()) as { id: number; title: string };\n}',
        },
      ],
    },
    {
      id: "ai-apps",
      heading: "REST in AI applications",
      blocks: [
        {
          type: "p",
          text: "AI features fit REST well, with two adjustments. Model answers take seconds, so stream them instead of making the client wait. And some work, like ingesting a 300-page PDF or running an agent, takes minutes, so accept it as a job and let the client check on it.",
        },
        {
          type: "table",
          caption: "A typical API for a chat-with-your-documents product",
          headers: ["Endpoint", "What it does", "Response"],
          rows: [
            ["`POST /v1/documents`", "Upload metadata, start ingestion", "202 + `Location: /v1/jobs/81`"],
            ["`GET /v1/jobs/81`", "Check ingestion progress", '200 `{"status": "running", "progress": 0.6}`'],
            ["`POST /v1/chats`", "Start a conversation", "201 + chat id"],
            ["`POST /v1/chats/7/messages`", "Ask a question", "200, streamed with `text/event-stream`"],
            ["`GET /v1/chats/7/messages`", "Load the history", "200, paginated list"],
            ["`DELETE /v1/chats/7`", "Delete a conversation", "204"],
          ],
        },
        {
          type: "callout",
          tone: "tip",
          title: "Agents are API clients too",
          text: "When an LLM agent calls your API as a tool, clear resource names, precise descriptions in the OpenAPI schema and helpful error messages decide whether it calls the right endpoint. Good REST design makes your API easier for both humans and models.",
        },
      ],
    },
  ],
  takeaways: [
    "Name things with plural nouns in the URL; put the action in the HTTP method.",
    "GET is safe, PUT and DELETE are idempotent, POST needs an idempotency key to be retried safely.",
    "Return the status code that matches what happened, and use one consistent error shape.",
    "Keep requests stateless: every call carries its own credentials.",
    "Paginate every list, version the API from day one and only make additive changes within a version.",
    "For AI features, stream long answers and turn long work into jobs (202 + a job URL).",
  ],
};

export default deepDive;
