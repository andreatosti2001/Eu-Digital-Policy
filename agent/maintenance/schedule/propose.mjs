#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/propose.mjs — the `propose` job, DRY
   (Track M automation S5, S5.1; architecture §C.2, §C.6, §C.7)

     node agent/maintenance/schedule/propose.mjs --switch "<value>" --root STORE --out DIR --shadow DIR --assessment FILE [--as-of YYYY-MM-DD] [--simulated]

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

   *(12 Dec 2026, the Shadow → Propose integration — §8, «Track M: the
   Shadow → Propose integration»; agent/maintenance/schedule/handoff.mjs.)*
   Switched on, it first reads THIS workflow run's Shadow artifact and
   the assessment Shadow classified (`--shadow DIR --assessment FILE`),
   and refuses to build anything if the handoff is missing, of another
   run, repository or commit, or if a hash does not hold — no fallback to
   an assessment of its own. The as-of date and the simulated flag are
   the assessment's, never re-derived. The plan is still recomputed in
   the temporary clone, because the preview commit needs the planner's
   full operation, which assessment.json does not carry; but every
   operation it composes must match its A1 Shadow entry — change_id,
   proposal_id and edge — or it is refused, so the recomputation can
   neither add nor alter a candidate. Each bundle carries its trace
   (shadow-trace-v1). Shadow's automatic-publication verdict is
   disclosed in the trace, never used to withhold a preview from a
   person; a Shadow A1 entry with a proposal the plan did not reproduce
   is listed as `not_reproduced`.
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Tracer } from '../../observability/tracer.mjs';
import { JsonlSink } from '../../observability/sink.mjs';
import { RecordStore } from '../../scout/store.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { cloneRepository, preview } from '../preview.mjs';
import { assess } from './assess.mjs';
import { edgeProposalId } from '../plan.mjs';
import { loadShadowHandoff, traceOf, workflowIdentity, PROPOSABLE_CLASS } from './handoff.mjs';
import { RECORD_AUTHOR } from './record.mjs';

export const PROPOSE_VARIABLE = 'REGULATORY_MAINTENANCE_PROPOSE';
/** The one value that switches the job on. Exact: a near-miss is off. */
export const PROPOSE_ON = 'on';
export const isOn = (value) => value === PROPOSE_ON;

export const OFF_MESSAGE = `propose is switched off: the repository variable ${PROPOSE_VARIABLE} is not «${PROPOSE_ON}». Nothing was cloned, applied, committed or proposed.`;

const safe = (s) => String(s).replace(/[^A-Za-z0-9._-]/g, '_');

/** Thrown when the Shadow artifact cannot be read as this run's: nothing is built, and propose.json says why. */
export class ShadowRefusal extends Error {
  constructor(errors) { super(`refused — no proposal without this run's Shadow record: ${errors.join('; ')}`); this.errors = errors; }
}

/**
 * @param {{switchValue:string|null|undefined, storeRoot:string, out:string, asOf?:string|null, simulated?:boolean|null,
 *          shadowDir:string, assessmentFile:string, identity?:object, from?:string, ref?:string, tracer:object, records:object}} a
 *   `from`/`ref`: the repository and commit the temporary clone is made from (this repository's HEAD by default).
 *   `shadowDir`, `assessmentFile`: this workflow run's Shadow artifact and the assessment it classified (handoff.mjs).
 *   `identity`: the run this job belongs to ({repository, run_id, sha}); the handoff must name the same. With a `sha`,
 *   the clone's base must be that commit.
 *   `asOf`, `simulated`: if given, must equal the assessment's; by default they are the assessment's.
 */
