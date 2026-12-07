/* ============================================================
   agent/snapshots/record.mjs — what the Cellar agent is handed so
   that a run leaves a history

   agent/cellar/acquire.mjs knows nothing about this store. It is
   given an object with four hooks, and with none it behaves exactly
   as S1 built it:

     previous(q)        the last check of the same CELEX, language and
                        format (or query), from a run as simulated as
                        this one — or null. Its sha256 is the
                        snapshot's previous_sha256; null stays null.
     structure(b, m)    what the extractor finds in a manifestation's
                        bytes: eli, legacy or unparsed.
     observe(r, b)      after a DocumentSnapshot is emitted: the bytes
                        to objects/, the article index beside the
                        history, one chained line.
     observeGap(g, w)   after a DataGap: nothing written to objects/ or
                        to any history; the gap is kept for the run
                        record with the last SHA-256 the history holds,
                        which is NOT declared current.

   `finish` writes the run record, last. A run whose record exists is
   a replay, and observe writes nothing for it (the store's
   idempotency, §C.5).
   ============================================================ */

import { createHash } from 'node:crypto';
import { SnapshotStore, laneOf } from './store.mjs';
import { articleIndex, extractArticles } from './extract.mjs';
import { diffSnapshots } from './diff.mjs';
import { languagesFor } from '../cellar/resolve.mjs';
import { CellarAgent } from '../cellar/acquire.mjs';
import { isoOf } from '../observability/ids.mjs';

export class SnapshotHistory {
  /** @param {SnapshotStore} store  @param {{simulated:boolean}} opts */
  constructor(store, { simulated }) {
    if (typeof simulated !== 'boolean') throw new Error('a history is for a simulated run or for a live one, said in as many words');
    this.store = store;
    this.simulated = simulated;
    this.outcomes = [];
    this.gaps = [];
    this.replays = new Set();
  }

  previous({ celex, kind, language = null, format, query_id = null }) {
    return this.store.previous({ celex, kind, language, format, query_id, simulated: this.simulated });
  }

  structure(bytes, { format, language }) {
    return extractArticles(bytes, { format, language }).structure;
  }

  #replay(runId) {
    if (this.replays.has(runId)) return true;
    if (this.store.hasRun(runId)) { this.replays.add(runId); return true; }
    return false;
  }

  observe(record, bytes) {
    if (record.simulated !== this.simulated) throw new Error(`a ${record.simulated ? 'simulated' : 'live'} snapshot handed to a ${this.simulated ? 'simulated' : 'live'} history`);
    const run_id = record.trace_ref.run_id;
    const lane = laneOf(record);
    const outcome = { celex: record.celex, kind: record.kind, lane, query_id: record.request.query_id, snapshot_id: record.snapshot_id, sha256: record.sha256 };
    if (this.#replay(run_id)) { this.outcomes.push({ ...outcome, written: false }); return { written: false, replay: true }; }

    const got = createHash('sha256').update(bytes).digest('hex');
    if (got !== record.sha256) throw new Error(`the bytes handed over hash to ${got}, the snapshot says ${record.sha256}: nothing written`);
    const obj = this.store.putObject(bytes, record.format);
    let index = null;
    if (record.kind === 'manifestation') {
      index = this.store.putIndex(record.celex, lane, articleIndex(bytes, { object_sha256: obj.sha256, format: record.format, language: record.language })).index;
    }
    const line = this.store.append(record.celex, lane, {
      line_type: 'check',
      run_id,
      trace_id: record.trace_ref.trace_id,
      snapshot_id: record.snapshot_id,
      celex: record.celex,
      kind: record.kind,
      language: record.language,
      format: record.format,
      query_id: record.request.query_id,
      query_sha256: record.request.query_sha256,
      manifestation_uri: record.manifestation_uri,
      retrieved_at: record.retrieved_at,
      byte_length: record.byte_length,
      sha256: record.sha256,
      previous_sha256: record.previous_sha256,
      structure: record.structure,
      row_count: record.kind === 'sparql' ? record.rows.length : null,
      object: obj.object,
      index,
      simulated: record.simulated,
    });
    this.outcomes.push({ ...outcome, history: line.history, written: line.written });
    return { written: line.written, object: obj.object, index, history: line.history };
  }

  /** The last check the history holds for what the gap is about — carried forward, never as current. */
  #lastKnown(celex, discriminator) {
    const lanes = discriminator === 'manifestation' ? languagesFor(celex) : ['sparql'];
    const lines = lanes.flatMap((lane) => SnapshotStore.effective(this.store.history(celex, lane)))
      .filter((l) => l.simulated === this.simulated && (discriminator === 'manifestation' ? l.kind === 'manifestation' : l.query_id === discriminator))
      .sort((a, b) => String(a.retrieved_at).localeCompare(String(b.retrieved_at)));
    return lines.length ? lines[lines.length - 1] : null;
  }

  /* `on_demand` (Track M automation S10, S10.3): a relating act's manifestation retrieved by M-2, not a CELEX of the
     watchlist; carried on the run record so a reader can tell the two apart (agent/maintenance/schedule/shadow.mjs). */
  observeGap(gap, { celex, discriminator, on_demand = null }) {
    const last = this.#lastKnown(celex, discriminator);
    this.gaps.push({
      gap_id: gap.gap_id,
      celex,
      discriminator,
      ...(on_demand ? { on_demand } : {}),
      what_is_missing: gap.what_is_missing,
      last_known_snapshot_id: last?.snapshot_id ?? null,
      last_known_sha256: last?.sha256 ?? null,
      last_known_is_current: false,
    });
    return { written: false };
  }

  /** The run record, written once and last. A replay writes nothing. */
  finish({ run_id, trace_id, targets, at, mode }) {
    if (this.#replay(run_id)) return { run: this.store.runRel(run_id), written: false };
    return this.store.putRun(run_id, {
      $comment: 'One Cellar run, as the snapshot store recorded it: every outcome and every gap. Written once, after every history line of the run; `node agent/snapshots/cli.mjs verify` checks each outcome against its history.',
      run_type: 'acquire',
      run_id,
      trace_id,
      agent: 'cellar-connector',
      mode,
      simulated: this.simulated,
      recorded_at: at,
      targets,
      outcomes: this.outcomes.map(({ written, ...o }) => o),
      gaps: this.gaps,
    });
  }
}

