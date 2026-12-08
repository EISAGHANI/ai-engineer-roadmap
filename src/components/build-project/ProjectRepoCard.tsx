"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Github, Pencil, PlayCircle, Trash2 } from "lucide-react";
import type { AreaId } from "@/content/schema";
import { useLocalePath, useT } from "@/i18n/client";
import { useMyProjects, useSyncMyProjects } from "@/lib/my-projects-store";
import { PROJECT_STATUSES, type ProjectStatus } from "@/lib/project-repo";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";

export function StatusBadge({ status, color }: { status: ProjectStatus; color: string }) {
  const t = useT().myProjects;
  const done = status === "completed";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium"
      style={
        done
          ? { borderColor: "var(--good)", color: "var(--good)" }
          : { borderColor: color, color }
      }
    >
      {done && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
      {t.status[status]}
    </span>
  );
}

/** Link to a project's demo video, used on the concept page, My projects and the public profile. */
export function DemoLink({ href, nofollow = false }: { href: string; nofollow?: boolean }) {
  const t = useT().myProjects;
  return (
    <a
      href={href}
      target="_blank"
      rel={nofollow ? "noopener noreferrer nofollow" : "noopener noreferrer"}
      className="inline-flex items-center gap-1 text-sm font-medium text-text underline-offset-4 hover:underline"
    >
      <PlayCircle className="h-4 w-4" aria-hidden="true" />
      {t.demoLink}
    </a>
  );
}

/** Lets a signed-in learner link their GitHub repository to this area's project and set its status. */
export function ProjectRepoCard({
  area,
  repo,
  color,
  isFinale,
}: {
  area: AreaId;
  repo: string;
  color: string;
  isFinale: boolean;
}) {
  const t = useT().myProjects;
  const lp = useLocalePath();
  const { user, authLoading } = useSyncMyProjects();
  const loaded = useMyProjects((s) => s.loaded);
  const saved = useMyProjects((s) => s.projects[area]);
  const save = useMyProjects((s) => s.save);
  const remove = useMyProjects((s) => s.remove);

  const [editing, setEditing] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [demo, setDemo] = React.useState("");
  const [status, setStatus] = React.useState<ProjectStatus>(isFinale ? "completed" : "in_progress");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const inputId = React.useId();

  function startEditing() {
    setUrl(saved?.repoUrl ?? "");
    setDemo(saved?.demoUrl ?? "");
    setStatus(saved ? (isFinale ? "completed" : saved.status) : isFinale ? "completed" : "in_progress");
    setError(null);
    setNotice(null);
    setEditing(true);
  }

  async function submit(repoUrl: string, nextStatus: ProjectStatus, demoUrl: string | null) {
    setBusy(true);
    setError(null);
    setNotice(null);
    const r = await save(area, repoUrl, nextStatus, demoUrl);
    setBusy(false);
    if (!r.ok) {
      setError(
        r.error === "invalid_url"
          ? t.invalidUrl
          : r.error === "invalid_demo"
            ? t.invalidDemo
            : r.error === "unauthenticated"
              ? t.signedOutError
              : t.saveFailed,
      );
      return;
    }
    setEditing(false);
    setNotice(t.saved);
  }

  async function onRemove() {
    if (!window.confirm(t.removeConfirm)) return;
    setBusy(true);
    const ok = await remove(area);
    setBusy(false);
    if (!ok) setError(t.saveFailed);
    setNotice(null);
  }

  if (authLoading || (user && !loaded)) return null;

  const showForm = Boolean(user) && (editing || !saved);

  return (
    <section
      className="mt-5 rounded-xl border border-border bg-surface-2/50 px-4 py-3.5"
      aria-labelledby={`${inputId}-heading`}
    >
      <h3 id={`${inputId}-heading`} className="flex items-center gap-2 text-sm font-semibold">
        <Github className="h-4 w-4" style={{ color }} aria-hidden="true" />
        {t.cardTitle}
      </h3>

      {!user ? (
        <p className="mt-1.5 text-sm text-muted">
          {t.signInPrompt}{" "}
          <Link href={lp("/progress#account")} className="font-medium underline-offset-4 hover:underline" style={{ color }}>
            {t.signInLink}
          </Link>
        </p>
      ) : showForm ? (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(url, status, demo);
          }}
        >
          {!saved && <p className="text-sm text-muted">{isFinale ? t.cardIntroFinale : t.cardIntro}</p>}
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label htmlFor={inputId} className="block min-w-[16rem] flex-1">
              <span className="mb-1 block text-xs font-medium text-muted">{t.repoLabel}</span>
              <input
                id={inputId}
                type="text"
                inputMode="url"
                autoComplete="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t.repoPlaceholder(repo)}
                aria-invalid={error === t.invalidUrl || undefined}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </label>
            <label htmlFor={`${inputId}-demo`} className="block min-w-[16rem] flex-1">
              <span className="mb-1 block text-xs font-medium text-muted">{t.demoLabel}</span>
              <input
                id={`${inputId}-demo`}
                type="text"
                inputMode="url"
                value={demo}
                onChange={(e) => setDemo(e.target.value)}
                placeholder={t.demoPlaceholder}
                aria-invalid={error === t.invalidDemo || undefined}
                aria-describedby={`${inputId}-demo-hint`}
                className="w-full rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-text placeholder:text-muted focus:border-accent focus:outline-none"
              />
            </label>
            <fieldset>
              <legend className="mb-1 block text-xs font-medium text-muted">{t.statusLabel}</legend>
              <div className="inline-flex rounded-full border border-border bg-surface p-1 text-xs">
                {PROJECT_STATUSES.map((s) => (
                  <label
                    key={s}
                    className={cn(
                      "cursor-pointer rounded-full px-3 py-1.5 font-medium transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                      status === s ? "bg-accent text-accent-ink" : "text-muted hover:text-text",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${inputId}-status`}
                      value={s}
                      checked={status === s}
                      onChange={() => setStatus(s)}
                      className="sr-only"
                    />
                    {t.status[s]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={busy}>
                {busy ? t.saving : t.save}
              </Button>
              {saved && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(false)} disabled={busy}>
                  {t.cancel}
                </Button>
              )}
            </div>
          </div>
          <p id={`${inputId}-demo-hint`} className="mt-2 text-xs text-muted">
            {t.demoHint}
          </p>
        </form>
      ) : (
        saved && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
            <a
              href={saved.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1.5 font-mono text-sm text-text underline-offset-4 hover:underline"
            >
              <span className="truncate">{saved.repoUrl.replace("https://github.com/", "")}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
            <StatusBadge status={saved.status} color={color} />
            {saved.demoUrl && <DemoLink href={saved.demoUrl} />}
            <div className="ml-auto flex flex-wrap gap-1">
              {isFinale && saved.status !== "completed" && (
                <Button size="sm" onClick={() => void submit(saved.repoUrl, "completed", saved.demoUrl)} disabled={busy}>
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.markCompleted}
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={startEditing} disabled={busy}>
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                {t.edit}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void onRemove()} disabled={busy}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.remove}
              </Button>
              <Link
                href={lp("/progress#my-projects")}
                className="inline-flex h-8 items-center px-3 text-sm text-muted underline-offset-4 hover:text-text hover:underline"
              >
                {t.viewAll}
              </Link>
            </div>
          </div>
        )
      )}

      {error && (
        <p className="mt-2 text-sm text-bad" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-2 text-sm text-good" role="status">
          {notice}
        </p>
      )}
    </section>
  );
}