export async function propose({ switchValue, storeRoot, out, asOf = null, simulated = null, shadowDir = null, assessmentFile = null, identity = {}, from = REPO_ROOT, ref = 'HEAD', tracer, records }) {
  mkdirSync(out, { recursive: true });
  if (!isOn(switchValue)) {
    writeFileSync(join(out, 'propose.json'), `${JSON.stringify({ switched_on: false, message: OFF_MESSAGE, bundles: [] }, null, 2)}\n`);
    return { switched_on: false, message: OFF_MESSAGE, bundles: [] };
  }

  /* the Shadow record of this run first: no clone, no plan, no preview without it */
  const refuse = (errors) => {
    writeFileSync(join(out, 'propose.json'), `${JSON.stringify({ switched_on: true, shadow: { ok: false, errors }, bundles: [], message: `refused: ${errors.length} problem(s) with the Shadow artifact; nothing was cloned, applied, committed or proposed.` }, null, 2)}\n`);
    throw new ShadowRefusal(errors);
  };
  const loaded = loadShadowHandoff({ shadowDir, assessmentFile, expect: identity });
  if (!loaded.ok) refuse(loaded.errors);
  const runAsOf = loaded.assessment.as_of;
  const runSimulated = loaded.assessment.simulated === true;
  if (asOf !== null && asOf !== undefined && asOf !== runAsOf) refuse([`--as-of ${asOf} is not the assessment's ${runAsOf}: propose uses the date Shadow assessed`]);
  if (simulated !== null && simulated !== undefined && Boolean(simulated) !== runSimulated) refuse([`simulated ${Boolean(simulated)} is not the assessment's ${runSimulated}`]);

  const root = join(mkdtempSync(join(tmpdir(), 'regulatory-propose-')), 'repo');
  const { base } = cloneRepository({ from, into: root, ref });
  if (identity?.sha && base !== identity.sha) refuse([`the clone is at ${base}, the Shadow run assessed ${identity.sha}`]);
  const store = new SnapshotStore({ root: storeRoot });
  const { report, plan, planner } = await assess({ tracer, records, store, dataDir: join(root, 'data'), asOf: runAsOf, simulated: runSimulated });

  const run = tracer.startRun({ kind: 'agent', agent: 'proposal-router', task: 'The preview of each composed operation traced to this run\'s Shadow record, in a temporary clone; bundled, not pushed.', inputs: { as_of: runAsOf, simulated: runSimulated, shadow_run_id: loaded.shadow.shadow_run_id } });
  const span = run.startAgent({ agent: 'proposal-router', task: 'preview', name: 'maintenance.apply' });
  const bundles = [];
  const untraced = [];
  const duplicates = [];
  const seen = new Set();
  try {
    for (const composed of plan.composed) {
      const op = { change_id: composed.change?.change_id ?? null, edge_id: composed.edge.id, proposal_id: edgeProposalId(composed), from: composed.from, to: composed.to, kind: composed.kind, at: composed.loc?.unit };
      const t = traceOf({ loaded, op });
      if (!t.ok) { untraced.push({ change_id: op.change_id, edge_id: op.edge_id, proposal_id: op.proposal_id, code: t.code, why: t.why }); continue; }
      if (seen.has(op.proposal_id)) { duplicates.push({ change_id: op.change_id, edge_id: op.edge_id, proposal_id: op.proposal_id, why: 'a second operation with the same proposal_id in one run: proposed once' }); continue; }
      seen.add(op.proposal_id);
      const pv = preview({ root, base, planner, span, composed, asOf: runAsOf, env: RECORD_AUTHOR });
      if (pv.proposal.proposal_id !== op.proposal_id) throw new Error(`the preview's proposal ${pv.proposal.proposal_id} is not the traced ${op.proposal_id}`);
      const file = `${safe(composed.edge.id)}.bundle`;
      execFileSync('git', ['bundle', 'create', '-q', join(out, file), pv.branch, `^${base}`], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
      bundles.push({
        bundle: file, branch: pv.branch, base, commit: pv.commit, proposal_id: pv.proposal.proposal_id, proposal_sha256: pv.fingerprint, change_id: op.change_id,
        files: pv.produced, unexpected_check_failures: pv.checks.delta.flatMap((d) => d.unexpected),
        pushed: false, pull_request: null, trace: t.trace,
      });
    }
    span.end({ status: 'ok' });
    run.end({ status: 'ok', outputs: { bundles: bundles.length, untraced: untraced.length } });
  } catch (err) {
    span.error(err, { fatal: true });
    span.end({ status: 'failed' });
    run.end({ status: 'failed' });
    throw err;
  }
  /* what Shadow recorded as proposable and this plan did not reproduce: named, never proposed from Shadow alone */
  const built = new Set([...bundles, ...duplicates].map((b) => b.proposal_id));
  const notReproduced = (loaded.shadow.entries ?? []).filter((e) => e.class === PROPOSABLE_CLASS && e.proposal_id && !built.has(e.proposal_id) && !untraced.some((u) => u.proposal_id === e.proposal_id))
    .map((e) => ({ key: e.key, proposal_id: e.proposal_id, why: 'Shadow recorded a composed operation that the plan in the clone did not compose: nothing is proposed for it' }));
  const result = {
    switched_on: true,
    shadow: { ok: true, shadow_run_id: loaded.shadow.shadow_run_id, assessment_sha256: loaded.shadow.assessment_sha256, workflow: loaded.handoff.workflow, halted: loaded.shadow.halted === true },
    as_of: runAsOf, simulated: runSimulated, base, composed: report.counts.composed, refused: report.refused, untraced, duplicates, not_reproduced: notReproduced, bundles,
    message: `${bundles.length} preview(s) built in a temporary clone and bundled, each traced to Shadow run ${loaded.shadow.shadow_run_id}; ${untraced.length} refused as untraced, ${duplicates.length} duplicate(s); nothing pushed, no pull request opened.`,
  };
  writeFileSync(join(out, 'propose.json'), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const USAGE = 'usage: node agent/maintenance/schedule/propose.mjs --switch "<value>" --root STORE --out DIR --shadow DIR --assessment FILE [--as-of YYYY-MM-DD] [--simulated]\n';
  const out = val('--out');
  const switchValue = val('--switch');
  if (!out) { process.stderr.write(USAGE); process.exit(2); }
  if (!isOn(switchValue)) {
    await propose({ switchValue, out });
    process.stdout.write(`${OFF_MESSAGE}\n`);
    process.exit(0);
  }
  const storeRoot = val('--root');
  if (!storeRoot) { process.stderr.write(`propose, switched on, needs --root STORE\n${USAGE}`); process.exit(2); }
  try {
    const assessmentFile = val('--assessment');
    /* the records store must admit what the assessment admits; propose itself checks the file before using it */
    let simulatedRun = argv.includes('--simulated');
    try { simulatedRun = simulatedRun || JSON.parse(readFileSync(assessmentFile, 'utf8')).simulated === true; } catch { /* refused by propose below */ }
    const tracer = new Tracer({ service: 'eu-digital-policy', sink: new JsonlSink(), attributes: { agent: 'regulatory-maintenance' } });
    const r = await propose({
      switchValue, storeRoot, out, asOf: val('--as-of'), simulated: argv.includes('--simulated') ? true : null,
      shadowDir: val('--shadow'), assessmentFile, identity: workflowIdentity(),
      tracer, records: new RecordStore({ allowSimulated: simulatedRun }),
    });
    process.stdout.write(`${r.message}\n`);
    for (const b of r.bundles) process.stdout.write(`  ${b.branch} ${b.commit.slice(0, 12)} → ${b.bundle} · ${b.trace.shadow_key} ${b.trace.automatic_publication.eligible ? 'eligible' : 'NOT eligible'} for mode 2${b.trace.flags.length ? ` [${b.trace.flags.join(', ')}]` : ''}${b.unexpected_check_failures.length ? ` · ${b.unexpected_check_failures.length} unexpected check failure(s)` : ''}\n`);
    for (const u of r.untraced) process.stdout.write(`  REFUSED ${u.edge_id} (${u.code}): ${u.why}\n`);
    for (const d of r.duplicates) process.stdout.write(`  DUPLICATE ${d.edge_id}: ${d.why}\n`);
    for (const n of r.not_reproduced) process.stdout.write(`  NOT REPRODUCED ${n.key}: ${n.why}\n`);
  } catch (err) {
    process.stderr.write(`propose: failed — ${err.message}\n`);
    process.exit(1);
  }
}
