import { test } from 'node:test';
import assert from 'node:assert/strict';

import { childStarts, isSessionStartTool, startLineSegments, startLineText, startLogText, toolStarts } from './start-line.mjs';

const ENV = 'SESSION_HUB_ROLE=child SESSION_HUB_MASTER=hub SESSION_HUB_SCOPE_ROOT=/h/product SESSION_HUB_HANDOFF=/h/t.md ' +
  'SESSION_HUB_REGISTRY=/r.json SESSION_HUB_GUARDS=on';

test('a claude --bg start, from the terminal form', () => {
  const command = `cd /h/product && env ${ENV} claude --bg -n t42-product --model opus --effort high --permission-mode acceptEdits -- "Read and follow /h/t.md"`;
  assert.deepEqual(childStarts(command), [{ name: 't42-product', model: 'opus', effort: 'high' }]);
});

test('a start without env, and options with =', () => {
  const command = `${ENV} claude --name=t1-api --model=claude-sonnet-5-5 --effort=low -- "Read and follow /h/t.md"`;
  assert.deepEqual(childStarts(command), [{ name: 't1-api', model: 'claude-sonnet-5-5', effort: 'low' }]);
});

test('a tmux start: the claude command quoted in send-keys -l', () => {
  const command = `tmux send-keys -t %3 -l "env HOME=/u ${ENV} claude -n t42-design --model haiku --effort low -- 'Read and follow /h/t.md'" && tmux send-keys -t %3 Enter`;
  assert.deepEqual(childStarts(command), [{ name: 't42-design', model: 'haiku', effort: 'low' }]);
});

test('a tmux start with the command as arguments: new-window or split-window, the variables in -e', () => {
  const env = ENV.split(' ').map((pair) => `-e ${pair}`).join(' ');
  const json = `--settings '{"crossSessionInbound":"accept"}'`;
  for (const create of ["new-window -d -c /h/product -n t42-api -P -F '#{pane_id}'", "split-window -h -d -t \"$TMUX_PANE\" -c /h/product -P -F '#{pane_id}'"]) {
    const command = `tmux ${create} ${env} -- claude ${json} -n t42-api --model sonnet --effort medium -- 'Read and follow /h/t.md'`;
    assert.deepEqual(childStarts(command), [{ name: 't42-api', model: 'sonnet', effort: 'medium' }], create);
  }
  assert.deepEqual(childStarts('tmux new-window -d -- claude --model opus'), [], 'no SESSION_HUB_ROLE=child: not a child start');
});

test('a herdr start: the flags after --, the name from -n or else the agent', () => {
  assert.deepEqual(childStarts('herdr agent start t42-docs --kind claude --pane p1 -- -n t42-docs --model sonnet --effort medium'), [
    { name: 't42-docs', model: 'sonnet', effort: 'medium' },
  ]);
  assert.deepEqual(childStarts('herdr agent start t9 --kind claude --pane p1 -- --model fable'), [{ name: 't9', model: 'fable', effort: undefined }]);
});

test('several children in one command give one line each', () => {
  const one = `env ${ENV} claude --bg -n a --model opus --effort high -- x`;
  const two = `env ${ENV} claude --bg -n b --model haiku --effort low -- y`;
  assert.deepEqual(childStarts(`${one}; ${two}`).map((start) => start.name), ['a', 'b']);
});

test('no line for a command that is not a child start, or states neither model nor effort', () => {
  for (const command of ['claude --model opus -p "hi"', 'git status', `env ${ENV} claude --bg -n a -- x`, 'herdr agent prompt t42 "go"',
    'tmux send-keys -t %3 Enter', 'echo "claude --model opus"', 'echo "unclosed', `SESSION_HUB_ROLE=master claude --model opus`]) {
    assert.deepEqual(childStarts(command), [], command);
  }
});

test('the line as text, and as segments in the shared look', () => {
  const start = { name: 't42-product', model: 'opus', effort: 'high' };
  assert.equal(startLineText(start), '⎿  🔀 opus   ▰▰▰▱ high   -> t42-product');
  assert.deepEqual(startLineSegments(start), [
    { text: '  ⎿  ', tone: 'dim' },
    { text: '🔀 ' },
    { text: 'opus  ', color: '#3b82f6', bold: true },
    { text: ' ' },
    { text: '▰▰▰', color: '#f97316' },
    { text: '▱', color: '#3a3f47' },
    { text: ' ' },
    { text: 'high  ', color: '#f97316' },
    { text: ' -> t42-product', tone: 'dim' },
  ]);
  assert.equal(startLineText({ name: 'c', model: 'gpt-x' }), '⎿  🔀 gpt-x  ▱▱▱▱ default -> c');
});

