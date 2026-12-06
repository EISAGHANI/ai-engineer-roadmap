import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("theme colour classes", () => {
  it("only uses colours the theme defines (good, warn, bad), never text-danger", () => {
    const offenders = files("src").filter((f) => /\b(?:text|bg|border)-danger\b/.test(readFileSync(f, "utf8")));
    expect(offenders).toEqual([]);
  });
});
