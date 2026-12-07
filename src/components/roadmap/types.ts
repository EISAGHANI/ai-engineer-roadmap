import type { Concept, Quiz } from "@/content/schema";

export interface ConceptBuildProjectSummary {
  projectName: string;
  repo: string;
  stageNumber: number;
  stageIndex: number;
  goal: string;
  commit: string;
  isStart: boolean;
  isFinale: boolean;
}

/** Serialisable data a concept card needs (server components build it, client components render it). */
export interface ConceptView {
  concept: Concept;
  areaName: string;
  /** Shiki-rendered HTML for `concept.engineering.code`, produced on the server. */
  codeHtml?: string;
  related: Array<{ id: string; name: string; area: string; slug: string; number: number }>;
  projects: Array<{ id: string; title: string; kind: string; status: string }>;
  prev?: { name: string; href: string };
  next?: { name: string; href: string };
  /** Topic check for this concept, when the database has one. */
  quiz?: Quiz | null;
  /** "You already know this" links to familiar software engineering ideas. */
  bridges?: Array<{ known: string; knownHref?: string; text: string }>;
  /** Interview questions about this concept (English only). */
  interviewCount?: number;
  /** Build-a-Project stage summary attached only for production concepts (11-20). */
  buildProject?: ConceptBuildProjectSummary;
}
