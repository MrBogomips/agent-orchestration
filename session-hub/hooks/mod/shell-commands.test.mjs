import { test } from 'node:test';
import assert from 'node:assert/strict';

import { commandName, hasOption, parseArgs, stripPrefix } from './shell-commands.mjs';
import { tokenize } from './shell-words.mjs';

const words = (line) => tokenize(line).filter((token) => token.type === 'word');
const values = (list) => list.map((word) => word.value);
const stripped = (line) => values(stripPrefix(words(line)).words);

test('stripPrefix drops assignments and env with its assignments', () => {
  assert.deepEqual(stripped('env A=1 claude -n x'), ['claude', '-n', 'x']);
  assert.deepEqual(stripped('A=1 B=2 claude'), ['claude']);
  assert.deepEqual(stripped('env -u HOME SESSION_HUB_ROLE=child claude --model opus'), ['claude', '--model', 'opus']);
});

test('stripPrefix drops wrappers with their option values and leading operands', () => {
  assert.deepEqual(stripped('nice -n 5 claude'), ['claude']);
  assert.deepEqual(stripped('timeout 3 claude --bg'), ['claude', '--bg']);
  assert.deepEqual(stripped('timeout -s KILL 3 nohup claude'), ['claude']);
  assert.deepEqual(stripped('if LC_ALL=C sudo -u root claude'), ['claude']);
});

test('stripPrefix splits env -S and says when a wrapper changes the folder', () => {
  assert.deepEqual(stripped("env -S 'claude --model opus'"), ['claude', '--model', 'opus']);
  assert.equal(stripPrefix(words('env -C /w claude')).changesDirectory, true);
  assert.equal(stripPrefix(words('env A=1 claude')).changesDirectory, false);
});

test('stripPrefix leaves a command with no prefix as it is', () => {
  assert.deepEqual(stripped('claude -n t42'), ['claude', '-n', 't42']);
  assert.deepEqual(stripped(''), []);
});

test('commandName is the last path part, without zsh =', () => {
  const [path] = words('/usr/bin/claude');
  assert.equal(commandName(path), 'claude');
  const [zsh] = words('=claude');
  assert.equal(commandName(zsh), 'claude');
});

test('parseArgs splits options and operands; hasOption finds an option by any of its names', () => {
  const { options, operands } = parseArgs(words('-rt DIR --name=x -- -a b'), { values: ['-t'] });
  assert.deepEqual(options.map((option) => [option.name, option.value?.value]), [['-r', undefined], ['-t', 'DIR'], ['--name', 'x']]);
  assert.deepEqual(values(operands), ['-a', 'b']);
  assert.equal(hasOption(options, ['--name', '-n']), true);
  assert.equal(hasOption(options, ['-z']), false);
});

test('parseArgs with stopAtOperand returns the words from the first operand', () => {
  const { rest } = parseArgs(words('-n 5 claude --bg'), { values: ['-n'], stopAtOperand: true });
  assert.deepEqual(values(rest), ['claude', '--bg']);
});
