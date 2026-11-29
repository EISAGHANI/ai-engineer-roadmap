import type { ReadingList } from "./index";

/** Further reading for area: backend. Every URL is checked with `npm run check:links`. */
const reading: ReadingList = {
  "backend-01": [
    {
      kind: "geeksforgeeks",
      label: "REST Fundamentals",
      url: "https://www.geeksforgeeks.org/node-js/rest-api-introduction/",
    },
    {
      kind: "docs",
      label: "First Steps",
      url: "https://fastapi.tiangolo.com/tutorial/first-steps/",
    },
    {
      kind: "article",
      label: "Richardson Maturity Model",
      url: "https://martinfowler.com/articles/richardsonMaturityModel.html",
    },
  ],
  "backend-02": [
    {
      kind: "geeksforgeeks",
      label: "HTTP Status Codes",
      url: "https://www.geeksforgeeks.org/computer-networks/what-are-http-status-codes/",
    },
    {
      kind: "docs",
      label: "HTTP response status codes",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status",
    },
    {
      kind: "docs",
      label: "RFC 9110 - HTTP Semantics",
      url: "https://datatracker.ietf.org/doc/html/rfc9110",
    },
    { kind: "article", label: "HTTP: HTTP/1.X", url: "https://hpbn.co/http1x/" },
  ],
  "backend-03": [
    {
      kind: "geeksforgeeks",
      label: "asyncio in Python",
      url: "https://www.geeksforgeeks.org/python/asyncio-in-python/",
    },
    {
      kind: "docs",
      label: "Coroutines and tasks",
      url: "https://docs.python.org/3/library/asyncio-task.html",
    },
    {
      kind: "docs",
      label: "Concurrency and async / await",
      url: "https://fastapi.tiangolo.com/async/",
    },
    {
      kind: "article",
      label: "How the heck does async/await work in Python 3.5?",
      url: "https://snarky.ca/how-the-heck-does-async-await-work-in-python-3-5/",
    },
  ],
  "backend-04": [
    {
      kind: "geeksforgeeks",
      label: "What is Server-Sent Events in HTML5?",
      url: "https://www.geeksforgeeks.org/html/what-is-server-sent-events-in-html5/",
    },
    {
      kind: "docs",
      label: "Using server-sent events",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events",
    },
    {
      kind: "docs",
      label: "Streaming messages",
      url: "https://platform.claude.com/docs/en/build-with-claude/streaming",
    },
    {
      kind: "article",
      label: "How to stream completions",
      url: "https://developers.openai.com/cookbook/examples/how_to_stream_completions",
    },
  ],
  "backend-05": [
    {
      kind: "geeksforgeeks",
      label: "WebSocket vs HTTP",
      url: "https://www.geeksforgeeks.org/web-tech/what-is-web-socket-and-how-it-is-different-from-the-http/",
    },
    { kind: "docs", label: "WebSockets", url: "https://fastapi.tiangolo.com/advanced/websockets/" },
    {
      kind: "docs",
      label: "WebSocket API (WebSockets)",
      url: "https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API",
    },
    {
      kind: "article",
      label: "Browser APIs and Protocols: WebSocket",
      url: "https://hpbn.co/websocket/",
    },
  ],
  "backend-06": [
    {
      kind: "geeksforgeeks",
      label: "Understanding JWT Authentication in APIs",
      url: "https://www.geeksforgeeks.org/web-tech/understanding-jwt-authentication-in-apis/",
    },
    {
      kind: "docs",
      label: "RFC 7519 - JSON Web Token (JWT)",
      url: "https://datatracker.ietf.org/doc/html/rfc7519",
    },
    {
      kind: "article",
      label: "JSON Web Token Introduction",
      url: "https://www.jwt.io/introduction",
    },
  ],
  "backend-07": [
    {
      kind: "geeksforgeeks",
      label: "Introduction to OAuth 2.0 for APIs",
      url: "https://www.geeksforgeeks.org/web-tech/introduction-to-oauth-for-apis/",
    },
    {
      kind: "docs",
      label: "RFC 6749 - The OAuth 2.0 Authorization Framework",
      url: "https://datatracker.ietf.org/doc/html/rfc6749",
    },
    {
      kind: "article",
      label: "OAuth 2 Simplified",
      url: "https://aaronparecki.com/oauth-2-simplified/",
    },
  ],
  "backend-08": [
    {
      kind: "geeksforgeeks",
      label: "SQL vs. NoSQL",
      url: "https://www.geeksforgeeks.org/sql/difference-between-sql-and-nosql/",
    },
    {
      kind: "docs",
      label: "PostgreSQL Documentation: Part I. Tutorial",
      url: "https://www.postgresql.org/docs/current/tutorial.html",
    },
    {
      kind: "article",
      label: "Polyglot Persistence",
      url: "https://martinfowler.com/bliki/PolyglotPersistence.html",
    },
  ],
  "backend-09": [
    {
      kind: "geeksforgeeks",
      label: "Indexing in Databases",
      url: "https://www.geeksforgeeks.org/dbms/indexing-in-databases-set-1/",
    },
    {
      kind: "docs",
      label: "PostgreSQL Documentation: Chapter 11. Indexes",
      url: "https://www.postgresql.org/docs/current/indexes.html",
    },
    {
      kind: "article",
      label: "Anatomy of an SQL Index: What is an SQL Index",
      url: "https://use-the-index-luke.com/sql/anatomy",
    },
  ],
  "backend-10": [
    {
      kind: "geeksforgeeks",
      label: "ACID Properties in DBMS",
      url: "https://www.geeksforgeeks.org/dbms/acid-properties-in-dbms/",
    },
    {
      kind: "docs",
      label: "PostgreSQL Documentation: 3.4. Transactions",
      url: "https://www.postgresql.org/docs/current/tutorial-transactions.html",
    },
    {
      kind: "article",
      label: "How Postgres Makes Transactions Atomic",
      url: "https://brandur.org/postgres-atomicity",
    },
  ],
  "backend-11": [
    {
      kind: "geeksforgeeks",
      label: "Redis and its role in System Design",
      url: "https://www.geeksforgeeks.org/system-design/redis-and-its-role-in-system-design/",
    },
    { kind: "docs", label: "Develop with Redis", url: "https://redis.io/docs/latest/develop/" },
    {
      kind: "article",
      label: "Caching Best Practices",
      url: "https://aws.amazon.com/caching/best-practices/",
    },
  ],
  "backend-12": [
    {
      kind: "geeksforgeeks",
      label: "Message Queues - System Design",
      url: "https://www.geeksforgeeks.org/system-design/message-queues-system-design/",
    },
    {
      kind: "docs",
      label: "What is Amazon Simple Queue Service?",
      url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/welcome.html",
    },
    {
      kind: "article",
      label: "Avoiding insurmountable queue backlogs",
      url: "https://builder.aws.com/content/3EuRcgkTP1MI0c7zM8W6HL3WIqA/avoiding-insurmountable-queue-backlogs",
    },
  ],
  "backend-13": [
    {
      kind: "geeksforgeeks",
      label: "Task Queues - System Design",
      url: "https://www.geeksforgeeks.org/system-design/task-queues-system-design/",
    },
    {
      kind: "docs",
      label: "Introduction to Celery",
      url: "https://docs.celeryq.dev/en/stable/getting-started/introduction.html",
    },
    {
      kind: "article",
      label: "Scaling Slack's Job Queue",
      url: "https://slack.engineering/scaling-slacks-job-queue/",
    },
  ],
  "backend-14": [
    {
      kind: "geeksforgeeks",
      label: "Rate Limiting in System Design",
      url: "https://www.geeksforgeeks.org/system-design/rate-limiting-in-system-design/",
    },
    {
      kind: "docs",
      label: "429 Too Many Requests",
      url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429",
    },
    {
      kind: "article",
      label: "Scaling your API with rate limiters",
      url: "https://stripe.com/blog/rate-limiters",
    },
  ],
  "backend-15": [
    {
      kind: "geeksforgeeks",
      label: "Role of Idempotent APIs in Modern Systems Design",
      url: "https://www.geeksforgeeks.org/system-design/role-of-idempotent-apis-in-modern-systems-design/",
    },
    {
      kind: "docs",
      label: "Idempotent requests",
      url: "https://docs.stripe.com/api/idempotent_requests",
    },
    {
      kind: "article",
      label: "Designing robust and predictable APIs with idempotency",
      url: "https://stripe.com/blog/idempotency",
    },
  ],
  "backend-16": [
    {
      kind: "geeksforgeeks",
      label: "Retry Pattern in Microservices",
      url: "https://www.geeksforgeeks.org/system-design/retry-pattern-in-microservices/",
    },
    {
      kind: "docs",
      label: "Retry with backoff pattern",
      url: "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/retry-backoff.html",
    },
    {
      kind: "article",
      label: "Exponential Backoff and Jitter",
      url: "https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/",
    },
  ],
  "backend-17": [
    {
      kind: "geeksforgeeks",
      label: "How To Upload And Download Files From AWS S3 Using Python?",
      url: "https://www.geeksforgeeks.org/cloud-computing/how-to-upload-and-download-files-from-aws-s3-using-python/",
    },
    {
      kind: "docs",
      label: "Download and upload objects with presigned URLs",
      url: "https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html",
    },
    {
      kind: "article",
      label: "Patterns for building an API to upload files to Amazon S3",
      url: "https://aws.amazon.com/blogs/compute/patterns-for-building-an-api-to-upload-files-to-amazon-s3/",
    },
  ],
  "backend-18": [
    {
      kind: "geeksforgeeks",
      label: "Pagination Design Pattern",
      url: "https://www.geeksforgeeks.org/blogs/pagination-design-pattern/",
    },
    {
      kind: "docs",
      label: "Using pagination in the REST API",
      url: "https://docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api",
    },
    {
      kind: "article",
      label: "We need tool support for keyset pagination",
      url: "https://use-the-index-luke.com/no-offset",
    },
  ],
  "backend-19": [
    {
      kind: "geeksforgeeks",
      label: "Introduction to Python Pydantic Library",
      url: "https://www.geeksforgeeks.org/python/introduction-to-python-pydantic-library/",
    },
    {
      kind: "docs",
      label: "Models",
      url: "https://pydantic.dev/docs/validation/latest/concepts/models/",
    },
    {
      kind: "article",
      label: "How to Use Pydantic for LLMs: Schema, Validation & Prompts",
      url: "https://pydantic.dev/articles/llm-intro",
    },
  ],
  "backend-20": [
    {
      kind: "geeksforgeeks",
      label: "Centralized Logging Systems - System Design",
      url: "https://www.geeksforgeeks.org/system-design/centralized-logging-systems-system-design/",
    },
    { kind: "docs", label: "Logs", url: "https://opentelemetry.io/docs/concepts/signals/logs/" },
    {
      kind: "article",
      label: "Domain-Oriented Observability",
      url: "https://martinfowler.com/articles/domain-oriented-observability.html",
    },
  ],
};

export default reading;
