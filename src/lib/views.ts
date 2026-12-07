import { codeToHtml } from "shiki";
import { getBuildProject } from "@/content/build-project";
import { bridgesFor } from "@/content/extras/bridges";
import { interviewFor, type InterviewQuestion } from "@/content/extras/interview";
import type { InterviewCardData } from "@/components/interview/InterviewCard";
import type { Concept, Project } from "@/content/schema";
import type { LocalizedContent } from "@/content/localized";
import type { ConceptView } from "@/components/roadmap/types";
import type { ProjectView } from "@/components/projects/types";
import type { RepoStats } from "@/lib/github";

/** Highlight a code sample on the server. Falls back to plain text when the language is unknown. */
export async function highlight(code: { lang: string; source: string } | undefined) {
  if (!code) return undefined;
  try {
    // One dark theme in both site themes: code blocks stay readable and consistent.
    return await codeToHtml(code.source, { lang: code.lang, theme: "github-dark" });
  } catch {
    return undefined;
  }
}

function conceptRef(c: Concept) {
  return { id: c.id, name: c.name, area: c.area, slug: c.slug, number: c.number };
}

export async function buildConceptView(content: LocalizedContent, c: Concept, withNav = false): Promise<ConceptView> {
  const area = content.getArea(c.area);
  const related = c.related
    .map((id) => content.getConcept(id))
    .filter((x): x is Concept => Boolean(x))
    .map(conceptRef);
  // Projects the concept names, plus projects that list the concept, without duplicates
  const linked = [...c.projects.map((id) => content.getProject(id)), ...content.getProjectsForConcept(c.id)].filter(
    (p): p is Project => Boolean(p),
  );
  const projects = Array.from(new Map(linked.map((p) => [p.id, p])).values()).map((p) => ({
    id: p.id,
    title: p.title,
    kind: p.kind,
    status: p.status,
  }));
  const codeHtml = await highlight(c.engineering?.code);
  let prev: ConceptView["prev"];
  let next: ConceptView["next"];
  if (withNav) {
    const list = content.getConceptsForArea(c.area);
    const i = list.findIndex((x) => x.id === c.id);
    const p = list[i - 1];
    const n = list[i + 1];
    if (p) prev = { name: `${p.number.toString().padStart(2, "0")} ${p.name}`, href: content.conceptHref(p) };
    if (n) next = { name: `${n.number.toString().padStart(2, "0")} ${n.name}`, href: content.conceptHref(n) };
  }
  let buildProject: ConceptView["buildProject"];
  if (c.tier === "production") {
    const project = getBuildProject(c.area);
    const stage = project.stages[c.number];
    if (stage) {
      buildProject = {
        projectName: project.name,
        repo: project.repo,
        stageNumber: c.number,
        stageIndex: c.number - 10,
        goal: stage.goal,
        commit: stage.commit,
        isStart: c.number === 11,
        isFinale: c.number === 20,
      };
    }
  }
  const bridges = bridgesFor(c.id).map((b) => {
    if ("concept" in b.known) {
      const k = content.getConcept(b.known.concept);
      return { known: k?.name ?? b.known.concept, knownHref: k ? content.conceptHref(k) : undefined, text: b.text[content.locale] };
    }
    return { known: b.known.label[content.locale], text: b.text[content.locale] };
  });
  const interviewCount = interviewFor(c.id).length;
  return {
    concept: c,
    areaName: area?.name ?? c.area,
    codeHtml,
    related,
    projects,
    prev,
    next,
    buildProject,
    bridges,
    interviewCount,
  };
}

export function buildProjectView(content: LocalizedContent, p: Project, repo: RepoStats | null): ProjectView {
  const area = p.area ? content.getArea(p.area) : undefined;
  const concepts = p.concepts
    .map((id) => content.getConcept(id))
    .filter((x): x is Concept => Boolean(x))
    .map(conceptRef);
  return { project: p, areaName: area?.name, repo, concepts };
}

/** Interview questions with their concepts resolved to names and locale-aware links. */
export function buildInterviewCards(content: LocalizedContent, questions: InterviewQuestion[]): InterviewCardData[] {
  return questions.map((q) => ({
    id: q.id,
    question: q.question,
    answer: q.answer,
    listenFor: q.listenFor,
    deeper: q.deeper,
    concepts: q.concepts
      .map((id) => content.getConcept(id))
      .filter((c): c is Concept => Boolean(c))
      .map((c) => ({ id: c.id, name: c.name, href: content.conceptHref(c) })),
  }));
}
