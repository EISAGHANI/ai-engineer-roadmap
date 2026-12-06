import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { updateProfile } from "@/lib/db";
import { validateHandle } from "@/lib/profile";

export const dynamic = "force-dynamic";

const schema = z.object({ handle: z.string().max(60), public: z.boolean(), showName: z.boolean() });

export async function PATCH(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return NextResponse.json({ error: "Sign in to edit your profile." }, { status: 401 });
    const parsed = schema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    const handle = validateHandle(parsed.data.handle);
    if (!handle.ok) return NextResponse.json({ error: "HANDLE_INVALID" }, { status: 400 });
    const result = await updateProfile(user.id, {
      handle: handle.handle,
      public: parsed.data.public,
      showName: parsed.data.showName,
    });
    if (result === "HANDLE_TAKEN") return NextResponse.json({ error: "HANDLE_TAKEN" }, { status: 409 });
    return NextResponse.json({
      user: { ...user, handle: handle.handle, profilePublic: parsed.data.public, profileShowName: parsed.data.showName },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save profile" }, { status: 500 });
  }
}
