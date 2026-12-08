import { MessagesSquare } from "lucide-react";
import type { Messages } from "@/i18n";
import { InterviewCard, type InterviewCardData } from "./InterviewCard";

/** Interview questions below a concept card on the concept page (server component). */
export function ConceptInterview({
  questions,
  color,
  t,
  showLanguageNote,
  allHref,
  allLabel,
}: {
  questions: InterviewCardData[];
  color: string;
  t: Messages["interview"];
  showLanguageNote: boolean;
  allHref: string;
  allLabel: string;
}) {
  if (questions.length === 0) return null;
  return (
    <section id="interview" className="mt-8 scroll-mt-20" aria-labelledby="interview-heading">
      <h2 id="interview-heading" className="flex items-center gap-2 text-xl font-semibold">
        <MessagesSquare className="h-5 w-5" style={{ color }} aria-hidden="true" />
        {t.heading}
      </h2>
      <p className="mt-1 text-sm text-muted">{t.sectionIntro}</p>
      {showLanguageNote && t.englishOnly && <p className="mt-1 text-xs text-muted">{t.englishOnly}</p>}
      <ul className="mt-4 space-y-4">
        {questions.map((q) => (
          <InterviewCard key={q.id} q={q} color={color} />
        ))}
      </ul>
      <p className="mt-3 text-sm">
        <a href={allHref} className="font-medium underline-offset-4 hover:underline" style={{ color }}>
          {allLabel}
        </a>
      </p>
    </section>
  );
}
