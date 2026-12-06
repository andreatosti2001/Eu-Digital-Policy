/* ============================================================
   agent/detector/store/concordance.mjs — the concordance of §F.1
   (Track M automation S3, S3.7)

     node agent/detector/store/concordance.mjs          # the report, as JSON

   docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §F.1: on a TEMPORARY COPY
   of data/, a relation and an event a person already recorded are
   taken out; the pipeline runs on the copy; what it detects is
   compared with what the person wrote. Every difference is a result,
   and NONE IS RESOLVED HERE: this module reports, it asserts nothing
   and changes nothing.

   THE INPUT IS WHAT A PERSON RECORDED, NOT A FIXTURE. No network is
   used. The SPARQL answers are the ones docs/TRACK-M-EIDAS2-READING.md
   §3 records from the two queries of docs/RULE-MAINTENANCE.md §2,
   typed below row by row with the place they come from. Where that
   reading gives no date for a row, the row's date is empty — the
   query's `date` is OPTIONAL and an empty one is what a missing one
   looks like; nothing is filled in. They are served to the real
   Cellar agent and snapshot store of S1–S2 through the scripted world
   of agent/snapshots/fixtures.mjs (the host `.invalid`, the run
   simulated), so the store holds exactly those answers and no text:
   every manifestation request answers 404, which is itself part of
   what the report shows (the naming check has no text to read).

   WHAT IS TAKEN OUT OF THE COPY:
     the relation  rel-eidas2-eidas-amends   (eidas2 → eidas, amends)
     the event     tl-eidas2-2024-05-20-entry-into-force
   and the run is repeated on an untouched copy, so a difference the
   removal did not cause is told apart from one it did.

   Writes only to two temporary directories, both removed.
   ============================================================ */

import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { Tracer } from '../../observability/tracer.mjs';
import { MemorySink } from '../../observability/sink.mjs';
import { deterministicClock, deterministicIds } from '../../observability/ids.mjs';
import { HttpTransport } from '../../scout/transport.mjs';
import { MemoryRecordStore } from '../../scout/store.mjs';
import { MOCK_LIMITS, MOCK_OPTIONS } from '../../cellar/fixtures.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { acquire } from '../../snapshots/record.mjs';
import { scriptedWorld, scenarioDb } from '../../snapshots/fixtures.mjs';
import { loadCorpus } from '../../integrate/canonical.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { NamingCheck } from '../../verifier/naming.mjs';
import { StoreDetector } from './detect.mjs';
import { rowOf } from './delta.mjs';

export const REMOVED = Object.freeze({ relationship: 'rel-eidas2-eidas-amends', event: 'tl-eidas2-2024-05-20-entry-into-force' });

/** The recorded answers, as CSV the way the endpoint returns it. Each from docs/TRACK-M-EIDAS2-READING.md §3. */
export const RECORDED = Object.freeze({
  /* «32014R0910: amended by 32022L2555 and 32024R1183, nothing else; thirteen corrigenda R(01)–R(13)» — no dates recorded */
  '32014R0910': ['amends,32022L2555,', 'amends,32024R1183,', ...Array.from({ length: 13 }, (_, i) => `corrects,32014R0910R(${String(i + 1).padStart(2, '0')}),`)],
  /* «32024R1183: no amending or repealing act; seven corrigenda R(01) 2024-10-23, … R(07) 2026-10-29» */
  '32024R1183': [
    'corrects,32024R1183R(01),2024-10-23', 'corrects,32024R1183R(02),2025-04-09', 'corrects,32024R1183R(03),2025-08-04',
    'corrects,32024R1183R(04),2025-11-24', 'corrects,32024R1183R(05),2026-02-03', 'corrects,32024R1183R(06),2026-04-07',
    'corrects,32024R1183R(07),2026-10-29',
  ],
  /* «32024R2977: amended by 32026R1731 (2026-07-15); one corrigendum, R(01) 2025-05-16» */
  '32024R2977': ['amends,32026R1731,2026-07-15', 'corrects,32024R2977R(01),2025-05-16'],
});

const csv = (rows) => `rel,celex,date\r\n${rows.map((r) => `${r}\r\n`).join('')}`;
const tracer = (seed) => new Tracer({ service: 'concordance', sink: new MemorySink({ strict: true }), ids: deterministicIds(seed), clock: deterministicClock('2000-01-01T00:00:00.000Z', 100) });

