// Unit tests of the site's source check (check.mjs) on small sites written to a temporary folder.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { checkSources, siteLinks } from './check.mjs';

const SVG = '<svg viewBox="0 0 10 10" role="img"><title>A hub</title><text>master</text></svg>';

function site(files) {
  const root = mkdtempSync(join(tmpdir(), 'site-check-'));
  const all = {
    'diagrams/d1.svg': SVG,
    'diagrams/i18n/it.json': JSON.stringify({ 'A hub': 'Un hub', master: 'master' }),
    'src/content/docs/index.mdx': '# Home\n\nSee [the concept](/agent-orchestration/concept/#hub).\n',
    'src/content/docs/concept.mdx': '## <a id="hub" />The hub\n',
    'src/content/docs/it/index.mdx': 'Vedi [i concetti](/agent-orchestration/it/concept/#hub).\n',
    'src/content/docs/it/concept.mdx': '## <a id="hub" />Lo hub\n',
    ...files,
  };
  for (const [path, text] of Object.entries(all)) {
    if (text === null) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

function problemsOf(files) {
  const root = site(files);
  try {
    return checkSources(root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test('a site with both languages, kept anchors and translated diagrams passes', () => {
  assert.deepEqual(problemsOf({}), []);
});

test('reads the language, page and anchor of the links to the site', () => {
  assert.deepEqual(siteLinks('[a](/agent-orchestration/it/scenarios/#pair) [b](/agent-orchestration/) [c](/agent-orchestration/downloads/user-manual.pdf)'), [
    { lang: 'it', page: 'scenarios', anchor: 'pair' },
    { lang: 'en', page: 'index', anchor: undefined },
  ]);
});

test('reports a page missing in one language', () => {
  assert.deepEqual(problemsOf({ 'src/content/docs/it/concept.mdx': null, 'src/content/docs/it/index.mdx': 'Ciao.\n' }), ['en/concept: no Italian page']);
});

test('reports an Italian page that links an English page, and a missing anchor', () => {
  const problems = problemsOf({ 'src/content/docs/it/index.mdx': 'Vedi [qui](/agent-orchestration/concept/#scope).\n' });
  assert.deepEqual(problems, ['it/index: links to the en page concept', 'it/index: links to #scope, which en/concept does not declare']);
});

test('reports diagram text with no Italian translation and AI attribution', () => {
  const problems = problemsOf({ 'diagrams/i18n/it.json': JSON.stringify({ 'A hub': 'Un hub' }), 'src/content/docs/concept.mdx': '## <a id="hub" />Hub\n\nGenerated with Claude.\n' });
  assert.ok(problems.includes('diagrams/d1.svg: no Italian text for "master"'), problems.join('\n'));
  assert.ok(problems.some((p) => p.startsWith('src/content/docs/concept.mdx: forbidden text')), problems.join('\n'));
});
