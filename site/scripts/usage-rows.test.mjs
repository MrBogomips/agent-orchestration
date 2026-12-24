// The views the documentation prints: every tab has data, the same on every run, and never the builder's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TABS } from '../../model-router/lib/usage-view.mjs';
import { rowsOf } from './usage-rows.mjs';

const textOf = async (view) => (await rowsOf(view)).map((row) => row.text).join('\n');

test('prints every tab from the demo log, the same on every run', async () => {
  for (const tab of TABS) {
    const text = await textOf({ tab, window: '30d' });
    assert.match(text, /30 days|Decisions/);
    assert.equal(await textOf({ tab, window: '30d' }), text);
  }
});

test('the project level shows the demo project, and a few hours of use give weak tiles', async () => {
  assert.match(await textOf({ tab: 'classes', level: 'project' }), /\/work\/hub\/product/);
  assert.match(await textOf({ tab: 'overview', window: '24h', days: 0.21 }), /⚪ weak/);
});

test('prints the help with its five tabs', async () => {
  assert.match(await textOf({ help: true }), /overview\|models\|classes\|decisions\|savings/);
});