function copyOfData({ root, remove }) {
  const dir = mkdtempSync(join(tmpdir(), 'concordance-data-'));
  cpSync(join(root, 'data'), dir, { recursive: true });
  if (remove) {
    const ins = JSON.parse(readFileSync(join(dir, 'instruments.json'), 'utf8'));
    ins.relationships = ins.relationships.filter((r) => r.id !== REMOVED.relationship);
    writeFileSync(join(dir, 'instruments.json'), JSON.stringify(ins));
    const tl = JSON.parse(readFileSync(join(dir, 'timeline.json'), 'utf8'));
    tl.events = tl.events.filter((e) => e.id !== REMOVED.event);
    writeFileSync(join(dir, 'timeline.json'), JSON.stringify(tl));
  }
  return dir;
}

async function oneRun({ root, remove, asOf }) {
  const dataDir = copyOfData({ root, remove });
  const storeDir = mkdtempSync(join(tmpdir(), 'concordance-store-'));
  try {
    const corpus = loadCorpus({ dir: dataDir });
    const store = new SnapshotStore({ root: storeDir });
    const world = scriptedWorld();
    for (const [celex, rows] of Object.entries(RECORDED)) world.rows(celex, 'relations', csv(rows));
    await acquire({
      tracer: tracer(1), transport: new HttpTransport(MOCK_LIMITS, { request: world.responder }),
      records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS,
      db: scenarioDb(Object.keys(RECORDED)), all: true, mode: 'mock',
    });
    const records = new MemoryRecordStore({ allowSimulated: true });
    const t = tracer(2);
    const out = await new StoreDetector({ tracer: t, records, store, corpus, asOf, simulated: true }).run({ assess: false });
    const naming = new NamingCheck({ tracer: t, records, store, simulated: true });
    const run = t.startRun({ kind: 'agent', agent: 'legal-verifier', task: 'concordance: the naming check of each detection' });
    const span = run.startAgent({ agent: 'legal-verifier', task: 'naming', name: 'concordance' });
    const checks = out.changes.map((c) => {
      const row = rowOf(c);
      const subject = c.affected_entities.find((e) => e.kind === 'instrument')?.id ?? null;
      const related = corpus.instrumentById.get(subject)?.celex ?? null;
      return naming.check(span, { relating: row.celex, related, relation: row.rel, subject, change_id: c.change_id }).verification.verdict;
    });
    span.end({ status: 'ok' });
    run.end({ status: 'ok' });
    return {
      detections: out.changes.map((c, i) => ({ subject: c.affected_entities[0].id, kind: c.change_kind, row: c.new_value, naming: checks[i] })),
      gaps: out.gaps.map((g) => ({ kind: g.gap_kind, absence: g.absence_kind, what: g.what_is_missing })),
      concordant: out.concordant.map((x) => ({ celex: x.celex, row: `${x.row.rel},${x.row.celex},${x.row.date ?? ''}`, recorded: x.recorded, edges: x.edges, mentions: x.mentions.map((m) => m.id ?? m.dataset) })),
      not_compared: out.not_compared.map((x) => ({ celex: x.celex, row: `${x.row.rel},${x.row.celex},${x.row.date ?? ''}`, why: x.why })),
      retrieval_gaps: out.retrieval_gaps.length,
      refused: out.refused,
    };
  } finally {
    rmSync(dataDir, { recursive: true, force: true });
    rmSync(storeDir, { recursive: true, force: true });
  }
}

/** The report: the run on the copy with the two records taken out, and on an untouched copy. */
export async function concordance({ root = REPO_ROOT, asOf = new Date().toISOString().slice(0, 10) } = {}) {
  const removed = await oneRun({ root, remove: true, asOf });
  const untouched = await oneRun({ root, remove: false, asOf });
  const key = (d) => `${d.subject}|${d.row}`;
  const before = new Set(untouched.detections.map(key));
  return {
    as_of: asOf,
    removed: REMOVED,
    input: 'docs/TRACK-M-EIDAS2-READING.md §3, the recorded answers of relations-v1 for 32014R0910, 32024R1183 and 32024R2977',
    removed_run: removed,
    untouched_run: untouched,
    caused_by_removal: removed.detections.filter((d) => !before.has(key(d))),
    not_caused_by_removal: removed.detections.filter((d) => before.has(key(d))),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  concordance().then((r) => process.stdout.write(`${JSON.stringify(r, null, 2)}\n`));
}
