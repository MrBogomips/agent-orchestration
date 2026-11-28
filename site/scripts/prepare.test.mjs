// Unit tests of the changelog page written from CHANGELOG.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { changelogPage } from './prepare.mjs';

const CHANGELOG = `# Changelog

What changed in each release of \`session-hub\` and \`model-router\`. Each plugin has its own version; releases
are listed newest first.

## session-hub 0.7.1

2026-11-25

### Changed

- One fix.
`;

test('takes the title, a description from the intro and the newest release date', () => {
  const page = changelogPage(CHANGELOG);
  assert.match(page, /^---\ntitle: "Changelog"\n/);
  assert.match(page, /description: "What changed in each release of session-hub and model-router\. Each plugin has its own version; releases are listed newest first\."/);
  assert.match(page, /published: 2026-11-25\n---/);
  assert.match(page, /## session-hub 0\.7\.1\n\n2026-11-25/);
  assert.doesNotMatch(page, /^# Changelog/m);
});

test('refuses a changelog with no title or no release date', () => {
  assert.throws(() => changelogPage('No title here.\n'), /no '# ' title/);
  assert.throws(() => changelogPage('# Changelog\n\nIntro.\n\n## x\n'), /no release date/);
});
