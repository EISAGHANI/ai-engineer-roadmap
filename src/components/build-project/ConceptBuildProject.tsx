"use client";

import * as React from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  FileCode,
  FlaskConical,
  FolderGit2,
  GitCommitHorizontal,
  Hammer,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { AreaBuildProject, BuildCode, BuildStage, BuildStep } from "@/content/build-project";
import type { AreaId } from "@/content/schema";
import type { Messages } from "@/i18n";
import { useT } from "@/i18n/client";
import { stepKey, useBuildSteps, type BuildStepGroup } from "@/lib/build-steps-store";
import { useHydrated } from "@/lib/progress";
import { buildCommitCommand, cn, pad2 } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { InlineText } from "@/components/ui/InlineText";
import { ProgressBar } from "@/components/ui/ProgressRing";
import { ProjectRepoCard } from "./ProjectRepoCard";

export interface BuildProjectSibling {
  id: string;
  number: number;
  name: string;
  slug: string;
  href: string;
}

export type BuildProjectProp = Pick<
  AreaBuildProject,
  "area" | "name" | "repo" | "pitch" | "stack" | "prerequisites"
> & {
  setup?: BuildStep[];
  finale?: AreaBuildProject["finale"];
};

export interface ConceptBuildProjectProps {
  concept: {
    id: string;
    area: AreaId;
    number: number;
    name: string;
    slug: string;
  };
  project: BuildProjectProp;
  stage: BuildStage;
  siblings: BuildProjectSibling[];
  codeHtml: Record<string, string | undefined>;
  color: string;
  showLanguageNote: boolean;
}

type BuildProjectMessages = Messages["buildProject"];

function CopyButton({
  source,
  copyLabel,
  copiedLabel,
}: {
  source: string;
  copyLabel: string;
  copiedLabel: string;
}) {
  const [copied, setCopied] = React.useState(false);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  async function onCopy() {
    if (!navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(source);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted browser contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 font-mono text-[11px] text-muted transition-colors hover:border-accent/60 hover:text-text"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-good" aria-hidden="true" />
          {copiedLabel}
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" aria-hidden="true" />
          {copyLabel}
        </>
      )}
    </button>
  );
}

function CodeBox({
  block,
  html,
  t,
}: {
  block: BuildCode;
  html?: string;
  t: BuildProjectMessages;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-bg/40">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-2 px-3.5 py-2">
        <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs text-muted">
          {block.file ? (
            <>
              <FileCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{block.file}</span>
            </>
          ) : (
            <>
              <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {t.terminalLabel} ({block.lang})
              </span>
            </>
          )}
        </span>
        <CopyButton source={block.source} copyLabel={t.copy} copiedLabel={t.copied} />
      </div>
      {html ? (
        <div
          className="text-sm [&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:rounded-none [&_pre]:border-0 [&_pre]:p-4"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre className="shiki m-0 overflow-x-auto rounded-none border-0 p-4 text-sm">
          <code>{block.source}</code>
        </pre>
      )}
    </div>
  );
}

