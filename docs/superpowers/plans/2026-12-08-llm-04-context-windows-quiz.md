# Context Windows (`llm-04`) Quiz Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a 15-question hand-written MCQ quiz for Context Windows (`llm-04`) drawn from its four reading resources and register it for database seeding.

**Architecture:** Add `src/content/quizzes/llm-04.ts` exporting a typed `CustomQuiz` (3 sets of 5 questions), register `"llm-04"` in `src/content/quizzes/index.ts`, and bump `QUIZ_SEED_VERSION` in `src/lib/quiz-seed.ts` so `buildQuizSeedRows` replaces the generated questions for `llm-04` and triggers a DB re-seed. Pin replacement, prompt uniqueness, explanation non-emptiness, and answer-key balance in `tests/quiz-seed.test.ts`.

**Tech Stack:** TypeScript, Next.js 15, Vitest 3.

**Spec:** `docs/superpowers/specs/2026-12-08-llm-04-context-windows-quiz-design.md`

## Global Constraints

- `CustomQuiz` shape: `[CustomQuizQuestion[], CustomQuizQuestion[], CustomQuizQuestion[]]` with 5 questions per set, 4 distinct non-empty options per question, `correctAnswer` in `0 | 1 | 2 | 3`, and a 1-sentence `explanation`.
- Answer key across the 15 questions: `"CADBCDBACBDACBD"` (A: 3, B: 4, C: 4, D: 4; all 4 letters represented, no adjacent repeats).
- `QUIZ_SEED_VERSION` must be bumped from `"2026-11-30.1"` to `"2026-12-08.1"`.
- No deep KV-cache byte-sizing questions (reserved for `llm-05`).

## Review Focus

- Duplicate or near-identical prompts across the 3 sets of a custom quiz -> assert all 15 prompts in each custom quiz are unique and non-empty.
- Empty or whitespace-only explanations in a custom quiz -> assert every `explanation.trim().length > 0`.
- Unbalanced answer keys (e.g., all `"A"`) inside a custom quiz -> assert each answer index `0..3` appears at least 3 times across `llm-04`'s 15 questions (`"CADBCDBACBDACBD"`).
- `llm-04` not wired into `customQuizzes`, leaving auto-generated fallback active -> assert `buildQuizSeedRows(concepts)` for `"llm-04"` matches `llm04[0][0].prompt` and answer key `"CADBCDBACBDACBD"`.
- `QUIZ_SEED_VERSION` left unchanged so production database skips re-seeding -> assert `QUIZ_SEED_VERSION === "2026-12-08.1"`.

---

### Task 1: Add `llm-04` Context Windows quiz and register in seed pipeline

**Files:**
- Create: `src/content/quizzes/llm-04.ts`
- Modify: `src/content/quizzes/index.ts:1-13`
- Modify: `src/lib/quiz-seed.ts:12`
- Test: `tests/quiz-seed.test.ts`

**Interfaces:**
- Consumes: `CustomQuiz` from `src/content/quizzes/types.ts`
- Produces:
  - `default` export `quiz: CustomQuiz` in `src/content/quizzes/llm-04.ts`
  - `customQuizzes["llm-04"]` in `src/content/quizzes/index.ts`
  - `QUIZ_SEED_VERSION = "2026-12-08.1"` in `src/lib/quiz-seed.ts`

- [ ] **Step 1: Write the failing tests in `tests/quiz-seed.test.ts`**

Extend `describe("hand-written topic quizzes", ...)` in `tests/quiz-seed.test.ts` to check non-empty prompts/explanations and unique prompts per custom quiz, and add the `llm-04` + `QUIZ_SEED_VERSION` test:

```ts
  it("have unique, non-empty prompts and non-empty explanations", async () => {
    const { customQuizzes } = await import("@/content/quizzes");
    for (const [id, sets] of Object.entries(customQuizzes)) {
      const prompts = sets.flat().map((q) => q.prompt.trim());
      expect(prompts.every((p) => p.length > 0), id).toBe(true);
      expect(new Set(prompts).size, id).toBe(15);
      for (const q of sets.flat()) {
        expect(q.explanation.trim().length, q.prompt).toBeGreaterThan(0);
      }
    }
  });

  it("replace the generated questions for Context Windows and bump seed version", async () => {
    const { default: contextWindows } = await import("@/content/quizzes/llm-04");
    const { QUIZ_SEED_VERSION } = await import("@/lib/quiz-seed");
    const rows = buildQuizSeedRows(concepts).filter((r) => r.conceptId === "llm-04");
    expect(rows).toHaveLength(15);
    expect(rows[0].prompt).toBe(contextWindows[0][0].prompt);
    expect(rows.map((r) => "ABCD"[r.correctAnswer]).join("")).toBe("CADBCDBACBDACBD");
    expect(QUIZ_SEED_VERSION).toBe("2026-12-08.1");
  });
```

- [ ] **Step 2: Run Vitest to verify the new test fails**

Run: `npx vitest run tests/quiz-seed.test.ts`
Expected: FAIL with `Cannot find module '@/content/quizzes/llm-04'`

- [ ] **Step 3: Create `src/content/quizzes/llm-04.ts`, register it in `src/content/quizzes/index.ts`, and bump `QUIZ_SEED_VERSION` in `src/lib/quiz-seed.ts`**

