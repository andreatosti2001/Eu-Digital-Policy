#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/assess.mjs — the `assess` job: what one
   acquired store says, with no network (Track M automation S5, S5.1;
   architecture §C.4 steps 5–8, §C.6)

     node agent/maintenance/schedule/assess.mjs --root STORE --out DIR --as-of YYYY-MM-DD [--simulated] [--records DIR]

   The chain S3 and S4 built, run in order on a store an `acquire` job
   left, and nothing more:

     detect     agent/detector/store/detect.mjs StoreDetector — the
                relations the corpus does not record, the texts that
                moved, every comparison that found nothing and what it
                compared; impact NOT assessed at detection
     check      agent/verifier/naming.mjs NamingCheck — does the
                relating act's stored text name the act? a second
                channel, a different agent (H3)
     impact     Detector.assess, for a change whose check came back
                `confirmed` only
     plan       agent/maintenance/plan.mjs MaintenancePlanner.plan —
                the operation COMPOSED against data/, NOT APPLIED;
                a refusal with its code for every other change
     monitor    agent/maintenance/monitor.mjs, the monitoring document

   It writes three files under --out (assessment.json, monitor.md,
   summary.md) and the contract records to --records (by default
   agent/records/, git-ignored). It constructs no transport: there is
   no code path here that makes a request. It never writes data/, never
   applies an operation and never writes a proposal: a ProposalRecord
   is written by `propose`, in a temporary clone, when the owner has
   switched it on.

   NOT agent/orchestrator/legal-change-dispatchers.mjs. Those are
   written and NOT ACTIVATED (docs/ROADMAP-v2.md §8, 6 Dec 2026), and
   agent/detector/store/selftest.mjs asserts nothing imports them. This
   module composes the same specialists directly, as S4's suite does;
   it activates no dispatcher and runs no workflow of the Orchestrator.
   ============================================================ */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Tracer } from '../../observability/tracer.mjs';
import { JsonlSink } from '../../observability/sink.mjs';
import { RecordStore } from '../../scout/store.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { loadCorpus } from '../../integrate/canonical.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { StoreDetector } from '../../detector/store/detect.mjs';
import { rowOf } from '../../detector/store/delta.mjs';
import { NamingCheck } from '../../verifier/naming.mjs';
import { MaintenancePlanner, edgeProposalId } from '../plan.mjs';
import { renderMonitor } from '../monitor.mjs';
import { loadData } from '../../cellar/watchlist.mjs';

export const ASSESS_FILES = Object.freeze(['assessment.json', 'monitor.md', 'summary.md']);

/**
 * The chain, on one store. Returns a plain, JSON-safe report and the planner's composed operations.
 * @param {{tracer:object, records:object, store:SnapshotStore, dataDir:string, asOf:string, simulated?:boolean}} a
 */
