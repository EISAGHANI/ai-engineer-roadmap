"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

/**
 * Collapsible wrapper for the deep dive. Closed by default; it opens when its header is
 * clicked, when a link to `#deep-dive` (the "Deep Dive ↓" button) or to anything inside it
 * is followed, or when the page is loaded with such a hash. Built on <details>, so it also
 * works without JavaScript and the browser's find-in-page can still reach the text.
 */
export function DeepDiveDisclosure({
  summary,
  children,
  color,
  showLabel,
  hideLabel,
}: {
  summary: React.ReactNode;
  children: React.ReactNode;
  color: string;
  showLabel: string;
  hideLabel: string;
}) {
  const ref = React.useRef<HTMLDetailsElement>(null);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;

    /** Opens the deep dive if `hash` points at it or into it; returns the target. */
    const openFor = (hash: string | null): HTMLElement | null => {
      if (!hash || hash.length < 2 || !hash.startsWith("#")) return null;
      let target: HTMLElement | null = null;
      try {
        target = document.getElementById(decodeURIComponent(hash.slice(1)));
      } catch {
        return null;
      }
      if (!target || !el.contains(target)) return null;
      el.open = true;
      return target;
    };

    const initial = openFor(window.location.hash);
    if (initial) requestAnimationFrame(() => initial.scrollIntoView());

    // Capture phase: open before the browser scrolls to the link's target.
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest?.("a[href^='#']");
      if (link) openFor(link.getAttribute("href"));
    };
    const onHashChange = () => {
      const target = openFor(window.location.hash);
      if (target) target.scrollIntoView();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  return (
    <details ref={ref} className="group" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">{summary}</div>
        <span
          className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold"
          style={{ borderColor: color, color }}
        >
          {open ? hideLabel : showLabel}
          <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
        </span>
      </summary>
      {children}
    </details>
  );
}
