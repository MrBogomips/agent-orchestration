import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readRole } from './role.mjs';

test('no role variable: the session has no role', () => {
  assert.deepEqual(readRole({}), { kind: 'none' });
});

test('none and master values are not a child', () => {
  for (const value of ['none', ' Master ', '']) assert.deepEqual(readRole({ role: value }), { kind: 'none' }, value);
});

test('a child reads its master, root, handoff and record', () => {
  const role = readRole({
    role: ' Child ',
    master: ' hub ',
    masterRef: ' 8f2c1a ',
    masterSessionId: ' 0d9bc5aa-1111-2222-3333-444455556666 ',
    scopeRoot: '/r/product',
    handoff: '/h/t42.md',
    registry: '/c/children.json',
  });
  assert.deepEqual(role, {
    kind: 'child',
    master: 'hub',
    masterRef: '8f2c1a',
    masterSessionId: '0d9bc5aa-1111-2222-3333-444455556666',
    scopeRoot: '/r/product',
    handoff: '/h/t42.md',
    registry: '/c/children.json',
    raw: ' Child ',
  });
});

test('an unknown role value is no role, keeping the value it had', () => {
  const role = readRole({ role: 'chlid', master: 'hub', scopeRoot: '/r' });
  assert.deepEqual(role, { kind: 'none', raw: 'chlid' });
});

test('a garbage role value never throws', () => {
  for (const value of ['  ', 'CHILD!', '\u0000', 'child child', '42']) {
    assert.equal(readRole({ role: value }).kind, 'none', JSON.stringify(value));
  }
});

test('a child without a master is still a child', () => {
  const role = readRole({ role: 'child' });
  assert.equal(role.kind, 'child');
  assert.equal(role.master, undefined);
});

test('a child started before the master pin has neither its ref nor its session id', () => {
  const role = readRole({ role: 'child', master: 'hub', masterRef: ' ', masterSessionId: '' });
  assert.equal(role.masterRef, undefined);
  assert.equal(role.masterSessionId, undefined);
});

test('a leftover SESSION_HUB_GUARDS value changes nothing', () => {
  assert.deepEqual(readRole({ role: 'child', master: 'hub', guards: 'off' }), readRole({ role: 'child', master: 'hub' }));
});

test('the result is frozen', () => {
  assert.ok(Object.isFrozen(readRole({ role: 'child' })));
  assert.ok(Object.isFrozen(readRole({ role: 'x' })));
  assert.ok(Object.isFrozen(readRole({})));
});