export async function assess({ tracer, records, store, dataDir = join(REPO_ROOT, 'data'), asOf, simulated = false }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(asOf ?? ''))) throw new Error('assess needs an explicit --as-of date (YYYY-MM-DD)');
  const corpus = loadCorpus({ dir: dataDir });
  const detector = new StoreDetector({ tracer, records, store, corpus, asOf, simulated });
  const detection = await detector.run({ assess: false });

  const run = tracer.startRun({ kind: 'agent', agent: 'legal-verifier', task: 'The naming check of each relation detected, then the impact of each confirmed one and the operation composed for it.', inputs: { as_of: asOf, simulated } });
  const span = run.startAgent({ agent: 'legal-verifier', task: 'naming', name: 'maintenance.assess' });
  const naming = new NamingCheck({ tracer, records, store, simulated });
  const checks = new Map();
  const unchecked = [];
  const impacts = [];
  for (const change of detection.changes) {
    const row = rowOf(change);
    const subject = change.affected_entities?.find((e) => e.kind === 'instrument')?.id ?? null;
    const related = corpus.instrumentById.get(subject)?.celex ?? null;
    if (row.rel === 'corrects') { unchecked.push({ change_id: change.change_id, why: 'a corrigendum: no naming check, and no operation (docs/MAINTENANCE-ENGINE.md §8, C-3)' }); continue; }
    if (!row.celex || !related) { unchecked.push({ change_id: change.change_id, why: 'the change names no instrument the corpus carries a CELEX for' }); continue; }
    const { verification } = naming.check(span, { relating: row.celex, related, relation: row.rel, subject, change_id: change.change_id });
    checks.set(change.change_id, verification);
    if (verification.verdict === 'confirmed') {
      const a = detector.detector.assess(span, change, { derived_from: [verification.verification_id] });
      if (a) impacts.push(a);
    }
  }
  span.end({ status: 'ok' });
  run.end({ status: 'ok', outputs: { checks: checks.size, impacts: impacts.length } });

  const planner = new MaintenancePlanner({ tracer, records, store, corpus, dataDir, asOf, simulated });
  const plan = planner.plan({ changes: detection.changes, checks, text_changes: detection.text_changes });

  const report = {
    as_of: asOf,
    simulated,
    trace_id: detection.trace_id,
    counts: {
      changes: detection.changes.length, checked: checks.size, confirmed: [...checks.values()].filter((v) => v.verdict === 'confirmed').length,
      impacts: impacts.length, composed: plan.composed.length, refused: plan.refused.length, text_changes: plan.text_changes.length,
      no_detection: detection.no_detection.length, gaps: detection.gaps.length, retrieval_gaps: detection.retrieval_gaps.length, comparisons_failed: detection.refused.length,
      not_compared: detection.not_compared.length,
    },
    changes: detection.changes.map((c) => ({ change_id: c.change_id, ...rowOf(c), subject: c.affected_entities?.find((e) => e.kind === 'instrument')?.id ?? null, check: checks.get(c.change_id)?.verdict ?? null })),
    unchecked,
    /* Track M automation S7 (S7.1, F-1): what each confirmed change reaches, per record — the input the shadow
       mode reads to tell an A0 alert (a rule, provision or claim reached) from an edge alone. */
    impacts: impacts.map((a) => ({ change_id: a.change_id, assessment_id: a.assessment_id, reaches: reachesOf(a) })),
    composed: plan.composed.map((c) => ({ change_id: c.change.change_id, edge_id: c.edge.id, proposal_id: edgeProposalId(c), from: c.from, to: c.to, kind: c.kind, at: c.loc.unit, applied: false })),
    refused: plan.refused.map(({ change_id, code, why }) => ({ change_id, code, why })),
    /* Track M automation S9b (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9b: F-S9b-1»): the planner keeps
       no impact and no snapshot, so the shadow mode — which reads both to tell an A0 from a text (Q-3) — saw none on a real
       run. Each planned text change is paired with the detector's own, in the order the planner keeps, and carries the
       snapshot it was seen in and the ids of what it reaches — record ids of data/, never a byte of the stored text. */
    text_changes: plan.text_changes.map((t, i) => withReach(t, detection.text_changes[i])),
    no_detection: detection.no_detection,
    retrieval_gaps: detection.retrieval_gaps,
    comparisons_failed: detection.refused,
    /* Track M automation S7 (S7.1, F-1): what the detector could not compare, and what its table has no kind
       for — listed, not counted only, so the report cannot read more complete than the detector's own output. */
    not_compared: detection.not_compared.map((n) => ({ celex: n.celex, row: n.row, why: n.why })),
    coverage_gaps: detection.gaps.map((g) => ({
      gap_id: g.gap_id,
      entities: (g.affected_entities ?? []).map((e) => ({ kind: e.kind, id: e.id, field: e.field ?? null })),
      what_is_missing: g.what_is_missing, why_open: g.why_open, closes_with: g.closes_with,
    })),
  };
  return { report, plan, detection, checks, planner };
}

/** A planned text change with the detector's snapshot and reach (F-S9b-1). The pairing is by position, and checked: a
 *  planned change whose detection names another act is refused rather than given another act's reach. */
function withReach(t, d) {
  if (!d || d.celex !== t.celex || d.comparison !== t.comparison) throw new Error(`assess: the planned text change of ${t.celex} does not pair with the detector's (${d?.celex ?? 'none'}): refused rather than misattributed`);
  const ids = (x) => [...new Set((Array.isArray(x) ? x : []).map((v) => (typeof v === 'string' ? v : v?.id)).filter(Boolean))].sort();
  const imp = d.impact ?? null;
  const impact = imp ? (imp.located
    ? { located: true, articles: (imp.articles ?? []).map((a) => ({ key: a.key, change: a.change, unit: a.unit, rules: ids(a.rules), claims: ids(a.claims), provisions: ids(a.provisions) })) }
    : { located: false, reached: { rules: ids(imp.reached?.rules), claims: ids(imp.reached?.claims), provisions: ids(imp.reached?.provisions) } }) : null;
  return { ...t, snapshot_id: d.snapshot_id ?? null, impact };
}

