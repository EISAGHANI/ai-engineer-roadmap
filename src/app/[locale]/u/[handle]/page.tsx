import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink, PlayCircle } from "lucide-react";
import { buildProjects } from "@/content/build-project";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { getPublicProfile } from "@/lib/db";
import { getRepoStatsMap } from "@/lib/github";
import { repoFullName } from "@/lib/project-repo";
import { areaVar, relativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: string; handle: string }> };

async function load(handle: string) {
  if (!process.env.DATABASE_URL || !/^[a-zA-Z][a-zA-Z0-9-]{2,29}$/.test(handle)) return null;
  return getPublicProfile(handle);
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, handle } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: getMessages(locale).profile.metaTitle(handle.toLowerCase()),
    robots: { index: false, follow: false },
  };
}

export default async function PublicProfilePage({ params }: Params) {
  const { locale: rawLocale, handle } = await params;
  const locale = rawLocale as Locale;
  const profile = await load(handle);
  if (!profile) notFound();

  const content = getContent(locale);
  const t = getMessages(locale);
  const stats = await getRepoStatsMap(profile.projects.map((p) => repoFullName(p.repoUrl) ?? undefined));
  const since = new Date(profile.memberSince).toLocaleDateString(locale, { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="font-mono text-4xl font-semibold sm:text-5xl">@{profile.handle}</h1>
      {profile.name && <p className="mt-2 text-lg">{profile.name}</p>}
      <p className="mt-1 text-sm text-muted">{t.profile.memberSince(since)}</p>

      <section className="mt-10" aria-labelledby="pp-projects">
        <h2 id="pp-projects" className="font-mono text-sm tracking-wide text-accent uppercase">
          {t.profile.projectsHeading}
        </h2>
        {profile.projects.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t.profile.noProjects}</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {profile.projects.map((p) => {
              const name = repoFullName(p.repoUrl);
              const pushedAt = name ? stats[name]?.pushedAt : null;
              const color = areaVar(p.area);
              const done = p.status === "completed";
              return (
                <li
                  key={p.area}
                  className="rounded-xl border border-border bg-surface p-4"
                  style={{ borderLeftColor: color, borderLeftWidth: 4 }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{buildProjects[p.area].name}</h3>
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                      style={done ? { borderColor: "var(--good)", color: "var(--good)" } : { borderColor: color, color }}
                    >
                      {t.myProjects.status[p.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted">{content.getArea(p.area)?.name}</p>
                  <a
                    href={p.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="mt-2 inline-flex items-center gap-1.5 font-mono text-sm underline-offset-4 hover:underline"
                  >
                    {name}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  {p.demoUrl && (
                    <a
                      href={p.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      className="mt-1 flex items-center gap-1 text-sm font-medium underline-offset-4 hover:underline"
                    >
                      <PlayCircle className="h-4 w-4" aria-hidden="true" />
                      {t.myProjects.demoLink}
                    </a>
                  )}
                  {pushedAt && <p className="mt-1 text-xs text-muted">{t.myProjects.lastCommit(relativeDays(pushedAt, locale))}</p>}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10" aria-labelledby="pp-progress">
        <h2 id="pp-progress" className="font-mono text-sm tracking-wide text-accent uppercase">
          {t.profile.progressHeading}
        </h2>
        <ul className="mt-3 space-y-2">
          {content.areasInLearningOrder.map((a) => {
            const n = profile.usedPerArea[a.id] ?? 0;
            return (
              <li key={a.id} className="flex items-center gap-3 text-sm">
                <span className="w-40 shrink-0">{a.name}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                  <span className="block h-full rounded-full" style={{ width: `${(n / 20) * 100}%`, background: areaVar(a.id) }} />
                </span>
                <span className="w-14 shrink-0 text-right font-mono text-xs text-muted">{t.profile.usedOf(n)}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
