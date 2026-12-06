#!/usr/bin/env node
/* ============================================================
   agent/snapshots/cli.mjs — the snapshot store (Track M S2)

     node agent/snapshots/cli.mjs acquire --mock --all            # the scripted responder (default)
     node agent/snapshots/cli.mjs acquire --live --celex 32016R0679
     node agent/snapshots/cli.mjs verify [--twice]                # objects, chains, indexes, runs
     node agent/snapshots/cli.mjs history --celex 32016R0679      # every line, as written
     node agent/snapshots/cli.mjs diff --celex 32016R0679 [--lane eng|sparql] [--query relations-v1]
     node agent/snapshots/cli.mjs void --run <run_id> --reason "…"

   --root DIR chooses the store. By default a live run's store is
   agent/records/snapshots/ and a mock run's agent/records/snapshots-mock/,
   both inside agent/records/, which .gitignore excludes: nothing here
   is committed, and nothing here is pushed (pushing is S5's; 6 Dec
   2026: S5's record job is disabled while the reuse terms are
   undecided — docs/REGULATORY-MAINTENANCE-WORKFLOW.md). The
   other commands read the live store unless --mock or --root says
   otherwise.

   `acquire` is the Cellar agent of S1 handed a history: records to
   agent/records/<trace_id>.jsonl, the trace to
   agent/observability/runs/, the bytes and the history to the store.
   `diff` and `verify` read only. Nothing here writes to data/.
   ============================================================ */

import { join } from 'node:path';
import { Tracer } from '../observability/tracer.mjs';
import { JsonlSink } from '../observability/sink.mjs';
import { HttpTransport } from '../scout/transport.mjs';
import { RecordStore } from '../scout/store.mjs';
import { CELLAR_AGENT, LIVE_LIMITS, LIVE_OPTIONS } from '../cellar/acquire.mjs';
import { MOCK_LIMITS, MOCK_OPTIONS, cellarResponder } from '../cellar/fixtures.mjs';
import { SnapshotStore, DEFAULT_SNAPSHOT_ROOT, SPARQL_LANE } from './store.mjs';
import { acquire, diffOfLine, voidRun } from './record.mjs';
import { verifyStore } from './verify.mjs';
import { celexKey } from '../schemas/contracts/document-snapshot.mjs';

const argv = process.argv.slice(2);
const cmd = argv[0];
const has = (f) => argv.includes(f);
const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
const out = (s = '') => process.stdout.write(`${s}\n`);
const live = cmd === 'acquire' ? has('--live') : !has('--mock');
const root = val('--root') ?? (live ? DEFAULT_SNAPSHOT_ROOT : join(DEFAULT_SNAPSHOT_ROOT, '..', 'snapshots-mock'));
const store = new SnapshotStore({ root });

const USAGE = 'usage: node agent/snapshots/cli.mjs acquire [--mock|--live] (--all | --celex <CELEX> …) [--root DIR]\n'
  + '       node agent/snapshots/cli.mjs verify [--twice] · history --celex <CELEX> · diff --celex <CELEX> [--lane eng|sparql] [--query <id>] · void --run <id> --reason "…"';

function printVerify(v) {
  out(`  ${v.ok ? 'VERIFIED' : 'FAILED'} — ${v.counts.objects} object(s), ${v.counts.histories} history(ies), ${v.counts.lines} line(s) (${v.counts.voids} void), ${v.counts.indexes} index(es), ${v.counts.runs} run(s)`);
  for (const e of v.errors) out(`    ✗ ${e}`);
  out(`  store ${v.store_digest}\n  digest ${v.digest}`);
}

function printDiff(d) {
  const what = d.kind === 'sparql' ? d.query_id : `${d.language} ${d.format}`;
  out(`  ${d.celex} ${what}: ${d.comparison}${d.bytes_changed === null ? '' : ` (bytes ${d.bytes_changed ? 'changed' : 'identical'})`}`);
  if (d.previous_snapshot_id) out(`    ${d.previous_snapshot_id} → ${d.current_snapshot_id}`);
  for (const c of d.article_changes ?? []) out(`    ${c.change.padEnd(13)} ${c.article}`);
  for (const r of d.rows_added ?? []) out(`    row added    ${JSON.stringify(r)}`);
  for (const r of d.rows_removed ?? []) out(`    row removed  ${JSON.stringify(r)}`);
  out(`    ${d.note}`);
}

