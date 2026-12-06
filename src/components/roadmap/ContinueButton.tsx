"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { useLocalePath, useT } from "@/i18n/client";
import { nextConcept, type ContinueItem } from "@/lib/continue";
import { useLearning } from "@/lib/learning-store";
import { useHydrated, useProgress } from "@/lib/progress";
import { pad2 } from "@/lib/utils";

export function ContinueButton({ items, className }: { items: ContinueItem[]; className?: string }) {
  const t = useT().continueLearning;
  const lp = useLocalePath();
  const used = useProgress((s) => s.used);
  const placement = useLearning((s) => s.placement);
  const hydrated = useHydrated();
  if (!hydrated) return null;
  const next = nextConcept(items, used, placement?.perArea);
  if (!next) return null;
  const label =
    Object.keys(used).length === 0
      ? t.begin(next.areaName, pad2(next.number))
      : t.label(next.areaName, pad2(next.number), next.name);
  return (
    <Link href={lp(`/${next.area}/${next.slug}`)} className={buttonClass("secondary", "lg", className)}>
      {label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}
