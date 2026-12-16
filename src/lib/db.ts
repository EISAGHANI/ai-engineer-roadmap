import { neon } from "@neondatabase/serverless";
import type { AreaId, Quiz, QuizQuestion } from "@/content/schema";
import type { LearningData, LearningValue, Placement } from "./learning-data";
import type { PendingOp } from "./pending-sync";
import type { PublicProfile } from "./profile";
import type { ProjectStatus, UserBuildProject } from "./project-repo";
import type { QuizRecord } from "./review";

export interface ProgressSnapshot {
  used: Record<string, string>;
  prereqs: Record<string, boolean>;
}

let schemaReady: Promise<void> | null = null;

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set. Run `neon deploy` or `neon env pull` to populate .env.local.");
  }
  return url;
}

export function getSql() {
  return neon(getDatabaseUrl());
}

/**
 * Ensures the progress tables exist in Neon Postgres.
 * Safe to call repeatedly; runs once per server process.
 */
export async function ensureProgressTables(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS concept_progress (
          profile_id TEXT NOT NULL DEFAULT 'default',
          concept_id TEXT NOT NULL,
          used_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (profile_id, concept_id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS prereq_progress (
          profile_id TEXT NOT NULL DEFAULT 'default',
          prereq_id TEXT NOT NULL,
          completed BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (profile_id, prereq_id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS handle TEXT`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_public BOOLEAN NOT NULL DEFAULT FALSE`;
      await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_show_name BOOLEAN NOT NULL DEFAULT FALSE`;
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS users_handle_key ON users (lower(handle))`;
      await sql`
        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS user_build_projects (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          area TEXT NOT NULL,
          repo_url TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          completed_at TIMESTAMPTZ,
          PRIMARY KEY (user_id, area)
        )
      `;
      await sql`ALTER TABLE user_build_projects ADD COLUMN IF NOT EXISTS demo_url TEXT`;
      await sql`
        CREATE TABLE IF NOT EXISTS build_step_progress (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          step_key TEXT NOT NULL,
          done_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, step_key)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS quiz_results (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          concept_id TEXT NOT NULL,
          record JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          PRIMARY KEY (user_id, concept_id)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS activity_days (
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day DATE NOT NULL,
          PRIMARY KEY (user_id, day)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS user_placement (
          user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS quiz_sets (
          id BIGSERIAL PRIMARY KEY,
          concept_id TEXT NOT NULL,
          set_index INTEGER NOT NULL,
          UNIQUE (concept_id, set_index)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS quiz_questions (
          id BIGSERIAL PRIMARY KEY,
          set_id BIGINT NOT NULL REFERENCES quiz_sets(id) ON DELETE CASCADE,
          question_index INTEGER NOT NULL,
          prompt TEXT NOT NULL,
          options JSONB NOT NULL,
          correct_answer INTEGER NOT NULL CHECK (correct_answer BETWEEN 0 AND 3),
          explanation TEXT NOT NULL,
          UNIQUE (set_id, question_index)
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS rate_limits (
          key TEXT PRIMARY KEY,
          window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          count INTEGER NOT NULL DEFAULT 0
        )
      `;
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  return schemaReady;
}

export type QuizRow = {
  set_index: number;
  question_index: number;
  prompt: string;
  options: unknown;
  correct_answer: number;
  explanation: string;
};

export function buildQuizFromRows(conceptId: string, rows: QuizRow[]): Quiz | null {
  if (rows.length === 0) return null;

  const sets = new Map<number, QuizQuestion[]>();
  for (const row of rows) {
    const options = Array.isArray(row.options)
      ? row.options
      : typeof row.options === "string"
        ? (() => {
            try {
              return JSON.parse(row.options);
            } catch {
              return [];
            }
          })()
        : [];
    if (options.length !== 4) continue;

    const question: QuizQuestion = {
      prompt: row.prompt,
      options: options.map((option: unknown) => String(option)),
      correctAnswer: row.correct_answer,
      explanation: row.explanation,
    };
    const set = sets.get(row.set_index) ?? [];
    set[row.question_index] = question;
    sets.set(row.set_index, set);
  }

  const orderedSets = [...sets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, set]) => set.filter((question): question is QuizQuestion => Boolean(question)));
  const [questions, ...retakes] = orderedSets;
  if (!questions || questions.length !== 5) return null;

  return {
    conceptId,
    questions,
    retakes: retakes.filter((set) => set.length === 5),
  };
}

export async function getQuizFromDb(conceptId: string): Promise<Quiz | null> {
  // Builds without a database (CI, local) render the page without a quiz instead of failing.
  if (!process.env.DATABASE_URL) return null;
  await ensureProgressTables();
  const sql = getSql();
  const quizRows = await sql`
    SELECT qs.set_index, qq.question_index, qq.prompt, qq.options,
           qq.correct_answer, qq.explanation
    FROM quiz_sets qs
    JOIN quiz_questions qq ON qq.set_id = qs.id
    WHERE qs.concept_id = ${conceptId}
    ORDER BY qs.set_index, qq.question_index
  `;
  return buildQuizFromRows(conceptId, quizRows as QuizRow[]);
}

export async function checkDbHealth(): Promise<{ ok: boolean; database: string; now: string }> {
  const sql = getSql();
  const rows = (await sql`
    SELECT current_database() AS database, NOW()::text AS now
  `) as Array<{ database: string; now: string }>;
  const row = rows[0];
  return {
    ok: true,
    database: row?.database ?? "unknown",
    now: row?.now ?? new Date().toISOString(),
  };
}

export async function getProgressFromDb(profileId: string): Promise<ProgressSnapshot> {
  await ensureProgressTables();
  const sql = getSql();

  const [rawConceptRows, rawPrereqRows] = await Promise.all([
    sql`
      SELECT concept_id, used_at
      FROM concept_progress
      WHERE profile_id = ${profileId}
    `,
    sql`
      SELECT prereq_id, completed
      FROM prereq_progress
      WHERE profile_id = ${profileId} AND completed = TRUE
    `,
  ]);

  const conceptRows = rawConceptRows as Array<{ concept_id: string; used_at: Date | string }>;
  const prereqRows = rawPrereqRows as Array<{ prereq_id: string; completed: boolean }>;

  const used: Record<string, string> = {};
  for (const row of conceptRows) {
    used[row.concept_id] =
      row.used_at instanceof Date ? row.used_at.toISOString() : new Date(row.used_at).toISOString();
  }

  const prereqs: Record<string, boolean> = {};
  for (const row of prereqRows) {
    prereqs[row.prereq_id] = Boolean(row.completed);
  }

  return { used, prereqs };
}

export async function setConceptUsedInDb(
  profileId: string,
  conceptId: string,
  value: boolean,
  usedAt?: string,
): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();

  if (value) {
    const timestamp = usedAt ?? new Date().toISOString();
    await sql`
      INSERT INTO concept_progress (profile_id, concept_id, used_at)
      VALUES (${profileId}, ${conceptId}, ${timestamp})
      ON CONFLICT (profile_id, concept_id)
      DO UPDATE SET used_at = EXCLUDED.used_at
    `;
  } else {
    await sql`
      DELETE FROM concept_progress
      WHERE profile_id = ${profileId} AND concept_id = ${conceptId}
    `;
  }
}

export async function setPrereqInDb(profileId: string, prereqId: string, completed: boolean): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();

  if (completed) {
    await sql`
      INSERT INTO prereq_progress (profile_id, prereq_id, completed, updated_at)
      VALUES (${profileId}, ${prereqId}, TRUE, NOW())
      ON CONFLICT (profile_id, prereq_id)
      DO UPDATE SET completed = TRUE, updated_at = NOW()
    `;
  } else {
    await sql`
      DELETE FROM prereq_progress
      WHERE profile_id = ${profileId} AND prereq_id = ${prereqId}
    `;
  }
}

