/* ============================================================
   agent/maintenance/monitor.mjs — the monitoring document, generated
   (Track M automation S4, S4.3; architecture §C.2, the
   `docs/REGULATORY-MONITOR.md` row)

   Per watched CELEX (agent/cellar/watchlist.mjs, derived from data/):
   the last check the snapshot store holds, its SHA-256, the relations
   the last `relations-v1` answer holds and whether data/ records
   each, the amends/repeals edges data/ records that the answer holds
   no row for (docs/MAINTENANCE-ENGINE.md §8, C-5), whether the text moved since the last human reading of each
   rule that cites it, and every retrieval that failed. A pure function
   of data/, the store and a stated as-of date: no clock, no network.

   WHAT IT DOES NOT SAY. «No check held» is not «nothing changed»,
   «identical text» is not «the rule is current», and «no row» is not
   «no relation» (architecture §H): each line says what was compared
   and what was not. It writes no date into data/ and closes no
   RULE_STALE — that would be SA-2, which is a draft for the author.

   WHERE IT GOES. `node agent/maintenance/cli.mjs monitor` prints it;
   `--write` rewrites docs/REGULATORY-MONITOR.md, the generated file of
   docs/DOCUMENTATION-ARCHITECTURE.md §4. By the author's decision
   (docs/ROADMAP-v2.md §8, «Track M automation S4: the monitoring
   document») no generated copy is committed while the store is local
   and git-ignored: a committed copy would describe one machine's store.
   ============================================================ */

import { SnapshotStore, SPARQL_LANE } from '../snapshots/store.mjs';
import { parseCsv } from '../cellar/sparql.mjs';
import { deriveWatchlist } from '../cellar/watchlist.mjs';
import { relationDelta, isUnrecorded, RELATION_EDGE } from '../detector/store/delta.mjs';
import { RELATIONS_QUERY } from '../detector/store/detect.mjs';

const arr = (x) => (Array.isArray(x) ? x : []);
const day = (iso) => String(iso ?? '').slice(0, 10);

/** Every effective line the store holds for one CELEX, live or simulated as asked, each lane in the
 *  order its history appended them — the chained order, which is the store's own, not a sort by a
 *  timestamp two runs could share. */
function linesOf(store, celex, simulated) {
  return store.histories()
    .flatMap(([, lane, rel]) => SnapshotStore.effective(store.readLines(rel)).map((l) => ({ ...l, lane })))
    .filter((l) => l.celex === celex && l.simulated === simulated);
}

/** The latest of several lanes' lines: by retrieved_at, a tie kept in the order given. */
const latestOf = (lines) => lines.reduce((m, l) => (!m || String(l.retrieved_at) >= String(m.retrieved_at) ? l : m), null);

const textShaOf = (store, line) => (line?.index ? JSON.parse(store.readText(line.index)).text_sha256 : null);

/**
 * Whether the text moved since a person last read a rule: the last English manifestation retrieved
 * on or before the reading's date, against the last one held. Compared by the normalised text's
 * SHA-256 (agent/snapshots/extract.mjs), so a re-rendering is not a move.
 */
export function sinceReading(store, manifestations, readOn) {
  const eng = manifestations.filter((l) => l.language === 'eng');
  if (!readOn) return { state: 'no_reading', why: 'the rule records no date of reading' };
  if (!eng.length) return { state: 'no_text_held', why: 'the store holds no English text of this act' };
  const before = eng.filter((l) => day(l.retrieved_at) <= readOn);
  if (!before.length) return { state: 'not_comparable', why: `no text was stored on or before ${readOn}, so the text the person read is not held` };
  const then = before[before.length - 1];
  const now = eng[eng.length - 1];
  const a = textShaOf(store, then);
  const b = textShaOf(store, now);
  if (!a || !b) return { state: 'not_comparable', why: 'an article index is missing for one of the two texts' };
  return a === b
    ? { state: 'identical', why: `normalised text identical between ${then.snapshot_id} and ${now.snapshot_id}`, then: then.snapshot_id, now: now.snapshot_id }
    : { state: 'changed', why: `normalised text differs between ${then.snapshot_id} and ${now.snapshot_id}`, then: then.snapshot_id, now: now.snapshot_id };
}

/**
 * The other direction (docs/MAINTENANCE-ENGINE.md §8, C-5, closed in S4): every amends/repeals edge
 * data/ records TO an instrument carrying this CELEX, and whether the last relations-v1 answer holds a
 * row for it. The engine's delta runs from the answer to data/ only, so an edge the answer does not
 * hold was silent. Reported, never resolved: a proposal amends nothing yet, and «no row» is not
 * «no relation» (architecture §H) — the reason is a person's to read.
 */
export function recordedNotAnswered({ db, celex, rows }) {
  const instruments = arr(db.instruments?.instruments);
  const celexOf = new Map(instruments.map((i) => [i.id, i.celex ?? null]));
  const subjects = instruments.filter((i) => i.celex === celex).map((i) => i.id);
  const kinds = Object.entries(RELATION_EDGE).filter(([, k]) => k);
  return arr(db.instruments?.relationships)
    .filter((e) => subjects.includes(e.to) && kinds.some(([, k]) => k === e.kind))
    .map((e) => {
      const rel = kinds.find(([, k]) => k === e.kind)[0];
      const from = celexOf.get(e.from) ?? null;
      return { edge: e.id, rel, from: e.from, from_celex: from, answered: !!from && arr(rows).some((r) => r.rel === rel && r.celex === from) };
    })
    .filter((x) => !x.answered);
}

