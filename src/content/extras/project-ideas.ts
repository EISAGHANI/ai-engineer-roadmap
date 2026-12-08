import type { AreaId } from "@/content/schema";
import type { Bilingual } from "./types";

/**
 * Extra portfolio project ideas beyond the roadmap's own projects. Each one is small
 * enough for a week or two and proves a skill interviewers ask about.
 */
export interface ProjectIdea {
  id: string;
  area: AreaId;
  title: Bilingual;
  brief: Bilingual;
  /** What the finished project must show to be convincing. */
  proves: Bilingual;
  concepts: string[];
  startHere: Array<{ label: string; url: string }>;
}

export const projectIdeas: ProjectIdea[] = [
  {
    id: "eval-suite",
    area: "evals",
    title: { en: "An eval suite that runs on every change", de: "Eine Eval-Suite, die bei jeder Änderung läuft" },
    brief: {
      en: "Take any LLM feature you built and give it a golden dataset of 50 or more cases: normal requests, edge cases, attack prompts and real failures you found. Run it in CI on every pull request.",
      de: "Nimm ein LLM-Feature, das du gebaut hast, und gib ihm ein Golden Dataset mit 50 oder mehr Fällen: normale Anfragen, Grenzfälle, Angriffs-Prompts und echte Fehler, die du gefunden hast. Lass es in CI bei jedem Pull Request laufen.",
    },
    proves: {
      en: "A before-and-after table showing that a prompt change really improved the score, and a pull request the eval gate blocked.",
      de: "Eine Vorher-nachher-Tabelle, die zeigt, dass eine Prompt-Änderung den Score wirklich verbessert hat, und ein Pull Request, den das Eval-Gate blockiert hat.",
    },
    concepts: ["evals-01", "evals-11", "deployment-06", "security-20"],
    startHere: [
      { label: "Claude docs: Define success criteria and build evaluations", url: "https://platform.claude.com/docs/en/test-and-evaluate/develop-tests" },
      { label: "promptfoo: CI/CD integration", url: "https://www.promptfoo.dev/docs/integrations/ci-cd/" },
    ],
  },
  {
    id: "mcp-database",
    area: "agents",
    title: { en: "Your own MCP server for a real database", de: "Ein eigener MCP-Server für eine echte Datenbank" },
    brief: {
      en: "Write an MCP server from scratch that lets a model query a real database or internal system, with read-only tools by default and one carefully limited write tool.",
      de: "Schreibe von Grund auf einen MCP-Server, über den ein Modell eine echte Datenbank oder ein internes System abfragen kann, standardmäßig mit Nur-Lese-Tools und einem sorgfältig begrenzten Schreib-Tool.",
    },
    proves: {
      en: "You can connect models to existing systems, the main job in many companies, and you thought about permissions.",
      de: "Du kannst Modelle an bestehende Systeme anbinden, die Hauptaufgabe in vielen Firmen, und hast an Berechtigungen gedacht.",
    },
    concepts: ["agents-08", "agents-01", "security-09", "security-18"],
    startHere: [
      { label: "Model Context Protocol: Build an MCP server", url: "https://modelcontextprotocol.io/docs/2026-07-28/develop/build-server" },
    ],
  },
  {
    id: "lora-vs-prompt",
    area: "llm",
    title: { en: "LoRA fine-tune versus a prompt", de: "LoRA-Fine-Tuning gegen einen Prompt" },
    brief: {
      en: "Fine-tune a small open model with LoRA on one narrow task, such as classifying support tickets. Compare it with a well-prompted large model on the same test set.",
      de: "Trainiere ein kleines offenes Modell mit LoRA auf eine enge Aufgabe, etwa Support-Tickets zu klassifizieren. Vergleiche es mit einem gut geprompteten großen Modell auf demselben Testset.",
    },
    proves: {
      en: "An honest result: where the fine-tune wins on accuracy, cost or speed, and where the prompt is good enough.",
      de: "Ein ehrliches Ergebnis: wo das Fine-Tuning bei Genauigkeit, Kosten oder Tempo gewinnt und wo der Prompt reicht.",
    },
    concepts: ["llm-16", "llm-17", "system-design-18", "evals-01"],
    startHere: [
      { label: "Hugging Face LLM Course: LoRA", url: "https://huggingface.co/learn/llm-course/chapter11/4" },
      { label: "Unsloth: free notebooks", url: "https://unsloth.ai/docs/get-started/unsloth-notebooks" },
    ],
  },
  {
    id: "multi-agent-failures",
    area: "agents",
    title: { en: "A multi-agent pipeline that survives failures", de: "Eine Multi-Agent-Pipeline, die Fehler übersteht" },
    brief: {
      en: "One agent plans, several workers run in parallel, and a final step checks the result. Make one worker time out on purpose and show the retry, the fallback and the check still working.",
      de: "Ein Agent plant, mehrere Worker laufen parallel, und ein letzter Schritt prüft das Ergebnis. Lass absichtlich einen Worker in ein Timeout laufen und zeige, dass Retry, Fallback und Prüfung trotzdem funktionieren.",
    },
    proves: {
      en: "You design for the bad path, not only the demo path, and you can show it in the traces.",
      de: "Du planst für den Fehlerfall, nicht nur für die Demo, und kannst es in den Traces zeigen.",
    },
    concepts: ["agents-12", "agents-13", "backend-16", "evals-10"],
    startHere: [
      { label: "LangGraph: Workflows and agents", url: "https://docs.langchain.com/oss/python/langgraph/workflows-agents" },
      { label: "How we built our multi-agent research system", url: "https://www.anthropic.com/research/multi-agent-research-system" },
    ],
  },
  {
    id: "browser-agent",
    area: "agents",
    title: { en: "A browser agent", de: "Ein Browser-Agent" },
    brief: {
      en: "Give an agent a goal, such as finding a product under a price, and let it drive a real browser through pages until the goal is met, with a step limit and a confirmation before anything is submitted.",
      de: "Gib einem Agenten ein Ziel, etwa ein Produkt unter einem bestimmten Preis zu finden, und lass ihn einen echten Browser durch Seiten steuern, bis das Ziel erreicht ist, mit Schrittlimit und einer Bestätigung, bevor etwas abgeschickt wird.",
    },
    proves: {
      en: "You can build an agent that acts in the real world, and you handled injected text on web pages.",
      de: "Du kannst einen Agenten bauen, der in der echten Welt handelt, und hast eingeschleusten Text auf Webseiten berücksichtigt.",
    },
    concepts: ["agents-02", "agents-19", "security-02", "security-14"],
    startHere: [
      { label: "Microsoft: Playwright MCP", url: "https://github.com/microsoft/playwright-mcp" },
      { label: "browser-use", url: "https://github.com/browser-use/browser-use" },
    ],
  },
];
