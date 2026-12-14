import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { attachSessionCookie, authenticateUser, createSession } from "@/lib/auth";
import { getProgressFromDb, mergeProgressInDb } from "@/lib/db";
import {
  LOGIN_FAILURES_PER_EMAIL,
  LOGIN_PER_IP,
  consume,
  ipOf,
  peek,
  rateLimitKey,
  reset,
  tooManyAttemptsMessage,
} from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(1, "Password is required").max(128),
  progress: z
    .object({
      used: z.record(z.string().min(1).max(200), z.string()).default({}),
      prereqs: z.record(z.string().min(1).max(200), z.boolean()).default({}),
    })
    .optional(),
});

function tooMany(retryAfter: number) {
  return NextResponse.json(
    { error: tooManyAttemptsMessage(retryAfter) },
    { status: 429, headers: { "Retry-After": String(retryAfter) } },
  );
}

export async function POST(req: NextRequest) {
  try {
    // Every attempt counts against the IP, before any password work is done.
    const ipLimit = await consume(rateLimitKey("login-ip", ipOf(req)), LOGIN_PER_IP);
    if (!ipLimit.ok) return tooMany(ipLimit.retryAfter);

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Invalid login details";
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const { email, password, progress } = parsed.data;

    // Failed attempts count against the account, so guessing from many IPs is stopped too.
    const emailKey = rateLimitKey("login-fail", email);
    const emailLimit = await peek(emailKey, LOGIN_FAILURES_PER_EMAIL);
    if (!emailLimit.ok) return tooMany(emailLimit.retryAfter);

    const user = await authenticateUser({ email, password });
    if (!user) {
      const failures = await consume(emailKey, LOGIN_FAILURES_PER_EMAIL);
      if (!failures.ok) return tooMany(failures.retryAfter);
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await reset(emailKey);

    if (progress && (Object.keys(progress.used).length > 0 || Object.keys(progress.prereqs).length > 0)) {
      await mergeProgressInDb(user.id, progress);
    }

    const snapshot = await getProgressFromDb(user.id);
    const session = await createSession(user.id);

    const res = NextResponse.json({ user, progress: snapshot });
    attachSessionCookie(req, res, session.token, session.expiresAt);
    return res;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not sign in";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