export async function replaceProgressInDb(profileId: string, snapshot: ProgressSnapshot): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();

  await sql`DELETE FROM concept_progress WHERE profile_id = ${profileId}`;
  await sql`DELETE FROM prereq_progress WHERE profile_id = ${profileId}`;

  const conceptEntries = Object.entries(snapshot.used);
  if (conceptEntries.length > 0) {
    const conceptIds = conceptEntries.map(([id]) => id);
    const usedAts = conceptEntries.map(([, ts]) => ts);
    await sql`
      INSERT INTO concept_progress (profile_id, concept_id, used_at)
      SELECT ${profileId}, c_id, u_at::timestamptz
      FROM UNNEST(${conceptIds}::text[], ${usedAts}::text[]) AS t(c_id, u_at)
      ON CONFLICT (profile_id, concept_id)
      DO UPDATE SET used_at = EXCLUDED.used_at
    `;
  }

  const prereqIds = Object.entries(snapshot.prereqs)
    .filter(([, done]) => Boolean(done))
    .map(([id]) => id);
  if (prereqIds.length > 0) {
    await sql`
      INSERT INTO prereq_progress (profile_id, prereq_id, completed, updated_at)
      SELECT ${profileId}, p_id, TRUE, NOW()
      FROM UNNEST(${prereqIds}::text[]) AS t(p_id)
      ON CONFLICT (profile_id, prereq_id)
      DO UPDATE SET completed = TRUE, updated_at = NOW()
    `;
  }
}

