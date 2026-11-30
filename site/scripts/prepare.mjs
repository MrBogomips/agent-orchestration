#!/usr/bin/env node
// Writes the two site files that come from elsewhere in the repository, before every build, so the
// site keeps no second copy of them (both are ignored by git):
// - src/content/docs/changelog.md, the changelog page, from CHANGELOG.md: its intro becomes the page
//   description, its title the page title and its newest release date the page date; the Italian site shows it as an untranslated page;
// - public/downloads/user-manual.pdf, from docs/manual/user-manual.pdf;
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const site = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repo = resolve(site, "..");

/** The changelog page: front matter from the title and the first paragraph, then the releases. */
export function changelogPage(markdown) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const titleAt = lines.findIndex((l) => /^# /.test(l));
  if (titleAt < 0) throw new Error("CHANGELOG.md: no '# ' title");
  const title = lines[titleAt].slice(2).trim();
  const rest = lines.slice(titleAt + 1);
  const start = rest.findIndex((l) => l.trim() !== "");
  let end = start;
  while (end < rest.length && rest[end].trim() !== "") end++;
  const intro = rest.slice(start, end).join(" ").replace(/\s+/g, " ").trim();
  if (!intro) throw new Error("CHANGELOG.md: no introduction under the title");
  const description = intro.replace(/`/g, "").split(/(?<=\.)\s/).reduce((d, s) => (d.length < 70 ? `${d} ${s}`.trim() : d), "");
  // The page is not committed, so it has no git date: its date is the newest release's.
  const published = rest.find((l) => /^\d{4}-\d{2}-\d{2}$/.test(l.trim()))?.trim();
  if (!published) throw new Error("CHANGELOG.md: no release date (a line holding only YYYY-MM-DD)");
  const front = ["---", `title: ${JSON.stringify(title)}`, `description: ${JSON.stringify(description)}`, `published: ${published}`, "---", ""];
  return `${front.join("\n")}\n${rest.slice(start).join("\n").trim()}\n`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const page = join(site, "src/content/docs/changelog.md");
    writeFileSync(page, changelogPage(readFileSync(join(repo, "CHANGELOG.md"), "utf8")));
    const pdf = join(site, "public/downloads/user-manual.pdf");
    mkdirSync(dirname(pdf), { recursive: true });
    copyFileSync(join(repo, "docs/manual/user-manual.pdf"), pdf);
    console.log("prepare: changelog page and user manual written");
  } catch (err) {
    console.error(`prepare: ${err.message}`);
    process.exit(1);
  }
}
