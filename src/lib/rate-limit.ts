import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { ensureProgressTables, getSql } from "./db";

/**
 * Fixed-window rate limiting backed by Postgres, so it holds across serverless instances
 * without another service. Keys are stored as SHA-256 hashes: no raw IPs or emails are kept.
 */

export interface RateLimitRule {
  /** Most hits allowed in one window. */
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the window resets (0 when allowed). */
  retryAfter: number;
}

/** Per IP: every sign-in attempt, successful or not. */
export const LOGIN_PER_IP: RateLimitRule = { limit: 20, windowSeconds: 15 * 60 };
/** Per email: failed sign-ins only, so a password guesser is stopped even across many IPs. */
export const LOGIN_FAILURES_PER_EMAIL: RateLimitRule = { limit: 5, windowSeconds: 15 * 60 };
/** Per IP: new accounts. */
export const REGISTER_PER_IP: RateLimitRule = { limit: 5, windowSeconds: 60 * 60 };

/** Pure decision for a window: over the limit means blocked until the window ends. */
export function evaluateWindow(
  count: number,
  windowStart: Date,
  now: Date,
  rule: RateLimitRule,
): RateLimitResult {
  if (count <= rule.limit) return { ok: true, retryAfter: 0 };
  const resetAt = windowStart.getTime() + rule.windowSeconds * 1000;
  return { ok: false, retryAfter: Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000)) };
}

/**
 * The client's IP. On Vercel the platform sets x-forwarded-for (first entry is the client)
 * and x-real-ip; clients cannot spoof the first hop there. Falls back to "unknown", which
 * then shares one bucket, so a missing header never disables the limit.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitKey(scope: string, value: string): string {
  return crypto.createHash("sha256").update(`${scope}:${value.trim().toLowerCase()}`).digest("hex");
}

type Row = { count: number; window_start: Date | string };

/** Count one hit and say whether it is allowed. The increment is a single atomic upsert. */
export async function consume(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  await ensureProgressTables();
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO rate_limits (key, window_start, count) VALUES (${key}, NOW(), 1)
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.window_start <= NOW() - ${rule.windowSeconds} * INTERVAL '1 second'
                   THEN 1 ELSE rate_limits.count + 1 END,
      window_start = CASE WHEN rate_limits.window_start <= NOW() - ${rule.windowSeconds} * INTERVAL '1 second'
                          THEN NOW() ELSE rate_limits.window_start END
    RETURNING count, window_start
  `) as Row[];
  // Every limit here has a window of at most an hour, so day-old rows are dead. Clean them up
  // now and then instead of needing a cron job.
  if (Math.random() < 0.01) await sql`DELETE FROM rate_limits WHERE window_start < NOW() - INTERVAL '1 day'`;
  return toResult(rows[0], rule);
}

/** Whether the key is already over its limit, without counting a hit. */
export async function peek(key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  await ensureProgressTables();
  const sql = getSql();
  const rows = (await sql`
    SELECT count, window_start FROM rate_limits
    WHERE key = ${key} AND window_start > NOW() - ${rule.windowSeconds} * INTERVAL '1 second'
  `) as Row[];
  if (!rows[0]) return { ok: true, retryAfter: 0 };
  // peek asks "would one more be allowed?", so being at the limit already blocks.
  return toResult({ ...rows[0], count: Number(rows[0].count) + 1 }, rule);
}

export async function reset(key: string): Promise<void> {
  await ensureProgressTables();
  await getSql()`DELETE FROM rate_limits WHERE key = ${key}`;
}

function toResult(row: Row | undefined, rule: RateLimitRule): RateLimitResult {
  if (!row) return { ok: true, retryAfter: 0 };
  const start = row.window_start instanceof Date ? row.window_start : new Date(row.window_start);
  return evaluateWindow(Number(row.count), start, new Date(), rule);
}

export function tooManyAttemptsMessage(retryAfter: number): string {
  const minutes = Math.ceil(retryAfter / 60);
  return `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;
}

export function ipOf(req: NextRequest): string {
  return clientIp(req.headers);
}
