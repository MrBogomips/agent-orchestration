// Unit tests of the diagram helpers: text lookup, translation and id scoping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagramStrings, scopeIds, stripXmlProlog, translateSvg } from './diagrams.mjs';

const SVG = '<?xml version="1.0"?><!-- note --><svg><title>A  hub</title><defs><marker id="a"/></defs><path marker-end="url(#a)"/><text>master</text><text>42</text></svg>';

test('lists each text once, with spaces collapsed, skipping text without letters', () => {
  assert.deepEqual(diagramStrings(SVG), ['A hub', 'master']);
});

test('translates every text it knows and names the ones it does not', () => {
  const { svg, missing } = translateSvg(SVG, { 'A hub': 'Un hub' });
  assert.match(svg, /<title>Un hub<\/title>/);
  assert.deepEqual(missing, ['master']);
});

test('prefixes ids and their references with the diagram id, without the prolog', () => {
  const svg = scopeIds(stripXmlProlog(SVG), 'd1');
  assert.ok(svg.startsWith('<svg>'));
  assert.match(svg, /id="d1-a"/);
  assert.match(svg, /url\(#d1-a\)/);
});