export async function mergeProgressInDb(profileId: string, snapshot: ProgressSnapshot): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();

  const conceptEntries = Object.entries(snapshot.used);
  if (conceptEntries.length > 0) {
    const conceptIds = conceptEntries.map(([id]) => id);
    const usedAts = conceptEntries.map(([, ts]) => ts);
    await sql`
      INSERT INTO concept_progress (profile_id, concept_id, used_at)
      SELECT ${profileId}, c_id, u_at::timestamptz
      FROM UNNEST(${conceptIds}::text[], ${usedAts}::text[]) AS t(c_id, u_at)
      ON CONFLICT (profile_id, concept_id)
      DO NOTHING
    `;
  }

  const prereqIds = Object.entries(snapshot.prereqs)
    .filter(([, done]) => Boolean(done))
    .map(([id]) => id);
  if (prereqIds.length > 0) {
    await sql`
      INSERT INTO prereq_progress (profile_id, prereq_id, completed, updated_at)
      SELECT ${profileId}, p_id, TRUE, NOW()
      FROM UNNEST(${prereqIds}::text[]) AS t(p_id)
      ON CONFLICT (profile_id, prereq_id)
      DO UPDATE SET completed = TRUE, updated_at = NOW()
    `;
  }
}

export async function clearProgressInDb(profileId: string): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();

  await Promise.all([
    sql`DELETE FROM concept_progress WHERE profile_id = ${profileId}`,
    sql`DELETE FROM prereq_progress WHERE profile_id = ${profileId}`,
  ]);
}

type UserBuildProjectRow = {
  area: string;
  repo_url: string;
  status: string;
  created_at: Date | string;
  updated_at: Date | string;
  completed_at: Date | string | null;
  demo_url: string | null;
};

const toIso = (v: Date | string) => (v instanceof Date ? v : new Date(v)).toISOString();

function toUserBuildProject(row: UserBuildProjectRow): UserBuildProject {
  return {
    area: row.area as AreaId,
    repoUrl: row.repo_url,
    status: row.status as ProjectStatus,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
    completedAt: row.completed_at ? toIso(row.completed_at) : null,
    demoUrl: row.demo_url || null,
  };
}

