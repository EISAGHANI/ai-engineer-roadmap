import type { Metadata } from "next";
import { ReviewSession, type ReviewConceptMeta } from "@/components/review/ReviewSession";
import { getContent } from "@/content/localized";
import { getMessages, isLocale, type Locale } from "@/i18n";
import { pageMetadata } from "@/i18n/metadata";
import { continueItems } from "@/lib/continue-items";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getMessages(locale);
  return pageMetadata(locale, "/review", { title: t.review.metaTitle, description: t.review.metaDescription });
}

export default async function ReviewPage({ params }: Params) {
  const locale = (await params).locale as Locale;
  const content = getContent(locale);
  const t = getMessages(locale).review;
  const items = continueItems(content);
  const concepts: Record<string, ReviewConceptMeta> = Object.fromEntries(
    items.map((i) => [i.id, { name: i.name, area: i.area, areaName: i.areaName, slug: i.slug, number: i.number }]),
  );
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <p className="font-mono text-xs tracking-wide text-accent uppercase">{t.eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">{t.title}</h1>
      <p className="prose-max mt-3 text-lg text-muted">{t.lead}</p>
      <ReviewSession concepts={concepts} continueItems={items} />
    </div>
  );
}