/**
 * Void a run: one line in every history that holds a line of it, naming it, and a run record for the voiding.
 * Nothing is deleted. The lookups skip the voided run's lines from then on.
 */
export function voidRun(store, { run_id, by_run_id, reason, at }) {
  if (!reason || String(reason).trim().length < 10) throw new Error('a void states its reason');
  if (!store.hasRun(run_id)) {
    const orphan = store.histories().some(([, , rel]) => store.readLines(rel).some(({ line }) => line.run_id === run_id));
    if (!orphan) throw new Error(`no run ${run_id} in the store: nothing to void`);
  }
  if (store.hasRun(by_run_id)) return { written: false, histories: [] };
  const touched = [];
  for (const [, , rel] of store.histories()) {
    const lines = store.readLines(rel);
    if (!lines.some(({ line }) => line.line_type === 'check' && line.run_id === run_id)) continue;
    const { line } = lines.find(({ line: l }) => l.run_id === run_id);
    const r = store.append(line.celex, laneOf(line), { line_type: 'void', run_id: by_run_id, voids_run_id: run_id, reason, at });
    touched.push(r.history);
  }
  store.putRun(by_run_id, {
    $comment: 'A void: the run named is set aside by the lines this run appended. Nothing was deleted.',
    run_type: 'void', run_id: by_run_id, voids_run_id: run_id, reason, recorded_at: at, histories: touched,
  });
  return { written: true, histories: touched };
}

/**
 * The diff of one check line against the check before it in the same history — same format, same query, as
 * simulated, not voided. Derived on every call from the objects; never stored.
 */
export function diffOfLine(store, line) {
  const lines = SnapshotStore.effective(store.history(line.celex, laneOf(line)))
    .filter((l) => l.format === line.format && l.query_id === line.query_id && l.simulated === line.simulated);
  const at = lines.findIndex((l) => l.run_id === line.run_id && l.snapshot_id === line.snapshot_id);
  if (at < 0) throw new Error(`${line.snapshot_id} of run ${line.run_id} is not a line that counts in its history`);
  return diffSnapshots(at > 0 ? lines[at - 1] : null, lines[at], (l) => store.readObject(l.object));
}

/**
 * One Cellar run that leaves a history: the agent of S1 handed a SnapshotHistory, then the run record,
 * then the diff of every snapshot against the check before it.
 * @param {{tracer:object, transport:object, records:object, store:SnapshotStore, options:object,
 *          db?:object, celex?:string[], all?:boolean, mode:'mock'|'live'}} deps
 */
export async function acquire({ tracer, transport, records, store, options, db, celex = [], all = false, mode }) {
  const history = new SnapshotHistory(store, { simulated: transport.simulated === true });
  const agent = new CellarAgent({ tracer, transport, store: records, db, options, history });
  const out = await agent.run({ celex, all });
  const run = history.finish({ run_id: out.run_id, trace_id: out.trace_id, targets: out.targets, at: isoOf(tracer.clock.now()), mode });
  const diffs = out.snapshots.map((s) => diffOfLine(store, {
    celex: s.celex, kind: s.kind, language: s.language, format: s.format,
    query_id: s.request.query_id, run_id: s.trace_ref.run_id, snapshot_id: s.snapshot_id, simulated: s.simulated,
  }));
  return { ...out, run, history, diffs };
}
