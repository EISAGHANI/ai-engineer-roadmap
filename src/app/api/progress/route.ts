import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import {
  clearProgressInDb,
  getProgressFromDb,
  replaceProgressInDb,
  setConceptUsedInDb,
  setPrereqInDb,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const patchSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("concept"),
    id: z.string().min(1).max(200),
    value: z.boolean(),
    usedAt: z.string().datetime().optional(),
  }),
  z.object({
    type: z.literal("prereq"),
    id: z.string().min(1).max(200),
    value: z.boolean(),
  }),
]);

/** The op-queue format sent by the current client (see src/lib/progress.ts and pending-sync.ts). */
const CONCEPT_KEY = /^concept:[a-z-]+-\d{2}$/;
const PREREQ_KEY = /^prereq:[a-z0-9-]{1,60}$/;
const progressKey = z.string().refine((k) => CONCEPT_KEY.test(k) || PREREQ_KEY.test(k));
const opSchema = z.discriminatedUnion("kind", [
  z.object({ id: z.string().max(100), kind: z.literal("set"), key: progressKey, value: z.union([z.literal(true), z.string().datetime()]) }),
  z.object({ id: z.string().max(100), kind: z.literal("delete"), key: progressKey }),
  z.object({ id: z.string().max(100), kind: z.literal("clear") }),
]);
type ProgressOp = z.infer<typeof opSchema>;

/** A concept is set with the date it was used; a prerequisite is set with true. */
function validOp(op: ProgressOp): boolean {
  if (op.kind !== "set") return true;
  return op.key.startsWith("concept:") ? typeof op.value === "string" : op.value === true;
}

async function applyOp(profileId: string, op: ProgressOp): Promise<void> {
  if (op.kind === "clear") return clearProgressInDb(profileId);
  const id = op.key.slice(op.key.indexOf(":") + 1);
  if (op.key.startsWith("concept:")) {
    return setConceptUsedInDb(profileId, id, op.kind === "set", op.kind === "set" ? (op.value as string) : undefined);
  }
  return setPrereqInDb(profileId, id, op.kind === "set");
}

const putSchema = z.object({
  used: z.record(z.string().min(1).max(200), z.string()),
  prereqs: z.record(z.string().min(1).max(200), z.boolean()),
});

/**
 * Progress is only ever read or written for the signed-in user. There is deliberately no
 * fallback to an id from the request (an old `?profile=` parameter allowed anyone to read,
 * replace or delete any profile's progress).
 */
async function resolveProfileId(req: NextRequest): Promise<string | null> {
  const user = await getSessionUser(req);
  return user?.id ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const profileId = await resolveProfileId(req);
    if (!profileId) {
      return NextResponse.json({
        used: {},
        prereqs: {},
        profileId: null,
        authenticated: false,
        synced: false,
      });
    }

    const snapshot = await getProgressFromDb(profileId);
    return NextResponse.json({
      ...snapshot,
      profileId,
      authenticated: true,
      synced: true,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load progress";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const profileId = await resolveProfileId(req);
    if (!profileId) {
      return NextResponse.json({ ok: false, synced: false, reason: "unauthenticated" }, { status: 200 });
    }

    const body = await req.json().catch(() => null);

    if (body && typeof body === "object" && "op" in body) {
      const op = opSchema.safeParse((body as { op: unknown }).op);
      if (!op.success || !validOp(op.data)) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
      await applyOp(profileId, op.data);
      return NextResponse.json({ ok: true, synced: true });
    }

    // Older clients (tabs opened before the op queue shipped) send one change per request.
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
    }

    const data = parsed.data;
    if (data.type === "concept") {
      await setConceptUsedInDb(profileId, data.id, data.value, data.usedAt);
    } else {
      await setPrereqInDb(profileId, data.id, data.value);
    }

    return NextResponse.json({ ok: true, synced: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update progress";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const profileId = await resolveProfileId(req);
    if (!profileId) {
      return NextResponse.json({ ok: false, synced: false, reason: "unauthenticated" }, { status: 200 });
    }

    const body = await req.json();
    const parsed = putSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
    }

    await replaceProgressInDb(profileId, parsed.data);
    return NextResponse.json({ ok: true, synced: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to replace progress";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const profileId = await resolveProfileId(req);
    if (!profileId) {
      return NextResponse.json({ ok: false, synced: false, reason: "unauthenticated" }, { status: 200 });
    }

    await clearProgressInDb(profileId);
    return NextResponse.json({ ok: true, synced: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to reset progress";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
