# Learning improvements: design

Date: 2026-12-04 · Branch: `feat/build-a-project` · Status: draft for approval

## Why

The site explains 160 concepts well, but it does little to help a learner **start**, **keep going**, **remember** what they learned, or **show** it to others. Quiz results are thrown away when the page closes, the day streak breaks on any day without a "used in code" tick, Build a Project checkmarks live in one browser only, and nothing brings old material back. This work closes those gaps.

## Goals

1. **Start:** a learner always knows what to do next, and someone with prior knowledge can skip ahead.
2. **Keep going:** progress feels achievable on a normal week, and nothing is lost when switching devices.
3. **Remember:** concepts come back for review on a schedule, so knowledge lasts.
4. **Show:** a learner can share a public page with their projects as evidence of skill.
5. Two small fixes: misleading text on the Progress page, and unstyled sign-in errors.

## Non-goals

- No new learning content (concepts, quizzes, projects stay as they are).
- No email, push notifications or reminders.
- No social features (following, comments, leaderboards).
- German content translation beyond the new UI strings.

## Anti-goals (failure even if it works)

- **Ticking for people.** The site's rule is "tick a concept only after using it in code". Nothing here may tick concepts automatically, including the start check.
- **Breaking the no-account experience.** Every feature except the public profile must work without signing in.
- **Leaking private data.** The public profile must never show the email address, and must not exist until the learner turns it on.
- **Losing existing progress.** Existing `roadmap-progress` and `aier-build-steps-v1` browser data and existing database rows must keep working.

## Constraints

- Next.js 15 App Router, TypeScript, Zustand (`persist` with `skipHydration`, rehydrated in `SettingsEffect`), Neon Postgres via `@neondatabase/serverless`, zod, Vitest, i18n with `en` and `de` messages (`de` is typed by `en`, so every new string needs both).
- Tables are created idempotently in `ensureProgressTables()` (`src/lib/db.ts`) **and** in `scripts/migrate.mjs`; new tables go in both.
- Builds and local development may have no `DATABASE_URL`; pages must still render.
- Checks that must pass: `npm run typecheck`, `npm run test`, `npm run lint`, `npm run check:kid`, `npm run build`.

## Approaches considered (for where new learner data lives)

- **A. Browser first, synced to the account when signed in** — chosen. Same pattern as concept progress today (`src/lib/progress.ts`): a persisted Zustand store is the source of truth in the browser; when signed in, each change is sent to an API, and on sign-in the server copy is merged in. Works without an account and across devices. Most code, but follows an existing pattern.
- B. Server only, for signed-in users. Simpler, but Review, the weekly goal and the start check would do nothing without an account, which breaks an anti-goal.
- C. Browser only. Cheapest, but cannot sync Build a Project checkmarks across devices, which is an explicit goal.

## Sync rule for the new stores (builder's call)

Applies to Build a Project checkmarks (1d) and learning data (2a, 2c, 3). Plain union merging would let a second browser with old data put back steps the learner unticked or reset, so instead:

- **When signed in, the server is the source of truth.** On page load (and after sign-in), the store replaces its data with the server copy.
- **Changes not yet sent are kept and replayed.** Every local change (tick, untick, quiz record, activity day, reset, import) is added to a persisted `pending` list in the store and sent to the API. It leaves the list only when the API confirms it. After loading the server copy, the store applies and resends whatever is still pending, in order. A reset is a pending "clear all" that drops earlier pending changes.
- **Signed out, everything stays pending.** So on first sign-in all work done without an account is replayed onto the account (the same effect as today's merge of concept ticks at login), while a stale second browser only replays what it actually changed.
- Concept progress (`useProgress`) keeps its current behaviour; changing it is out of scope.
- The pending list is capped at 1,000 entries (oldest dropped) and the replay logic is a pure function with unit tests.

## Design

Delivered in four parts, in this order, each its own commit.

### Part 1: quick wins

**1a. Progress page text.** `progress.lead` (en/de) currently claims the data is "Synced with your Neon Postgres database" for everyone. Replace with text that is true signed out ("saved in this browser; sign in to sync across devices"). The signed-in state is already shown by `AccountCard`.

**1b. Sign-in error colour.** `AccountCard` uses `text-danger`, which is not a theme colour (the theme has `good`, `warn`, `bad`). Change to `text-bad`. Grep for any other `text-danger` and fix the same way.

**1c. Continue button.** A "Continue where you left off" link on the home page (next to "Start here") and at the top of `/start`. Target: the first concept, in learning order (`content.areasInLearningOrder`, then concept number 1–20), that is not ticked in `useProgress().used`. Label shows the concept, e.g. "Continue: Backend 04 · Status codes". Hidden until the progress store has hydrated; when nothing is ticked it reads "Begin with Backend 01"; when all 160 are ticked, it is hidden. Client component, fed the ordered list of `{id, area, slug, number, name}` from the server page.

**1d. Sync Build a Project checkmarks.** Today `useBuildSteps` (`src/lib/build-steps-store.ts`, key `aier-build-steps-v1`) is browser-only.
- New table `build_step_progress (user_id TEXT REFERENCES users ON DELETE CASCADE, step_key TEXT, done_at TIMESTAMPTZ DEFAULT NOW(), PRIMARY KEY (user_id, step_key))`.
- New API `/api/build-steps`: `GET` (all keys for the session user), `PATCH {key, value}` (insert or delete one), `PUT {done}` (replace all), `DELETE` (clear). Signed-in only; returns `{synced:false}` with 200 when signed out, like `/api/progress`. Keys validated with the same regex as `sanitizeBuildSteps`; at most 2,000 keys per `PUT`.
- Store: `toggleStep`, `resetConcept`, `resetAll`, `replaceAll` send the matching request after updating local state (fire-and-forget, as in `progress.ts`).
- Syncing follows the sync rule above (server copy, then replay of pending changes).

### Part 2: remembering and keeping going

**2a. Save quiz results.**
- Browser store `useLearning` (persisted, key `aier-learning-v1`, `skipHydration`, rehydrated in `SettingsEffect`) holds `quiz: Record<conceptId, QuizRecord>` where `QuizRecord = { lastScore: number; total: number; lastAt: string; box: 0|1|2|3; dueAt: string }`, and `activity: string[]` (see 2c).
- `TopicQuiz` calls `recordQuiz(conceptId, score, total)` when the learner submits. (Builder's call:) `lastScore`, `total` and `lastAt` always update. The **review schedule** (`box`, `dueAt`) changes only on the concept's first quiz or when the concept is due; retaking a quiz early does not move it up a box, so retakes cannot skip reviews.
- Table `quiz_results (user_id, concept_id, last_score, total, box, last_at, due_at, PRIMARY KEY (user_id, concept_id))` and table `activity_days (user_id, day DATE, PRIMARY KEY (user_id, day))`. API `/api/learning`: `GET` returns `{quiz, activity}`; `PATCH` upserts one quiz record and/or adds activity days; `PUT` replaces all (import/merge); `DELETE` clears. Same signed-out behaviour as `/api/progress`.
- Syncing follows the sync rule above.
- Included in Progress export/import/reset (as `learning` in the JSON, older files without it leave current data untouched — same rule as `buildSteps`).

**2b. Review (spaced repetition).**
- Schedule (Leitner boxes): a quiz with every answer right moves the concept up one box; any wrong answer sends it to box 1. Due intervals: box 1 → 1 day, box 2 → 7 days, box 3 → 30 days, box 3 stays at 30. First quiz: all right → box 2 (due in 7 days), otherwise box 1 (due tomorrow). The schedule is a pure function in `src/lib/review.ts` with unit tests.
- New page `/review` (en/de, in header nav after Progress, with a badge showing the number of concepts due when > 0).
- The page lists due concepts (`dueAt <= now`, oldest first, at most 10 per session). For each it shows **one** question, drawn from that concept's quiz (any set), chosen at random but never the same question twice in a row for that concept. After answering, the learner sees right/wrong and the explanation, with a link to the concept page.
- Answering updates `box`/`dueAt` with the same rule (one right answer → up a box, wrong → box 1), counts as activity, and syncs. (Builder's call:) a review answer does **not** change `lastScore`/`total`, which stay the last topic-quiz score.
- Questions come from a new `GET /api/review/questions?concepts=a,b,c` (max 10 ids) that reads quizzes via the existing `getQuiz` (`src/lib/quizzes.ts`). Public, read-only, cacheable. Without a database it returns an empty list and the page says reviews are unavailable.
- Empty states: nothing ever quizzed → "Take a topic quiz on any concept page to start reviewing" with a Continue link; nothing due → "All caught up" with the next due date.

**2c. Weekly goal replaces the day streak.**
- An **active day** is a local calendar day on which the learner ticked a concept, submitted a topic quiz, answered a review question, or checked a Build a Project step. Stored as `YYYY-MM-DD` strings (local time) in `useLearning().activity`, most recent 400 kept.
- Goal: **3 active days per week** (Monday–Sunday, local time). Fixed, not configurable.
- Progress page: the "Day streak" stat becomes "This week: 2 / 3 days", with a small 7-dot row for Mon–Sun, plus "Weeks in a row: N" (consecutive weeks meeting the goal, counting the current week only once it is met).
- Pure functions in `src/lib/weekly-goal.ts` with unit tests (week boundaries, Sunday, year change). Remove `streakDays` once nothing uses it.
- Existing concept ticks: on first load, backfill activity days from `used` timestamps so current learners don't start at zero.

### Part 3: start check

- New section on `/start`, "Not sure where to begin? Take a 5-minute check", opening an inline quiz of **16 questions: 2 per area**, taken from the existing quizzes of concepts 03 and 08 of each area (first question of the first set, fixed so the check is stable). Loaded from `/api/review/questions` (same endpoint, 16-id limit for this caller is fine: raise the max to 16).
- Result per area: 2/2 → "You know the basics: skim concepts 01–10 and start the project at 11"; 1/2 → "Start at 01, move quickly"; 0/2 → "Start at 01". Overall recommendation: the first area in learning order scoring below 2/2.
- The result is saved in `useLearning().placement = { at, perArea: Record<AreaId, 0|1|2> }` (synced in the same `/api/learning` payload) and shown on the area pages as a one-line hint. **No concepts are ticked.**
- (Builder's call:) the Continue button (1c) skips concepts 01–10 of areas where the learner scored 2/2, going to that area's concept 11 instead. Nothing is ticked; the skipped concepts still show as not used.
- Answers in the check do **not** create quiz records or review schedules (it is a placement, not learning).

### Part 4: public profile and repo activity

**4a. Last commit date.** For each linked project, show "Last commit 3 days ago" on the My projects cards and on the public profile. Server-side fetch of `GET https://api.github.com/repos/{owner}/{repo}` (`pushed_at`) using the existing `getRepoStats` (`src/lib/github.ts`, cached 1 h, optional `GITHUB_TOKEN`). Exposed to the client by including `lastPushAt` (nullable) in the `/api/build-projects` `GET` response. If GitHub fails or the repo is private, show nothing (no error).

**4b. Public profile.**
- Columns on `users`: `handle TEXT UNIQUE` (null = profile off), `profile_public BOOLEAN NOT NULL DEFAULT FALSE`, `profile_show_name BOOLEAN NOT NULL DEFAULT FALSE`. Added with `ALTER TABLE users ADD COLUMN IF NOT EXISTS`.
- Handle rules: 3–30 chars, lowercase `a-z0-9-`, starts with a letter, not in a reserved list (`admin`, `api`, `review`, `progress`, `start`, `projects`, `portfolio`, `about`, `u`, `me`). Unique, case-insensitive.
- Settings on the Progress page (signed in only), in `AccountCard`: "Public profile" toggle + handle field + "Show my name" checkbox (off by default) + live link + copy button. Turning it off keeps the handle reserved but hides the page.
- API `PATCH /api/profile {handle, public, showName}`; errors: `HANDLE_TAKEN`, `HANDLE_INVALID`.
- Page `/[locale]/u/[handle]` (server rendered, `dynamic`): shows the handle as the heading (and the sign-up name only if "Show my name" is on, since many people sign up with their full name), member since (month/year), linked projects with status, repo link and last commit date, and concepts used per area (counts from `concept_progress`, as small bars). 404 when the handle does not exist or the profile is off. `noindex` meta tag (sharing by link only, not search engines). Never selects or renders `email`.

## Left to the builder

- Component structure, file names beyond those named above, and visual styling (follow existing patterns: `rounded-card`, area colours via `areaVar`, `Button`, `Badge`).
- Exact wording of new strings (en and de), within the meaning given here.
- Whether the header Review badge polls or just reads the store (reading the store is enough).
- Test coverage beyond the pure functions named above; API routes may follow the existing (untested) pattern.

## Testing and acceptance

- Unit tests: pending-change replay, Leitner schedule (including "early retake does not move the box"), weekly goal and week boundaries, handle validation, Continue target (including placement skips).
- Browser checks (signed out for real; signed in with faked API responses, as no local database exists): Continue button targets, quiz → record → appears in Review after the due date (use a faked clock), weekly goal counting, start check result, profile on/off and 404.
- On a preview deployment with the database: sign in on two browsers and confirm checkmarks, quiz records and activity sync both ways.
