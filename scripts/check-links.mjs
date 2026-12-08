#!/usr/bin/env node
/**
 * Checks every further-reading link in src/content/reading/*.ts.
 *
 *   npm run check:links                 # all areas
 *   npm run check:links -- llm rag      # only some areas
 *   npm run check:links -- --report link-report.md   # also write a Markdown list of failures
 *
 * Without area filters it also checks the links in src/content/extras/*.ts
 * (papers, interview questions, project ideas); the 2-4 links rule does not apply there.
 * The weekly "links" GitHub Action runs this and opens an issue when something breaks.
 *
 * A link passes when a normal GET (redirects followed) ends in a 2xx page.
 * Redirects to a site's home page are reported as failures (a common "soft 404").
 * The page <title> is printed so labels can be compared with the real page.
 * Exits with code 1 when any link fails.
 */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "src", "content", "reading");
const args = process.argv.slice(2);
const reportIdx = args.indexOf("--report");
const reportFile = reportIdx >= 0 ? args[reportIdx + 1] : undefined;
const wanted = args.filter((a, i) => !a.startsWith("-") && !(reportIdx >= 0 && i === reportIdx + 1));
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".ts") && f !== "index.ts")
  .filter((f) => wanted.length === 0 || wanted.includes(f.replace(/\.ts$/, "")));

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

/** @type {{file: string, id: string, url: string}[]} */
const links = [];
/** @type {Map<string, number>} */
const countsByArea = new Map();
for (const f of files) {
  const area = f.replace(/\.ts$/, "");
  const src = readFileSync(join(dir, f), "utf8");
  let current = "?";
  const idsInFile = new Set();
  for (const line of src.split(/\r?\n/)) {
    const id = line.match(/^\s*"([a-z-]+-\d{2})"\s*:/);
    if (id) {
      current = id[1];
      idsInFile.add(current);
    }
    for (const m of line.matchAll(/url:\s*"([^"]+)"/g))
      links.push({ file: f, id: current, url: m[1] });
  }
  countsByArea.set(area, idsInFile.size);
}

// Extra pages (papers, interview, project ideas): every https url in those files.
if (wanted.length === 0) {
  const extrasDir = join(root, "src", "content", "extras");
  for (const f of readdirSync(extrasDir).filter((x) => x.endsWith(".ts"))) {
    const src = readFileSync(join(extrasDir, f), "utf8");
    for (const m of src.matchAll(/url:\s*"(https:[^"]+)"/g)) links.push({ file: `extras/${f}`, id: `extras/${f.replace(/\.ts$/, "")}`, url: m[1] });
  }
}

function titleOf(html) {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return m
    ? m[1]
        .replace(/\s+/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&#0?39;|&apos;/g, "'")
        .replace(/&quot;/g, '"')
        .trim()
        .slice(0, 110)
    : "";
}

async function check(url) {
  let last;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml,*/*" },
        signal: AbortSignal.timeout(25000),
      });
      const body = res.headers.get("content-type")?.includes("html") ? await res.text() : "";
      const from = new URL(url);
      const to = new URL(res.url || url);
      const toHome = to.pathname === "/" && from.pathname !== "/";
      const title = titleOf(body);
      const soft404 = /\b(404|page not found)\b/i.test(title);
      last = {
        status: res.status,
        ok: res.ok && !toHome && !soft404,
        final: res.url,
        title,
        toHome,
        soft404,
      };
      if (res.status < 500 && res.status !== 429) return last;
    } catch (e) {
      last = {
        status: 0,
        ok: false,
        final: url,
        title: "",
        error: e?.cause?.code ?? e?.name ?? String(e),
      };
    }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return last;
}

const results = new Array(links.length);
let next = 0;
async function worker() {
  while (next < links.length) {
    const i = next++;
    results[i] = await check(links[i].url);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));

let failed = 0;
/** @type {string[]} */
const reportLines = [];
const seen = new Map();
const perConcept = new Map();
links.forEach((l, i) => {
  const r = results[i];
  const norm = l.url.replace(/\/$/, "");
  const dup = seen.has(`${l.id} ${norm}`);
  seen.set(`${l.id} ${norm}`, true);
  perConcept.set(l.id, (perConcept.get(l.id) ?? 0) + 1);
  const tag = r.ok && !dup ? "OK  " : "FAIL";
  const why = dup
    ? " duplicate in same concept"
    : r.toHome
      ? " redirects to home page"
      : r.soft404
        ? " soft-404 title"
        : r.error
          ? ` ${r.error}`
          : "";
  const moved = r.final && r.final !== l.url ? `\n        -> ${r.final}` : "";
  if (tag === "FAIL") {
    failed++;
    reportLines.push(
      `- [ ] \`${l.id}\` (${l.file}): ${l.url} — ${r.status || "no response"}${why}${r.final && r.final !== l.url ? ` → ${r.final}` : ""}`,
    );
  }
  console.log(
    `${tag} ${l.id} [${r.status}]${why} ${l.url}${moved}${r.title ? `\n        title: ${r.title}` : ""}`,
  );
});
for (const [area, n] of countsByArea) {
  if (n !== 20) {
    console.log(`FAIL ${area}: expected 20 concepts, found ${n}`);
    reportLines.push(`- [ ] \`${area}\`: expected 20 concepts, found ${n}`);
    failed++;
  }
  for (let i = 1; i <= 20; i++) {
    const id = `${area}-${String(i).padStart(2, "0")}`;
    const c = perConcept.get(id) ?? 0;
    if (c < 2 || c > 4) {
      console.log(`FAIL ${id}: expected 2-4 links, found ${c}`);
      reportLines.push(`- [ ] \`${id}\`: expected 2-4 links, found ${c}`);
      failed++;
    }
  }
}
console.log(`\n${links.length} links checked across ${files.length} file(s); ${failed} issue(s).`);
if (reportFile) {
  const date = new Date().toISOString().slice(0, 10);
  const body = failed
    ? [
        `The weekly link check on ${date} found ${failed} problem(s) in ${links.length} links.`,
        "",
        "Some sites block automated requests, so check each link in a browser before changing it.",
        "",
        ...reportLines.slice(0, 150),
        ...(reportLines.length > 150 ? ["", `…and ${reportLines.length - 150} more. Run \`npm run check:links\` for the full list.`] : []),
      ].join("\n")
    : `The weekly link check on ${date} found no problems in ${links.length} links.`;
  writeFileSync(reportFile, `${body}\n`);
}
process.exit(failed ? 1 : 0);
