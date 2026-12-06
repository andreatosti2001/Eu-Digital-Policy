/* ============================================================
   agent/snapshots/store.mjs — the append-only snapshot store (Track M S2)

   The home of what Cellar returned, kept so that a later retrieval
   has something to be compared with. The layout is the architecture's
   §D, under one root:

     objects/<aa>/<sha256>.<ext>.gz             the bytes, gzip'd, written once;
                                                the name is the SHA-256 of the
                                                uncompressed bytes, recomputed
                                                on every read
     works/<celex>/<lang>/history.jsonl         one line per manifestation checked
     works/<celex>/<lang>/articles/<sha256>.json  derived: the article index of an
                                                object, regenerated and compared by
                                                `verify`, refused on drift
     works/<celex>/sparql/history.jsonl         one line per SPARQL answer checked
     runs/<run_id>.json                         the run: what was asked, each
                                                outcome, each gap

   <celex> is written as the contract's celexKey (lower case, a
   corrigendum's "(01)" as ".01"), so no path holds a parenthesis.

   THE ROOT IS LOCAL AND GIT-IGNORED. By default it is
   agent/records/snapshots/, inside agent/records/, which .gitignore
   already excludes. Pushing it anywhere is S5's, behind a guard, and
   (6 Dec 2026: the guard is agent/maintenance/schedule/evidence-guard.mjs;
   nothing is pushed while the reuse terms are undecided)
   behind the reuse terms the S2 document records. This module has no
   network code and no path outside its root.

   THREE PROPERTIES, each tested:

   · CONTENT-ADDRESSED. An object's name is derived from its bytes; an
     object already present is never rewritten, and a read whose bytes
     do not hash to the name throws.
   · APPEND-ONLY, HASH-CHAINED. A history line carries
     `prev_line_sha256`, the SHA-256 of the line before it as written
     (null for the first). A line is never edited or removed: a run
     found wrong is voided by a later line naming its run_id (§C.5),
     and the lookups skip a voided run's lines.
   · IDEMPOTENT. A line carries its run_id; a run whose run record
     exists writes nothing again, and a line already written for the
     same run and snapshot is not written twice.

   A FAILED RETRIEVAL MOVES NOTHING. It writes no object and no history
   line; the run record lists it as a gap with the last SHA-256 the
   history holds, marked as not current (§C.5).

   This is the only module in agent/snapshots/ that writes, and it
   writes only under its root.
   ============================================================ */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync, appendFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync, gunzipSync } from 'node:zlib';
import { celexKey } from '../schemas/contracts/document-snapshot.mjs';
import { serialiseIndex } from './extract.mjs';

export const DEFAULT_SNAPSHOT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'records', 'snapshots');
export const OBJECT_EXTS = Object.freeze({ xhtml: 'xhtml', html: 'html', 'sparql-csv': 'csv' });
export const SPARQL_LANE = 'sparql';

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const HEX64 = /^[0-9a-f]{64}$/;
const RUN_ID = /^[0-9a-zA-Z._:-]{1,128}$/;

/** The lane a snapshot's history lives in: its language for a manifestation, `sparql` for an answer. */
export const laneOf = ({ kind, language }) => (kind === 'sparql' ? SPARQL_LANE : language);

export class SnapshotStore {
  /** @param {{root?:string}} [opts] */
  constructor({ root = DEFAULT_SNAPSHOT_ROOT } = {}) {
    this.root = root;
    this.writes = [];        // every path this instance wrote, relative to the root, in order
  }

  /* ---------------------------------------------------------- paths */

