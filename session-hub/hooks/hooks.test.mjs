import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = dirname(HERE);
const config = JSON.parse(readFileSync(join(HERE, 'hooks.json'), 'utf8'));

test('the classic hooks are the handoff on SessionStart only: no hook refuses a tool call', () => {
  assert.deepEqual(Object.keys(config.hooks), ['SessionStart']);
  assert.equal(config.hooks.PreToolUse, undefined);
  assert.equal(config.hooks.SessionStart.length, 1);
  assert.equal(config.hooks.SessionStart[0].hooks.length, 1);
});

test('the SessionStart entry runs handoff.mjs from the plugin root, and the script exists', () => {
  const [hook] = config.hooks.SessionStart[0].hooks;
  assert.equal(hook.type, 'command');
  assert.match(hook.command, /node "\$\{CLAUDE_PLUGIN_ROOT\}\/hooks\/handoff\.mjs"$/);
  assert.ok(existsSync(join(PLUGIN_ROOT, 'hooks', 'handoff.mjs')));
  assert.ok(hook.timeout >= 10, 'timeout of at least 10 s');
});

test('the description names only the handoff hook', () => {
  assert.match(config.description, /handoff/);
  assert.doesNotMatch(config.description, /guard|block/i);
});

test('the mod module is declared', () => {
  assert.deepEqual(config.modules, ['./session-hub-mod.tsx']);
  assert.ok(existsSync(join(HERE, 'session-hub-mod.tsx')));
});
