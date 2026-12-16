import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { LaunchError, carryNames, describeLaunch, findClaude, identityEnv, readArguments } from './launch.mjs';

const SCRIPT = fileURLToPath(new URL('./launch.mjs', import.meta.url));

// A process table: pid -> [ppid, argv, exact].
const table = (rows) => (pid) => {
  const row = rows[pid];
  return row ? { ppid: row[0], argv: row[1], exact: row[2] ?? false } : undefined;
};

test('the identity is the named variables only, and HOME only when it is not the account home', () => {
  const env = {
    HOME: '/profiles/work',
    CLAUDE_CONFIG_DIR: '/profiles/work/.claude',
    SHALLOW_PROFILE: 'work',
    ANTHROPIC_API_KEY: 'sk-secret',
    PATH: '/usr/bin',
  };
  assert.deepEqual(identityEnv(env, '/Users/me'), {
    HOME: '/profiles/work',
    CLAUDE_CONFIG_DIR: '/profiles/work/.claude',
    SHALLOW_PROFILE: 'work',
  });
  assert.deepEqual(identityEnv({ HOME: '/Users/me', PATH: '/usr/bin' }, '/Users/me'), {});
  assert.deepEqual(identityEnv({ HOME: '/Users/me', CLAUDE_CONFIG_DIR: '' }, '/Users/me'), {});
});

test('--carry adds named variables and refuses credentials and bad names', () => {
  assert.deepEqual(carryNames('MY_PROFILE, OTHER'), ['MY_PROFILE', 'OTHER']);
  assert.deepEqual(carryNames(undefined), []);
  assert.deepEqual(identityEnv({ MY_PROFILE: 'a' }, '/Users/me', ['MY_PROFILE']), { MY_PROFILE: 'a' });
  assert.throws(() => carryNames('ANTHROPIC_API_KEY'), LaunchError);
  assert.throws(() => carryNames('GH_TOKEN'), LaunchError);
  for (const name of ['GH_PAT', 'OPENAI_KEY', 'PRIVATE_KEY', 'DATABASE_URL', 'SESSION_COOKIE', 'DB_PASSWORD']) {
    assert.throws(() => carryNames(name), LaunchError, name);
  }
  assert.deepEqual(carryNames('PATH_PROFILE'), ['PATH_PROFILE']);
  assert.throws(() => carryNames('A=B'), LaunchError);
});

test('configuration flags are carried, session flags are not', () => {
  const read = readArguments(
    ['--settings', '/s.json', '--resume', 'abc', '--plugin-dir', '/p', '-n', 'me', '--strict-mcp-config', '--add-dir', '/a', '/b', '--mcp-config', 'one.json', 'two.json', '-w'],
    { exact: true },
  );
  assert.deepEqual(read.flags, ['--settings', '/s.json', '--plugin-dir', '/p', '--strict-mcp-config', '--mcp-config', 'one.json', 'two.json']);
  assert.deepEqual(read.unsure, []);
  assert.equal(read.permission.bypass, false);
});

test('model and effort are reported, never carried', () => {
  const read = readArguments(['--model', 'opus', '--effort=high', '--agent', 'x'], { exact: true });
  assert.equal(read.model, 'opus');
  assert.equal(read.effort, 'high');
  assert.deepEqual(read.flags, ['--agent', 'x']);
});

test('a launch that bypasses permission prompts is seen in both spellings', () => {
  assert.deepEqual(readArguments(['--dangerously-skip-permissions']).permission, {
    bypass: true,
    flags: ['--dangerously-skip-permissions'],
  });
  assert.deepEqual(readArguments(['--permission-mode', 'bypassPermissions']).permission, {
    bypass: true,
    flags: ['--permission-mode', 'bypassPermissions'],
  });
  assert.deepEqual(readArguments(['--permission-mode=auto', '--resume']).permission, {
    bypass: false,
    flags: ['--permission-mode', 'auto'],
  });
});

test('a value that may hold spaces is unsure when the arguments come from the process list', () => {
  const args = ['--append-system-prompt', 'be', 'brief'];
  assert.equal(readArguments(args, { exact: false }).unsure.length, 1);
  assert.deepEqual(readArguments(['--append-system-prompt', 'be brief'], { exact: true }).unsure, []);
  assert.deepEqual(readArguments(['--append-system-prompt', 'be brief'], { exact: true }).flags, ['--append-system-prompt', 'be brief']);
});

test('an unknown flag and a flag with no value are reported, not carried', () => {
  const read = readArguments(['--frobnicate', '--settings'], { exact: true });
  assert.deepEqual(read.flags, []);
  assert.equal(read.unsure.length, 2);
});

