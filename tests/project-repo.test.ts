import { describe, expect, it } from "vitest";
import { normalizeDemoUrl, normalizeGithubRepoUrl, repoFullName } from "@/lib/project-repo";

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

describe("normalizeDemoUrl", () => {
  it.each([
    ["", ""],
    ["   ", ""],
    ["https://www.youtube.com/watch?v=abc123", "https://www.youtube.com/watch?v=abc123"],
    ["youtube.com/watch?v=abc123#t=3", "https://www.youtube.com/watch?v=abc123"],
    ["https://m.youtube.com/watch?v=abc", "https://www.youtube.com/watch?v=abc"],
    ["http://youtu.be/abc123", "https://youtu.be/abc123"],
    ["https://www.loom.com/share/0123abcd", "https://loom.com/share/0123abcd"],
    ["https://vimeo.com/123456", "https://vimeo.com/123456"],
    ["https://github.com/user-attachments/assets/1234-abcd", "https://github.com/user-attachments/assets/1234-abcd"],
  ])("accepts %s", (input, expected) => {
    expect(normalizeDemoUrl(input)).toBe(expected);
  });

  it.each([
    "https://example.com/video.mp4",
    "https://youtube.com.evil.io/watch?v=1",
    "https://www.youtube.com/",
    "javascript:alert(1)",
    "ftp://vimeo.com/1",
    "https://user:pw@vimeo.com/1",
    `https://vimeo.com/${"1".repeat(300)}`,
  ])("rejects %s", (input) => {
    expect(normalizeDemoUrl(input)).toBeNull();
  });
});
