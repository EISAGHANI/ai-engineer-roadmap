import type { Metadata } from "next";
import { InterviewCard } from "@/components/interview/InterviewCard";
import { interviewQuestions } from "@/content/extras/interview";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { areaVar, pad2 } from "@/lib/utils";
import { buildInterviewCards } from "@/lib/views";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale).interview;
  return pageMetadata(locale, "/interview", { title: t.metaTitle, description: t.metaDescription });
}

export default async function InterviewPage({ params }: Params) {
  const locale = (await params).locale as Locale;
  const content = getContent(locale);
  const t = getMessages(locale).interview;
  const areas = content.areasInLearningOrder
    .map((a) => ({ area: a, cards: buildInterviewCards(content, interviewQuestions.filter((q) => q.area === a.id)) }))
    .filter((x) => x.cards.length > 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-mono text-xs tracking-wide text-accent uppercase">{t.eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{t.title}</h1>
      <p className="prose-max mt-3 text-lg text-muted">{t.lead}</p>
      <p className="mt-2 text-sm text-muted">
        {t.count(interviewQuestions.length)} · {t.notSaved}
      </p>
      {locale !== "en" && t.englishOnly && <p className="mt-1 text-sm text-muted">{t.englishOnly}</p>}

      <nav className="mt-6 flex flex-wrap gap-2" aria-label={t.allAreas}>
        {areas.map(({ area }) => (
          <a
            key={area.id}
            href={`#${area.id}`}
            className="rounded-full border px-3 py-1 text-sm font-medium hover:bg-surface-2"
            style={{ borderColor: areaVar(area.id), color: areaVar(area.id) }}
          >
            {area.name}
          </a>
        ))}
      </nav>

      {areas.map(({ area, cards }) => (
        <section key={area.id} id={area.id} className="mt-12 scroll-mt-20" aria-labelledby={`h-${area.id}`}>
          <h2 id={`h-${area.id}`} className="flex items-baseline gap-3 text-2xl font-semibold">
            <span className="font-mono text-base" style={{ color: areaVar(area.id) }}>
              {pad2(area.number)}
            </span>
            {area.name}
          </h2>
          <ul className="mt-4 space-y-4">
            {cards.map((q, i) => (
              <InterviewCard key={q.id} q={q} color={areaVar(area.id)} number={i + 1} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