test('split on spaces, a prompt word that looks like a flag is never read as one', () => {
  const prompt = readArguments('what does --dangerously-skip-permissions do'.split(' '), { exact: false });
  assert.deepEqual(prompt.permission, { bypass: false, flags: [] });
  assert.equal(prompt.unsure.length, 1);
  const settings = readArguments('--model opus fix --settings parsing'.split(' '), { exact: false });
  assert.deepEqual(settings.flags, []);
  assert.equal(settings.model, 'opus');
  assert.equal(settings.unsure.length, 1);
  // A plain prompt with no flag-like word is not a doubt.
  assert.deepEqual(readArguments('--resume abc fix the bug'.split(' '), { exact: false }).unsure, []);
  // The real argument vector keeps the prompt in one piece, and flags after it are flags.
  const exact = readArguments(['what does --dangerously-skip-permissions do', '--agent', 'x'], { exact: true });
  assert.equal(exact.permission.bypass, false);
  assert.deepEqual(exact.flags, ['--agent', 'x']);
});

test('inline JSON in --settings or --mcp-config is not carried: it may hold credentials', () => {
  for (const args of [
    ['--settings', '{"env":{"ANTHROPIC_API_KEY":"sk-x"}}'],
    ['--settings={"env":{"ANTHROPIC_API_KEY":"sk-x"}}'],
    ['--mcp-config', '/ok.json', '{"headers":{"Authorization":"Bearer sk-x"}}'],
  ]) {
    const read = readArguments(args, { exact: true });
    assert.deepEqual(read.flags, []);
    assert.equal(read.unsure.length, 1);
    assert.ok(!JSON.stringify(read).includes('sk-x'));
  }
  assert.deepEqual(readArguments(['--settings', '/s.json'], { exact: true }).flags, ['--settings', '/s.json']);
});

test('arguments after -- are a prompt', () => {
  assert.deepEqual(readArguments(['--agent', 'x', '--', '--settings', 'y'], { exact: true }).flags, ['--agent', 'x']);
});

test('the session is the nearest ancestor that runs claude, also through node', () => {
  const rows = {
    30: [20, ['/bin/zsh', '-c', 'node launch.mjs']],
    20: [10, ['claude', '--resume', 'abc']],
    10: [1, ['-zsh']],
  };
  assert.deepEqual(findClaude(30, table(rows)), { pid: 20, args: ['--resume', 'abc'], exact: false });
  const viaNode = { 5: [4, ['zsh']], 4: [1, ['node', '/opt/bin/claude', '--model', 'opus'], true] };
  assert.deepEqual(findClaude(5, table(viaNode)), { pid: 4, args: ['--model', 'opus'], exact: true });
  assert.equal(findClaude(5, table({ 5: [1, ['zsh']] })), undefined);
  assert.equal(findClaude(5, table({})), undefined);
});

test('the description puts identity, flags and permission together', () => {
  const rows = { 7: [6, ['zsh']], 6: [1, ['claude', '--dangerously-skip-permissions', '--settings', '/s.json', '--model', 'opus']] };
  const launch = describeLaunch({
    env: { HOME: '/profiles/work', CLAUDE_CONFIG_DIR: '/profiles/work/.claude', GH_TOKEN: 'x' },
    accountHome: '/Users/me',
    startPid: 7,
    readProcess: table(rows),
    carry: ['MISSING'],
  });
  assert.deepEqual(launch, {
    env: { HOME: '/profiles/work', CLAUDE_CONFIG_DIR: '/profiles/work/.claude' },
    ownIdentity: ['HOME', 'CLAUDE_CONFIG_DIR'],
    flags: ['--settings', '/s.json'],
    model: 'opus',
    effort: null,
    permission: { bypass: true, flags: ['--dangerously-skip-permissions'] },
    master: { sessionId: null },
    unsure: ['MISSING (--carry) is not set in this session: not carried'],
  });
});

test('the master session id comes from CLAUDE_CODE_SESSION_ID, and is null when unset or malformed', () => {
  const launchWith = (id) =>
    describeLaunch({ env: { CLAUDE_CODE_SESSION_ID: id }, accountHome: '/Users/me', startPid: 9, readProcess: table({}) });
  const id = 'c9be4707-691d-4bf6-873a-532e446108b7';
  assert.deepEqual(launchWith(id).master, { sessionId: id });
  assert.deepEqual(launchWith(undefined).master, { sessionId: null });
  assert.deepEqual(launchWith('a b; rm').master, { sessionId: null });
  assert.equal(launchWith(id).env.CLAUDE_CODE_SESSION_ID, undefined);
});

test('with no claude ancestor the description says so and still gives the identity', () => {
  const launch = describeLaunch({ env: { CLAUDE_CONFIG_DIR: '/c' }, accountHome: '/Users/me', startPid: 9, readProcess: table({}) });
  assert.deepEqual(launch.env, { CLAUDE_CONFIG_DIR: '/c' });
  assert.equal(launch.unsure.length, 1);
});

