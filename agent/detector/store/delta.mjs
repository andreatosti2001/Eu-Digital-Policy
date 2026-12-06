/* ============================================================
   agent/detector/store/delta.mjs — what SPARQL relates, against what
   the corpus records (Track M automation S3, S3.2; architecture
   §C.4 step 5; closes G8 for the three relations the registered
   query asks about)

   The input is the rows of one `relations-v1` answer held in the
   snapshot store (agent/snapshots/), for one CELEX: `rel`, `celex`,
   `date` — the query of docs/RULE-MAINTENANCE.md §2, which asks for
   the acts that AMEND, REPEAL or CORRECT that CELEX and nothing
   else. The output is, per row, whether the corpus records it and
   where.

   WHAT «RECORDED» MEANS, PER RELATION, AND WHY IT DIFFERS.

     amends, repeals   an edge in data/instruments.json `relationships`
                       of kind rel-kind:amends / rel-kind:repeals, FROM
                       the instrument whose `celex` is the row's CELEX
                       TO the instrument whose `celex` was asked about.
                       That edge is what tools/trigger-audit.mjs T-12
                       reads; a relation with no edge is one T-12 is
                       blind to (G8), whatever prose says.
     corrects          data/ has NO structured home for a corrigendum
                       (measured on 6 Dec 2026: no field, no edge kind,
                       no event type). Corrigenda are recorded in prose
                       only — verification notes, status notes. So
                       «recorded» is the corrigendum's CELEX occurring,
                       as written, in some record of data/. That is a
                       weaker test and it is named as one: a mention is
                       not a reading.

   Every row also says where its CELEX is mentioned, so a person sees
   an amending act the prose names and no edge carries.

   NOTHING HERE READS A LEGAL TEXT OR DECIDES WHAT A RELATION MEANS.
   A row is the endpoint's metadata; «no row» is not «no relation»
   (architecture §H), and an unrecorded row is a candidate for the
   detector's transition table, never an edit.
   ============================================================ */

import { CELEX_PATTERN } from '../../schemas/contracts/document-snapshot.mjs';

const arr = (x) => (Array.isArray(x) ? x : []);

/** The three relations relations-v1 asks about, and nothing else. */
export const RELATIONS = Object.freeze(['amends', 'repeals', 'corrects']);

/** The status a relation would place the asked-about act in, in the agent layer's
 *  vocabulary (agent/schemas/types.mjs LEGAL_STATUSES) — the input the existing
 *  transition table (agent/detector/classify.mjs) takes as `new_status`. */
export const RELATION_STATUS = Object.freeze({ amends: 'amended', repeals: 'repealed', corrects: 'corrected' });

/** The edge kind data/taxonomy.json `relationship_kind` has for it; null where none exists. */
export const RELATION_EDGE = Object.freeze({ amends: 'rel-kind:amends', repeals: 'rel-kind:repeals', corrects: null });

/** The datasets searched for a mention, and the arrays in each that hold records. */
const MENTION_HOMES = [
  ['data/instruments.json', (db) => [...arr(db.instruments?.instruments), ...arr(db.instruments?.relationships)]],
  ['data/timeline.json', (db) => arr(db.timeline?.events)],
  ['data/sources.json', (db) => arr(db.sources?.sources)],
  ['data/claims.json', (db) => arr(db.claims?.claims)],
  ['data/applicability.json', (db) => arr(db.applicability?.rules)],
  ['data/enforcement.json', (db) => Object.values(db.enforcement ?? {}).filter(Array.isArray).flat()],
];

/** Every record of data/ whose JSON holds this CELEX as written, as {dataset, id}. */
export function mentionsOf(db, celex) {
  const out = [];
  const needle = String(celex);
  for (const [dataset, recordsOf] of MENTION_HOMES) {
    for (const r of recordsOf(db)) {
      if (r && typeof r === 'object' && JSON.stringify(r).includes(needle)) out.push({ dataset, id: r.id ?? null });
    }
  }
  return out;
}

