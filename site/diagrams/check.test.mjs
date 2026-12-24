// Unit tests of the diagrams' check on small diagrams, and the check of the site's own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagramProblems } from './check.mjs';
import { DIAGRAMS } from './index.mjs';
import { arrow, box, say, words } from './parts.mjs';

const diagram = (parts) => ({
  d: {
    title: ['A hub', 'Un hub'],
    description: ['A master and its children.', 'Un master e le sue figlie.'],
    across: { size: [680, 100], parts },
    down: { size: [340, 100], parts: [] },
  },
});

test("the site's diagrams pass", () => {
  assert.deepEqual(diagramProblems(DIAGRAMS), []);
});

test('a text is a string for both languages, or a pair', () => {
  assert.equal(say('master', 'it'), 'master');
  assert.equal(say(['You', 'Tu'], 'it'), 'Tu');
  assert.equal(say(['You', 'Tu'], 'en'), 'You');
  assert.deepEqual(diagramProblems(diagram([box([0, 0, 100, 50], ['You', 'Tu'], ['api'])])), []);
});

test('reports a text without its Italian', () => {
  const says = 'is not a text or a pair [English, Italian]';
  assert.deepEqual(diagramProblems(diagram([box([0, 0, 100, 50], ['You', '']), words(10, 10, ['decides'])])), [
    `diagram d, across: ["You",""] ${says}`,
    `diagram d, across: ["decides"] ${says}`,
  ]);
});

test('reports a part outside the drawing, and a second main box or hot arrow', () => {
  const main = { main: true };
  const hot = { hot: true };
  const problems = diagramProblems(diagram([
    box([600, 0, 100, 50], 'api', [], main), box([0, 0, 100, 50], 'web', [], main),
    arrow([[0, 0], [50, 0]], undefined, hot), arrow([[0, 9], [50, 9]], undefined, hot),
  ]));
  assert.deepEqual(problems, [
    'diagram d, across: a box leaves the drawing at 700, 50',
    'diagram d, across: more than one main box',
    'diagram d, across: more than one hot arrow',
  ]);
});
