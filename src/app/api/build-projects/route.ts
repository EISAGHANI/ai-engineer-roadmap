import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AreaId } from "@/content/schema";
import { getSessionUser } from "@/lib/auth";
import { deleteUserBuildProject, getUserBuildProjects, upsertUserBuildProject } from "@/lib/db";
import { getRepoStatsMap } from "@/lib/github";
import { normalizeDemoUrl, normalizeGithubRepoUrl, PROJECT_STATUSES, repoFullName } from "@/lib/project-repo";

export const dynamic = "force-dynamic";

const putSchema = z.object({
  area: AreaId,
  repoUrl: z.string().max(300),
  status: z.enum(PROJECT_STATUSES),
  demoUrl: z.string().max(300).optional().default(""),
});

const unauthenticated = () => NextResponse.json({ error: "Sign in to save your projects." }, { status: 401 });

function failure(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : fallback;
  return NextResponse.json({ error: message }, { status: 500 });
}

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthenticated();
    const projects = await getUserBuildProjects(user.id);
    const stats = await getRepoStatsMap(projects.map((p) => repoFullName(p.repoUrl) ?? undefined));
    return NextResponse.json({
      projects: projects.map((p) => {
        const name = repoFullName(p.repoUrl);
        return { ...p, lastPushAt: (name && stats[name]?.pushedAt) || null };
      }),
    });
  } catch (error) {
    return failure(error, "Failed to load projects");
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthenticated();

    const parsed = putSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
    }
    const repoUrl = normalizeGithubRepoUrl(parsed.data.repoUrl);
    if (!repoUrl) {
      return NextResponse.json({ error: "INVALID_REPO_URL" }, { status: 400 });
    }

    const demoUrl = normalizeDemoUrl(parsed.data.demoUrl);
    if (demoUrl === null) {
      return NextResponse.json({ error: "INVALID_DEMO_URL" }, { status: 400 });
    }

    const project = await upsertUserBuildProject(user.id, parsed.data.area, repoUrl, parsed.data.status, demoUrl || null);
    return NextResponse.json({ project });
  } catch (error) {
    return failure(error, "Failed to save project");
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getSessionUser(req);
    if (!user) return unauthenticated();

    const area = AreaId.safeParse(req.nextUrl.searchParams.get("area"));
    if (!area.success) return NextResponse.json({ error: "Invalid area" }, { status: 400 });

    await deleteUserBuildProject(user.id, area.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return failure(error, "Failed to remove project");
  }
}