/**
 * The delta of one relations-v1 answer.
 *
 * @param {{db:object, celex:string, rows:object[]}} input
 *   `db` is the corpus as agent/integrate/canonical.mjs loadCorpus() gives it in `.db`.
 * @returns {{celex:string, subjects:string[], entries:object[]}}
 *   `subjects`: the instruments whose `celex` is the one asked about (none, one, or — a
 *   finding — more). Each entry: the row as given, `recorded` ('edge' | 'mention' |
 *   'none' | 'not_compared'), the edges and mentions found, and `why`.
 */
export function relationDelta({ db, celex, rows }) {
  const instruments = arr(db.instruments?.instruments);
  const edges = arr(db.instruments?.relationships);
  const subjects = instruments.filter((i) => i.celex === celex).map((i) => i.id);

  const entries = arr(rows).map((row, n) => {
    const rel = String(row?.rel ?? '');
    const other = String(row?.celex ?? '');
    const base = { row_index: n, row: { rel, celex: other, date: row?.date ?? null }, subjects, edges: [], mentions: [], other_instruments: [] };

    if (!RELATIONS.includes(rel)) {
      return { ...base, recorded: 'not_compared', why: `The row's relation "${rel}" is not one of the three relations-v1 asks about; it is reported, not read.` };
    }
    if (!CELEX_PATTERN.test(other)) {
      return { ...base, recorded: 'not_compared', why: `The row's CELEX "${other}" does not have the form CELEX_PATTERN admits; nothing is looked up with it.` };
    }
    const mentions = mentionsOf(db, other);
    const others = instruments.filter((i) => i.celex === other).map((i) => i.id);
    const edgeKind = RELATION_EDGE[rel];
    const found = edgeKind
      ? edges.filter((e) => e.kind === edgeKind && others.includes(e.from) && subjects.includes(e.to)).map((e) => e.id)
      : [];
    const withBase = { ...base, edges: found, mentions, other_instruments: others };

    if (!subjects.length) {
      return { ...withBase, recorded: 'not_compared', why: `No instrument in data/instruments.json carries the CELEX ${celex} (a source record may cite it; no instrument record does), so there is no record whose position this row could be compared with.` };
    }
    if (found.length) {
      return { ...withBase, recorded: 'edge', why: `data/instruments.json records ${found.join(', ')} (${edgeKind}) from ${others.join(', ')} to ${subjects.join(', ')}.` };
    }
    if (edgeKind) {
      return {
        ...withBase,
        recorded: mentions.length ? 'mention' : 'none',
        why: mentions.length
          ? `No ${edgeKind} edge from an instrument carrying ${other} to ${subjects.join(', ')}; the CELEX is mentioned in ${mentions.length} record(s) of data/, which tools/trigger-audit.mjs T-12 does not read. Unrecorded as an edge.`
          : `No ${edgeKind} edge, and ${other} occurs nowhere in data/. Unrecorded.`,
      };
    }
    /* corrects: no structured home exists */
    return {
      ...withBase,
      recorded: mentions.length ? 'mention' : 'none',
      why: mentions.length
        ? `data/ has no structured home for a corrigendum; ${other} is mentioned in ${mentions.map((m) => m.id ?? m.dataset).join(', ')}. A mention is not a reading.`
        : `data/ has no structured home for a corrigendum, and ${other} occurs nowhere in data/. Unrecorded.`,
    };
  });

  return { celex, subjects, entries };
}

/** Whether an entry becomes a candidate for the transition table: an amendment or repeal
 *  with no edge (a mention does not make T-12 see it), a corrigendum with no mention. */
export const isUnrecorded = (e) => (e.row.rel === 'corrects' ? e.recorded === 'none' : e.recorded === 'none' || e.recorded === 'mention');

/** The CSV row a relation detection carries as its new_value (rel, celex, date), read back. */
export function rowOf(change) {
  const [rel, celex, date] = String(change?.new_value ?? '').split(',');
  return { rel: rel ?? null, celex: celex ?? null, date: date || null };
}
