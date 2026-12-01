/**
 * Long-form explanation shown only on a concept's own page, below the concept card.
 * Text may use `backticks` for inline code.
 */
/** A diagram described as data; rendered by src/components/deep-dive/diagrams.tsx. */
export type DiagramSpec =
  | {
      kind: "flow";
      nodes: Array<{ label: string; sub?: string; highlight?: boolean }>;
      /** Short label for the arrow after node i. */
      edges?: Array<string | undefined>;
      note?: string;
    }
  | {
      kind: "sequence";
      actors: string[];
      /** Index of an actor to highlight. */
      highlight?: number;
      /** from === to draws a note on that actor's lifeline. */
      steps: Array<{ from: number; to: number; label: string; reply?: boolean }>;
    }
  | {
      kind: "compare";
      left: { title: string; items: string[]; highlight?: boolean };
      right: { title: string; items: string[]; highlight?: boolean };
      note?: string;
    };

export type DeepDiveBlock =
  | { type: "diagram"; diagram: DiagramSpec; caption: string }
  | { type: "p"; text: string }
  | { type: "figure"; figure: string; caption: string }
  | { type: "code"; lang: string; source: string; caption?: string }
  | { type: "table"; headers: string[]; rows: string[][]; caption?: string }
  | { type: "list"; style?: "bullet" | "do" | "dont" | "steps"; items: string[] }
  | { type: "callout"; tone: "tip" | "warn"; title?: string; text: string };

export interface DeepDiveSection {
  id: string;
  heading: string;
  blocks: DeepDiveBlock[];
}

export interface DeepDive {
  /** One-paragraph summary at the top of the deep dive. */
  intro: string;
  /** Rough reading time in minutes. */
  minutes: number;
  sections: DeepDiveSection[];
  /** Short recap at the end. */
  takeaways: string[];
}
