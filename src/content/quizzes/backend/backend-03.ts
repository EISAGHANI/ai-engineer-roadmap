import type { CustomQuiz } from "../types";

/**
 * Async and Await (backend-03): 15 hand-written questions in 3 sets of 5.
 * Sources: the concept text, code and pitfalls in src/content/concepts/backend.ts, the deep dive in
 * src/content/deep-dives/backend.ts, Python docs (asyncio: Coroutines and Tasks), FastAPI docs (async def vs def).
 * `correctAnswer` is 0-based: 0 = A, 1 = B, 2 = C, 3 = D.
 */
const quiz: CustomQuiz = [
  [
    {
      prompt:
        "Inside an async handler, a developer writes summary = summarize(text), forgetting the await, where summarize is an async def that calls an LLM. What does summary hold?",
      options: [
        "The LLM's summary, because the event loop awaits coroutines implicitly",
        "None, because the call runs in the background and discards its result",
        "A coroutine object; the function body has not run at all",
        "A Future that resolves to the summary once the LLM call completes",
      ],
      correctAnswer: 2,
      explanation:
        "Calling an async def only creates a coroutine object; nothing runs until it is awaited or scheduled as a task, and Python later warns that it was never awaited.",
    },
    {
      prompt:
        "You need 10 independent LLM calls that each take about 2 seconds. Version A awaits them one by one in a for loop; version B passes all ten coroutines to asyncio.gather. Roughly how long does each take?",
      options: [
        "A takes about 20 s, B takes about 2 s",
        "Both take about 2 s, since both are async",
        "Both take about 20 s, since there is one thread",
        "A takes about 2 s, B takes about 20 s",
      ],
      correctAnswer: 0,
      explanation:
        "An await in a loop starts each call only after the previous one finishes (10 × 2 s); gather overlaps the waiting, so the total is about the slowest single call.",
    },
    {
      prompt:
        "What actually happens when a coroutine reaches await on a network response that has not arrived yet?",
      options: [
        "Python starts a new OS thread to wait while the coroutine continues",
        "It yields control to the event loop, which resumes other ready coroutines",
        "The whole process sleeps until the socket has bytes available",
        "The interpreter copies the coroutine to another CPU core to keep it running",
      ],
      correctAnswer: 1,
      explanation:
        "await on something not ready hands control back to the event loop; there is still one thread running Python, and the gain comes from never sitting idle while waiting.",
    },
    {
      prompt:
        "An async def FastAPI route calls time.sleep(2) to wait before polling a job. Under load, what happens to the other requests served by that worker process?",
      options: [
        "Nothing; FastAPI moves async routes to a thread pool automatically",
        "Only requests to the same route wait; other routes keep running",
        "They are rejected with 503 until the sleeping coroutine wakes up",
        "They all stall for those 2 seconds, since the loop cannot switch tasks",
      ],
      correctAnswer: 3,
      explanation:
        "time.sleep blocks the single thread running the event loop and never yields; await asyncio.sleep(2) would let other coroutines run meanwhile.",
    },
    {
      prompt:
        "Your endpoint runs local CPU-heavy work: tokenizing and parsing a large PDF takes 30 seconds of pure computation. Why does making the function async def not help?",
      options: [
        "Async overlaps waiting on I/O; CPU work holds the loop, so use a worker process",
        "PDF libraries are thread-unsafe, so async def raises an error when it runs",
        "Async only speeds up code that uses NumPy, which releases the global lock",
        "The function must also be decorated with @asyncio.coroutine to run concurrently",
      ],
      correctAnswer: 0,
      explanation:
        "A coroutine only gives up control at an await, and computation has none, so it blocks everyone; offload CPU-bound work to processes or a job queue.",
    },
  ],
  [
    {
      prompt:
        "You embed 100 chunks concurrently, guarded by asyncio.Semaphore(8). Each request takes about 1 second and nothing fails. Roughly how long does the whole batch take?",
      options: ["About 1 second", "About 8 seconds", "About 100 seconds", "About 13 seconds"],
      correctAnswer: 3,
      explanation:
        "At most 8 calls are in flight, so 100 calls need ceil(100 / 8) = 13 rounds of about 1 second each.",
    },
    {
      prompt:
        "You call results = await asyncio.gather(*tasks, return_exceptions=True) over 50 embedding calls, and 3 of them raise errors. What does results contain?",
      options: [
        "Only the 47 successful values, with the failed calls dropped silently",
        "50 entries: the successful values plus exception objects in the failed slots",
        "Nothing; gather raises the first exception and discards every result",
        "50 entries where every failed slot holds None and the errors are logged",
      ],
      correctAnswer: 1,
      explanation:
        "With return_exceptions=True, exceptions are returned as results in their original positions, so you can keep the successes and retry the failed indices.",
    },
    {
      prompt:
        "A RAG request embeds the question (100 ms), then runs a vector search (300 ms) and a keyword search (200 ms) concurrently with gather, then calls the LLM (2,000 ms). What is the end-to-end latency, ignoring overhead?",
      options: ["2,000 ms", "2,600 ms", "2,400 ms", "2,300 ms"],
      correctAnswer: 2,
      explanation:
        "The two searches overlap, so that stage costs max(300, 200) = 300 ms: 100 + 300 + 2,000 = 2,400 ms, versus 2,600 ms if they ran one after the other.",
    },
    {
      prompt:
        "A vendor SDK only offers a blocking client, and you must call it from an async def route. What keeps the event loop responsive?",
      options: [
        "Use await asyncio.to_thread(...) so the call blocks a worker thread instead",
        "Wrap the call in another async def function so it becomes non-blocking",
        "Prefix the blocking call with await so the loop knows to switch tasks",
        "Raise the uvicorn worker count so the blocking call gets its own process",
      ],
      correctAnswer: 0,
      explanation:
        "to_thread moves the blocking call off the loop's thread; wrapping it in async def or adding await does not change that the call itself blocks.",
    },
    {
      prompt:
        "In FastAPI, which route can call requests.get() for 3 seconds without freezing other requests on the same worker?",
      options: [
        "An async def route, because FastAPI patches requests to be non-blocking",
        "An async def route that wraps the call in try/finally",
        "Neither kind; requests.get always freezes the whole worker process",
        "A plain def route, because FastAPI runs it in a thread pool",
      ],
      correctAnswer: 3,
      explanation:
        "FastAPI runs plain def routes in a thread pool, so blocking there only ties up one thread; the danger is blocking code inside async def routes.",
    },
  ],
  [
    {
      prompt:
        "A new endpoint works fine with one tester. Under load, every request on the server gets slow at the same moment, even simple health checks. What is the most likely cause?",
      options: [
        "The LLM provider is rate limiting the health-check endpoint",
        "A blocking call such as a sync DB driver inside an async def route",
        "The event loop runs out of coroutines and must create more threads",
        "Too many await statements per route, each adding fixed overhead",
      ],
      correctAnswer: 1,
      explanation:
        "One blocking call holds the single event-loop thread, so all requests on that worker stall together; swap it for an async library or a thread.",
    },
    {
      prompt:
        "A route fires off asyncio.create_task(send_analytics(event)) and does not store the returned task anywhere. What can go wrong?",
      options: [
        "The task runs twice, once now and again when the response is sent",
        "The task runs synchronously and blocks the route until it finishes",
        "The task may be garbage collected mid-run and its errors never seen",
        "The task is automatically cancelled when the route returns its response",
      ],
      correctAnswer: 2,
      explanation:
        "The event loop keeps only a weak reference to tasks, so the Python docs advise saving a reference; otherwise the task can vanish and its exceptions go unreported.",
    },
    {
      prompt:
        "Embedding calls are guarded by Semaphore(8), but the network awaits have no timeout. One afternoon eight connections hang forever. What happens next?",
      options: [
        "asyncio detects the hang and restarts the eight stuck coroutines",
        "The semaphore grows to 16 slots so that new calls can proceed",
        "Only the eight hung calls fail, and every later call runs normally",
        "All later embedding calls wait forever, since no slot is released",
      ],
      correctAnswer: 3,
      explanation:
        "Each hung call keeps its semaphore slot, so once all eight are stuck nothing else can enter; every network await needs a time limit such as asyncio.timeout.",
    },
    {
      prompt:
        "A coroutine wraps its awaits in try/except asyncio.CancelledError and simply returns None. Why is that a problem when a timeout or shutdown cancels it?",
      options: [
        "CancelledError is a subclass of Exception, so it is logged as an app crash",
        "Swallowing it means cancellation never completes; it should be re-raised",
        "The event loop re-sends CancelledError forever until the process exits",
        "Returning None from a cancelled coroutine corrupts the event loop state",
      ],
      correctAnswer: 1,
      explanation:
        "Cancellation works by raising CancelledError at the current await; cleanup belongs in finally, and the error must propagate so the caller knows the task stopped.",
    },
    {
      prompt:
        "An eval script passes 2,000 LLM calls to a single asyncio.gather with no limit. What failure should you expect, and what is the fix?",
      options: [
        "A deadlock in the event loop; split the work into two gather calls",
        "A stack overflow from deep recursion; switch to a plain for loop",
        "A flood of 429 rate-limit errors; cap concurrency with a semaphore",
        "Memory exhaustion from coroutine objects; use threads instead",
      ],
      correctAnswer: 2,
      explanation:
        "Starting all calls at once exceeds the provider's rate limit, so most fail with 429; a semaphore sized to your limit keeps a steady number in flight.",
    },
  ],
];

export default quiz;