/** The document's model: one entry per watched CELEX, and the failed retrievals. */
export function monitorModel({ db, store, simulated = false }) {
  const { entries, findings } = deriveWatchlist(db);
  const rules = new Map(arr(db.applicability?.rules).map((r) => [r.id, r]));
  const out = entries.map(({ celex, from }) => {
    const lines = linesOf(store, celex, simulated);
    const manifestations = lines.filter((l) => l.kind === 'manifestation');
    const relationsLine = lines.filter((l) => l.lane === SPARQL_LANE && l.query_id === RELATIONS_QUERY).pop() ?? null;
    let relations = null;
    let not_answered = null;
    if (relationsLine) {
      const rows = parseCsv(store.readObject(relationsLine.object)).rows;
      relations = relationDelta({ db, celex, rows }).entries.map((e) => ({ row: e.row, recorded: e.recorded, unrecorded: e.recorded !== 'not_compared' && isUnrecorded(e) }));
      not_answered = recordedNotAnswered({ db, celex, rows });
    }
    const ruleIds = [...new Set(from.flatMap((f) => arr(f.cited_by)))].sort();
    return {
      celex,
      from: from.map((f) => `${f.kind} ${f.id}`),
      last: latestOf(lines),
      last_text: manifestations.length ? manifestations[manifestations.length - 1] : null,
      relations_line: relationsLine,
      relations,
      not_answered,
      rules: ruleIds.map((id) => ({ id, read_on: rules.get(id)?.last_verified ?? null, since: sinceReading(store, manifestations, rules.get(id)?.last_verified ?? null) })),
    };
  });
  const failed = [];
  for (const id of store.runIds()) {
    const r = store.readRun(id);
    if (r.run_type !== 'acquire' || r.simulated !== simulated) continue;
    for (const g of arr(r.gaps)) failed.push({ run_id: id, celex: g.celex ?? null, what: g.discriminator ?? null, why: g.what_is_missing ?? null, last_known: g.last_known_snapshot_id ?? null });
  }
  return { entries: out, findings, failed };
}

/** The markdown. No header: a generated file carries none (docs/DOCUMENTATION-ARCHITECTURE.md §4). */
export function renderMonitor({ db, store, asOf, simulated = false }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(asOf ?? ''))) throw new Error('the monitoring document needs an explicit --as-of date (YYYY-MM-DD)');
  const m = monitorModel({ db, store, simulated });
  const held = m.entries.filter((e) => e.last);
  const L = [];
  L.push('# Regulatory monitor');
  L.push('');
  L.push(`Generated by \`node agent/maintenance/cli.mjs monitor --as-of ${asOf}\` from \`data/\` and the ${simulated ? '**simulated**' : 'live'} lines of the snapshot store. Do not edit: the command rewrites it.`);
  L.push('');
  L.push(`**${m.entries.length} CELEX watched, ${held.length} with a check held, ${m.entries.length - held.length} with none.** No check held is not «nothing changed»; an identical text is not a current rule; no row is not «no relation». Nothing here writes \`data/\` or closes a staleness prompt.`);
  L.push('');
  L.push('| CELEX | Last check | SHA-256 | Text | Relations (last answer) | Since the last reading of each rule |');
  L.push('|---|---|---|---|---|---|');
  for (const e of m.entries) {
    const last = e.last ? `${e.last.retrieved_at} · ${e.last.snapshot_id}` : 'none held';
    const hash = e.last ? `\`${e.last.sha256.slice(0, 16)}…\`` : '—';
    const text = e.last_text ? `${e.last_text.language} ${e.last_text.format}, ${e.last_text.structure ?? 'structure not recorded'}` : 'none held';
    const rows = !e.relations_line ? 'no answer held'
      : !e.relations.length ? 'no row (not «no relation»)'
        : e.relations.map((r) => `${r.row.rel} ${r.row.celex}: ${r.recorded === 'not_compared' ? 'not compared' : r.unrecorded ? '**unrecorded**' : `recorded (${r.recorded})`}`).join('; ');
    const silent = (e.not_answered ?? []).map((x) => `${x.edge} (${x.rel}, from ${x.from_celex ?? `${x.from}, no CELEX`}): recorded, no row in the answer`);
    const rel = [rows, ...silent].join('; ');
    const rules = e.rules.length ? e.rules.map((r) => `${r.id} (read ${r.read_on ?? '—'}): ${r.since.state.replace(/_/g, ' ')}`).join('; ') : 'cited by no rule';
    L.push(`| ${e.celex} | ${last} | ${hash} | ${text} | ${rel} | ${rules} |`);
  }
  L.push('');
  L.push('## Retrievals that failed');
  L.push('');
  if (!m.failed.length) L.push('None recorded in the store’s runs. A run that never happened records nothing, so this is not evidence that every retrieval succeeded.');
  for (const f of m.failed) L.push(`- ${f.celex ?? '—'} · ${f.what ?? '—'} · run ${f.run_id}${f.why ? ` — ${f.why}` : ''}${f.last_known ? ` (last held: ${f.last_known}, not current)` : ''}`);
  L.push('');
  L.push('## What the watchlist could not reconcile');
  L.push('');
  if (!m.findings.length) L.push('Nothing.');
  for (const f of m.findings) L.push(`- ${f.kind}: ${f.celex ?? f.source ?? f.instrument ?? '—'}${f.note ? ` — ${f.note}` : ''}`);
  L.push('');
  return L.join('\n');
}
