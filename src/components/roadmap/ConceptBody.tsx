"use client";

import * as React from "react";
import Link from "next/link";
import {
  Baby,
  Globe,
  Code2,
  ExternalLink,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Hammer,
  GitCommitHorizontal,
  FolderGit2,
  Lightbulb,
  MessagesSquare,
} from "lucide-react";
import { Tabs, TabPanel } from "@/components/ui/Tabs";
import { Badge } from "@/components/ui/Badge";
import { Checkbox } from "@/components/ui/Checkbox";
import { InlineText } from "@/components/ui/InlineText";
import { useSettings } from "@/lib/settings";
import { useProgress, useHydrated } from "@/lib/progress";
import { DemoSlot, hasDemo } from "@/components/demos";
import { illustrations } from "@/components/illustrations";
import { areaVar, pad2 } from "@/lib/utils";
import { TopicQuiz } from "./TopicQuiz";
import type { ConceptView } from "./types";
import type { Quiz } from "@/content/schema";
import { useLocalePath, useT } from "@/i18n/client";

type Layer = "kid" | "real" | "eng" | "read";

interface ConceptBodyProps {
  view: ConceptView;
  quiz?: Quiz | null;
  /** Called when a project chip is clicked (opens the project modal in place). */
  onOpenProject?: (projectId: string) => void;
  showNav?: boolean;
  /** Anchor of the deep dive below the card; shows a "Deep Dive ↓" button next to the title. */
  deepDiveHref?: string;
  /** Anchor of the Build-a-Project section below the card on the concept page. */
  buildProjectAnchor?: string;
  /** Anchor of the interview questions below the card on the concept page. */
  interviewHref?: string;
}

/**
 * The full content of a concept: official line, three explanation layers,
 * demo, projects, related. Used inside the expanded card and on the concept page.
 */