Create `src/content/quizzes/llm-04.ts` exporting `const quiz: CustomQuiz` with 3 sets of 5 questions matching answer key `"CADBCDBACBDACBD"`:
- **Set 1 (`CADBC`):**
  1. (`2` / C) Stateless chat API context composition & shared input+output token budget (system prompt, tool schemas, full history, retrieved chunks, tool results, and generated output).
  2. (`0` / A) Token budget arithmetic: 128,000-token context window with 1,500 system + 2,500 tool schemas + 114,000 history/RAG + 2,000 current turn = 120,000 input tokens, model also enforces a separate 16,384 max output token cap — why requesting `max_tokens = 12,000` fails (120,000 + 12,000 = 132,000 > 128,000 shared limit, leaving at most 8,000 output tokens despite the 16,384 output cap).
  3. (`3` / D) Quadratic $O(N^2)$ self-attention prefill scaling when doubling prompt length from $N$ to $2N$ tokens ($4\times$ pairwise attention compute during prefill, driving higher time-to-first-token).
  4. (`1` / B) Subword tokenization impact on effective context capacity across languages & formats (non-English scripts, multi-byte UTF-8 fallbacks, and verbose whitespace-heavy JSON consume significantly more tokens for the same semantic payload than prose English).
  5. (`2` / C) Extended thinking token accounting in Claude's context window (`budget_tokens` count toward active context and max output limits on the current turn, while prior-turn thinking blocks are stripped from subsequent turns' effective input context so reasoning tokens don't accumulate quadratically across a multi-turn conversation).
- **Set 2 (`DBACB`):**
  1. (`3` / D) The two primary benchmark tasks used in Liu et al. (2023), *Lost in the Middle*, to evaluate long-context utilization (multi-document question answering with one gold document among distractors, and synthetic JSON key-value retrieval).
  2. (`1` / B) Shape and cause of the *Lost in the Middle* accuracy curve as gold-document position varies (U-shaped curve driven by primacy bias on early tokens and recency bias on late tokens, with sharp degradation in the middle).
  3. (`0` / A) Empirical comparison against the closed-book (no-document) baseline in Liu et al. (2023) (when the relevant document is buried in the middle of a 20+ document context, accuracy for models like GPT-3.5-Turbo can drop *below* the closed-book baseline achieved with zero retrieved documents).
  4. (`2` / C) Architectural finding comparing encoder-decoder models (Flan-T5-XXL, Flan-UL2) vs. decoder-only models within their trained context lengths (bidirectional encoders let every document token attend to both past and future tokens, yielding flatter, more position-robust retrieval accuracy).
  5. (`1` / B) Query-aware contextualization mitigation evaluated by Liu et al. (2023) for causal decoder-only models (placing the query *both before and after* the retrieved documents enables causal self-attention to condition document representations on the query as they are processed, dramatically improving key-value retrieval, though only minimally improving multi-document QA without retriever reranking to edges).
- **Set 3 (`DACBD`):**
  1. (`3` / D) Definition of *context rot* and the *attention budget* in Anthropic's *Effective Context Engineering for AI Agents* (gradual degradation in recall and instruction-following accuracy as token count grows even well below the hard context limit, treating attention as a finite resource diluted by low-signal tokens).
  2. (`0` / A) "Right altitude" system prompt design in context engineering (balancing between brittle, hardcoded if-else edge-case rules and overly vague high-level platitudes, structured into clear semantic sections with XML tags or Markdown headers).
  3. (`2` / C) Just-in-time (JIT) context retrieval / progressive disclosure for agents vs. upfront context stuffing (maintaining lightweight identifiers like file paths, glob queries, or database keys in context and dynamically loading detailed payloads via tools only when needed).
  4. (`1` / B) Aggressive *tool-result clearing* in multi-step agent loops (pruning bulky raw tool outputs—such as large JSON responses, file dumps, or search logs—from older turns once the agent has distilled the needed takeaway, since stale tool outputs are a primary driver of context bloat).
  5. (`3` / D) Contrasting Anthropic's three long-horizon context architectures—*compaction*, *structured note-taking*, and *sub-agent isolation* (sub-agents explore noisy subtasks in isolated context windows of tens of thousands of tokens and return only a condensed 1,000–2,000-token synthesis to the orchestrator, whereas compaction summarizes and resets the main window and structured note-taking persists state externally to files/scratchpads across resets).

Update `src/content/quizzes/index.ts` to import `llm04 from "./llm-04"` and add `"llm-04": llm04` to `customQuizzes`.
Update `src/lib/quiz-seed.ts` line 12 to `export const QUIZ_SEED_VERSION = "2026-12-08.1";`.

- [ ] **Step 4: Run tests and typecheck to verify everything passes**

Run: `npx vitest run; npm run typecheck`
Expected: PASS (all test files green, `tsc --noEmit` exits 0).

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/specs/2026-12-08-llm-04-context-windows-quiz-design.md docs/superpowers/plans/2026-12-08-llm-04-context-windows-quiz.md src/content/quizzes/llm-04.ts src/content/quizzes/index.ts src/lib/quiz-seed.ts tests/quiz-seed.test.ts
git commit -m "content: hand-written Context Windows quiz (15 questions)"
```