function StepCard({
  step,
  index,
  stepIdKey,
  codePrefix,
  checked,
  onToggle,
  codeHtml,
  color,
  t,
}: {
  step: BuildStep;
  index: number;
  stepIdKey: string;
  codePrefix: string;
  checked: boolean;
  onToggle: (key: string) => void;
  codeHtml: Record<string, string | undefined>;
  color: string;
  t: BuildProjectMessages;
}) {
  return (
    <li
      className={cn(
        "rounded-xl border bg-surface-2/40 p-4 transition-colors sm:p-5",
        checked ? "border-border/70 opacity-85" : "border-border",
      )}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex items-center gap-2.5 pt-0.5">
          <Checkbox
            checked={checked}
            onChange={() => onToggle(stepIdKey)}
            label={t.stepDoneLabel(step.title)}
            color={color}
            size="sm"
          />
          <span
            className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold"
            style={{
              backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`,
              color,
            }}
          >
            {index + 1}
          </span>
        </div>
        <h4
          lang="en"
          className={cn(
            "min-w-0 flex-1 pt-0.5 text-base font-semibold leading-snug text-text",
            checked && "line-through decoration-muted/60",
          )}
        >
          <InlineText text={step.title} />
        </h4>
        {step.optional && (
          <Badge color="var(--warn)" className="shrink-0 whitespace-nowrap">
            {t.optionalBadge}
          </Badge>
        )}
      </div>

      <p lang="en" className="mt-3 text-[15px] leading-relaxed text-text/95">
        <InlineText text={step.instruction} />
      </p>

      <div className="mt-3 rounded-lg border border-border/80 bg-surface/70 px-3.5 py-2.5">
        <p
          className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide"
          style={{ color }}
        >
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          {t.whyLabel}
        </p>
        <p lang="en" className="text-sm leading-relaxed text-muted">
          <InlineText text={step.why} />
        </p>
      </div>

      {step.code && step.code.length > 0 && (
        <div className="mt-3 space-y-3" lang="en">
          {step.code.map((block, ci) => (
            <CodeBox
              key={ci}
              block={block}
              html={codeHtml[`${codePrefix}:${ci}`]}
              t={t}
            />
          ))}
        </div>
      )}

      {step.expected && (
        <div className="mt-3 rounded-lg border border-good/30 bg-good/5 px-3.5 py-2.5 text-sm">
          <span className="font-semibold text-good">{t.expectedLabel} </span>
          <span lang="en" className="text-text/90">
            <InlineText text={step.expected} />
          </span>
        </div>
      )}
    </li>
  );
}

/** Hands-on Build-a-Project guide rendered for production concepts 11-20. */
export function ConceptBuildProject({
  concept,
  project,
  stage,
  siblings,
  codeHtml,
  color,
  showLanguageNote,
}: ConceptBuildProjectProps) {
  const t = useT().buildProject;
  const done = useBuildSteps((s) => s.done);
  const toggleStep = useBuildSteps((s) => s.toggleStep);
  const resetConcept = useBuildSteps((s) => s.resetConcept);
  const hydrated = useHydrated();

  React.useEffect(() => {
    if (!useBuildSteps.persist.hasHydrated()) {
      void useBuildSteps.persist.rehydrate();
    }
  }, []);

  const isStart = concept.number === 11;
  const isFinale = concept.number === 20;
  const stageIndex = concept.number - 10;

  const allStepKeys = React.useMemo(() => {
    const keys: string[] = [];
    if (isStart && project.setup) {
      project.setup.forEach((_, i) => keys.push(stepKey(concept.id, "setup", i)));
    }
    stage.steps.forEach((_, i) => keys.push(stepKey(concept.id, "impl", i)));
    stage.test.forEach((_, i) => keys.push(stepKey(concept.id, "test", i)));
    keys.push(stepKey(concept.id, "commit", 0));
    return keys;
  }, [concept.id, isStart, project.setup, stage.steps, stage.test]);

  const doneCount = hydrated ? allStepKeys.filter((k) => Boolean(done[k])).length : 0;
  const totalSteps = allStepKeys.length;
  const commitKey = stepKey(concept.id, "commit", 0);
  const commitChecked = hydrated && Boolean(done[commitKey]);
  const commitSource = React.useMemo(() => buildCommitCommand(stage.commit), [stage.commit]);

  const startSibling = siblings.find((s) => s.number === 11) ?? siblings[0];
  const prevSibling =
    siblings.find((s) => s.number === concept.number - 1) ?? siblings[concept.number - 12];
  const nextSibling =
    siblings.find((s) => s.number === concept.number + 1) ?? siblings[concept.number - 10];

  const renderStepList = (group: BuildStepGroup, steps: BuildStep[]) => (
    <ol className="mt-4 space-y-4">
      {steps.map((step, idx) => {
        const key = stepKey(concept.id, group, idx);
        return (
          <StepCard
            key={key}
            step={step}
            index={idx}
            stepIdKey={key}
            codePrefix={`${group}:${idx}`}
            checked={hydrated && Boolean(done[key])}
            onToggle={toggleStep}
            codeHtml={codeHtml}
            color={color}
            t={t}
          />
        );
      })}
    </ol>
  );

  return (
    <section
      id="build-project"
      className="mt-8 scroll-mt-24 rounded-card border border-border bg-surface p-5 sm:p-8"
      aria-labelledby="build-project-heading"
    >
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <p
            className="flex items-center gap-2 font-mono text-xs font-semibold tracking-widest uppercase"
            style={{ color }}
          >
            <Hammer className="h-4 w-4" aria-hidden="true" />
            {t.eyebrow} · {t.stageOf(stageIndex)}
          </p>
          {isStart && <Badge color={color}>{t.startBadge}</Badge>}
          {isFinale && <Badge color={color}>{t.finaleBadge}</Badge>}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h2 id="build-project-heading" className="text-2xl font-semibold sm:text-3xl">
            {project.name}
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 font-mono text-xs text-muted">
            <FolderGit2 className="h-3.5 w-3.5" style={{ color }} aria-hidden="true" />
            {t.repoLabel} <strong className="text-text">{project.repo}</strong>
          </span>
        </div>

        {showLanguageNote && t.englishOnly && (
          <p className="mt-2 text-sm text-muted">{t.englishOnly}</p>
        )}

        <p
          lang="en"
          className="mt-4 rounded-xl border border-border bg-surface-2 px-5 py-4 text-[16px] leading-relaxed text-text/95"
        >
          <InlineText text={project.pitch} />
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-1.5" lang="en">
          <span className="mr-1 font-mono text-xs font-semibold uppercase tracking-wide text-muted">
            {t.stackLabel}:
          </span>
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="rounded-md border border-border bg-surface-2 px-2 py-0.5 font-mono text-xs text-text/90"
            >
              {tech}
            </span>
          ))}
        </div>

        <details
          open={isStart}
          className="mt-3 rounded-xl border border-border bg-surface-2/60 px-4 py-3"
        >
          <summary className="cursor-pointer select-none text-sm font-medium text-text">
            {t.prereqLabel} ({project.prerequisites.length})
          </summary>
          <ul lang="en" className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted">
            {project.prerequisites.map((req) => (
              <li key={req}>
                <InlineText text={req} />
              </li>
            ))}
          </ul>
        </details>

        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface-2/50 px-4 py-3">
          <div className="min-w-0 flex-1">
            <ProgressBar
              value={totalSteps > 0 ? doneCount / totalSteps : 0}
              color={color}
              label={t.stepsProgress(doneCount, totalSteps)}
            />
          </div>
          <span className="shrink-0 font-mono text-xs text-muted">
            {t.stepsProgress(doneCount, totalSteps)}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => resetConcept(concept.id)}
            disabled={doneCount === 0}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.resetSteps}
          </Button>
        </div>

        {!isFinale && (
          <ProjectRepoCard area={concept.area} repo={project.repo} color={color} isFinale={false} />
        )}
      </header>

      <nav
        className="mt-6 rounded-xl border border-border bg-surface-2/50 p-4"
        aria-label={t.roadmapLabel}
      >
        <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-wide text-muted">
          {t.roadmapLabel}
        </p>
        <ol className="grid grid-cols-5 gap-2 sm:grid-cols-10">
          {siblings.map((s) => {
            const isCurrent = s.number === concept.number;
            return (
              <li key={s.id}>
                <Link
                  href={s.href}
                  title={`${pad2(s.number)} · ${s.name}`}
                  aria-label={`${pad2(s.number)} ${s.name}`}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors",
                    !isCurrent && "border-border bg-surface text-muted hover:border-accent/60 hover:text-text",
                  )}
                  style={
                    isCurrent
                      ? { backgroundColor: color, borderColor: color, color: "var(--accent-ink)" }
                      : undefined
                  }
                >
                  {pad2(s.number)}
                </Link>
              </li>
            );
          })}
        </ol>
      </nav>

      {isStart ? (
        project.setup ? (
          <section className="mt-8" aria-labelledby="bp-setup-heading">
            <h3 id="bp-setup-heading" className="text-xl font-semibold">
              {t.setupHeading(project.name)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t.setupIntro}</p>
            {renderStepList("setup", project.setup)}
          </section>
        ) : null
      ) : (
        <aside className="mt-6 rounded-xl border border-border bg-surface-2 px-4 py-3.5 text-sm">
          {prevSibling && (
            <p className="font-medium text-text">
              {t.continuesFrom(project.repo, pad2(prevSibling.number), prevSibling.name)}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {prevSibling && (
              <Link
                href={prevSibling.href}
                className="font-medium underline-offset-4 hover:underline"
                style={{ color }}
              >
                {t.prevStepLink(pad2(prevSibling.number))}
              </Link>
            )}
            {startSibling && (
              <Link
                href={startSibling.href}
                className="text-muted underline-offset-4 hover:text-text hover:underline"
              >
                {t.needSetup}
              </Link>
            )}
          </div>
        </aside>
      )}

      <aside
        className="mt-6 rounded-r-xl border-l-4 px-4 py-3.5"
        style={{
          borderColor: color,
          backgroundColor: `color-mix(in srgb, ${color} 9%, var(--surface-2))`,
        }}
      >
        <p lang="en" className="text-[15px] leading-relaxed text-text/95">
          <InlineText text={stage.goal} />
        </p>
      </aside>

      <section className="mt-8" aria-labelledby="bp-impl-heading">
        <h3 id="bp-impl-heading" className="text-xl font-semibold">
          {t.implHeading(concept.name)}
        </h3>
        {renderStepList("impl", stage.steps)}
      </section>

      <section className="mt-8" aria-labelledby="bp-test-heading">
        <h3 id="bp-test-heading" className="flex items-center gap-2 text-xl font-semibold">
          <FlaskConical className="h-5 w-5" style={{ color }} aria-hidden="true" />
          {t.testHeading}
        </h3>
        {renderStepList("test", stage.test)}
      </section>

      <section
        className="mt-8 rounded-xl border border-border bg-surface-2/60 p-4 sm:p-5"
        aria-labelledby="bp-commit-heading"
      >
        <div className="flex flex-wrap items-center gap-3">
          <Checkbox
            checked={commitChecked}
            onChange={() => toggleStep(commitKey)}
            label={t.stepDoneLabel(t.commitHeading(pad2(concept.number)))}
            color={color}
            size="sm"
          />
          <GitCommitHorizontal className="h-5 w-5 shrink-0" style={{ color }} aria-hidden="true" />
          <h3
            id="bp-commit-heading"
            className={cn(
              "text-lg font-semibold",
              commitChecked && "line-through decoration-muted/60",
            )}
          >
            {t.commitHeading(pad2(concept.number))}
          </h3>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t.commitWhy}</p>
        <div className="mt-3" lang="en">
          <CodeBox
            block={{ lang: "bash", source: commitSource }}
            html={codeHtml.commit}
            t={t}
          />
        </div>
      </section>

      {!isFinale && nextSibling && (
        <div className="mt-8 flex justify-end">
          <Link
            href={nextSibling.href}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all hover:brightness-110"
            style={{ backgroundColor: color, color: "var(--accent-ink)" }}
          >
            {t.nextConceptCta(pad2(nextSibling.number), nextSibling.name)}
          </Link>
        </div>
      )}

      {isFinale && project.finale && (
        <section
          className="mt-8 rounded-xl border p-5 sm:p-6"
          style={{
            borderColor: color,
            backgroundColor: `color-mix(in srgb, ${color} 8%, var(--surface-2))`,
          }}
          aria-labelledby="bp-finale-heading"
        >
          <h3 id="bp-finale-heading" className="flex items-center gap-2 text-xl font-semibold">
            <Sparkles className="h-5 w-5" style={{ color }} aria-hidden="true" />
            {t.finaleHeading(project.name)}
          </h3>
          <p lang="en" className="mt-3 text-[15px] leading-relaxed text-text/95">
            <InlineText text={project.finale.summary} />
          </p>

          <h4 className="mt-5 text-sm font-semibold uppercase tracking-wide text-muted">
            {t.finaleChecklist}
          </h4>
          <ul lang="en" className="mt-2.5 space-y-2">
            {project.finale.checklist.map((item) => (
              <li key={item} className="flex gap-2.5 text-[15px] leading-relaxed text-text/95">
                <Check className="mt-1 h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
                <span>
                  <InlineText text={item} />
                </span>
              </li>
            ))}
          </ul>

          <h4 className="mt-5 text-sm font-semibold uppercase tracking-wide text-muted">
            {t.finaleNext}
          </h4>
          <ul lang="en" className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-text/90">
            {project.finale.nextIdeas.map((idea) => (
              <li key={idea}>
                <InlineText text={idea} />
              </li>
            ))}
          </ul>

          <ProjectRepoCard area={concept.area} repo={project.repo} color={color} isFinale />
        </section>
      )}
    </section>
  );
}
