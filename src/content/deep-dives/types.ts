/**
 * Long-form explanation shown only on a concept's own page, below the concept card.
 * Text may use `backticks` for inline code.
 */
export type DeepDiveBlock =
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
