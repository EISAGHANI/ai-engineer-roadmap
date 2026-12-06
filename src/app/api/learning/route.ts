import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { applyLearningOp, getLearning } from "@/lib/db";
import { CONCEPT, DAY, isQuizRecord, sanitizePlacement, type LearningValue } from "@/lib/learning-data";
import type { PendingOp } from "@/lib/pending-sync";

export const dynamic = "force-dynamic";

const opSchema = z.discriminatedUnion("kind", [
  z.object({ id: z.string().max(100), kind: z.literal("set"), key: z.string().max(100), value: z.unknown() }),
  z.object({ id: z.string().max(100), kind: z.literal("delete"), key: z.string().max(100) }),
  z.object({ id: z.string().max(100), kind: z.literal("clear") }),
]);

/** The key must name a known kind, and a set's value must match that kind. */
function validOp(op: z.infer<typeof opSchema>): PendingOp<LearningValue> | null {
  if (op.kind === "clear") return op;
  const { key } = op;
  const quiz = key.startsWith("quiz:") && CONCEPT.test(key.slice(5));
  const day = key.startsWith("day:") && DAY.test(key.slice(4));
  const placement = key === "placement";
  if (!quiz && !day && !placement) return null;
  if (op.kind === "delete") return op;
  if (quiz && isQuizRecord(op.value)) return { ...op, value: op.value };
  if (day && op.value === true) return { ...op, value: true };
  if (placement) {
    const p = sanitizePlacement(op.value);
    if (p) return { ...op, value: p };
  }
  return null;
}

const signedOut = () => NextResponse.json({ quiz: {}, activity: [], placement: null, ok: false, synced: false });

function failure(error: unknown) {
  return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return signedOut();
    return NextResponse.json({ ...(await getLearning(user.id)), synced: true });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return signedOut();
    const parsed = z.object({ op: opSchema }).safeParse(await req.json().catch(() => null));
    const op = parsed.success ? validOp(parsed.data.op) : null;
    if (!op) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    await applyLearningOp(user.id, op);
    return NextResponse.json({ ok: true, synced: true });
  } catch (error) {
    return failure(error);
  }
}
