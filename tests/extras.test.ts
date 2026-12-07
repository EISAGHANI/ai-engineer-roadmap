import { describe, expect, it } from "vitest";
import { areas, concepts } from "@/content";
import { bridges } from "@/content/extras/bridges";
import { interviewFor, interviewQuestions } from "@/content/extras/interview";
import { papers } from "@/content/extras/papers";
import { projectIdeas } from "@/content/extras/project-ideas";

const ids = new Set(concepts.map((c) => c.id));
const https = (url: string) => expect(url, url).toMatch(/^https:\/\/[^\s]+$/);

describe("bridges (You already know this)", () => {
  it("point at real concepts and have both languages", () => {
    for (const b of bridges) {
      expect(ids.has(b.concept), b.concept).toBe(true);
      if ("concept" in b.known) {
        expect(ids.has(b.known.concept), b.known.concept).toBe(true);
        expect(b.known.concept).not.toBe(b.concept);
      } else {
        expect(b.known.label.en.length).toBeGreaterThan(0);
        expect(b.known.label.de.length).toBeGreaterThan(0);
      }
      expect(b.text.en.length).toBeGreaterThan(40);
      expect(b.text.de.length).toBeGreaterThan(40);
    }
  });

  it("do not link the same pair twice", () => {
    const pairs = bridges.map((b) => `${b.concept}|${"concept" in b.known ? b.known.concept : b.known.label.en}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });
});

describe("interview questions", () => {
  it("have unique ids, real concepts and a full answer", () => {
    const seen = new Set<string>();
    for (const q of interviewQuestions) {
      expect(seen.has(q.id), q.id).toBe(false);
      seen.add(q.id);
      expect(q.concepts.length).toBeGreaterThan(0);
      for (const c of q.concepts) expect(ids.has(c), `${q.id}: ${c}`).toBe(true);
      expect(q.question.endsWith("?"), q.id).toBe(true);
      expect(q.answer.length).toBeGreaterThan(80);
      expect(q.listenFor.length).toBeGreaterThanOrEqual(2);
      if (q.deeper) https(q.deeper.url);
    }
  });

  it("cover every area with five questions", () => {
    for (const a of areas) {
      expect(interviewQuestions.filter((q) => q.area === a.id), a.id).toHaveLength(5);
    }
  });

  it("list a concept's main questions first", () => {
    const q = interviewQuestions[0]!;
    expect(interviewFor(q.concepts[0]!)[0]!.id).toBe(q.id);
  });
});

describe("papers", () => {
  it("link to arXiv and explain real concepts in both languages", () => {
    const seen = new Set<string>();
    for (const p of papers) {
      expect(seen.has(p.id), p.id).toBe(false);
      seen.add(p.id);
      expect(p.url).toMatch(/^https:\/\/arxiv\.org\/abs\/\d{4}\.\d{4,5}$/);
      for (const c of p.concepts) expect(ids.has(c), `${p.id}: ${c}`).toBe(true);
      expect(p.idea.de.length).toBeGreaterThan(40);
      expect(p.readFirst.de.length).toBeGreaterThan(5);
    }
  });
});

describe("project ideas", () => {
  it("use real concepts and https links", () => {
    for (const idea of projectIdeas) {
      for (const c of idea.concepts) expect(ids.has(c), `${idea.id}: ${c}`).toBe(true);
      expect(idea.startHere.length).toBeGreaterThan(0);
      for (const l of idea.startHere) https(l.url);
      expect(idea.title.de.length).toBeGreaterThan(0);
    }
  });
});
