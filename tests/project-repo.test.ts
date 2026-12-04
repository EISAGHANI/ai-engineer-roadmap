import { describe, expect, it } from "vitest";
import { normalizeGithubRepoUrl, repoFullName } from "@/lib/project-repo";

describe("normalizeGithubRepoUrl", () => {
  it.each([
    ["https://github.com/me/docextract", "https://github.com/me/docextract"],
    ["github.com/me/docextract", "https://github.com/me/docextract"],
    ["  http://www.github.com/me/docextract/  ", "https://github.com/me/docextract"],
    ["https://github.com/me/docextract.git", "https://github.com/me/docextract"],
    ["https://github.com/me/docextract/tree/main/src", "https://github.com/me/docextract"],
    ["https://GitHub.com/Me-2/my.repo_x?tab=readme#top", "https://github.com/Me-2/my.repo_x"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeGithubRepoUrl(input)).toBe(expected);
  });

  it.each([
    "",
    "docextract",
    "me/docextract",
    "https://github.com/me",
    "https://gitlab.com/me/docextract",
    "https://github.com.evil.io/me/docextract",
    "https://user:pass@github.com/me/docextract",
    "https://github.com:8443/me/docextract",
    "javascript:alert(1)//github.com/me/repo",
    "https://github.com/-bad/docextract",
    "https://github.com/me/..",
    `https://github.com/me/${"x".repeat(300)}`,
  ])("rejects %s", (input) => {
    expect(normalizeGithubRepoUrl(input)).toBeNull();
  });
});

describe("repoFullName", () => {
  it("returns owner/repo for a normalized URL", () => {
    expect(repoFullName("https://github.com/a/b")).toBe("a/b");
    expect(repoFullName("github.com/me/repo.git")).toBe("me/repo");
  });
  it("returns null for anything else", () => {
    expect(repoFullName("https://gitlab.com/a/b")).toBeNull();
  });
});