/** Every record an ImpactAssessment reaches, factual and editorial, once each: { node_id, kind, dataset }. */
function reachesOf(a) {
  const seen = new Map();
  for (const i of [...(a.factual ?? []), ...(a.editorial ?? [])]) {
    const k = `${i.kind}|${i.node_id}`;
    if (!seen.has(k)) seen.set(k, { node_id: i.node_id, kind: i.kind, dataset: i.dataset });
  }
  return [...seen.values()].sort((x, y) => `${x.kind}|${x.node_id}`.localeCompare(`${y.kind}|${y.node_id}`));
}

/** The job summary: what was compared, and what was not — «no change detected» is not «no change». */
export function summaryOf(report) {
  const n = report.counts;
  const L = [];
  L.push(`## Regulatory maintenance — assess, as of ${report.as_of}${report.simulated ? ' (SIMULATED: the scripted world, .invalid hosts)' : ''}`);
  L.push('');
  L.push(`- relations the corpus does not record: **${n.changes}**; naming checks: ${n.checked}, confirmed: ${n.confirmed}`);
  L.push(`- operations **composed, not applied**: ${n.composed}; refused, each with its code: ${n.refused}`);
  L.push(`- texts that moved (no operation, a checkpoint for a person): ${n.text_changes}`);
  L.push(`- comparisons with no detection: ${n.no_detection} — each says what it compared; «no change detected» is not «no change»`);
  L.push(`- retrieval gaps: ${n.retrieval_gaps}; comparisons that failed: ${n.comparisons_failed}`);
  L.push(`- rows not compared by the detector: ${n.not_compared}; coverage gaps (a change the transition table has no kind for): ${n.gaps}`);
  L.push('');
  for (const c of report.composed) L.push(`- composed: \`${c.edge_id}\` (${c.kind}, named at ${c.at}) — not applied; a person decides`);
  for (const r of report.refused) L.push(`- refused: \`${r.change_id}\` — ${r.code}`);
  if (report.not_compared?.length) {
    L.push('');
    L.push(`### Not compared by the detector: ${report.not_compared.length}`);
    L.push('');
    for (const x of report.not_compared) L.push(`- ${x.celex}: «${x.row.rel},${x.row.celex},${x.row.date ?? ''}» — ${x.why}`);
  }
  if (report.coverage_gaps?.length) {
    L.push('');
    L.push(`### Coverage gaps: ${report.coverage_gaps.length} — NOT DETERMINED, never «probably nothing»`);
    L.push('');
    for (const g of report.coverage_gaps) L.push(`- \`${g.gap_id}\` (${g.entities.map((e) => e.id).join(', ')}): ${g.what_is_missing}`);
  }
  L.push('');
  L.push('Nothing here wrote `data/`, read a text for its meaning, or decided anything. `record` is disabled while the reuse terms are undecided (docs/ROADMAP-v2.md §8, 6 Dec 2026).');
  return `${L.join('\n')}\n`;
}

/** Write the three files under `out`. */
export function writeAssessment({ out, report, monitor }) {
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'assessment.json'), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(join(out, 'monitor.md'), monitor);
  writeFileSync(join(out, 'summary.md'), summaryOf(report));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const root = val('--root');
  const out = val('--out');
  const asOf = val('--as-of');
  const simulated = argv.includes('--simulated');
  if (!root || !out || !asOf) {
    process.stderr.write('usage: node agent/maintenance/schedule/assess.mjs --root STORE --out DIR --as-of YYYY-MM-DD [--simulated] [--records DIR]\n');
    process.exit(2);
  }
  try {
    const store = new SnapshotStore({ root });
    const tracer = new Tracer({ service: 'eu-digital-policy', sink: new JsonlSink(), attributes: { agent: 'regulatory-maintenance' } });
    const records = val('--records') ? new RecordStore({ dir: val('--records'), allowSimulated: simulated }) : new RecordStore({ allowSimulated: simulated });
    const { report } = await assess({ tracer, records, store, asOf, simulated });
    writeAssessment({ out, report, monitor: renderMonitor({ db: loadData(), store, asOf, simulated }) });
    process.stdout.write(summaryOf(report));
    process.stdout.write(`\nwrote ${ASSESS_FILES.map((f) => join(out, f)).join(', ')}\n`);
  } catch (err) {
    process.stderr.write(`assess: failed — ${err.message}\n`);
    process.exit(1);
  }
}
