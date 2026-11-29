#!/usr/bin/env node
// Checks the site's sources with Node alone, so the repository's own check (tests/ci.sh) runs without
// installing the site: the harness gates (build, browser, previews) run in the Pages workflow. Fails
// (exit 1) on: AI attribution or AI-service links in a source; a page that exists in one language
// only; diagram text without its Italian translation; a link between pages that leaves the page's
// language; a link to an anchor the target page does not declare. Prints one line per problem.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagramStrings } from './src/lib/diagrams.mjs';

/** AI attribution and AI-service links: never in the site, the commits or the pull request (tests/pr-checks.mjs). */
export const FORBIDDEN = [
  /claude\.ai\/(code|chat|artifact)/i, /anthropic\.com/i, /co-authored-by/i, /generated (with|by) (claude|ai|chatgpt|codex|gemini)/i,
  /claude-session/i, /🤖/u,
];

const BASE = '/agent-orchestration/';
/** Pages written once, in English, and shown to Italian readers as untranslated pages. */
const ENGLISH_ONLY = new Set(['404', 'changelog']);

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** The pages of one language: page id → source text. */
function pagesOf(docs, lang) {
  const dir = lang === 'en' ? docs : join(docs, lang);
  return new Map(readdirSync(dir).filter((f) => /\.mdx?$/.test(f)).map((f) => [f.replace(/\.mdx?$/, ''), readFileSync(join(dir, f), 'utf8')]));
}

const anchorsOf = (text) => new Set([...text.matchAll(/<a id="([^"]+)"\s*\/?>/g)].map((m) => m[1]));

/** Links to the site's own pages in a page's text: { lang, page, anchor }. */
export function siteLinks(text) {
  const links = [];
  const re = new RegExp(`${BASE.replace(/\//g, '\\/')}(it\\/)?([a-z0-9-]*)\\/?(#[a-z0-9-]+)?(?=[)"'\\s])`, 'g');
  for (const m of text.matchAll(re)) {
    if (/^(downloads|images)$/.test(m[2])) continue;
    links.push({ lang: m[1] ? 'it' : 'en', page: m[2] || 'index', anchor: m[3]?.slice(1) });
  }
  return links;
}

export function checkSources(siteDir) {
  const problems = [];
  const sources = ['src', 'diagrams', 'astro.config.mjs', 'redirects.json', 'README.md']
    .flatMap((p) => (statSync(join(siteDir, p), { throwIfNoEntry: false })?.isDirectory() ? walk(join(siteDir, p)) : [join(siteDir, p)]))
    .filter((f) => existsSync(f) && /\.(mdx?|astro|mjs|ts|css|json|svg)$/.test(f));
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    for (const re of FORBIDDEN) if (re.test(text)) problems.push(`${relative(siteDir, file)}: forbidden text ${re}`);
  }

  const docs = join(siteDir, 'src/content/docs');
  const pages = { en: pagesOf(docs, 'en'), it: pagesOf(docs, 'it') };
  for (const [lang, other] of [['en', 'it'], ['it', 'en']]) {
    for (const id of pages[lang].keys()) {
      if (!ENGLISH_ONLY.has(id) && !pages[other].has(id)) problems.push(`${lang}/${id}: no ${other === 'it' ? 'Italian' : 'English'} page`);
    }
  }
  for (const lang of ['en', 'it']) {
    for (const [id, text] of pages[lang]) {
      for (const link of siteLinks(text)) {
        const where = `${lang}/${id}`;
        if (link.lang !== lang && !(lang === 'it' && ENGLISH_ONLY.has(link.page))) problems.push(`${where}: links to the ${link.lang} page ${link.page}`);
        const target = pages[link.lang].get(link.page);
        if (!target && !ENGLISH_ONLY.has(link.page)) { problems.push(`${where}: links to a missing page ${link.lang}/${link.page}`); continue; }
        if (link.anchor && target && !anchorsOf(target).has(link.anchor)) problems.push(`${where}: links to #${link.anchor}, which ${link.lang}/${link.page} does not declare`);
      }
    }
  }

  const dictionary = JSON.parse(readFileSync(join(siteDir, 'diagrams/i18n/it.json'), 'utf8'));
  for (const file of walk(join(siteDir, 'diagrams')).filter((f) => f.endsWith('.svg'))) {
    for (const s of diagramStrings(readFileSync(file, 'utf8'))) {
      if (!Object.hasOwn(dictionary, s)) problems.push(`${relative(siteDir, file)}: no Italian text for ${JSON.stringify(s)}`);
    }
  }
  return problems;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = checkSources(dirname(fileURLToPath(import.meta.url)));
  for (const p of problems) console.error(p);
  if (problems.length) process.exit(1);
  console.log('site: sources checked');
}
