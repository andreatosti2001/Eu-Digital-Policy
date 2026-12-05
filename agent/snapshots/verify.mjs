/* ============================================================
   agent/snapshots/verify.mjs — the store checked from its bytes up

   Reads only. Four walks, each from what is on disk, nothing taken
   on trust from a line or a record:

   1. OBJECTS. Every object's name is recomputed from its uncompressed
      bytes. Bytes changed under the same name fail.
   2. CHAINS. Every history is re-walked: each line's prev_line_sha256
      is the SHA-256 of the line before it as written (null for the
      first). A line edited or removed in the middle breaks the chain.
      Each check line names an object that exists and hashes to the
      line's sha256, sits in the directory of its CELEX and lane, and
      belongs to a run that has a run record — or that a later line
      voided.
   3. INDEXES. Every saved article index is regenerated from its
      object by the extractor and compared as a string. Saved ≠
      regenerated is drift, and fails.
   4. RUNS. Every outcome a run record lists is a check line of that
      run in the history it names. The last line of a history removed
      — which no chain can see — fails here.

   The result is a plain object with its errors sorted, the digest of
   what it verified (every object, history, index and run record by
   name and hash: `store_digest`), and a digest of the whole result,
   so two runs of `verify` can be compared for the same outcome on the
   same store (the exit criterion of §F).
   ============================================================ */

import { createHash } from 'node:crypto';
import { SnapshotStore, SPARQL_LANE } from './store.mjs';
import { articleIndex, serialiseIndex } from './extract.mjs';
import { celexKey } from '../schemas/contracts/document-snapshot.mjs';

const sha256 = (s) => createHash('sha256').update(s).digest('hex');

/**
 * @param {SnapshotStore} store
 * @param {{index?:Function}} [opts]  the index function; the extractor's by default (a test passes another to plant drift)
 */
export function verifyStore(store, { index = articleIndex } = {}) {
  const errors = [];
  const fail = (where, what) => errors.push(`${where}: ${what}`);
  const counts = { objects: 0, histories: 0, lines: 0, voids: 0, indexes: 0, runs: 0 };

  /* 1 · objects */
  const objectOk = new Map();
  for (const rel of store.objects()) {
    counts.objects++;
    try { store.readObject(rel); objectOk.set(rel, true); } catch (err) { objectOk.set(rel, false); fail(rel, err.message); }
  }

  /* 2 · chains */
  const runs = new Set(store.runIds());
  const indexSet = new Set(store.indexes());
  const linesByRun = new Map();
  for (const [ck, lane, rel] of store.histories()) {
    counts.histories++;
    let lines;
    try { lines = store.readLines(rel); } catch (err) { fail(rel, err.message); continue; }
    const voided = SnapshotStore.voided(lines);
    let prevText = null;
    lines.forEach(({ text, line }, n) => {
      counts.lines++;
      const where = `${rel} line ${n + 1}`;
      const expected = prevText === null ? null : sha256(Buffer.from(prevText, 'utf8'));
      if (line.prev_line_sha256 !== expected) fail(where, `prev_line_sha256 is ${line.prev_line_sha256}, the line before it hashes to ${expected}: the chain is broken (a line edited, inserted or removed)`);
      prevText = text;
      if (line.line_type === 'void') {
        counts.voids++;
        if (!runs.has(line.run_id)) fail(where, `the void was written by run ${line.run_id}, which has no run record`);
        return;
      }
      if (line.line_type !== 'check') { fail(where, `unknown line_type ${line.line_type}`); return; }
      if (!linesByRun.has(line.run_id)) linesByRun.set(line.run_id, []);
      linesByRun.get(line.run_id).push({ rel, snapshot_id: line.snapshot_id });
      if (celexKey(line.celex) !== ck) fail(where, `the line is about ${line.celex}, filed under ${ck}`);
      const wantLane = line.kind === 'sparql' ? SPARQL_LANE : line.language;
      if (wantLane !== lane) fail(where, `a ${line.kind} line in ${line.language ?? 'no language'} filed in the lane ${lane}`);
      if (!String(line.snapshot_id).startsWith(`snap-${String(line.sha256).slice(0, 12)}-`)) fail(where, 'the snapshot_id does not begin with the line\'s sha256');
      const m = /^objects\/[0-9a-f]{2}\/([0-9a-f]{64})\.[a-z]+\.gz$/.exec(String(line.object));
      if (!m || m[1] !== line.sha256) fail(where, `the line's object ${line.object} is not named by its sha256`);
      else if (!objectOk.has(line.object)) fail(where, `the object ${line.object} is not in the store`);
      if (line.kind === 'manifestation' && !line.index) fail(where, 'a manifestation line names no article index');
      if (line.kind === 'manifestation' && line.index && !indexSet.has(line.index)) fail(where, `the index ${line.index} is not in the store`);
      if (!runs.has(line.run_id) && !voided.has(line.run_id)) fail(where, `run ${line.run_id} has no run record and no line voids it: an incomplete run`);
    });
  }

  /* 3 · indexes */
  for (const rel of indexSet) {
    counts.indexes++;
    let saved;
    try { saved = store.readText(rel); } catch (err) { fail(rel, err.message); continue; }
    let parsed;
    try { parsed = JSON.parse(saved); } catch { fail(rel, 'not JSON'); continue; }
    const ext = parsed.format === 'xhtml' ? 'xhtml' : 'html';
    const obj = store.objectRel(String(parsed.object_sha256), ext);
    if (!rel.endsWith(`/${parsed.object_sha256}.json`)) fail(rel, 'the index is not named by the object it indexes');
    if (!objectOk.get(obj)) { fail(rel, `its object ${obj} is missing or does not match its name; nothing to regenerate from`); continue; }
    const again = serialiseIndex(index(store.readObject(obj), { object_sha256: parsed.object_sha256, format: parsed.format, language: parsed.language }));
    if (again !== saved) fail(rel, 'the saved index differs from the one regenerated from its object: extractor drift');
  }

  /* 4 · runs */
  for (const runId of runs) {
    counts.runs++;
    let rec;
    try { rec = store.readRun(runId); } catch (err) { fail(`runs/${runId}.json`, err.message); continue; }
    if (rec.run_id !== runId) fail(`runs/${runId}.json`, `names run ${rec.run_id}`);
    for (const o of rec.outcomes ?? []) {
      const held = (linesByRun.get(runId) ?? []).some((l) => l.rel === o.history && l.snapshot_id === o.snapshot_id);
      if (!held) fail(`runs/${runId}.json`, `the outcome ${o.snapshot_id} is not a line of this run in ${o.history}: a line was removed`);
    }
  }

  errors.sort();
  /* What was verified, by name and hash, so two outcomes can be told to be of the same store. */
  const listing = [
    ...store.objects().map((rel) => `${rel}:${sha256(store.readBytes(rel))}`),
    ...store.histories().map(([, , rel]) => `${rel}:${sha256(store.readText(rel))}`),
    ...[...indexSet].sort(),
    ...[...runs].sort().map((r) => `runs/${r}.json:${sha256(store.readText(store.runRel(r)))}`),
  ];
  const result = { ok: errors.length === 0, counts, errors, store_digest: sha256(listing.join('\n')) };
  return { ...result, digest: sha256(JSON.stringify(result)) };
}
