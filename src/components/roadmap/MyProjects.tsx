"use client";

import * as React from "react";
import Link from "next/link";
import { ExternalLink, FolderGit2 } from "lucide-react";
import { DemoLink, StatusBadge } from "@/components/build-project/ProjectRepoCard";
import type { AreaId } from "@/content/schema";
import { useLocale, useLocalePath, useT } from "@/i18n/client";
import { stepKey, useBuildSteps } from "@/lib/build-steps-store";
import { useMyProjects, useSyncMyProjects } from "@/lib/my-projects-store";
import { useHydrated } from "@/lib/progress";
import { areaVar, pad2, relativeDays } from "@/lib/utils";

export interface MyProjectsArea {
  id: AreaId;
  name: string;
  project: { name: string; repo: string };
  /** Production concepts 11-20 of the area, in order. */
  stages: Array<{ id: string; number: number; slug: string }>;
}

/** The signed-in learner's Build a Project repositories, with status and where to continue. */
export function MyProjects({ areas }: { areas: MyProjectsArea[] }) {
  const t = useT().myProjects;
  const lp = useLocalePath();
  const locale = useLocale();
  const { user, authLoading } = useSyncMyProjects();
  const loaded = useMyProjects((s) => s.loaded);
  const projects = useMyProjects((s) => s.projects);
  const done = useBuildSteps((s) => s.done);
  const hydrated = useHydrated();

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "short", day: "numeric" });

  const linked = areas.filter((a) => projects[a.id]);

  return (
    <section
      id="my-projects"
      className="mt-6 scroll-mt-24 rounded-card border border-border bg-surface p-5"
      aria-labelledby="my-projects-heading"
    >
      <h2 id="my-projects-heading" className="flex items-center gap-2 text-lg font-semibold">
        <FolderGit2 className="h-5 w-5 text-accent" aria-hidden="true" />
        {t.heading}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.intro}</p>

      {authLoading ? null : !user ? (
        <p className="mt-4 text-sm text-muted">{t.signedOut}</p>
      ) : !loaded ? (
        <p className="mt-4 text-sm text-muted" role="status">
          {t.loading}
        </p>
      ) : linked.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{t.empty}</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {linked.map((a) => {
            const p = projects[a.id]!;
            const color = areaVar(a.id);
            const committed = hydrated ? a.stages.filter((s) => done[stepKey(s.id, "commit", 0)]).length : 0;
            const next = a.stages.find((s) => !(hydrated && done[stepKey(s.id, "commit", 0)]));
            const target = p.status === "completed" ? a.stages[a.stages.length - 1] : (next ?? a.stages[a.stages.length - 1]);
            return (
              <li
                key={a.id}
                className="flex flex-col rounded-xl border border-border bg-surface-2/50 p-4"
                style={{ borderLeftColor: color, borderLeftWidth: 4 }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold">{a.project.name}</h3>
                  <StatusBadge status={p.status} color={color} />
                </div>
                <p className="text-xs text-muted">{a.name}</p>
                <a
                  href={p.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex min-w-0 items-center gap-1.5 font-mono text-sm text-text underline-offset-4 hover:underline"
                >
                  <span className="truncate">{p.repoUrl.replace("https://github.com/", "")}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </a>
                {p.demoUrl && (
                  <div className="mt-1">
                    <DemoLink href={p.demoUrl} />
                  </div>
                )}
                <p className="mt-2 text-xs text-muted">
                  {t.partsCommitted(committed)} ·{" "}
                  {p.status === "completed" && p.completedAt ? t.completedOn(formatDate(p.completedAt)) : t.updated(formatDate(p.updatedAt))}
                </p>
                {p.lastPushAt && <p className="text-xs text-muted">{t.lastCommit(relativeDays(p.lastPushAt, locale))}</p>}
                {target && (
                  <Link
                    href={lp(`/${a.id}/${target.slug}#build-project`)}
                    className="mt-3 text-sm font-medium underline-offset-4 hover:underline"
                    style={{ color }}
                  >
                    {p.status === "completed" ? t.reviewLink : t.continueLink(pad2(target.number))}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
