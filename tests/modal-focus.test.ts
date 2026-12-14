import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pickInitialFocus } from "@/components/ui/Modal";

interface FakeNode {
  name: string;
  children: FakeNode[];
  contains(other: unknown): boolean;
}

function node(name: string, children: FakeNode[] = []): FakeNode {
  return {
    name,
    children,
    contains(other) {
      return other === this || children.some((c) => c.contains(other));
    },
  };
}

describe("Modal initial focus", () => {
  const close = node("close");
  const input = node("input");
  const panel = node("panel", [close, input]);

  it("focuses the preferred element when it is inside the panel", () => {
    expect(pickInitialFocus(panel, input, close)).toBe(input);
  });

  it("falls back to the first focusable element when no preferred element is given", () => {
    expect(pickInitialFocus(panel, null, close)).toBe(close);
    expect(pickInitialFocus(panel, undefined, close)).toBe(close);
  });

  it("ignores a preferred element outside the panel", () => {
    expect(pickInitialFocus(panel, node("elsewhere"), close)).toBe(close);
  });

  it("falls back to the panel when nothing is focusable", () => {
    expect(pickInitialFocus(panel, null, null)).toBe(panel);
  });

  it("command palette passes its search input as the initial focus target", () => {
    const src = readFileSync("src/components/layout/CommandPalette.tsx", "utf8");
    expect(src).toMatch(/initialFocusRef=\{inputRef\}/);
    expect(src).toMatch(/<input\s+ref=\{inputRef\}/);
  });
});
