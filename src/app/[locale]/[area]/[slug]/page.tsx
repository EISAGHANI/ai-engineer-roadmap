import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ConceptBody } from "@/components/roadmap/ConceptBody";
import { concepts } from "@/content";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { buildConceptView, buildInterviewCards, highlight } from "@/lib/views";
import { interviewFor } from "@/content/extras/interview";
import { ConceptInterview } from "@/components/interview/ConceptInterview";
import { deepDives } from "@/content/deep-dives";
import { getBuildProject } from "@/content/build-project";
import { ConceptBuildProject } from "@/components/build-project/ConceptBuildProject";
import { ConceptDeepDive } from "@/components/deep-dive/ConceptDeepDive";
import { areaVar, buildCommitCommand, pad2 } from "@/lib/utils";
import { getQuiz } from "@/lib/quizzes";

export const dynamicParams = false;

type Params = { params: Promise<{ locale: string; area: string; slug: string }> };

export function generateStaticParams() {
  return concepts.map((c) => ({ area: c.area, slug: c.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, area, slug } = await params;
  if (!isLocale(locale)) return {};
  const content = getContent(locale);
  const c = content.getConceptBySlug(area, slug);
  if (!c) return {};
  const a = content.getArea(c.area);
  const description = c.kid ?? c.officialTranslation ?? c.official;
  return pageMetadata(locale, `/${c.area}/${c.slug}`, {
    title: `${c.name} · ${a?.name ?? c.area} ${pad2(c.number)}`,
    description,
  });
}

export default async function ConceptPage({ params }: Params) {
  const { locale, area, slug } = await params;
  const content = getContent(locale as Locale);
  const t = getMessages(locale as Locale);
  const c = content.getConceptBySlug(area, slug);
  if (!c) notFound();
  const a = content.getArea(c.area);
  const view = await buildConceptView(content, c, true);
  const quiz = await getQuiz(c.id);
  const deepDive = deepDives[c.id];
  const deepDiveCode: Record<string, string | undefined> = {};
  if (deepDive) {
    await Promise.all(
      deepDive.sections.flatMap((s) =>
        s.blocks.map(async (b, i) => {
          if (b.type === "code") deepDiveCode[`${s.id}:${i}`] = await highlight({ lang: b.lang, source: b.source });
        }),
      ),
    );
  }

  const interview = buildInterviewCards(content, interviewFor(c.id));

  const buildProject = c.tier === "production" ? getBuildProject(c.area) : undefined;
  const buildStage = buildProject?.stages[c.number];
  const buildCode: Record<string, string | undefined> = {};
  const buildSiblings =
    buildProject && buildStage
      ? content
          .getConceptsForArea(c.area)
          .filter((x) => x.tier === "production")
          .map((x) => ({
            id: x.id,
            number: x.number,
            name: x.name,
            slug: x.slug,
            href: `${content.conceptHref(x)}#build-project`,
          }))
      : [];

  if (buildProject && buildStage) {
    const tasks: Array<Promise<void>> = [];
    const highlightSteps = (group: "setup" | "impl" | "test", steps: typeof buildStage.steps) => {
      steps.forEach((step, si) => {
        step.code?.forEach((block, ci) => {
          tasks.push(
            highlight({ lang: block.lang, source: block.source }).then((html) => {
              buildCode[`${group}:${si}:${ci}`] = html;
            }),
          );
        });
      });
    };
    if (c.number === 11) highlightSteps("setup", buildProject.setup);
    highlightSteps("impl", buildStage.steps);
    highlightSteps("test", buildStage.test);
    tasks.push(
      highlight({ lang: "bash", source: buildCommitCommand(buildStage.commit) }).then((html) => {
        buildCode.commit = html;
      }),
    );
    await Promise.all(tasks);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href={content.href(`/${c.area}#${c.id}`)}
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-text"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span style={{ color: areaVar(c.area) }}>{t.concept.areaLink(pad2(a?.number ?? 0), a?.name ?? c.area)}</span>
      </Link>
      <div
        className="mt-4 rounded-card border border-border bg-surface p-5 sm:p-8"
        style={{ borderTopColor: areaVar(c.area), borderTopWidth: 4 }}
      >
        <ConceptBody
          view={view}
          quiz={quiz}
          showNav
          deepDiveHref={deepDive ? "#deep-dive" : undefined}
          buildProjectAnchor={buildProject && buildStage ? "#build-project" : undefined}
          interviewHref={interview.length > 0 ? "#interview" : undefined}
        />
      </div>
      {buildProject && buildStage && (
        <ConceptBuildProject
          concept={{ id: c.id, area: c.area, number: c.number, name: c.name, slug: c.slug }}
          project={{
            area: buildProject.area,
            name: buildProject.name,
            repo: buildProject.repo,
            pitch: buildProject.pitch,
            stack: buildProject.stack,
            prerequisites: buildProject.prerequisites,
            setup: c.number === 11 ? buildProject.setup : undefined,
            finale: c.number === 20 ? buildProject.finale : undefined,
          }}
          stage={buildStage}
          siblings={buildSiblings}
          codeHtml={buildCode}
          color={areaVar(c.area)}
          showLanguageNote={locale !== "en"}
        />
      )}
      {deepDive && (
        <ConceptDeepDive
          deepDive={deepDive}
          codeHtml={deepDiveCode}
          color={areaVar(c.area)}
          t={t.deepDive}
          showLanguageNote={locale !== "en"}
        />
      )}
      <ConceptInterview
        questions={interview}
        color={areaVar(c.area)}
        t={t.interview}
        showLanguageNote={locale !== "en"}
        allHref={content.href(`/interview#${c.area}`)}
        allLabel={t.interview.allLink}
      />
    </div>
  );
}
