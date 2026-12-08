import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { shouldCloseAreasMenu } from "@/components/layout/Header";

describe("Header areas dropdown and navbar layout", () => {
  it("closes the Areas dropdown on Escape, area selection, or outside pointerdown", () => {
    expect(shouldCloseAreasMenu({ type: "escape" })).toBe(true);
    expect(shouldCloseAreasMenu({ type: "select" })).toBe(true);
    expect(shouldCloseAreasMenu({ type: "pointerdown", insideMenu: false })).toBe(true);
    expect(shouldCloseAreasMenu({ type: "pointerdown", insideMenu: true })).toBe(false);
  });

  it("prevents brand logo, title, and nav labels from flexing/wrapping into distorted lines", () => {
    const src = readFileSync("src/components/layout/Header.tsx", "utf8");
    // Brand link and 2x2 logo icon must not shrink or wrap onto two lines
    expect(src).toMatch(/<Link\s+href=\{lp\("\/"\)\}[^>]*\bshrink-0\b[^>]*\bwhitespace-nowrap\b/);
    expect(src).toMatch(/grid\s+h-8\s+w-8\s+shrink-0\s+grid-cols-2/);
    // Nav items must not wrap mid-label (e.g. "Start here", "My progress", "Mein Fortschritt")
    expect(src).toMatch(/<nav[^>]*\bwhitespace-nowrap\b/);
    // Desktop nav switches cleanly at xl where all items + controls fit without overflow
    expect(src).toMatch(/hidden\s+items-center[^>]*\bxl:flex\b/);
  });
});
