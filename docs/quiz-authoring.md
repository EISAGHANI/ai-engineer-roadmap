# Writing topic quizzes

Every concept has a hand-written topic quiz: **3 sets of 5 multiple-choice questions** (15 total).
Set 1 is shown first; sets 2 and 3 appear on "Try a new set", and spaced review draws single questions
from all three. The reference examples are `src/content/quizzes/llm/llm-03.ts` and
`src/content/quizzes/llm/llm-04.ts`: match their depth and tone.

## Files

- One file per concept: `src/content/quizzes/<area>/<concept-id>.ts`, default-exporting a `CustomQuiz`
  (see `src/content/quizzes/types.ts`).
- Register it in `src/content/quizzes/<area>/index.ts` (import + one entry keyed by concept id).
- Header comment: concept name and id, "15 hand-written questions in 3 sets of 5", the sources used,
  and the reminder that `correctAnswer` is 0-based (0 = A … 3 = D).

## What a good question tests

Test **understanding of the concept as an engineer uses it**, never knowledge of this website.

Good question types (mix them within each quiz):
- **Mechanism:** why something works the way it does ("Why does X reduce Y?").
- **Scenario / diagnosis:** a short realistic situation; pick the cause, the fix or the next step.
- **Trade-off:** when to choose A over B, and what it costs.
- **Calculation:** a small worked number (token budgets, recall@k, latency, cost). Show the inputs
  in the prompt; the explanation shows the arithmetic.
- **Code reading:** a short snippet (inline in the prompt, a few lines) and what it does or gets wrong.
- **Failure mode / pitfall:** what breaks and why, drawn from the concept's pitfalls and deep dive.

Never:
- Questions about the roadmap, areas, tiers, ticking concepts, or "which one-liner describes X".
- "All of the above", "None of the above", "Both A and B".
- Trick questions, double negatives, or questions whose answer depends on a product's current pricing,
  model names, version numbers or limits that change often. Prefer stable principles; if a number is
  needed, state it in the prompt as a given.
- Facts you are not sure of. If the repo's content and well-established knowledge do not support a
  claim, do not write the question.

## Sets

Give each set a theme so the three sets cover different ground, e.g.
set 1 = core mechanics, set 2 = applying it / trade-offs, set 3 = production pitfalls and diagnosis.
Each set should stand alone: a learner who only sees set 1 should still be tested on the core idea.

## Options

- Four options, all plausible to someone who half-understands the concept. Good distractors are real
  misconceptions, the right idea applied to the wrong situation, or a true statement that does not
  answer the question.
- **Similar length and grammar.** The correct option must not be the longest by a clear margin (the
  test fails if it is more than 15% longer than the longest wrong one, or the strictly longest in more
  than 5 of 15 questions). Short numeric options are fine when all four are numbers.
- At most 220 characters per option. No option may repeat the prompt's wording of the answer.

## Answer positions

Across the 15 questions each of A, B, C, D is correct **3 or 4 times**, and within one set no letter
is correct more than twice. Decide the position deliberately; do not leave most answers on A.

## Prompts and explanations

- Prompt: 15–450 characters, one clear question. Put needed numbers, code or context in the prompt.
- Explanation: one or two sentences (20–300 characters) saying **why** the answer is right (and, if
  useful, why the tempting wrong one is wrong). For calculations, show the arithmetic.
- 15 different prompts and 15 different correct answers per quiz.

## Sources

Ground every question in what the site already teaches about the concept, then in well-established
knowledge:
- `src/content/concepts/<area>.ts`: the official line, kid line, engineering text, code and pitfalls;
- `src/content/deep-dives/<area>.ts` (and `backend-01.ts`): the deep dive, the richest source;
- `src/content/reading/<area>.ts`: the further-reading links (name them in the header if used);
- `src/content/build-project/<area>.ts` and `src/content/extras/interview.ts` where relevant.

## Checks

```bash
npx vitest run tests/quiz-quality.test.ts -t "<concept-id>"   # one quiz
npx vitest run tests/quiz-quality.test.ts tests/quiz-seed.test.ts
npx tsc --noEmit
```

After changing any quiz, bump `QUIZ_SEED_VERSION` in `src/lib/quiz-seed.ts` so deployed databases
re-seed.
