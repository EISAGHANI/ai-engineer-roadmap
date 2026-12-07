import type { Metadata } from "next";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import { bridges } from "@/content/extras/bridges";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { areaVar, pad2 } from "@/lib/utils";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale).bridges;
  return pageMetadata(locale, "/from-software-engineering", { title: t.metaTitle, description: t.metaDescription });
}

export default async function FromSoftwareEngineeringPage({ params }: Params) {
  const locale = (await params).locale as Locale;
  const content = getContent(locale);
  const t = getMessages(locale).bridges;

  const groups = content.areasInLearningOrder
    .map((area) => ({
      area,
      items: bridges
        .filter((b) => content.getConcept(b.concept)?.area === area.id)
        .map((b) => {
          const concept = content.getConcept(b.concept)!;
          const known =
            "concept" in b.known
              ? (() => {
                  const k = content.getConcept(b.known.concept);
                  return { label: k?.name ?? b.known.concept, href: k ? content.conceptHref(k) : undefined };
                })()
              : { label: b.known.label[locale], href: undefined };
          return { concept, known, text: b.text[locale] };
        })
        .sort((a, b) => a.concept.number - b.concept.number),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-mono text-xs tracking-wide text-accent uppercase">{t.eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{t.title}</h1>
      <p className="prose-max mt-3 text-lg text-muted">{t.lead}</p>
      <p className="mt-2 text-sm text-muted">{t.count(bridges.length)}</p>

      {groups.map(({ area, items }) => (
        <section key={area.id} className="mt-10" aria-labelledby={`b-${area.id}`}>
          <h2 id={`b-${area.id}`} className="flex items-baseline gap-3 text-2xl font-semibold">
            <span className="font-mono text-base" style={{ color: areaVar(area.id) }}>
              {pad2(area.number)}
            </span>
            {area.name}
          </h2>
          <ul className="mt-4 space-y-3">
            {items.map(({ concept, known, text }) => (
              <li
                key={concept.id + known.label}
                className="rounded-xl border border-border bg-surface p-4"
                style={{ borderLeftColor: areaVar(area.id), borderLeftWidth: 4 }}
              >
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Lightbulb className="h-4 w-4 text-warn" aria-hidden="true" />
                  {known.href ? (
                    <Link href={known.href} className="font-semibold underline-offset-4 hover:underline">
                      {known.label}
                    </Link>
                  ) : (
                    <span className="font-semibold">{known.label}</span>
                  )}
                  <span className="text-muted" aria-hidden="true">
                    →
                  </span>
                  <Link
                    href={content.conceptHref(concept)}
                    className="font-semibold underline-offset-4 hover:underline"
                    style={{ color: areaVar(area.id) }}
                  >
                    {concept.name}
                  </Link>
                </p>
                <p className="mt-2 text-[15px] leading-relaxed">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
