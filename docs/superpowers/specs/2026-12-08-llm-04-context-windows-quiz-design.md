# Context Windows (`llm-04`) Hand-Written Quiz — Short Design

## Intent and Why
Replace the auto-generated topic quiz for **Context Windows (`llm-04`)** with 15 rigorous, hand-written multiple-choice questions (3 sets of 5) matching the technical depth and format of `src/content/quizzes/llm-03.ts`.

## Goals, Non-Goals, Anti-Goals
- **Goals:** Cover all four `llm-04` reading resources in depth — GeeksforGeeks (*Tokens and Context Windows in LLMs*), Anthropic Claude Docs (*Context windows*), Anthropic Engineering (*Effective context engineering for AI agents*), and Liu et al., 2023 (*Lost in the Middle: How Language Models Use Long Contexts*, `arXiv:2307.03172`). Wire `llm-04` into `customQuizzes`, bump `QUIZ_SEED_VERSION`, and pin coverage in `tests/quiz-seed.test.ts`.
- **Non-Goals:** Changing quiz UI components (`TopicQuiz.tsx`) or altering `llm-03.ts`.
- **Anti-Goals:** Surface-level trivia, giveaway distractor lengths, or duplicating deep KV-cache byte-formula questions that belong to `llm-05`.

## Constraints
- Type must conform to `CustomQuiz` (`[CustomQuizQuestion[], CustomQuizQuestion[], CustomQuizQuestion[]]`, 3 sets × 5 questions, 4 distinct non-empty options, `correctAnswer` in `0 | 1 | 2 | 3`, concise 1-sentence `explanation`).
- Correct answer indices distributed evenly across `0..3` (3–4 occurrences of each option letter across the 15 questions, and varied within each 5-question set).
- `QUIZ_SEED_VERSION` in `src/lib/quiz-seed.ts` bumped to `"2026-12-08.1"` so deployed databases re-seed.

## Approaches
- **Option A (Selected) — Balanced 3-set progression across all 4 reading sources:**
  - *Set 1 (Mechanics & Token Budgeting):* Shared input+output window & stateless re-transmission, subword token ratios & multilingual/structured overhead, concrete token-budget calculation (`max_tokens` + separate output cap), quadratic $O(N^2)$ prefill scaling & TTFT, and extended thinking `budget_tokens` accounting (including stripping prior-turn thinking blocks).
  - *Set 2 (Empirical Long-Context Behavior — Liu et al., 2023):* Benchmark tasks (multi-document QA & JSON key-value retrieval), U-shaped primacy/recency curve, mid-context accuracy dropping below the closed-book (no-document) baseline, encoder-decoder bidirectional robustness vs. causal decoder-only models, and query-aware contextualization (placing the query before and after documents).
  - *Set 3 (Agentic Context Engineering — Anthropic):* Context rot & finite attention budgets, "right altitude" modular system prompts, just-in-time retrieval via lightweight identifiers vs. upfront stuffing, aggressive tool-result clearing, and long-horizon architectures (compaction vs. external structured note-taking vs. isolated sub-agent windows returning 1k–2k-token summaries).
- **Option B (Rejected) — Paper-only academic focus:** Over-indexes on positional-encoding math while ignoring the official Claude docs and Anthropic context-engineering material in `llm-04`'s reading list.