export function ConceptBody({
  view,
  quiz,
  onOpenProject,
  showNav,
  deepDiveHref,
  buildProjectAnchor,
  interviewHref,
}: ConceptBodyProps) {
  const { concept: c, codeHtml, related, projects, prev, next } = view;
  const activeQuiz = quiz ?? view.quiz ?? null;
  const t = useT();
  const lp = useLocalePath();
  const simple = useSettings((s) => s.simpleMode);
  const used = useProgress((s) => s.used);
  const setUsed = useProgress((s) => s.setUsed);
  const hydrated = useHydrated();
  const isUsed = hydrated && Boolean(used[c.id]);
  const color = areaVar(c.area);
  const [layer, setLayer] = React.useState<Layer>("kid");
  const idPrefix = `concept-${c.id}`;

  React.useEffect(() => {
    if (simple && layer === "eng") setLayer("kid");
  }, [simple, layer]);

  const demoName = hasDemo(c.area, c.demo) ? c.demo : undefined;
  const Illustration = !demoName && c.illustration ? illustrations[c.illustration] : undefined;

  const tabs = [
    { id: "kid", label: t.concept.tabKid, icon: <Baby className="h-4 w-4" aria-hidden="true" /> },
    {
      id: "real",
      label: t.concept.tabReal,
      icon: <Globe className="h-4 w-4" aria-hidden="true" />,
    },
    ...(simple
      ? []
      : [
          {
            id: "eng",
            label: t.concept.tabEng,
            icon: <Code2 className="h-4 w-4" aria-hidden="true" />,
          },
        ]),
    ...(c.readMore.length > 0
      ? [
          {
            id: "read",
            label: t.concept.readMore,
            icon: <BookOpen className="h-4 w-4" aria-hidden="true" />,
          },
        ]
      : []),
  ];

  return (
    <article>
      <header className="flex items-start gap-3">
        <span className="font-mono text-2xl font-semibold" style={{ color }}>
          {pad2(c.number)}
        </span>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-2xl font-semibold">{c.name}</h2>
            <Badge color={color} mono>
              {c.tier === "base" ? t.concept.base : t.concept.production}
            </Badge>
            {deepDiveHref && (
              <a
                href={deepDiveHref}
                className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold transition-colors hover:bg-[var(--dd)] hover:text-[var(--accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ "--dd": color, borderColor: color, color } as React.CSSProperties}
              >
                {t.deepDive.jump}
              </a>
            )}
            {interviewHref && (view.interviewCount ?? 0) > 0 && (
              <a
                href={interviewHref}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors hover:bg-[var(--dd)] hover:text-[var(--accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ "--dd": color, borderColor: color, color } as React.CSSProperties}
              >
                <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
                {t.interview.jump}
              </a>
            )}
            {view.buildProject &&
              (buildProjectAnchor ? (
                <a
                  href={buildProjectAnchor}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors hover:bg-[var(--dd)] hover:text-[var(--accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ "--dd": color, borderColor: color, color } as React.CSSProperties}
                >
                  <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.buildProject.jump}
                </a>
              ) : (
                <Link
                  href={lp(`/${c.area}/${c.slug}#build-project`)}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition-colors hover:bg-[var(--dd)] hover:text-[var(--accent-ink)] focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{ "--dd": color, borderColor: color, color } as React.CSSProperties}
                >
                  <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.buildProject.eyebrow}
                </Link>
              ))}
          </div>
        </div>
        <label className="flex shrink-0 flex-col items-center gap-1 text-[11px] text-muted">
          <Checkbox
            checked={isUsed}
            onChange={(v) => setUsed(c.id, v)}
            label={t.concept.usedLabel(c.name)}
            color={color}
          />
          {t.concept.usedIt}
        </label>
      </header>

      <div
          className="mt-4 rounded-r-lg border-l-4 px-4 py-3 sm:px-5"
          style={{ borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 9%, var(--surface-2))` }}
        >
          <p className="font-mono text-[11px] font-semibold tracking-widest uppercase" style={{ color }}>
            {t.concept.definition}
          </p>
          <p className="mt-1 text-[17px] leading-relaxed font-medium text-text" lang={c.officialTranslation ? "en" : undefined}>
            {c.official}
          </p>
          {c.officialTranslation && (
            <p className="mt-2 border-t border-border/70 pt-2 text-[15px] leading-relaxed text-text/90">
              {t.concept.officialNote && <span className="font-medium">{t.concept.officialNote} </span>}
              {c.officialTranslation}
            </p>
          )}
        </div>

      {view.bridges && view.bridges.length > 0 && (
        <aside className="mt-3 rounded-lg border border-dashed border-border px-4 py-3 text-[15px] leading-relaxed">
          {view.bridges.map((b) => (
            <p key={b.known + b.text.slice(0, 20)} className="flex gap-2 [&+&]:mt-2">
              <Lightbulb className="mt-1 h-4 w-4 shrink-0 text-warn" aria-hidden="true" />
              <span>
                <span className="font-semibold">{t.bridges.youKnow} </span>
                {b.knownHref ? (
                  <Link href={b.knownHref} className="font-semibold underline-offset-4 hover:underline" style={{ color }}>
                    {b.known}
                  </Link>
                ) : (
                  <span className="font-semibold">{b.known}</span>
                )}
                <span className="font-semibold">.</span> <span className="text-text/90">{b.text}</span>
              </span>
            </p>
          ))}
        </aside>
      )}

      <div className="mt-5">
        <Tabs
          tabs={tabs}
          value={layer}
          onChange={(id) => setLayer(id as Layer)}
          idPrefix={idPrefix}
        />
        <TabPanel id="kid" idPrefix={idPrefix} active={layer === "kid"} className="mt-4">
          {c.kid ? (
            <ReadingBox>
              <p className={"prose-max text-[19px] leading-8 text-text"}>
                {c.kid}
              </p>
            </ReadingBox>
          ) : (
            <ComingSoon text={t.concept.comingSoon(t.concept.soonKid)} />
          )}
        </TabPanel>
        <TabPanel id="real" idPrefix={idPrefix} active={layer === "real"} className="mt-4">
          {c.realWorld ? (
            <ReadingBox>
              <div className="prose-max">
                <h3 className="text-lg font-semibold">{c.realWorld.title}</h3>
                <p className={"mt-2 text-[17px] leading-8 text-text"}>
                  {c.realWorld.text}
                </p>
              </div>
            </ReadingBox>
          ) : (
            <ComingSoon text={t.concept.comingSoon(t.concept.soonReal)} />
          )}
        </TabPanel>
        {!simple && (
          <TabPanel id="eng" idPrefix={idPrefix} active={layer === "eng"} className="mt-4">
            {c.engineering ? (
              <div className="space-y-4">
                <ReadingBox>
                  <p className={"prose-max text-[17px] leading-8 text-text"}>
                    {c.engineering.text}
                  </p>
                </ReadingBox>
                {codeHtml ? (
                  <div className="text-sm" dangerouslySetInnerHTML={{ __html: codeHtml }} />
                ) : c.engineering.code ? (
                  <pre className="shiki overflow-x-auto">
                    <code>{c.engineering.code.source}</code>
                  </pre>
                ) : null}
                {c.engineering.code && t.concept.codeNote && (
                  <p className="text-xs text-muted">{t.concept.codeNote}</p>
                )}
                {c.engineering.pitfalls && c.engineering.pitfalls.length > 0 && (
                  <div className="rounded-lg border border-border bg-surface-2 p-3 text-sm">
                    <div className="mb-1 flex items-center gap-1 font-medium">
                      <AlertTriangle className="h-4 w-4 text-warn" aria-hidden="true" />{" "}
                      {t.concept.pitfalls}
                    </div>
                    <ul className="list-disc space-y-1 pl-5 text-muted">
                      {c.engineering.pitfalls.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {c.engineering.docsUrl && (
                  <a
                    href={c.engineering.docsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
                    style={{ color }}
                  >
                    {t.concept.docs} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            ) : (
              <ComingSoon text={t.concept.comingSoon(t.concept.soonEng)} />
            )}
          </TabPanel>
        )}
        {c.readMore.length > 0 && (
          <TabPanel id="read" idPrefix={idPrefix} active={layer === "read"} className="mt-4">
            <ul className="grid gap-2 sm:grid-cols-2">
              {c.readMore.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    hrefLang="en"
                    className="group flex h-full items-start gap-3 rounded-lg border border-border bg-surface-2 p-3 text-sm transition-colors hover:border-[var(--link-color)]"
                    style={{ "--link-color": color } as React.CSSProperties}
                  >
                    <span className="flex-1">
                      <span
                        className="mb-1 block font-mono text-[11px] uppercase tracking-wide"
                        style={{ color }}
                      >
                        {t.concept.readMoreKinds[link.kind]} · {hostname(link.url)}
                      </span>
                      <span className="font-medium leading-snug group-hover:underline" lang="en">
                        {link.label}
                      </span>
                      <span className="sr-only"> ({t.concept.newTab})</span>
                    </span>
                    <ExternalLink
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </a>
                </li>
              ))}
            </ul>
            {t.concept.readMoreNote && (
              <p className="mt-2 text-xs text-muted">{t.concept.readMoreNote}</p>
            )}
          </TabPanel>
        )}
      </div>

      <section className="mt-6" aria-label={t.concept.tryIt}>
        <h3 className="mb-2 text-sm font-medium text-muted">{t.concept.tryIt}</h3>
        {demoName ? (
          <DemoSlot area={c.area} name={demoName} />
        ) : Illustration ? (
          <div className="overflow-hidden rounded-card border border-border bg-surface-2">
            <Illustration />
          </div>
        ) : (
          <div className="flex h-32 items-center justify-center rounded-card border border-dashed border-border text-sm text-muted">
            {t.concept.demoSoon}
          </div>
        )}
      </section>

      {activeQuiz && <TopicQuiz key={c.id} quiz={activeQuiz} color={color} slug={c.slug} />}

      {view.buildProject && !buildProjectAnchor && (
        <section
          className="mt-6 rounded-xl border p-4 sm:p-5"
          style={{
            borderColor: color,
            backgroundColor: `color-mix(in srgb, ${color} 8%, var(--surface-2))`,
          }}
          aria-label={`${t.buildProject.eyebrow} · ${t.buildProject.stageOf(view.buildProject.stageIndex)}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <p
              className="flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider uppercase"
              style={{ color }}
            >
              <Hammer className="h-3.5 w-3.5" aria-hidden="true" />
              {t.buildProject.eyebrow} · {t.buildProject.stageOf(view.buildProject.stageIndex)}
            </p>
            {view.buildProject.isStart && (
              <Badge color={color}>{t.buildProject.startBadge}</Badge>
            )}
            {view.buildProject.isFinale && (
              <Badge color={color}>{t.buildProject.finaleBadge}</Badge>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-text">{view.buildProject.projectName}</h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-xs text-muted">
              <FolderGit2 className="h-3 w-3" style={{ color }} aria-hidden="true" />
              {view.buildProject.repo}
            </span>
          </div>
          <p lang="en" className="mt-2 text-sm leading-relaxed text-text/90">
            <InlineText text={view.buildProject.goal} />
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span
              lang="en"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-muted"
            >
              <GitCommitHorizontal className="h-3.5 w-3.5 shrink-0" style={{ color }} aria-hidden="true" />
              <code>{view.buildProject.commit}</code>
            </span>
            <Link
              href={lp(`/${c.area}/${c.slug}#build-project`)}
              className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all hover:brightness-110"
              style={{ backgroundColor: color, color: "var(--accent-ink)" }}
            >
              {t.buildProject.openGuide}
            </Link>
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section className="mt-6" aria-label={t.concept.whereBuild}>
          <h3 className="mb-2 text-sm font-medium text-muted">{t.concept.whereBuild}</h3>
          <div className="flex flex-wrap gap-2">
            {projects.map((p) =>
              onOpenProject ? (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenProject(p.id)}
                  className="rounded-full border border-border bg-surface-2 px-3 py-1 text-sm hover:border-accent"
                >
                  {p.title}
                </button>
              ) : (
                <Link
                  key={p.id}
                  href={lp(`/projects/${p.id}`)}
                  className="rounded-full border border-border bg-surface-2 px-3 py-1 text-sm hover:border-accent"
                >
                  {p.title}
                </Link>
              ),
            )}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-6" aria-label={t.concept.related}>
          <h3 className="mb-2 text-sm font-medium text-muted">{t.concept.related}</h3>
          <div className="flex flex-wrap gap-2">
            {related.map((r) => (
              <Link
                key={r.id}
                href={lp(`/${r.area}/${r.slug}`)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:bg-surface-2"
                style={{ borderColor: areaVar(r.area) }}
              >
                <span className="font-mono text-xs" style={{ color: areaVar(r.area) }}>
                  {pad2(r.number)}
                </span>
                {r.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {showNav && (prev || next) && (
        <nav
          className="mt-8 flex justify-between gap-3 border-t border-border pt-4 text-sm"
          aria-label={t.concept.prevNext}
        >
          {prev ? (
            <Link
              href={prev.href}
              className="inline-flex items-center gap-1 text-muted hover:text-text"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" /> {prev.name}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={next.href}
              className="inline-flex items-center gap-1 text-muted hover:text-text"
            >
              {next.name} <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </article>
  );
}

/** A calm, high-contrast box for the explanation text. */
function ReadingBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2 px-5 py-4 shadow-sm sm:px-6 sm:py-5">{children}</div>
  );
}

function ComingSoon({ text }: { text: string }) {
  return (
    <p className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted">
      {text}
    </p>
  );
}

/** "www.geeksforgeeks.org" -> "geeksforgeeks.org", for the small source line on a reading link. */
function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
