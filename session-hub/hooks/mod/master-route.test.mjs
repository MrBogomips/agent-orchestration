import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readRole } from './role.mjs';
import { liveMaster, recipientName, recipientRef, routeSend } from './master-route.mjs';

const child = readRole({ role: 'child', master: 'hub' });
const PASS = { deliver: true };

test('recipientName drops a trailing ref', () => {
  assert.equal(recipientName('hub [8f2c1a]'), 'hub');
  assert.equal(recipientName('  hub  '), 'hub');
  assert.equal(recipientName('my session [ab12]'), 'my session');
  assert.equal(recipientName('uds:/tmp/cc-socks/1.sock'), 'uds:/tmp/cc-socks/1.sock');
});

test('outside a child, every send passes through', () => {
  assert.deepEqual(routeSend({ role: readRole({}), to: 'anyone' }), PASS);
  assert.deepEqual(routeSend({ role: readRole({ role: 'master' }), to: 'hub' }), PASS);
});

test('an unknown role is no role: the send passes through', () => {
  assert.deepEqual(routeSend({ role: readRole({ role: 'chlid', master: 'hub' }), to: 'hub' }), PASS);
});

const toMaster = (to, sessionId) => ({ deliver: true, toMaster: true, ...(to ? { to } : {}), ...(sessionId ? { sessionId } : {}) });

test('a message to the master, by name or name and ref, is routed to the master', () => {
  assert.deepEqual(routeSend({ role: child, to: 'hub' }), toMaster('hub'));
  assert.deepEqual(routeSend({ role: child, to: 'hub [8f2c1a]' }), toMaster('hub'));
});

test('a message to a sibling passes through unchanged, never refused', () => {
  assert.deepEqual(routeSend({ role: child, to: 't43-docs' }), PASS);
});

test('a socket or bridge address passes through unchanged', () => {
  for (const to of ['uds:/tmp/cc-socks/70368.sock', 'bridge:session_123']) assert.deepEqual(routeSend({ role: child, to }), PASS, to);
});

test('a name that only contains the master name is not the master', () => {
  assert.deepEqual(routeSend({ role: child, to: 'hub2' }), PASS);
  assert.deepEqual(routeSend({ role: child, to: 'HUB' }), PASS);
});

test('the session own subagents and its main loop pass through', () => {
  assert.deepEqual(routeSend({ role: child, to: 'a1b2' }), PASS);
  assert.deepEqual(routeSend({ role: child, to: 'main' }), PASS);
});

test('a child with no SESSION_HUB_MASTER passes every send through', () => {
  assert.deepEqual(routeSend({ role: readRole({ role: 'child' }), to: 'hub' }), PASS);
});

test('an empty or missing recipient passes through, for the engine to answer', () => {
  assert.deepEqual(routeSend({ role: child, to: '' }), PASS);
  assert.deepEqual(routeSend({ role: child, to: undefined }), PASS);
});

test('a name with a ref is routed to the bare name, so a foreign ref cannot pick another session', () => {
  assert.deepEqual(routeSend({ role: child, to: 'hub [ffffff]' }), toMaster('hub'));
});

test('the result is frozen', () => {
  assert.ok(Object.isFrozen(routeSend({ role: child, to: 'hub' })));
  assert.ok(Object.isFrozen(routeSend({ role: child, to: 'sibling' })));
});

// The master pinned by ref and session id (#97): `hub-a8` [0d9bc5] renamed to `CTX-Reviewing` after the spawn.
const SESSION = '0d9bc5aa-1111-2222-3333-444455556666';
const pinned = readRole({ role: 'child', master: 'hub-a8', masterRef: '0d9bc5', masterSessionId: SESSION });
const refOnly = readRole({ role: 'child', master: 'hub-a8', masterRef: '0d9bc5' });
const renamed = [{ name: 'other', ref: 'aaaaaa' }, { name: 'CTX-Reviewing', ref: '0d9bc5' }];

test('recipientRef reads a trailing ref', () => {
  assert.equal(recipientRef('hub [8f2c1a]'), '8f2c1a');
  assert.equal(recipientRef('hub'), undefined);
});

test('liveMaster is the live session that holds the master ref', () => {
  assert.deepEqual(liveMaster(pinned, renamed), { name: 'CTX-Reviewing', ref: '0d9bc5' });
  assert.equal(liveMaster(pinned, [{ name: 'other', ref: 'aaaaaa' }]), undefined);
  assert.equal(liveMaster(pinned, undefined), undefined);
  assert.equal(liveMaster(child, renamed), undefined);
});

test('after a rename, the stale name still reaches the master, by session id and its current name', () => {
  assert.deepEqual(routeSend({ role: pinned, to: 'hub-a8', live: renamed }), toMaster('CTX-Reviewing', SESSION));
  assert.deepEqual(routeSend({ role: refOnly, to: 'hub-a8', live: renamed }), toMaster('CTX-Reviewing'));
});

test('the new name, with or without the ref, reaches the master', () => {
  assert.deepEqual(routeSend({ role: pinned, to: 'CTX-Reviewing [0d9bc5]', live: renamed }), toMaster('CTX-Reviewing', SESSION));
  assert.deepEqual(routeSend({ role: pinned, to: 'CTX-Reviewing', live: renamed }), toMaster('CTX-Reviewing', SESSION));
  assert.deepEqual(routeSend({ role: refOnly, to: 'CTX-Reviewing', live: renamed }), toMaster('CTX-Reviewing'));
});

test('a bare ref of the master reaches the master', () => {
  assert.deepEqual(routeSend({ role: pinned, to: '0d9bc5', live: renamed }), toMaster('CTX-Reviewing', SESSION));
  assert.deepEqual(routeSend({ role: pinned, to: '0d9bc5' }), toMaster(undefined, SESSION));
});

test('any name with the master ref reaches the master', () => {
  assert.deepEqual(routeSend({ role: refOnly, to: 'whatever [0d9bc5]', live: renamed }), toMaster('CTX-Reviewing'));
});

test('a foreign ref, bare or with a name, passes through unchanged', () => {
  for (const to of ['aaaaaa', 'other [aaaaaa]', 'other']) assert.deepEqual(routeSend({ role: pinned, to, live: renamed }), PASS, to);
});

test('with the master not live, a pinned child tries its session id only: another session may hold the name', () => {
  assert.deepEqual(routeSend({ role: pinned, to: 'hub-a8', live: [] }), toMaster(undefined, SESSION));
  assert.deepEqual(routeSend({ role: pinned, to: 'hub-a8', live: [{ name: 'hub-a8', ref: 'ffffff' }] }), toMaster(undefined, SESSION));
});

test('a child without the session id still falls back to the name it was given', () => {
  assert.deepEqual(routeSend({ role: refOnly, to: 'hub-a8', live: [] }), toMaster('hub-a8'));
});

test('without the ref, the current name of the master is not known: the send passes through unchanged', () => {
  assert.deepEqual(routeSend({ role: child, to: 'CTX-Reviewing', live: renamed }), PASS);
});
