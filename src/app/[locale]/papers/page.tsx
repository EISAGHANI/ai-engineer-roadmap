import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { paperParts, papers, type Paper } from "@/content/extras/papers";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { areaVar } from "@/lib/utils";

type Params = { params: Promise<{ locale: string }> };

const PARTS: Paper["part"][] = ["foundations", "training", "using", "serving"];

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale).papers;
  return pageMetadata(locale, "/papers", { title: t.metaTitle, description: t.metaDescription });
}

export default async function PapersPage({ params }: Params) {
  const locale = (await params).locale as Locale;
  const content = getContent(locale);
  const t = getMessages(locale).papers;
  let n = 0;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-mono text-xs tracking-wide text-accent uppercase">{t.eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{t.title}</h1>
      <p className="prose-max mt-3 text-lg text-muted">{t.lead}</p>

      {PARTS.map((part) => (
        <section key={part} className="mt-12" aria-labelledby={`part-${part}`}>
          <h2 id={`part-${part}`} className="text-2xl font-semibold">
            {paperParts[part].title[locale]}
          </h2>
          <p className="prose-max mt-2 text-muted">{paperParts[part].intro[locale]}</p>
          <ol className="mt-4 space-y-4">
            {papers
              .filter((p) => p.part === part)
              .map((p) => {
                n += 1;
                return (
                  <li key={p.id} id={p.id} className="rounded-xl border border-border bg-surface p-4 sm:p-5">
                    <p className="flex items-baseline gap-3">
                      <span className="font-mono text-sm text-accent">{String(n).padStart(2, "0")}</span>
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-lg font-semibold underline-offset-4 hover:underline"
                        lang="en"
                      >
                        {p.title}
                        <ExternalLink className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                      </a>
                    </p>
                    <p className="mt-0.5 pl-8 text-sm text-muted">
                      {p.authors}, {p.year}
                    </p>
                    <p className="mt-3 text-[15px] leading-relaxed">{p.idea[locale]}</p>
                    <p className="mt-2 text-sm">
                      <span className="font-semibold">{t.readFirst}</span> {p.readFirst[locale]}
                    </p>
                    <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                      <span>{t.explains}</span>
                      {p.concepts
                        .map((id) => content.getConcept(id))
                        .filter((c): c is NonNullable<typeof c> => c !== undefined)
                        .map((c) => (
                          <Link
                            key={c.id}
                            href={content.conceptHref(c)}
                            className="rounded-full border px-2 py-0.5 hover:text-text"
                            style={{ borderColor: areaVar(c.area) }}
                          >
                            {c.name}
                          </Link>
                        ))}
                    </p>
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
