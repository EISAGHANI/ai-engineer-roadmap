import { describe, expect, it } from "vitest";
import { RESERVED_HANDLES, validateHandle } from "@/lib/profile";

describe("validateHandle", () => {
  it.each([
    ["tess", "tess"],
    ["Tess-2", "tess-2"],
    ["  ada-lovelace ", "ada-lovelace"],
    ["a".repeat(30), "a".repeat(30)],
  ])("accepts %s", (input, handle) => {
    expect(validateHandle(input)).toEqual({ ok: true, handle });
  });

  it.each(["ab", "a".repeat(31), "2tess", "te_ss", "te ss", "tëss", "", "admin", "review", "U", "me"])("rejects %s", (input) => {
    expect(validateHandle(input).ok).toBe(false);
  });

  it("reserves the site's own paths", () => {
    expect(RESERVED_HANDLES).toEqual(
      expect.arrayContaining(["admin", "api", "review", "progress", "start", "projects", "portfolio", "about", "u", "me"]),
    );
  });
});
