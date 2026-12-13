import * as React from "react";
import { AlertTriangle, BookOpenText, Check, Clock, Lightbulb, X } from "lucide-react";
import type { DeepDive, DeepDiveBlock } from "@/content/deep-dives";
import type { Messages } from "@/i18n";
import { deepDiveFigures } from "./figures";
import { DeepDiveDisclosure } from "./DeepDiveDisclosure";
import { Diagram } from "./diagrams";

interface ConceptDeepDiveProps {
  deepDive: DeepDive;
  /** Highlighted HTML for each code block, keyed by "<sectionId>:<blockIndex>". */
  codeHtml: Record<string, string | undefined>;
  color: string;
  t: Messages["deepDive"];
  /** True when the page language differs from the deep dive's (English). */
  showLanguageNote: boolean;
}

/** Renders `code` and **bold** inside a text string. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith("`") ? (
          <code key={i} className="rounded bg-bg/70 px-1.5 py-0.5 font-mono text-[0.88em] text-text">
            {part.slice(1, -1)}
          </code>
        ) : part.startsWith("**") ? (
          <strong key={i} className="font-semibold text-text">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  );
}

function Block({ block, html, color, t, uid }: { block: DeepDiveBlock; html?: string; color: string; t: Messages["deepDive"]; uid: string }) {
  switch (block.type) {
    case "diagram":
      return (
        <figure className="overflow-hidden rounded-xl border border-border bg-surface-2">
          <div className="p-3 sm:p-5">
            <Diagram spec={block.diagram} color={color} uid={uid} />
          </div>
          <figcaption className="border-t border-border px-4 py-2.5 text-sm leading-relaxed text-muted">
            {block.caption}
          </figcaption>
        </figure>
      );
    case "p":
      return (
        <p className="text-[17px] leading-8 text-text/95">
          <Inline text={block.text} />
        </p>
      );
    case "figure": {
      const Figure = deepDiveFigures[block.figure];
      if (!Figure) return null;
      return (
        <figure className="overflow-hidden rounded-xl border border-border bg-surface-2">
          <div className="p-3 sm:p-5">
            <Figure />
          </div>
          <figcaption className="border-t border-border px-4 py-2.5 text-sm leading-relaxed text-muted">
            {block.caption}
          </figcaption>
        </figure>
      );
    }
    case "code":
      return (
        <figure className="overflow-hidden rounded-xl border border-border">
          {block.caption && (
            <figcaption className="border-b border-border bg-surface-2 px-4 py-2 font-mono text-xs text-muted">
              <Inline text={block.caption} />
            </figcaption>
          )}
          {html ? (
            <div className="deep-dive-code text-sm [&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:rounded-none [&_pre]:p-4" dangerouslySetInnerHTML={{ __html: html }} />
          ) : (
            <pre className="shiki m-0 overflow-x-auto p-4 text-sm">
              <code>{block.source}</code>
            </pre>
          )}
        </figure>
      );
    case "table":
      return (
        <figure>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full border-collapse text-left text-[15px]">
              <thead className="bg-surface-2">
                <tr>
                  {block.headers.map((h) => (
                    <th key={h} scope="col" className="border-b border-border px-3 py-2.5 font-semibold whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-border/60 last:border-0 odd:bg-surface/40">
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2.5 align-top leading-relaxed text-text/95">
                        <Inline text={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {block.caption && <figcaption className="mt-2 text-sm text-muted">{block.caption}</figcaption>}
        </figure>
      );
    case "list": {
      const style = block.style ?? "bullet";
      if (style === "do" || style === "dont") {
        const good = style === "do";
        return (
          <div className={`rounded-xl border p-4 ${good ? "border-good/40 bg-good/5" : "border-bad/40 bg-bad/5"}`}>
            <p className={`mb-2 flex items-center gap-1.5 text-sm font-semibold ${good ? "text-good" : "text-bad"}`}>
              {good ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
              {good ? t.do : t.dont}
            </p>
            <ul className="space-y-1.5">
              {block.items.map((item) => (
                <li key={item} className="text-[15px] leading-relaxed text-text/95">
                  <Inline text={item} />
                </li>
              ))}
            </ul>
          </div>
        );
      }
      const ListTag = style === "steps" ? "ol" : "ul";
      return (
        <ListTag className={`space-y-2 pl-6 text-[17px] leading-8 text-text/95 ${style === "steps" ? "list-decimal" : "list-disc"}`}>
          {block.items.map((item) => (
            <li key={item} className="pl-1 marker:text-muted">
              <Inline text={item} />
            </li>
          ))}
        </ListTag>
      );
    }
    case "callout": {
      const warn = block.tone === "warn";
      const Icon = warn ? AlertTriangle : Lightbulb;
      return (
        <aside
          className="rounded-r-xl border-l-4 px-4 py-3"
          style={{
            borderColor: warn ? "var(--warn)" : color,
            backgroundColor: `color-mix(in srgb, ${warn ? "var(--warn)" : color} 9%, var(--surface-2))`,
          }}
        >
          {block.title && (
            <p className="mb-1 flex items-center gap-1.5 font-semibold">
              <Icon className="h-4 w-4" style={{ color: warn ? "var(--warn)" : color }} aria-hidden="true" />
              {block.title}
            </p>
          )}
          <p className="text-[15px] leading-relaxed text-text/95">
            <Inline text={block.text} />
          </p>
        </aside>
      );
    }
  }
}

/** The long-form explanation shown on a concept's own page. */
export function ConceptDeepDive({ deepDive, codeHtml, color, t, showLanguageNote }: ConceptDeepDiveProps) {
  return (
    <section className="mt-8 rounded-card border border-border bg-surface p-5 sm:p-8" aria-labelledby="deep-dive">
      <DeepDiveDisclosure
        color={color}
        showLabel={t.show}
        hideLabel={t.hide}
        summary={
      <header>
        <p className="flex items-center gap-2 font-mono text-xs font-semibold tracking-widest uppercase" style={{ color }}>
          <BookOpenText className="h-4 w-4" aria-hidden="true" /> {t.title}
        </p>
        <h2 id="deep-dive" className="scroll-mt-24 mt-2 text-2xl font-semibold sm:text-3xl">
          {t.heading}
        </h2>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <Clock className="h-4 w-4" aria-hidden="true" /> {t.minutes(deepDive.minutes)}
        </p>
        {showLanguageNote && t.englishOnly && (
          <p className="mt-2 text-sm text-muted">{t.englishOnly}</p>
        )}
      </header>
        }
      >
      <div lang="en">
        <p className="mt-5 rounded-xl border border-border bg-surface-2 px-5 py-4 text-[17px] leading-8 text-text">
          <Inline text={deepDive.intro} />
        </p>

        <nav className="mt-6 rounded-xl border border-border px-5 py-4" aria-label={t.onThisPage}>
          <p className="mb-2 text-sm font-semibold">{t.onThisPage}</p>
          <ol className="grid gap-x-6 gap-y-1.5 text-[15px] sm:grid-cols-2">
            {deepDive.sections.map((s, i) => (
              <li key={s.id} className="flex gap-2">
                <span className="font-mono text-xs leading-6 text-muted">{String(i + 1).padStart(2, "0")}</span>
                <a href={`#${s.id}`} className="leading-6 underline-offset-4 hover:underline">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        {deepDive.sections.map((s, i) => (
          <section key={s.id} id={s.id} className="mt-10 scroll-mt-24" aria-labelledby={`${s.id}-h`}>
            <h3 id={`${s.id}-h`} className="flex items-baseline gap-3 text-xl font-semibold sm:text-2xl">
              <span className="font-mono text-base" style={{ color }}>
                {String(i + 1).padStart(2, "0")}
              </span>
              {s.heading}
            </h3>
            <div className="mt-4 space-y-5">
              {s.blocks.map((b, bi) => (
                <Block key={bi} block={b} html={codeHtml[`${s.id}:${bi}`]} color={color} t={t} uid={`dd-${s.id}-${bi}`} />
              ))}
            </div>
          </section>
        ))}

        <section className="mt-10 rounded-xl border p-5" style={{ borderColor: color }} aria-labelledby="takeaways">
          <h3 id="takeaways" className="text-lg font-semibold">
            {t.takeaways}
          </h3>
          <ul className="mt-3 space-y-2">
            {deepDive.takeaways.map((item) => (
              <li key={item} className="flex gap-2.5 text-[16px] leading-relaxed text-text/95">
                <Check className="mt-1 h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
                <span>
                  <Inline text={item} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      </DeepDiveDisclosure>
    </section>
  );
}
