#!/usr/bin/env node
/* ============================================================
   agent/cellar/cli.mjs

     node agent/cellar/cli.mjs --mock --all            # the scripted responder (default), every CELEX
     node agent/cellar/cli.mjs --live --celex 32016R0679 --dry
     node agent/cellar/cli.mjs --live --all            # every CELEX on the watchlist, live
     node agent/cellar/cli.mjs --watchlist             # print the derived watchlist and its findings; asks nothing

   --mock is the default: a run that asks the Publications Office
   something should be asked for in as many words. --celex may be
   repeated; each must be on the watchlist derived from data/.
   --dry stores nothing; otherwise records go to agent/records/ and
   the trace to agent/observability/runs/, both git-ignored. No bytes
   of any document are kept: their length and SHA-256 are in the
   records. Nothing is written to data/, and this agent has no code
   path that could.
   ============================================================ */

import { Tracer } from '../observability/tracer.mjs';
import { JsonlSink, MemorySink } from '../observability/sink.mjs';
import { HttpTransport } from '../scout/transport.mjs';
import { RecordStore, MemoryRecordStore } from '../scout/store.mjs';
import { CellarAgent, CELLAR_AGENT, LIVE_LIMITS, LIVE_OPTIONS } from './acquire.mjs';
import { cellarResponder, MOCK_LIMITS, MOCK_OPTIONS } from './fixtures.mjs';
import { deriveWatchlist, loadData } from './watchlist.mjs';

const argv = process.argv.slice(2);
const has = (f) => argv.includes(f);
const out = (s = '') => process.stdout.write(`${s}\n`);
const live = has('--live');
const dry = has('--dry');
const all = has('--all');
const celex = argv.flatMap((a, i) => (a === '--celex' && argv[i + 1] ? [argv[i + 1]] : []));

if (has('--watchlist')) {
  const wl = deriveWatchlist(loadData());
  out(`  WATCHLIST — ${wl.entries.length} CELEX, derived from data/ on this run, never saved`);
  for (const e of wl.entries) out(`    ${e.celex.padEnd(18)} ${e.from.map((f) => `${f.kind}:${f.id}`).join(', ')}`);
  out(`  FINDINGS — ${wl.findings.length}, reported and not resolved`);
  for (const f of wl.findings) out(`    ${f.kind}  ${f.instrument ?? f.source ?? f.celex}  ${JSON.stringify(f.source_celex ?? f.url ?? '')}`);
  process.exit(0);
}

if (!all && !celex.length) {
  out('usage: node agent/cellar/cli.mjs [--mock | --live] (--all | --celex <CELEX> …) [--dry]   ·   --watchlist');
  process.exit(2);
}

const transport = live
  ? new HttpTransport(LIVE_LIMITS)
  : new HttpTransport(MOCK_LIMITS, { request: cellarResponder() });
const store = dry ? new MemoryRecordStore({ allowSimulated: !live }) : new RecordStore({ allowSimulated: !live });
const tracer = new Tracer({ service: 'eu-digital-policy', sink: dry ? new MemorySink({ strict: true }) : new JsonlSink(), attributes: { agent: CELLAR_AGENT } });
const agent = new CellarAgent({ tracer, transport, store, options: live ? LIVE_OPTIONS : MOCK_OPTIONS });

out();
out(live
  ? '  LIVE — asking the Publications Office (publications.europa.eu only). Read-only.'
  : '  MOCK — the scripted responder. Every host is .invalid and every record is marked simulated.');
out(`  ${all ? 'every CELEX on the watchlist' : celex.join(', ')}${dry ? ' · dry run, nothing stored' : ''}`);
out();

try {
  const r = await agent.run({ celex, all });
  out('  SNAPSHOTS');
  if (!r.snapshots.length) out('    none');
  for (const s of r.snapshots) {
    const what = s.kind === 'sparql' ? `${s.request.query_id}, ${s.rows.length} row(s)` : `${s.language} ${s.format}`;
    out(`    ${s.celex.padEnd(18)} ${what.padEnd(28)} HTTP ${s.http_status}  ${String(s.byte_length).padStart(9)} B  ${s.sha256}`);
    if (s.kind === 'manifestation') {
      for (const d of s.redirects) out(`      ${d.status} → ${d.location}${d.upgraded_to_https ? '  (fetched over https)' : ''}`);
      out(`      ${s.manifestation_uri}`);
    }
  }
  out();
  out('  GAPS');
  if (!r.gaps.length) out('    none');
  for (const g of r.gaps) out(`    ${g.gap_id}  ${g.what_is_missing}\n      ${g.why_open}`);
  out();
  if (r.watchlist.findings.length) out(`  ${r.watchlist.findings.length} watchlist finding(s), reported and not resolved (--watchlist lists them)`);
  out(`  ${r.targets.length} CELEX · ${r.snapshots.length} snapshot(s) · ${r.gaps.length} gap(s) · trace ${r.trace_id}`);
  out(dry ? '  nothing stored (--dry)' : `  records agent/records/${r.trace_id}.jsonl`);
  out('  No text was read, nothing is said to be unchanged, and data/ was not written to.');
  out();
} catch (err) {
  out(`  the run failed: ${err.message}`);
  process.exitCode = 1;
}
