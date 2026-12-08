import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ProjectDetails } from "@/components/projects/ProjectDetails";
import { projectIdeas } from "@/content/extras/project-ideas";
import { areaVar } from "@/lib/utils";
import { portfolioEvidence } from "@/content/projects";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { getRepoStatsMap } from "@/lib/github";
import { buildProjectView } from "@/lib/views";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale);
  return pageMetadata(locale, "/portfolio", { title: t.portfolio.metaTitle, description: t.portfolio.metaDescription });
}

export default async function PortfolioPage({ params }: Params) {
  const locale = (await params).locale as Locale;
  const content = getContent(locale);
  const messages = getMessages(locale);
  const t = messages.portfolio;
  const ti = messages.projectIdeas;
  const portfolio = content.projects.filter((p) => p.kind === "portfolio");
  const repos = await getRepoStatsMap(portfolio.map((p) => p.github));
  const views = portfolio.map((p) => buildProjectView(content, p, p.github ? (repos[p.github] ?? null) : null));

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="font-mono text-xs tracking-wide text-accent uppercase">{t.eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{t.title}</h1>
      <p className="prose-max mt-3 text-lg text-muted">{t.lead}</p>

      <section className="mt-8 rounded-card border border-border bg-surface p-5">
        <h2 className="font-mono text-sm tracking-wide text-accent uppercase">{t.shouldShow}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
          {portfolioEvidence.map((e) => (
            <li key={e.key}>{t.evidence[e.key]}</li>
          ))}
        </ul>
      </section>

      <div className="mt-8 space-y-8">
        {views.map((v) => (
          <section
            key={v.project.id}
            className="rounded-card border border-border bg-surface p-5 sm:p-8"
            aria-labelledby={`p-${v.project.id}`}
          >
            <h2 id={`p-${v.project.id}`} className="text-2xl font-semibold">
              {v.project.title}
            </h2>
            <div className="mt-3">
              <ProjectDetails view={v} fullPageHref={content.href(`/projects/${v.project.id}`)} />
            </div>
          </section>
        ))}
      </div>

      <section className="mt-14" aria-labelledby="project-ideas">
        <h2 id="project-ideas" className="text-2xl font-semibold">
          {ti.heading}
        </h2>
        <p className="prose-max mt-2 text-muted">{ti.intro}</p>
        <ul className="mt-5 grid gap-4 sm:grid-cols-2">
          {projectIdeas.map((idea) => (
            <li
              key={idea.id}
              id={`idea-${idea.id}`}
              className="flex flex-col rounded-xl border border-border bg-surface p-4"
              style={{ borderTopColor: areaVar(idea.area), borderTopWidth: 4 }}
            >
              <h3 className="text-lg font-semibold">{idea.title[locale]}</h3>
              <p className="text-xs text-muted">{content.getArea(idea.area)?.name}</p>
              <p className="mt-2 text-[15px] leading-relaxed">{idea.brief[locale]}</p>
              <p className="mt-2 text-sm">
                <span className="font-semibold">{ti.proves}</span> {idea.proves[locale]}
              </p>
              <p className="mt-3 text-sm font-semibold">{ti.startHere}</p>
              <ul className="mt-1 space-y-1 text-sm">
                {idea.startHere.map((l) => (
                  <li key={l.url}>
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
                      style={{ color: areaVar(idea.area) }}
                    >
                      {l.label}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-xs text-muted">
                <span>{ti.uses}</span>
                {idea.concepts
                  .map((id) => content.getConcept(id))
                  .filter((c): c is NonNullable<typeof c> => c !== undefined)
                  .map((c) => (
                    <Link key={c.id} href={content.conceptHref(c)} className="rounded-full border border-border px-2 py-0.5 hover:text-text">
                      {c.name}
                    </Link>
                  ))}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-10 text-sm text-muted">
        {t.smallerBefore}
        <Link href={content.href("/projects")} className="text-text underline-offset-4 hover:underline">
          {t.smallerLink}
        </Link>
        {t.smallerAfter}
      </p>
    </div>
  );
}
