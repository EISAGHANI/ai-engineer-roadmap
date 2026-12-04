import { NextRequest, NextResponse } from "next/server";
import type { Quiz } from "@/content/schema";
import { getQuiz } from "@/lib/quizzes";

const MAX_IDS = 16;
const ID = /^[a-z-]+-\d{2}$/;

/** Topic quizzes for up to 16 concepts (Review and the start check). Public and read-only. */
export async function GET(req: NextRequest) {
  const ids = Array.from(
    new Set((req.nextUrl.searchParams.get("concepts") ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
  );
  if (ids.length === 0 || ids.length > MAX_IDS || !ids.every((id) => ID.test(id))) {
    return NextResponse.json({ error: "Pass 1-16 concept ids" }, { status: 400 });
  }
  try {
    const quizzes = (await Promise.all(ids.map((id) => getQuiz(id)))).filter((q): q is Quiz => q !== null);
    return NextResponse.json({ quizzes }, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch {
    return NextResponse.json({ quizzes: [] });
  }
}
