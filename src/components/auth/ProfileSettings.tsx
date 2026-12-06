"use client";

import * as React from "react";
import { Check, Copy, Globe, Lock } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useLocalePath, useT } from "@/i18n/client";
import { useAuth, type ClientUser } from "@/lib/auth-client";

/** Public profile settings for the signed-in learner (off by default; the name is opt-in). */
export function ProfileSettings({ user }: { user: ClientUser }) {
  const t = useT().profile;
  const lp = useLocalePath();
  const setUser = useAuth((s) => s.setUser);
  const [handle, setHandle] = React.useState(user.handle ?? "");
  const [isPublic, setIsPublic] = React.useState(user.profilePublic);
  const [showName, setShowName] = React.useState(user.profileShowName);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const id = React.useId();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle, public: isPublic, showName }),
      });
      const data = (await res.json()) as { user?: ClientUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error === "HANDLE_INVALID" ? t.invalid : data.error === "HANDLE_TAKEN" ? t.taken : t.failed);
        return;
      }
      setUser(data.user);
      setHandle(data.user.handle ?? "");
      setNotice(t.saved);
    } catch {
      setError(t.failed);
    } finally {
      setBusy(false);
    }
  }

  const url =
    user.profilePublic && user.handle && typeof window !== "undefined"
      ? `${window.location.origin}${lp(`/u/${user.handle}`)}`
      : null;

  async function copy() {
    if (!url || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable.
    }
  }

  return (
    <form onSubmit={save} className="mt-5 border-t border-border pt-5" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="flex items-center gap-2 font-semibold">
        {user.profilePublic ? (
          <Globe className="h-4 w-4 text-good" aria-hidden="true" />
        ) : (
          <Lock className="h-4 w-4 text-muted" aria-hidden="true" />
        )}
        {t.title}
      </h3>
      <p className="mt-1 text-sm text-muted">{t.intro}</p>

      <div className="mt-3 flex flex-wrap items-end gap-4">
        <label htmlFor={`${id}-handle`} className="block min-w-[14rem] flex-1">
          <span className="mb-1 block text-xs font-medium text-muted">{t.handleLabel}</span>
          <span className="flex items-center rounded-lg border border-border bg-surface-2 focus-within:border-accent">
            <span className="pl-3 font-mono text-sm text-muted">@</span>
            <input
              id={`${id}-handle`}
              required
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              aria-describedby={`${id}-hint`}
              aria-invalid={error === t.invalid || error === t.taken || undefined}
              maxLength={30}
              className="w-full bg-transparent px-1 py-2 font-mono text-sm text-text focus:outline-none"
            />
          </span>
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="accent-[var(--accent)]" />
            {t.publicLabel}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} className="accent-[var(--accent)]" />
            {t.showName}
          </label>
        </div>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? t.saving : t.save}
        </Button>
      </div>
      <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted">
        {t.handleHint}
      </p>

      {url ? (
        <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {t.link}{" "}
          <a href={url} target="_blank" rel="noopener noreferrer" className="font-mono text-accent underline-offset-4 hover:underline">
            {url.replace(/^https?:\/\//, "")}
          </a>
          <Button variant="ghost" size="sm" onClick={() => void copy()}>
            {copied ? <Check className="h-3.5 w-3.5 text-good" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? t.copied : t.copy}
          </Button>
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted">{t.privateNote}</p>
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
    </form>
  );
}