test("a desktop app start: the session tool's name and model; the effort as the tool gives it", () => {
  const tool = 'mcp__ccd_session__start_session';
  assert.equal(isSessionStartTool(tool), true);
  assert.deepEqual(toolStarts(tool, { name: 'review-seed', title: 'Review', model: 'claude-sonnet-5-5', prompt: 'x' }), [
    { name: 'review-seed', model: 'claude-sonnet-5-5', effort: undefined },
  ]);
  assert.deepEqual(toolStarts(tool, { title: 'Review the seed', effort: 'high' }), [{ name: 'Review the seed', model: undefined, effort: 'high' }]);
});

test('no desktop line for another tool, a start with neither model nor effort, or input that is not an object', () => {
  assert.equal(isSessionStartTool('Bash'), false);
  assert.equal(isSessionStartTool('mcp__x__start_session_later'), false);
  assert.deepEqual(toolStarts('Read', { name: 'a', model: 'opus' }), []);
  assert.deepEqual(toolStarts('mcp__ccd_session__start_session', { name: 'a' }), []);
  assert.deepEqual(toolStarts('mcp__ccd_session__start_session', null), []);
  assert.deepEqual(toolStarts('mcp__ccd_session__start_session', { name: 'a', model: 42 }), []);
});

test('the transcript notice of a start is words only: the model, the effort and the child', () => {
  assert.equal(startLogText({ name: 't-1-product-test', model: 'claude-sonnet-5-5', effort: 'medium' }), '🔀 sonnet · medium → t-1-product-test');
  assert.equal(startLogText({ name: 'c', model: 'claude-opus-5-5', effort: 'max' }), '🔀 opus · xhigh → c');
  assert.equal(startLogText({ name: 'review-seed', model: 'claude-sonnet-5-5' }), '🔀 sonnet · default effort → review-seed');
  assert.equal(startLogText({ name: 'c', effort: 'high' }), '🔀 default model · high → c');
  assert.equal(startLogText({ name: 'c', model: 'gpt-x', effort: 'odd' }), '🔀 gpt-x · default effort → c');
  for (const start of [{ name: 'c', model: 'opus', effort: 'low' }, { name: 'c', model: 'haiku' }]) assert.ok(!/[▰▱]/.test(startLogText(start)));
});

test('an Orca start: worktree create or agent launch with --agent claude, by the CLI variable or its path', () => {
  assert.deepEqual(
    childStarts('"$ORCA_CLI_COMMAND" worktree create --name t42-product --parent-worktree active --agent claude --model sonnet --effort medium --prompt "$P" --json'),
    [{ name: 't42-product', model: 'sonnet', effort: 'medium' }],
  );
  assert.deepEqual(
    childStarts('/Applications/Orca.app/Contents/Resources/bin/orca agent launch --agent claude --worktree "$W" --model opus --prompt "$P" --json'),
    [{ name: 'child', model: 'opus', effort: undefined }],
  );
  // The start of orca.md: the workspace's name is the last folder of the --worktree selector.
  assert.deepEqual(
    childStarts('"$ORCA" agent launch --agent claude --worktree "id:repo-1::/Users/me/orca/workspaces/product/t42-product" --surface chat --model sonnet --effort medium --prompt "$P" --json'),
    [{ name: 't42-product', model: 'sonnet', effort: 'medium' }],
  );
  assert.deepEqual(
    childStarts('"$ORCA_CLI_BIN_DIR/orca" agent launch --agent claude --worktree path:/hub/product --model haiku --prompt "$P"'),
    [{ name: 'product', model: 'haiku', effort: undefined }],
  );
  for (const command of [
    '"$ORCA_CLI_COMMAND" worktree create --name t1 --agent codex --model gpt-6 --prompt "$P"',
    '"$ORCA_CLI_COMMAND" worktree create --name t1 --parent-worktree active --json',
    '"$ORCA_CLI_COMMAND" agent send abc "[master] --model opus"',
    '"$ORCA" worktree activate --worktree "id:repo-1::/o/t42-product" --json',
    '"$OTHER" worktree create --name t1 --agent claude --model opus',
  ]) {
    assert.deepEqual(childStarts(command), [], command);
  }
});

test('an Orca terminal child: terminal create with the whole claude command, given literally, in --command', () => {
  const inner = `env CLAUDE_CONFIG_DIR=/p/work/.claude ${ENV} claude -n t42-product --model sonnet --effort medium --permission-mode acceptEdits -- "$(cat /tmp/h/t42-product.prompt)"`;
  assert.deepEqual(
    childStarts(`"$ORCA" terminal create --worktree "id:repo-1::/o/t42-product" --title t42-product --command '${inner}' --json`),
    [{ name: 't42-product', model: 'sonnet', effort: 'medium' }],
  );
  for (const command of [
    '"$ORCA" terminal create --worktree active --command "$CMD" --json',
    '"$ORCA" terminal create --worktree active --command \'pnpm dev\' --json',
    `"$ORCA" terminal create --worktree active --command 'claude -n x --model opus' --json`,
  ]) {
    assert.deepEqual(childStarts(command), [], command);
  }
});
