import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { clearBuildSteps, getBuildSteps, setBuildStep } from "@/lib/db";

export const dynamic = "force-dynamic";

const stepKey = z.string().regex(/^[a-z0-9-]+:(setup|impl|test|commit):\d+$/).max(200);
const opSchema = z.discriminatedUnion("kind", [
  z.object({ id: z.string().max(100), kind: z.literal("set"), key: stepKey, value: z.literal(true) }),
  z.object({ id: z.string().max(100), kind: z.literal("delete"), key: stepKey }),
  z.object({ id: z.string().max(100), kind: z.literal("clear") }),
]);

const signedOut = () => NextResponse.json({ keys: [], ok: false, synced: false });

function failure(error: unknown) {
  return NextResponse.json({ error: error instanceof Error ? error.message : "Failed" }, { status: 500 });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return signedOut();
    return NextResponse.json({ keys: await getBuildSteps(user.id), synced: true });
  } catch (error) {
    return failure(error);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return signedOut();
    const parsed = z.object({ op: opSchema }).safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    const { op } = parsed.data;
    if (op.kind === "clear") await clearBuildSteps(user.id);
    else await setBuildStep(user.id, op.key, op.kind === "set");
    return NextResponse.json({ ok: true, synced: true });
  } catch (error) {
    return failure(error);
  }
}
