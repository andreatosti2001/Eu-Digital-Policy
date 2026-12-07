#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/propose.mjs — the `propose` job, DRY
   (Track M automation S5, S5.1; architecture §C.2, §C.6, §C.7)

     node agent/maintenance/schedule/propose.mjs --switch "<value>" --root STORE --out DIR --as-of YYYY-MM-DD [--simulated]

   OFF BY DEFAULT, AND SAYS SO. `--switch` is the value of the
   repository variable REGULATORY_MAINTENANCE_PROPOSE, which only the
   owner sets and which nobody has set (docs/ROADMAP-v2.md §8, «Track M
   automation S5: the workflow file under .github/», 6 Dec 2026).
   Anything but the exact string `on` — empty, unset, `true`, `ON` —
   is off: the job prints that it is switched off, writes one line to
   --out saying so, and does nothing else.

   WHEN ON, STILL DRY (the same row: «propose dry»). The repository is
   cloned into a TEMPORARY directory (agent/maintenance/preview.mjs
   refuses the repository itself); `assess` runs again there, against
   the clone's data/; for each operation composed, S4's `preview`
   applies it, regenerates, runs the six checks before and after and
   makes ONE commit on `maintenance/<edge id>` declaring its Proposal;
   that branch is written to --out as a git bundle with a manifest. A
   person can fetch the bundle and read it. NOTHING IS PUSHED, NO PULL
   REQUEST IS OPENED, AND THE JOB HOLDS `contents: read` ONLY. The
   release gate's C7 refuses the preview commit — «no Approval
   trailer; no Dispatch-Key trailer» — measured in S4 and again in this
   module's suite. Pushing `maintenance/*` and opening the preview
   pull request are a later session's, after S6.
   *(7 Dec 2026, Track M automation S10, S10.2: built, as a separate
   module — agent/maintenance/schedule/preview-pr.mjs, run by the
   workflow's next step on a live run only, reads these bundles,
   pushes `maintenance/<edge id>` and opens one draft pull request each
   (§8, «Track M automation S10: the preview pull request, the
   permission»). This module still pushes nothing.)*

   It never writes the repository's data/, signs nothing, reads no key
   and records no decision.
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Tracer } from '../../observability/tracer.mjs';
import { JsonlSink } from '../../observability/sink.mjs';
import { RecordStore } from '../../scout/store.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { cloneRepository, preview } from '../preview.mjs';
import { assess } from './assess.mjs';
import { RECORD_AUTHOR } from './record.mjs';

export const PROPOSE_VARIABLE = 'REGULATORY_MAINTENANCE_PROPOSE';
/** The one value that switches the job on. Exact: a near-miss is off. */
export const PROPOSE_ON = 'on';
export const isOn = (value) => value === PROPOSE_ON;

export const OFF_MESSAGE = `propose is switched off: the repository variable ${PROPOSE_VARIABLE} is not «${PROPOSE_ON}». Nothing was cloned, applied, committed or proposed.`;

const safe = (s) => String(s).replace(/[^A-Za-z0-9._-]/g, '_');

/**
 * @param {{switchValue:string|null|undefined, storeRoot:string, out:string, asOf:string, simulated?:boolean,
 *          from?:string, ref?:string, tracer:object, records:object}} a
 *   `from`/`ref`: the repository and commit the temporary clone is made from (this repository's HEAD by default).
 */
export async function propose({ switchValue, storeRoot, out, asOf, simulated = false, from = REPO_ROOT, ref = 'HEAD', tracer, records }) {
  mkdirSync(out, { recursive: true });
  if (!isOn(switchValue)) {
    writeFileSync(join(out, 'propose.json'), `${JSON.stringify({ switched_on: false, message: OFF_MESSAGE, bundles: [] }, null, 2)}\n`);
    return { switched_on: false, message: OFF_MESSAGE, bundles: [] };
  }

  const root = join(mkdtempSync(join(tmpdir(), 'regulatory-propose-')), 'repo');
  const { base } = cloneRepository({ from, into: root, ref });
  const store = new SnapshotStore({ root: storeRoot });
  const { report, plan, planner } = await assess({ tracer, records, store, dataDir: join(root, 'data'), asOf, simulated });

  const run = tracer.startRun({ kind: 'agent', agent: 'proposal-router', task: 'The preview of each composed operation, in a temporary clone; bundled, not pushed.', inputs: { as_of: asOf, simulated } });
  const span = run.startAgent({ agent: 'proposal-router', task: 'preview', name: 'maintenance.apply' });
  const bundles = [];
  try {
    for (const composed of plan.composed) {
      const pv = preview({ root, base, planner, span, composed, asOf, env: RECORD_AUTHOR });
      const file = `${safe(composed.edge.id)}.bundle`;
      execFileSync('git', ['bundle', 'create', '-q', join(out, file), pv.branch, `^${base}`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      bundles.push({
        bundle: file, branch: pv.branch, base, commit: pv.commit, proposal_id: pv.proposal.proposal_id, proposal_sha256: pv.fingerprint, change_id: composed.change?.change_id ?? null,
        files: pv.produced, unexpected_check_failures: pv.checks.delta.flatMap((d) => d.unexpected),
        pushed: false, pull_request: null,
      });
    }
    span.end({ status: 'ok' });
    run.end({ status: 'ok', outputs: { bundles: bundles.length } });
  } catch (err) {
    span.error(err, { fatal: true });
    span.end({ status: 'failed' });
    run.end({ status: 'failed' });
    throw err;
  }
  const result = { switched_on: true, base, composed: report.counts.composed, refused: report.refused, bundles, message: `${bundles.length} preview(s) built in a temporary clone and bundled; nothing pushed, no pull request opened.` };
  writeFileSync(join(out, 'propose.json'), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const out = val('--out');
  const switchValue = val('--switch');
  if (!out) {
    process.stderr.write('usage: node agent/maintenance/schedule/propose.mjs --switch "<value>" --root STORE --out DIR --as-of YYYY-MM-DD [--simulated]\n');
    process.exit(2);
  }
  if (!isOn(switchValue)) {
    await propose({ switchValue, out });
    process.stdout.write(`${OFF_MESSAGE}\n`);
    process.exit(0);
  }
  const storeRoot = val('--root');
  const asOf = val('--as-of');
  if (!storeRoot || !asOf) { process.stderr.write('propose, switched on, needs --root STORE and --as-of YYYY-MM-DD\n'); process.exit(2); }
  try {
    const simulated = argv.includes('--simulated');
    const tracer = new Tracer({ service: 'eu-digital-policy', sink: new JsonlSink(), attributes: { agent: 'regulatory-maintenance' } });
    const r = await propose({ switchValue, storeRoot, out, asOf, simulated, tracer, records: new RecordStore({ allowSimulated: simulated }) });
    process.stdout.write(`${r.message}\n`);
    for (const b of r.bundles) process.stdout.write(`  ${b.branch} ${b.commit.slice(0, 12)} → ${b.bundle}${b.unexpected_check_failures.length ? ` · ${b.unexpected_check_failures.length} unexpected check failure(s)` : ''}\n`);
  } catch (err) {
    process.stderr.write(`propose: failed — ${err.message}\n`);
    process.exit(1);
  }
}