export async function getUserBuildProjects(userId: string): Promise<UserBuildProject[]> {
  await ensureProgressTables();
  const sql = getSql();
  const rows = (await sql`
    SELECT area, repo_url, status, created_at, updated_at, completed_at, demo_url
    FROM user_build_projects
    WHERE user_id = ${userId}
    ORDER BY updated_at DESC
  `) as UserBuildProjectRow[];
  return rows.map(toUserBuildProject);
}

export async function upsertUserBuildProject(
  userId: string,
  area: AreaId,
  repoUrl: string,
  status: ProjectStatus,
  demoUrl: string | null,
): Promise<UserBuildProject> {
  await ensureProgressTables();
  const sql = getSql();
  // completed_at keeps the first completion time; going back to in_progress clears it.
  const rows = (await sql`
    INSERT INTO user_build_projects (user_id, area, repo_url, status, completed_at, demo_url)
    VALUES (${userId}, ${area}, ${repoUrl}, ${status}, CASE WHEN ${status}::text = 'completed' THEN NOW() END, ${demoUrl})
    ON CONFLICT (user_id, area) DO UPDATE SET
      repo_url = EXCLUDED.repo_url,
      demo_url = EXCLUDED.demo_url,
      status = EXCLUDED.status,
      updated_at = NOW(),
      completed_at = CASE
        WHEN EXCLUDED.status = 'completed' THEN COALESCE(user_build_projects.completed_at, NOW())
      END
    RETURNING area, repo_url, status, created_at, updated_at, completed_at, demo_url
  `) as UserBuildProjectRow[];
  return toUserBuildProject(rows[0]!);
}

export async function deleteUserBuildProject(userId: string, area: AreaId): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();
  await sql`DELETE FROM user_build_projects WHERE user_id = ${userId} AND area = ${area}`;
}

export async function getBuildSteps(userId: string): Promise<string[]> {
  await ensureProgressTables();
  const rows = (await getSql()`
    SELECT step_key FROM build_step_progress WHERE user_id = ${userId}
  `) as Array<{ step_key: string }>;
  return rows.map((r) => r.step_key);
}

export async function setBuildStep(userId: string, key: string, value: boolean): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();
  if (value) {
    await sql`
      INSERT INTO build_step_progress (user_id, step_key) VALUES (${userId}, ${key})
      ON CONFLICT (user_id, step_key) DO NOTHING
    `;
  } else {
    await sql`DELETE FROM build_step_progress WHERE user_id = ${userId} AND step_key = ${key}`;
  }
}

export async function clearBuildSteps(userId: string): Promise<void> {
  await ensureProgressTables();
  await getSql()`DELETE FROM build_step_progress WHERE user_id = ${userId}`;
}

export async function getLearning(userId: string): Promise<LearningData> {
  await ensureProgressTables();
  const sql = getSql();
  const [quizRows, dayRows, placementRows] = (await Promise.all([
    sql`SELECT concept_id, record FROM quiz_results WHERE user_id = ${userId}`,
    sql`SELECT to_char(day, 'YYYY-MM-DD') AS day FROM activity_days WHERE user_id = ${userId} ORDER BY day`,
    sql`SELECT data FROM user_placement WHERE user_id = ${userId}`,
  ])) as [Array<{ concept_id: string; record: QuizRecord }>, Array<{ day: string }>, Array<{ data: Placement }>];
  return {
    quiz: Object.fromEntries(quizRows.map((r) => [r.concept_id, r.record])),
    activity: dayRows.map((r) => r.day),
    placement: placementRows[0]?.data ?? null,
  };
}

