#!/usr/bin/env node
// The terminal views of model-router for the documentation, printed by the plugin's own code from the demo log of the
// user manual, so they always show the released version. The log is written to a temporary folder at a fixed time: the
// configuration folder of the machine that builds the site is never read. It runs as a process of its own, because the
// plugin's scripts find their files next to themselves and the site's build would move them.
//
// Usage: node usage-rows.mjs '{"help":true}' | '{"tab":"models","window":"7d","level":"user","days":7}'
// Prints a JSON array of rows, { text, tone?, segments? }.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compact } from '../../model-router/scripts/compact.mjs';
import { readUsage } from '../../model-router/scripts/usage.mjs';
import { helpText, tabRows } from '../../model-router/lib/usage-view.mjs';

const DEMO_EVENTS = fileURLToPath(new URL('../../docs/manual/tools/demo-events.mjs', import.meta.url));
const NOW = Date.parse('2026-12-18T17:00:00Z');
const DAY = 86400000;
/** The width of the view where no pane fits: the text a session prints. */
const COLUMNS = 80;

/** The view's data after `days` days of use (all of the demo log, six weeks, when it is not given). */
async function usageAfter(days) {
  const configDir = mkdtempSync(join(tmpdir(), 'site-usage-'));
  try {
    // The demo log ends at the current time: a fixed clock gives the same log on every build.
    execFileSync(process.execPath, ['--import', `data:text/javascript,Date.now=()=>${NOW}`, DEMO_EVENTS, configDir], { stdio: ['ignore', 'ignore', 'inherit'] });
    const file = join(configDir, 'model-router', 'events.jsonl');
    const records = readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
    const kept = days ? records.filter((record) => Date.parse(record.ts) > NOW - days * DAY) : records;
    writeFileSync(file, `${kept.map((record) => JSON.stringify(record)).join('\n')}\n`);
    const project = kept.find((record) => record.type === 'spawn' && record.project.root.endsWith('/product'))?.project ?? null;
    const session = kept.findLast((record) => record.type === 'spawn')?.session ?? null;
    compact({ configDir, now: NOW });
    return await readUsage({ configDir, now: NOW, input: { project, session }, compactor: async () => null });
  } finally {
    rmSync(configDir, { recursive: true, force: true });
  }
}

/** The rows of `/model-router help`, or of a tab: `days` is how long the plugin has been in use. */
export async function rowsOf({ help, tab, window = '7d', level = 'user', days }) {
  if (help) return helpText().split('\n').map((text) => ({ text }));
  const status = { routing: true, routeSubagents: true, measuring: true, adapt: false };
  return tabRows(await usageAfter(days), { tab, window, level, status }, COLUMNS);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.stdout.write(JSON.stringify(await rowsOf(JSON.parse(process.argv[2] ?? '{}'))));
}