try {
  if (cmd === 'acquire') {
    const all = has('--all');
    const celex = argv.flatMap((a, i) => (a === '--celex' && argv[i + 1] ? [argv[i + 1]] : []));
    if (!all && !celex.length) { out(USAGE); process.exit(2); }
    const transport = live ? new HttpTransport(LIVE_LIMITS) : new HttpTransport(MOCK_LIMITS, { request: cellarResponder() });
    const tracer = new Tracer({ service: 'eu-digital-policy', sink: new JsonlSink(), attributes: { agent: CELLAR_AGENT } });
    out(live ? '\n  LIVE — asking the Publications Office (publications.europa.eu only). Read-only.' : '\n  MOCK — the scripted responder. Every host is .invalid and every record is simulated.');
    out(`  store ${root}\n`);
    const r = await acquire({
      tracer, transport, records: new RecordStore({ allowSimulated: !live }), store,
      options: live ? LIVE_OPTIONS : MOCK_OPTIONS, celex, all, mode: live ? 'live' : 'mock',
    });
    for (const d of r.diffs) printDiff(d);
    out();
    for (const g of r.history.gaps) out(`  GAP ${g.celex} ${g.discriminator}: ${g.what_is_missing}${g.last_known_sha256 ? `\n    last known ${g.last_known_sha256} — carried forward, not current` : ''}`);
    out(`  run ${r.run_id} · ${r.snapshots.length} snapshot(s) · ${r.gaps.length} gap(s) · ${r.run.written ? `recorded ${r.run.run}` : 'already recorded: nothing written'}`);
    out(`  records agent/records/${r.trace_id}.jsonl`);
    out('  No text was read for its meaning, and data/ was not written to.\n');
  } else if (cmd === 'verify') {
    const v = verifyStore(store);
    printVerify(v);
    if (has('--twice')) {
      const w = verifyStore(store);
      printVerify(w);
      out(`  ${w.digest === v.digest ? 'the same outcome twice' : 'TWO DIFFERENT OUTCOMES'}`);
      if (w.digest !== v.digest) process.exitCode = 1;
    }
    if (!v.ok) process.exitCode = 1;
  } else if (cmd === 'history') {
    const celex = val('--celex');
    if (!celex) { out(USAGE); process.exit(2); }
    for (const [, , rel] of store.histories().filter(([c]) => c === celexKey(celex))) {
      out(`  ${rel}`);
      for (const { line } of store.readLines(rel)) {
        out(line.line_type === 'void'
          ? `    void   run ${line.run_id} voids ${line.voids_run_id}: ${line.reason}`
          : `    check  run ${line.run_id}  ${line.retrieved_at}  ${line.query_id ?? line.format}  ${line.sha256}  ${line.structure ?? ''}`);
      }
    }
  } else if (cmd === 'diff') {
    const celex = val('--celex');
    if (!celex) { out(USAGE); process.exit(2); }
    const lanes = val('--lane') ? [val('--lane')] : ['eng', 'ita', 'fra', SPARQL_LANE];
    let any = false;
    for (const lane of lanes) {
      const lines = SnapshotStore.effective(store.history(celex, lane));
      const keys = [...new Set(lines.map((l) => `${l.format}|${l.query_id}|${l.simulated}`))];
      for (const k of keys) {
        const of = lines.filter((l) => `${l.format}|${l.query_id}|${l.simulated}` === k && (!val('--query') || l.query_id === val('--query')));
        if (!of.length) continue;
        printDiff(diffOfLine(store, of[of.length - 1]));
        any = true;
      }
    }
    if (!any) out(`  no check of ${celex} in ${root}`);
  } else if (cmd === 'void') {
    const run_id = val('--run');
    const reason = val('--reason');
    if (!run_id || !reason) { out(USAGE); process.exit(2); }
    const at = new Date().toISOString();
    const r = voidRun(store, { run_id, by_run_id: `void-${Date.now().toString(16)}`, reason, at });
    out(`  ${r.written ? `voided ${run_id} in ${r.histories.length} history(ies); nothing deleted` : 'already recorded: nothing written'}`);
  } else {
    out(USAGE);
    process.exitCode = 2;
  }
} catch (err) {
  out(`  failed: ${err.message}`);
  process.exitCode = 1;
}