  #inside(...parts) {
    const p = join(this.root, ...parts);
    const rel = relative(this.root, p);
    if (rel.startsWith('..') || rel.split(sep).includes('..')) throw new Error(`refusing a path outside the store: ${p}`);
    return p;
  }

  objectRel(sha, ext) {
    if (!HEX64.test(sha)) throw new Error(`not a SHA-256: ${sha}`);
    if (!Object.values(OBJECT_EXTS).includes(ext)) throw new Error(`not an object extension: ${ext}`);
    return ['objects', sha.slice(0, 2), `${sha}.${ext}.gz`].join('/');
  }

  workDir(celex, lane) {
    if (!/^[a-z]{3}$/.test(lane) && lane !== SPARQL_LANE) throw new Error(`not a lane: ${lane}`);
    return ['works', celexKey(celex), lane].join('/');
  }

  historyRel(celex, lane) { return `${this.workDir(celex, lane)}/history.jsonl`; }
  indexRel(celex, lane, sha) { return `${this.workDir(celex, lane)}/articles/${sha}.json`; }
  runRel(runId) {
    if (!RUN_ID.test(String(runId))) throw new Error(`not a run id: ${runId}`);
    return `runs/${runId}.json`;
  }

  abs(rel) { return this.#inside(...rel.split('/')); }

  /* ---------------------------------------------------------- writing */

  #writeOnce(rel, data) {
    const p = this.abs(rel);
    if (existsSync(p)) return false;
    mkdirSync(dirname(p), { recursive: true });
    const tmp = `${p}.tmp-${process.pid}`;
    writeFileSync(tmp, data);
    renameSync(tmp, p);
    this.writes.push(rel);
    return true;
  }

  /** The bytes, under the name of their SHA-256. Written once; present → nothing written. */
  putObject(bytes, format) {
    const ext = OBJECT_EXTS[format];
    if (!ext) throw new Error(`no object extension for format ${format}`);
    const buf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes);
    const sha = sha256(buf);
    const rel = this.objectRel(sha, ext);
    const written = this.#writeOnce(rel, gzipSync(buf, { level: 9 }));
    return { sha256: sha, object: rel, written };
  }

  /** The bytes of an object, after recomputing their name. Throws when they do not match it. */
  readObject(rel) {
    const m = /^objects\/([0-9a-f]{2})\/([0-9a-f]{64})\.([a-z]+)\.gz$/.exec(rel);
    if (!m || m[1] !== m[2].slice(0, 2)) throw new Error(`not an object path: ${rel}`);
    const bytes = gunzipSync(readFileSync(this.abs(rel)));
    const got = sha256(bytes);
    if (got !== m[2]) throw new Error(`object ${rel} holds bytes whose SHA-256 is ${got}: the name and the content disagree`);
    return bytes;
  }

  /** The article index of an object: written once; present and different → drift, thrown. */
  putIndex(celex, lane, index) {
    const rel = this.indexRel(celex, lane, index.object_sha256);
    const text = serialiseIndex(index);
    const p = this.abs(rel);
    if (existsSync(p)) {
      if (readFileSync(p, 'utf8') !== text) throw new Error(`the saved index ${rel} differs from the one regenerated from its object: extractor drift`);
      return { index: rel, written: false };
    }
    return { index: rel, written: this.#writeOnce(rel, text) };
  }

  /** A text file under the root, as written. */
  readText(rel) { return readFileSync(this.abs(rel), 'utf8'); }

  /** A file under the root, its bytes as stored (an object: compressed). */
  readBytes(rel) { return readFileSync(this.abs(rel)); }

  /* ---------------------------------------------------------- history */

  /** Every line of a history, in order, as written and as parsed. */
  readLines(rel) {
    const p = this.abs(rel);
    if (!existsSync(p)) return [];
    const raw = readFileSync(p, 'utf8');
    if (raw && !raw.endsWith('\n')) throw new Error(`${rel} does not end with a newline: its last line was cut`);
    return raw.split('\n').slice(0, -1).map((text, n) => {
      let line;
      try { line = JSON.parse(text); } catch { throw new Error(`${rel} line ${n + 1} is not JSON`); }
      return { text, line };
    });
  }

  history(celex, lane) { return this.readLines(this.historyRel(celex, lane)); }

  /** Append one line, chained to the last. A line of the same run and snapshot already there → nothing written. */
  append(celex, lane, entry) {
    const rel = this.historyRel(celex, lane);
    const lines = this.readLines(rel);
    if (entry.line_type === 'check' && lines.some(({ line }) => line.line_type === 'check' && line.run_id === entry.run_id && line.snapshot_id === entry.snapshot_id)) {
      return { history: rel, written: false };
    }
    if (entry.line_type === 'void' && lines.some(({ line }) => line.line_type === 'void' && line.voids_run_id === entry.voids_run_id)) {
      return { history: rel, written: false };
    }
    const prev = lines.length ? sha256(Buffer.from(lines[lines.length - 1].text, 'utf8')) : null;
    const text = JSON.stringify({ ...entry, prev_line_sha256: prev });
    const p = this.abs(rel);
    mkdirSync(dirname(p), { recursive: true });
    appendFileSync(p, `${text}\n`, 'utf8');
    this.writes.push(rel);
    return { history: rel, written: true };
  }

  /** The run ids voided by a line in this history. */
  static voided(lines) {
    return new Set(lines.filter(({ line }) => line.line_type === 'void').map(({ line }) => line.voids_run_id));
  }

  /** The lines that count: checks, minus those of a voided run. */
  static effective(lines) {
    const v = SnapshotStore.voided(lines);
    return lines.filter(({ line }) => line.line_type === 'check' && !v.has(line.run_id)).map(({ line }) => line);
  }

  /**
   * The previous check of the same CELEX, language and format (or query): the last line that counts,
   * from a run as simulated as this one. Null when there is none — nothing to compare with.
   */
  previous({ celex, kind, language, format, query_id = null, simulated }) {
    const lane = laneOf({ kind, language });
    const lines = SnapshotStore.effective(this.history(celex, lane))
      .filter((l) => l.format === format && (kind !== 'sparql' || l.query_id === query_id) && l.simulated === simulated);
    return lines.length ? lines[lines.length - 1] : null;
  }

  /* ---------------------------------------------------------- runs */

  hasRun(runId) { return existsSync(this.abs(this.runRel(runId))); }

  readRun(runId) { return JSON.parse(readFileSync(this.abs(this.runRel(runId)), 'utf8')); }

  runIds() {
    const d = this.abs('runs');
    return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)).sort() : [];
  }

  /** The run record, written once and last: its presence is what makes a run complete, and a replay a no-op. */
  putRun(runId, record) {
    return { run: this.runRel(runId), written: this.#writeOnce(this.runRel(runId), `${JSON.stringify(record, null, 1)}\n`) };
  }

  /** Every history in the store, as [celexKey, lane, rel]. */
  histories() {
    const w = this.abs('works');
    if (!existsSync(w)) return [];
    const out = [];
    for (const c of readdirSync(w).sort()) {
      for (const lane of readdirSync(join(w, c)).sort()) {
        if (existsSync(join(w, c, lane, 'history.jsonl'))) out.push([c, lane, `works/${c}/${lane}/history.jsonl`]);
      }
    }
    return out;
  }

  /** Every object in the store, as paths relative to the root. */
  objects() {
    const o = this.abs('objects');
    if (!existsSync(o)) return [];
    return readdirSync(o).sort().flatMap((aa) => readdirSync(join(o, aa)).sort().map((f) => `objects/${aa}/${f}`));
  }

  /** Every saved index, as paths relative to the root. */
  indexes() {
    return this.histories().flatMap(([c, lane]) => {
      const d = this.abs(`works/${c}/${lane}/articles`);
      return existsSync(d) ? readdirSync(d).sort().map((f) => `works/${c}/${lane}/articles/${f}`) : [];
    });
  }
}