/** Apply one validated change from the learning store ("quiz:<id>", "day:<date>", "placement", or clear). */
export async function applyLearningOp(userId: string, op: PendingOp<LearningValue>): Promise<void> {
  await ensureProgressTables();
  const sql = getSql();
  if (op.kind === "clear") {
    await Promise.all([
      sql`DELETE FROM quiz_results WHERE user_id = ${userId}`,
      sql`DELETE FROM activity_days WHERE user_id = ${userId}`,
      sql`DELETE FROM user_placement WHERE user_id = ${userId}`,
    ]);
    return;
  }
  const [prefix, rest] = op.key.includes(":") ? [op.key.slice(0, op.key.indexOf(":")), op.key.slice(op.key.indexOf(":") + 1)] : [op.key, ""];
  if (prefix === "quiz") {
    if (op.kind === "set") {
      await sql`
        INSERT INTO quiz_results (user_id, concept_id, record) VALUES (${userId}, ${rest}, ${JSON.stringify(op.value)}::jsonb)
        ON CONFLICT (user_id, concept_id) DO UPDATE SET record = EXCLUDED.record, updated_at = NOW()
      `;
    } else {
      await sql`DELETE FROM quiz_results WHERE user_id = ${userId} AND concept_id = ${rest}`;
    }
  } else if (prefix === "day") {
    if (op.kind === "set") {
      await sql`INSERT INTO activity_days (user_id, day) VALUES (${userId}, ${rest}::date) ON CONFLICT DO NOTHING`;
    } else {
      await sql`DELETE FROM activity_days WHERE user_id = ${userId} AND day = ${rest}::date`;
    }
  } else if (prefix === "placement") {
    if (op.kind === "set") {
      await sql`
        INSERT INTO user_placement (user_id, data) VALUES (${userId}, ${JSON.stringify(op.value)}::jsonb)
        ON CONFLICT (user_id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()
      `;
    } else {
      await sql`DELETE FROM user_placement WHERE user_id = ${userId}`;
    }
  }
}

/** Set the learner's public profile. A handle someone else holds (any letter case) is refused. */
export async function updateProfile(
  userId: string,
  profile: { handle: string; public: boolean; showName: boolean },
): Promise<"ok" | "HANDLE_TAKEN"> {
  await ensureProgressTables();
  const sql = getSql();
  const taken = (await sql`
    SELECT 1 FROM users WHERE lower(handle) = ${profile.handle} AND id <> ${userId} LIMIT 1
  `) as unknown[];
  if (taken.length > 0) return "HANDLE_TAKEN";
  try {
    await sql`
      UPDATE users
      SET handle = ${profile.handle}, profile_public = ${profile.public}, profile_show_name = ${profile.showName}
      WHERE id = ${userId}
    `;
  } catch (error) {
    // Two people saving the same handle at once: the unique index catches the second.
    if (error instanceof Error && /users_handle_key|duplicate key/.test(error.message)) return "HANDLE_TAKEN";
    throw error;
  }
  return "ok";
}

/** The public profile for a handle, or null when it does not exist or is not public. Never reads the email. */
export async function getPublicProfile(handle: string): Promise<PublicProfile | null> {
  await ensureProgressTables();
  const sql = getSql();
  const rows = (await sql`
    SELECT id, name, handle, profile_show_name, created_at
    FROM users
    WHERE lower(handle) = ${handle.toLowerCase()} AND profile_public = TRUE
    LIMIT 1
  `) as Array<{ id: string; name: string; handle: string; profile_show_name: boolean; created_at: Date | string }>;
  const row = rows[0];
  if (!row) return null;
  const [projects, rawUsed] = await Promise.all([
    getUserBuildProjects(row.id),
    sql`SELECT concept_id FROM concept_progress WHERE profile_id = ${row.id}`,
  ]);
  const usedRows = rawUsed as Array<{ concept_id: string }>;
  const usedPerArea: PublicProfile["usedPerArea"] = {};
  for (const r of usedRows) {
    const area = r.concept_id.replace(/-\d{2}$/, "") as AreaId;
    usedPerArea[area] = (usedPerArea[area] ?? 0) + 1;
  }
  return {
    handle: row.handle,
    name: row.profile_show_name ? row.name : null,
    memberSince: toIso(row.created_at),
    projects,
    usedPerArea,
  };
}
