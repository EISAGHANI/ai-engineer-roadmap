"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Eye, EyeOff } from "lucide-react";
import { useT } from "@/i18n/client";
import { Button } from "@/components/ui/Button";

export interface InterviewCardData {
  id: string;
  question: string;
  answer: string;
  listenFor: string[];
  deeper?: { label: string; url: string };
  /** Concepts the question tests, resolved to names and links on the server. */
  concepts: Array<{ id: string; name: string; href: string }>;
}

/** One interview question: the learner writes an answer, then reveals the model answer to compare. */
export function InterviewCard({ q, color, number }: { q: InterviewCardData; color: string; number?: number }) {
  const t = useT().interview;
  const [draft, setDraft] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const uid = React.useId();

  return (
    <li className="rounded-xl border border-border bg-surface p-4 sm:p-5" id={`q-${q.id}`}>
      <p className="text-[17px] leading-relaxed font-semibold text-text">
        {number !== undefined && (
          <span className="mr-2 font-mono text-sm" style={{ color }}>
            Q{number}
          </span>
        )}
        <span lang="en">{q.question}</span>
      </p>

      <label htmlFor={`${uid}-draft`} className="mt-3 mb-1 block text-xs font-medium text-muted">
        {t.yourAnswer}
      </label>
      <textarea
        id={`${uid}-draft`}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={3}
        placeholder={t.placeholder}
        className="w-full resize-y rounded-lg border border-border bg-surface-2/60 px-3 py-2 text-[15px] leading-relaxed text-text placeholder:text-muted focus:border-accent focus:outline-none"
      />

      <div className="mt-2">
        <Button
          variant={open ? "ghost" : "secondary"}
          size="sm"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={`${uid}-answer`}
        >
          {open ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
          {open ? t.hide : t.reveal}
        </Button>
      </div>

      <div id={`${uid}-answer`} hidden={!open} className="mt-3 space-y-3" lang="en">
        <div
          className="rounded-r-lg border-l-4 px-4 py-3"
          style={{ borderColor: color, backgroundColor: `color-mix(in srgb, ${color} 8%, var(--surface-2))` }}
        >
          <p className="font-mono text-[11px] font-semibold tracking-widest uppercase" style={{ color }}>
            {t.modelAnswer}
          </p>
          <p className="mt-1 text-[15px] leading-relaxed text-text">{q.answer}</p>
        </div>
        <div>
          <p className="text-sm font-semibold">{t.listenFor}</p>
          <ul className="mt-1 space-y-1 text-sm">
            {q.listenFor.map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-good" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        {q.deeper && (
          <p className="text-sm">
            <span className="text-muted">{t.deeper} </span>
            <a
              href={q.deeper.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline"
              style={{ color }}
            >
              {q.deeper.label}
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </p>
        )}
      </div>

      {q.concepts.length > 0 && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span>{t.tests}</span>
          {q.concepts.map((c) => (
            <Link key={c.id} href={c.href} className="rounded-full border border-border px-2 py-0.5 hover:text-text">
              {c.name}
            </Link>
          ))}
        </p>
      )}
    </li>
  );
}