test('the command prints JSON and never a variable it was not asked for', () => {
  const out = execFileSync('node', [SCRIPT], {
    encoding: 'utf8',
    env: { PATH: process.env.PATH, HOME: '/profiles/work', CLAUDE_CONFIG_DIR: '/profiles/work/.claude', GH_TOKEN: 'secret-value' },
  });
  const launch = JSON.parse(out);
  assert.equal(launch.env.CLAUDE_CONFIG_DIR, '/profiles/work/.claude');
  assert.ok(!out.includes('secret-value'));
  assert.ok(!('PATH' in launch.env));
});

test('the command refuses a credential in --carry and an unknown option', () => {
  for (const args of [['--carry', 'MY_API_KEY'], ['--nope']]) {
    const run = spawnSync('node', [SCRIPT, ...args], { encoding: 'utf8' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /^\[session-hub\] launch: /);
    assert.equal(run.stdout, '');
  }
});

test("a host's stream-json protocol flags (Orca's chat launch) are dropped without doubts", () => {
  const args = [
    '--output-format', 'stream-json', '--verbose', '--input-format', 'stream-json',
    '--permission-prompt-tool=stdio', '--setting-sources=user,project,local', '--include-partial-messages',
    '--replay-user-messages', '--add-dir=/Users/me/Library/Application', 'Support/orca/x',
    '--plugin-dir=/Applications/Orca.app/plugin', '--bg-pty-host', '/tmp/cc-daemon-501/x/pty/1.sock',
  ];
  const read = readArguments(args, { exact: false });
  assert.deepEqual(read.unsure, []);
  assert.deepEqual(read.flags, ['--setting-sources=user,project,local', '--plugin-dir=/Applications/Orca.app/plugin']);
  assert.deepEqual(read.permission, { bypass: false, flags: [] });
});

test("Orca's per-agent view plugin is the host's own: dropped without doubts, also split on spaces", () => {
  const split = [
    '--dangerously-skip-permissions', '--plugin-dir', '/Users/me/Library/Application',
    'Support/orca/claude-agent-view/642a63bedcb512dad48c/orca-agent-view', '--settings', '/p/settings.json',
  ];
  const read = readArguments(split, { exact: false });
  assert.deepEqual(read.unsure, []);
  assert.deepEqual(read.flags, ['--settings', '/p/settings.json']);
  assert.deepEqual(read.permission, { bypass: true, flags: ['--dangerously-skip-permissions'] });

  const exact = readArguments(
    ['--plugin-dir', '/Users/me/Library/Application Support/orca/claude-agent-view/abc/orca-agent-view', '--plugin-dir', '/p/mine'],
    { exact: true },
  );
  assert.deepEqual(exact.unsure, []);
  assert.deepEqual(exact.flags, ['--plugin-dir', '/p/mine']);

  const inline = readArguments(['--plugin-dir=/home/me/.config/orca/claude-agent-view/abc/orca-agent-view'], { exact: true });
  assert.deepEqual(inline.flags, []);
});

test("Orca's view plugin takes only the words of its path: a prompt after it stays a prompt", () => {
  const read = readArguments(
    ['--plugin-dir', '/Users/me/Library/Application', 'Support/orca/claude-agent-view/x/orca-agent-view', 'fix', 'it', '--model', 'opus'],
    { exact: false },
  );
  assert.deepEqual(read.flags, []);
  assert.equal(read.model, undefined);
  assert.equal(read.unsure.length, 1);
  assert.match(read.unsure[0], /may be a prompt or more flags/);
  const inline = readArguments(['--plugin-dir=/Users/me/Library/Application', 'Support/orca/claude-agent-view/x/orca-agent-view', 'hello'], { exact: false });
  assert.deepEqual(inline.flags, []);
  assert.deepEqual(inline.unsure, []);
});

test('own identity: the variables that choose an account, not XDG folders, nor Orca\'s own config folder', () => {
  const describe = (env, carry = []) =>
    describeLaunch({ env, accountHome: '/Users/me', startPid: 9, carry, readProcess: table({}) }).ownIdentity;
  assert.deepEqual(describe({ XDG_CONFIG_HOME: '/Users/me/.config' }), []);
  assert.deepEqual(describe({ CLAUDE_CONFIG_DIR: '/Users/me/.claude', ORCA_CLAUDE_CONFIG_DIR: '/Users/me/.claude' }), []);
  assert.deepEqual(describe({ CLAUDE_CONFIG_DIR: '/p/work/.claude', ORCA_CLAUDE_CONFIG_DIR: '/Users/me/.claude' }), ['CLAUDE_CONFIG_DIR']);
  assert.deepEqual(describe({ CLAUDE_CONFIG_DIR: '/p/work/.claude' }), ['CLAUDE_CONFIG_DIR']);
  assert.deepEqual(describe({ HOME: '/p/work', SHALLOW_PROFILE: 'work' }), ['HOME', 'SHALLOW_PROFILE']);
  assert.deepEqual(describe({ HOME: '/Users/me', MY_ACCOUNT: 'w' }, ['MY_ACCOUNT']), ['MY_ACCOUNT']);
});
