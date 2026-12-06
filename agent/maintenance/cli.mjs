#!/usr/bin/env node
/* ============================================================
   agent/maintenance/cli.mjs — Track M automation S4

     node agent/maintenance/cli.mjs monitor --as-of YYYY-MM-DD [--root DIR] [--simulated] [--write]

   `monitor` prints the monitoring document (agent/maintenance/monitor.mjs)
   for data/ and the snapshot store (agent/snapshots/store.mjs; --root
   chooses another store). `--write` rewrites docs/REGULATORY-MONITOR.md,
   the generated file of docs/DOCUMENTATION-ARCHITECTURE.md §4; nothing
   else here writes. By the author's decision (docs/ROADMAP-v2.md §8,
   «Track M automation S4: the monitoring document») no generated copy is
   committed while the store is local and git-ignored.

   There is no verb that plans, previews or decides from the command
   line: agent/maintenance/plan.mjs and preview.mjs are run by their
   suite only, until S5 schedules anything and the author activates it.
   (6 Dec 2026, Track M automation S5: plan.mjs is also run by
   agent/maintenance/schedule/assess.mjs — composed, never applied — and
   preview.mjs by schedule/propose.mjs, which is off unless the owner
   sets a variable, and builds bundles in a temporary clone even then.
   This file still has no such verb. docs/REGULATORY-MAINTENANCE-WORKFLOW.md.)
   ============================================================ */

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { REPO_ROOT } from '../implement/baseline.mjs';
import { SnapshotStore, DEFAULT_SNAPSHOT_ROOT } from '../snapshots/store.mjs';
import { loadData } from '../cellar/watchlist.mjs';
import { renderMonitor } from './monitor.mjs';

export const MONITOR_PATH = 'docs/REGULATORY-MONITOR.md';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const value = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] ?? null : null; };

const [verb] = args;
if (verb !== 'monitor') {
  process.stderr.write('usage: node agent/maintenance/cli.mjs monitor --as-of YYYY-MM-DD [--root DIR] [--simulated] [--write]\n');
  process.exit(2);
}
const asOf = value('--as-of');
if (!asOf || !/^\d{4}-\d{2}-\d{2}$/.test(asOf)) {
  process.stderr.write('monitor needs --as-of YYYY-MM-DD: a document with no stated date cannot be told from a stale one.\n');
  process.exit(2);
}
const store = new SnapshotStore({ root: value('--root') ?? DEFAULT_SNAPSHOT_ROOT });
const text = renderMonitor({ db: loadData(), store, asOf, simulated: flag('--simulated') });
if (flag('--write')) {
  writeFileSync(join(REPO_ROOT, MONITOR_PATH), text);
  process.stdout.write(`wrote ${MONITOR_PATH}\n`);
} else {
  process.stdout.write(text);
}
