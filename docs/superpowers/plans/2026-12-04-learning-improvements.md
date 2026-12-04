# Learning Improvements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Help learners start, keep going, remember and show their work: Continue button, synced Build a Project checkmarks, saved quiz results with spaced Review, a weekly goal, a start check, last-commit dates and an opt-in public profile.

**Architecture:** New learner data lives in persisted Zustand stores (browser first). When signed in, each change is queued as a pending operation, sent to a small API backed by Neon tables, and replayed on top of the server copy after every load (server wins, unsent local changes re-applied). Scheduling and goal logic are pure functions in `src/lib/` with Vitest tests; UI follows existing components.

**Tech Stack:** Next.js 15 App Router, TypeScript, Zustand 5 (`persist`, `skipHydration`), Neon serverless Postgres, zod, Vitest, lucide-react, Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-04-learning-improvements-design.md`

## Global Constraints

- Every new UI string goes in both `src/i18n/messages/en.ts` and `de.ts` (German addresses the reader as "du").
- New tables/columns go in **both** `ensureProgressTables()` (`src/lib/db.ts`) and `scripts/migrate.mjs`, idempotent (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE … ADD COLUMN IF NOT EXISTS`).
- Pages must render without `DATABASE_URL`; APIs return `{ synced: false }` with status 200 when signed out (except `/api/profile`, `/api/build-projects`: 401).
- Nothing ticks a concept automatically (`useProgress.used` changes only from the learner's own tick).
- The public profile never selects or renders `email`; it 404s when off; it has `robots: { index: false }`.
- Persisted stores use `skipHydration: true` and are rehydrated in `src/components/layout/SettingsEffect.tsx`.
- Pending queue cap: 1,000 ops (oldest dropped). Review session: max 10 concepts. Questions endpoint: max 16 ids. Build-steps `PUT`: max 2,000 keys.
- Leitner intervals: box 1 → 1 day, box 2 → 7 days, box 3 → 30 days. Weekly goal: 3 active days, weeks Monday–Sunday local time. Activity list keeps the newest 400 days.
- Handle: 3–30 chars, `^[a-z][a-z0-9-]{2,29}$`, reserved: `admin api review progress start projects portfolio about u me`.
- Checks before each commit: `npm run typecheck`, `npm run test`, `npm run lint`. Before the last commit also `npm run check:kid`.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. One commit per Part (1–4), as the spec says.

## Review Focus

1. **Two browsers, one account:** browser B has old local data; after reset on A, loading B must not bring steps back → test in Task 3 (`replays only pending ops over server state`).
2. **Week boundaries in local time:** Sunday 23:30 and Monday 00:10 belong to different weeks; a year change mid-week → tests in Task 5.
3. **Early quiz retake** must not move the review box → test in Task 5.
4. **Malformed handles / taken handles** (uppercase input, reserved words, `--`) → tests in Task 11; uppercase input is lowercased before validating.
5. **Quiz missing for a due concept** (no DB or quiz not seeded) → Review skips that concept and still shows the rest; test in Task 8 (`buildReviewSession skips concepts without a quiz`).

---

## Part 1: quick wins

### Task 1: Progress text and error colour

**Files:**
- Modify: `src/i18n/messages/en.ts` (`progress.lead`), `src/i18n/messages/de.ts` (`progress.lead`)
- Modify: `src/components/auth/AccountCard.tsx` (`text-danger` → `text-bad`)

- [ ] **Step 1:** Set `progress.lead` (en) to: "Saved in this browser. Sign in below to sync it across your devices. You can also export a JSON backup anytime." and the German equivalent.
- [ ] **Step 2:** Replace every `text-danger` in `src/` with `text-bad` (`grep -rn text-danger src` must print nothing).
- [ ] **Step 3:** `npm run typecheck && npm run test` → all pass.

### Task 2: Continue button

**Files:**
- Create: `src/lib/continue.ts`, `src/components/roadmap/ContinueButton.tsx`
- Modify: `src/app/[locale]/page.tsx` (next to "Start here"), `src/app/[locale]/start/page.tsx` (top), messages `continue: { label(area, num, name), begin(area, num) }`
- Test: `tests/continue.test.ts`

**Interfaces:**
- Produces: `interface ContinueItem { id: string; area: AreaId; areaName: string; slug: string; number: number; name: string }`; `nextConcept(items: ContinueItem[], used: Record<string,string>, placement?: Partial<Record<AreaId, 0|1|2>>): ContinueItem | null`; `<ContinueButton items={ContinueItem[]} />`.

- [ ] **Step 1: Write failing tests** in `tests/continue.test.ts`:
  - `returns the first item when nothing is used` → `nextConcept(items, {})?.id === items[0].id`
  - `skips used concepts in order` → with `used = {[items[0].id]: iso}` returns `items[1]`
  - `returns null when all are used`
  - `skips concepts 01–10 of an area scored 2/2 in placement` → placement `{backend: 2}` with backend first, returns `backend-11`
  - `does not skip concepts 11–20 or areas scored 1`
- [ ] **Step 2:** Run `npx vitest run tests/continue.test.ts` → FAIL (module missing).
- [ ] **Step 3:** Implement `nextConcept` (items are already in learning order). Server pages build `items` from `content.areasInLearningOrder` × `content.getConceptsForArea(area.id)` sorted by `number`.
- [ ] **Step 4:** Implement `ContinueButton` (client): reads `useProgress.used` and `useHydrated()`; renders nothing until hydrated or when `nextConcept` is null; label "Continue: Backend 04 · Status codes" (`label`) or "Begin with Backend 01" (`begin`) when `used` is empty. Link with `buttonClass("secondary","lg")` to `lp(`/${area}/${slug}`)`. Placement is passed in Task 9.
- [ ] **Step 5:** Run tests → PASS.

### Task 3: Pending-operation sync engine

**Files:**
- Create: `src/lib/pending-sync.ts`
- Test: `tests/pending-sync.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type PendingOp<T> =
    | { id: string; kind: "set"; key: string; value: T }
    | { id: string; kind: "delete"; key: string }
    | { id: string; kind: "clear" };
  export function enqueue<T>(pending: PendingOp<T>[], op: PendingOp<T>, cap = 1000): PendingOp<T>[]; // "clear" drops all earlier ops
  export function applyOps<T>(base: Record<string, T>, ops: PendingOp<T>[]): Record<string, T>;
  export async function flush<T>(pending: PendingOp<T>[], send: (op: PendingOp<T>) => Promise<boolean>): Promise<string[]>; // ids confirmed, stops at first failure to keep order
  export function newOpId(): string; // crypto.randomUUID()
  ```

- [ ] **Step 1: Write failing tests:** `enqueue keeps order and caps at 1000 dropping oldest`; `clear drops earlier ops`; `applyOps set/delete/clear`; `replays only pending ops over server state` (server `{a,b}`, pending `[delete b]` → `{a}`; a browser with stale local `{a,b,c}` but empty pending gets exactly the server copy); `flush stops at the first failed send and returns earlier ids`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run → PASS.

### Task 4: Sync Build a Project checkmarks

**Files:**
- Modify: `src/lib/db.ts`, `scripts/migrate.mjs` (table `build_step_progress (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, step_key TEXT NOT NULL, done_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (user_id, step_key))`)
- Create: `src/app/api/build-steps/route.ts`
- Modify: `src/lib/build-steps-store.ts`, `src/components/layout/SettingsEffect.tsx`
- Test: `tests/build-steps-store.test.ts` (extend)

**Interfaces:**
- Consumes: Task 3 (`PendingOp<true>`, `enqueue`, `applyOps`, `flush`).
- Produces: db `getBuildSteps(userId): Promise<string[]>`, `setBuildStep(userId, key, value: boolean)`, `clearBuildSteps(userId)`; store gains `pending: PendingOp<true>[]` (persisted) and `syncWithServer(): Promise<void>`; API `GET → { keys: string[], synced: true }`, `PATCH {op: PendingOp<true>}` (`set`/`delete` one key, `clear` all), keys validated with the regex in `sanitizeBuildSteps`.

- [ ] **Step 1: Failing store tests:** `toggleStep queues a set op then a delete op`; `resetAll queues a clear op`; `syncWithServer replaces done with server keys plus pending` (mock `fetch`: GET returns `{keys:["llm-11:impl:0"]}`, pending has set `llm-12:impl:0` → done has both, then PATCH called once and pending empty). `replaceAll` (import) queues `clear` + one `set` per key.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement DB functions, API route (session via `getSessionUser`; signed out → `{synced:false}` 200), store changes. `syncWithServer`: GET; if `synced` false → return (ops stay pending); else `done = applyOps(serverMap, pending)`, then `flush` with PATCH and remove confirmed ids. Each action also calls `syncWithServer` lazily via a debounced (300 ms) flush when a user is signed in (`useAuth.getState().user`).
- [ ] **Step 4:** In `SettingsEffect`, after `fetchMe()` returns a user, also rehydrate `useBuildSteps` (if not hydrated) and `await useBuildSteps.getState().syncWithServer()`. Remove the per-component rehydrate effects only if now redundant (keep them; they are harmless).
- [ ] **Step 5:** Run tests, typecheck, lint → PASS.
- [ ] **Step 6: Commit Part 1**
  ```bash
  git add -A src tests scripts && git commit -m "feat(learning): continue button, synced project checkmarks, progress text fixes"
  ```

## Part 2: remembering and keeping going

### Task 5: Review schedule and weekly goal (pure)

**Files:**
- Create: `src/lib/review.ts`, `src/lib/weekly-goal.ts`
- Test: `tests/review.test.ts`, `tests/weekly-goal.test.ts`

**Interfaces:**
- Produces (`review.ts`):
  ```ts
  export type Box = 1 | 2 | 3;
  export interface QuizRecord { lastScore: number; total: number; lastAt: string; box: Box; dueAt: string; lastReviewQ?: string }
  export const INTERVAL_DAYS: Record<Box, number> = { 1: 1, 2: 7, 3: 30 };
  export function applyQuizResult(rec: QuizRecord | undefined, score: number, total: number, now: Date): QuizRecord;
  export function applyReviewAnswer(rec: QuizRecord, correct: boolean, questionKey: string, now: Date): QuizRecord;
  export function dueConcepts(quiz: Record<string, QuizRecord>, now: Date, limit = 10): string[]; // oldest dueAt first
  export function nextDueAt(quiz: Record<string, QuizRecord>): string | null;
  ```
- Produces (`weekly-goal.ts`):
  ```ts
  export const WEEKLY_GOAL = 3;
  export function localDay(d?: Date): string;            // "YYYY-MM-DD" in local time
  export function weekStart(day: string): string;        // Monday of that week
  export function weekProgress(activity: string[], today: string): { days: boolean[]; count: number; met: boolean }; // days[0] = Monday
  export function weeksInARow(activity: string[], today: string): number;
  export function addActivityDay(activity: string[], day: string): string[]; // dedupe, sorted, newest 400
  ```

- [ ] **Step 1: Failing tests (`review.test.ts`):** first quiz all right → box 2, due +7 d; first quiz with a miss → box 1, due +1 d; `early retake does not move the box` (box 1 due tomorrow, retake all right today → box stays 1, `lastScore` updates); due retake all right → box+1 (3 stays 3, due +30 d); review answer right → box+1 and `lastReviewQ` set, `lastScore` unchanged; review wrong → box 1 due +1 d; `dueConcepts` orders oldest first and caps at 10.
- [ ] **Step 2: Failing tests (`weekly-goal.test.ts`):** `weekStart("2026-12-06")` (Sunday) = `"2026-11-30"`; `weekStart("2026-12-07")` = `"2026-12-07"`; year change `weekStart("2027-01-01")` = `"2026-12-28"`; `weekProgress` counts distinct days in the week only; `weeksInARow` counts consecutive met weeks, includes the current week only when met (current week 2 days + previous two weeks met → 2); `addActivityDay` dedupes and keeps 400.
- [ ] **Step 3:** Run → FAIL. **Step 4:** Implement (local-time date math via `new Date(y, m-1, d)`; never `toISOString` for days). **Step 5:** Run → PASS.

### Task 6: Learning store, quiz records, activity, API

**Files:**
- Create: `src/lib/learning-store.ts`, `src/app/api/learning/route.ts`
- Modify: `src/lib/db.ts`, `scripts/migrate.mjs` — tables:
  - `quiz_results (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, concept_id TEXT NOT NULL, record JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY (user_id, concept_id))`
  - `activity_days (user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day DATE NOT NULL, PRIMARY KEY (user_id, day))`
  - `user_placement (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`
- Modify: `src/components/roadmap/TopicQuiz.tsx` (on submit), `src/lib/progress.ts` (`setUsed(…, true)` and `togglePrereq` record activity), `src/lib/build-steps-store.ts` (checking a step records activity), `src/components/layout/SettingsEffect.tsx`, `src/components/roadmap/ProgressView.tsx` (export/import/reset include `learning`)
- Test: `tests/learning-store.test.ts`

**Interfaces:**
- Consumes: Tasks 3 and 5.
- Produces:
  ```ts
  export type Placement = { at: string; perArea: Partial<Record<AreaId, 0 | 1 | 2>> };
  type LearningValue = QuizRecord | true | Placement;   // keys: "quiz:<conceptId>", "day:<YYYY-MM-DD>", "placement"
  interface LearningState {
    quiz: Record<string, QuizRecord>; activity: string[]; placement: Placement | null;
    pending: PendingOp<LearningValue>[];
    recordQuiz(conceptId: string, score: number, total: number): void;
    recordReview(conceptId: string, correct: boolean, questionKey: string): void;
    recordActivity(): void;                   // today, local
    setPlacement(p: Placement): void;
    resetAll(): void; replaceAll(data: unknown): void; exportData(): { quiz; activity; placement };
    syncWithServer(): Promise<void>;
  }
  export const useLearning; // persist name "aier-learning-v1", skipHydration
  ```
  API: `GET → { quiz, activity, placement, synced: true }`; `PATCH { op: PendingOp<LearningValue> }` routed by key prefix (`clear` deletes from all three tables). zod-validate `QuizRecord` (box 1–3, ISO strings, score ≤ total ≤ 50) and day format.
- [ ] **Step 1: Failing tests:** `recordQuiz stores a record and an activity day and queues both ops`; `recordReview updates box but not lastScore`; `replaceAll ignores malformed entries`; `syncWithServer rebuilds quiz/activity/placement from server map plus pending`; `backfillFromUsed adds activity days from used timestamps once` (exported helper `backfillActivity(used: Record<string,string>, activity: string[]): string[]`, local days).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement store, DB functions (`getLearning(userId)`, `applyLearningOp(userId, op)`), API. In `SettingsEffect`: rehydrate `useLearning`; after progress rehydrates, if `activity` is empty run the backfill; when signed in `await useLearning.getState().syncWithServer()`.
- [ ] **Step 4:** Wire `TopicQuiz` submit → `useLearning.getState().recordQuiz(quiz.conceptId, score, questions.length)` (compute score at click time). Progress export adds `learning: exportData()`; import calls `replaceAll` only when `learning` is present; reset calls `resetAll`.
- [ ] **Step 5:** Run tests, typecheck, lint → PASS.

### Task 7: Weekly goal on the Progress page

**Files:**
- Modify: `src/components/roadmap/ProgressView.tsx`, messages (`progress.weekly`, `progress.weeklyValue(count, goal)`, `progress.weeksInARow(n)`, `progress.weekdays: string[7]`); remove `streak` strings
- Modify: `src/lib/progress-utils.ts` and `src/lib/progress.ts` (remove `streakDays` and its export), `tests/progress.test.ts` (remove streak tests if any)

- [ ] **Step 1:** Replace the "Day streak" `Stat` with "This week" showing `2 / 3 days`, a row of 7 dots (filled = active, today outlined) and "Weeks in a row: N", using `weekProgress`/`weeksInARow` over `useLearning.activity` and `localDay()`; render zeros until hydrated.
- [ ] **Step 2:** Delete `streakDays`; `grep -rn streakDays src tests` prints nothing.
- [ ] **Step 3:** typecheck, test, lint → PASS.

### Task 8: Review page and questions endpoint

**Files:**
- Create: `src/app/api/review/questions/route.ts`, `src/app/[locale]/review/page.tsx`, `src/components/review/ReviewSession.tsx`, `src/lib/review-session.ts`
- Modify: `src/components/layout/Header.tsx` (nav item `/review` after Progress, badge with due count from `useLearning` when > 0), `src/app/sitemap.ts` (add `/review`), messages `review.*` and `header.nav.review`
- Test: `tests/review-session.test.ts`

**Interfaces:**
- Consumes: `getQuiz(conceptId)` from `src/lib/quizzes.ts`; Task 5 `dueConcepts`, `nextDueAt`; Task 6 `useLearning`.
- Produces: `GET /api/review/questions?concepts=a,b` → `{ quizzes: Quiz[] }` (max 16 ids, ids must match `^[a-z-]+-\d{2}$`, unknown/missing quizzes omitted, `[]` without DB; `Cache-Control: public, max-age=3600`). `pickQuestion(quiz: Quiz, lastKey: string | undefined, rand?: () => number): { key: string; question: QuizQuestion }` (key `"<set>:<index>"`, never equals `lastKey` when another exists). `buildReviewSession(due: string[], quizzes: Quiz[], records: Record<string, QuizRecord>, rand?): Array<{ conceptId: string; key: string; question: QuizQuestion }>`.
- [ ] **Step 1: Failing tests:** `pickQuestion never repeats lastKey when the quiz has more than one question`; `buildReviewSession keeps due order`; `buildReviewSession skips concepts without a quiz`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement endpoint and helpers.
- [ ] **Step 4:** `ReviewSession` (client): one card at a time with four options, then right/wrong + explanation + link to the concept, "Next"; calls `recordReview`. States: never quizzed → "Take a topic quiz on any concept page to start reviewing" + `ContinueButton`; nothing due → "All caught up. Next review: {date}"; endpoint returns no quizzes → "Reviews are unavailable right now." Page passes concept names/slugs/area for links.
- [ ] **Step 5:** Run tests, typecheck, lint → PASS. Browser check signed out: take a quiz on a concept, then set the system clock forward is not needed — check that the record is stored in `localStorage["aier-learning-v1"]` and that "All caught up" shows the next date; then fake time in the test script (Playwright `page.clock`) to see the question.
- [ ] **Step 6: Commit Part 2** ("feat(learning): saved quiz results, daily review and weekly goal").

## Part 3: start check

### Task 9: Start check and placement

**Files:**
- Create: `src/components/start/StartCheck.tsx`, `src/lib/placement.ts`
- Modify: `src/app/[locale]/start/page.tsx`, `src/app/[locale]/[area]/page.tsx` (one-line hint via a small client component reading `useLearning.placement`), `src/components/roadmap/ContinueButton.tsx` (pass placement), messages `startCheck.*`
- Test: `tests/placement.test.ts`

**Interfaces:**
- Consumes: `/api/review/questions` (Task 8), `useLearning.setPlacement` (Task 6), `nextConcept` placement param (Task 2).
- Produces: `placementConceptIds(areas: AreaId[]): string[]` → `["<area>-03","<area>-08", …]` in learning order; `scorePlacement(answers: Record<string, boolean>, areas: AreaId[]): Placement["perArea"]`; `recommendedArea(perArea, areas): AreaId | null` (first area below 2, null if all 2).
- [ ] **Step 1: Failing tests:** ids are 16 for 8 areas in order; scoring 0/1/2 per area; `recommendedArea` picks the first area below 2.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement.
- [ ] **Step 4:** `StartCheck`: collapsed section "Not sure where to begin? Take a 5-minute check"; loads the 16 quizzes, shows the **first question of the first set** of each; on finish shows per-area result lines (2 → "You know the basics: skim 01–10 and start the project at 11"; 1 → "Start at 01, move quickly"; 0 → "Start at 01") and the recommendation; saves via `setPlacement`. Does **not** call `recordQuiz` or `recordActivity`. Retake allowed.
- [ ] **Step 5:** Area page hint shows the per-area line when placement exists. `ContinueButton` passes `useLearning.placement?.perArea`.
- [ ] **Step 6:** Run tests, typecheck, lint → PASS. **Step 7: Commit Part 3** ("feat(learning): start check with placement recommendations").

## Part 4: public profile and repo activity

### Task 10: Last commit date

**Files:**
- Modify: `src/lib/project-repo.ts` (`UserBuildProject.lastPushAt?: string | null`), `src/app/api/build-projects/route.ts` (GET adds `lastPushAt` via `getRepoStatsMap` from `src/lib/github.ts`, using `owner/repo` parsed from `repoUrl`), `src/components/roadmap/MyProjects.tsx` (show "Last commit {relative}"), messages `myProjects.lastCommit(rel)`
- Test: `tests/project-repo.test.ts` (add `repoFullName("https://github.com/a/b") === "a/b"`)

- [ ] **Step 1:** Failing test for `repoFullName(url: string): string | null`. **Step 2:** Implement and wire; GitHub failures → `lastPushAt: null`, nothing shown. Relative time with `Intl.RelativeTimeFormat(locale)` (days; "today" when < 1 day). **Step 3:** typecheck, test, lint → PASS.

### Task 11: Public profile

**Files:**
- Create: `src/lib/profile.ts`, `src/app/api/profile/route.ts`, `src/app/[locale]/u/[handle]/page.tsx`, `src/components/auth/ProfileSettings.tsx`
- Modify: `src/lib/db.ts`, `scripts/migrate.mjs` (`ALTER TABLE users ADD COLUMN IF NOT EXISTS handle TEXT`, `… profile_public BOOLEAN NOT NULL DEFAULT FALSE`, `… profile_show_name BOOLEAN NOT NULL DEFAULT FALSE`, `CREATE UNIQUE INDEX IF NOT EXISTS users_handle_key ON users (lower(handle))`), `src/lib/auth.ts` + `/api/auth/me` (`SessionUser` gains `handle: string | null; profilePublic: boolean; profileShowName: boolean`), `src/lib/auth-client.ts` (`ClientUser` same), `src/components/auth/AccountCard.tsx` (render `ProfileSettings` when signed in), messages `profile.*`
- Test: `tests/profile.test.ts`

**Interfaces:**
- Consumes: Task 10 `lastPushAt` logic (reuse `getRepoStatsMap`), `getUserBuildProjects` (db), `buildProjects` (content), concept counts from `concept_progress`.
- Produces: `RESERVED_HANDLES: string[]`; `validateHandle(input: string): { ok: true; handle: string } | { ok: false }` (trims, lowercases); db `updateProfile(userId, { handle, public, showName }): Promise<"ok" | "HANDLE_TAKEN">`, `getPublicProfile(handle): Promise<PublicProfile | null>` where `PublicProfile = { handle; name: string | null; memberSince: string; projects: UserBuildProject[]; usedPerArea: Record<AreaId, number> }` (`name` null unless `profile_show_name`; returns null when `profile_public` false); API `PATCH /api/profile { handle, public, showName }` → `{ user }` or `400 HANDLE_INVALID` / `409 HANDLE_TAKEN` / `401`.
- [ ] **Step 1: Failing tests:** `validateHandle` accepts `"tess"`, `"Tess-2"` → `"tess-2"`; rejects `"ab"`, 31 chars, `"2tess"`, `"te_ss"`, `"admin"`, `"review"`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement validation, DB, API (unique violation → `HANDLE_TAKEN`).
- [ ] **Step 4:** `ProfileSettings`: toggle "Public profile", handle input, "Show my name" checkbox (off by default), Save, and when public a link `/u/<handle>` with a copy button; errors mapped to messages.
- [ ] **Step 5:** Page `/[locale]/u/[handle]`: `export const dynamic = "force-dynamic"`; `generateMetadata` returns `robots: { index: false, follow: false }`; `notFound()` when `getPublicProfile` is null or there is no `DATABASE_URL`. Shows handle as heading, name line if present, "Member since {Month Year}", project cards (name, area, status badge, repo link, last commit), and per-area bars (`n / 20`, area colour).
- [ ] **Step 6:** Run tests, typecheck, lint, `npm run check:kid` → PASS. Browser check of settings and profile page with faked `/api/auth/me` + `/api/profile`; profile page itself needs the DB → verify on a preview deployment.
- [ ] **Step 7: Commit Part 4** ("feat(learning): public profile and last commit dates").

## After all tasks

- [ ] `npm run build` (stop the dev server first, restart it after) → succeeds.
- [ ] Update `README.md` (new pages `/review`, `/u/[handle]`, new API routes) in the Part 4 commit.
