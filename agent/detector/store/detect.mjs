/* ============================================================
   agent/detector/store/detect.mjs — detection from the snapshot store
   (Track M automation S3, S3.2; architecture §C.4 steps 5–6)

   The Change Detector of SESSION 09 (agent/detector/detector.mjs)
   compares what a VerificationRecord says a document states against
   the corpus. This module is the same agent — `regulatory-change-
   detector`, the same role — reading a different input: the snapshot
   store S2 built (agent/snapshots/), where the Cellar connector of S1
   leaves the bytes of each manifestation and each SPARQL answer, and
   S2's diff compares each with the one before it.

   TWO KINDS OF CANDIDATE, AND ONE TABLE.

     a relation      a row of the latest `relations-v1` answer for a
                     CELEX — amends, repeals, corrects — that the
                     corpus does not record (./delta.mjs). It enters
                     the EXISTING transition table
                     (agent/detector/classify.mjs, unchanged) as the
                     corpus's status of the act → the status the
                     relation would put it in: applicable → corrected
                     is CORRECTED, entered_into_force → amended is
                     AMENDED, and a corpus status the agent vocabulary
                     cannot name is a hole, a DataGap, exactly as for
                     a VerificationRecord.
     a text change   a manifestation whose normalised text moved
                     (S2's comparison text_changed, text_changed_
                     outside_articles, text_changed_not_located). The
                     table has no kind for it, so it is an unclassified
                     DataGap naming the snapshots and the Article keys,
                     with the Article → rule → claim → page map of
                     ./articles.mjs beside it (the author's decision,
                     docs/ROADMAP-v2.md §8, «Track M automation S3: an
                     Article's text changed, with the transition table
                     unchanged»).

   NO DETECTION, BY RULE: `identical`, `metadata_only` and
   `no_previous` on a manifestation, and a relation the corpus
   records. Each is listed with what it compared — «no change
   detected» is not «no change» (architecture §H), and the run says
   which it is.

   A DETECTION DOES NOT VERIFY ITSELF. A relation read in SPARQL's
   metadata is confirmed, or not, in the text of the act said to
   amend — a second channel, and the Legal Verifier's
   (agent/verifier/naming.mjs), never this module's. Every relation
   detection carries that as an open question.

   NEVER WRITES data/. Records go to the record store it is handed;
   the snapshot store is read through its own read methods only.
   ============================================================ */

import { isoOf } from '../../observability/ids.mjs';
import { emit } from '../../schemas/gateway.mjs';
import { IdMinter } from '../../schemas/identity.mjs';
import { HOME_OF } from '../../integrate/canonical.mjs';
import { RecordBuilder } from '../../verifier/build.mjs';
import { SnapshotStore, laneOf, SPARQL_LANE } from '../../snapshots/store.mjs';
import { diffOfLine } from '../../snapshots/record.mjs';
import { parseCsv } from '../../cellar/sparql.mjs';
import { celexOf } from '../../../tools/attestation-audit.mjs';
import { classify } from '../classify.mjs';
import { materialityOf, confidenceOf, autonomyFor } from '../materiality.mjs';
import { corpusStatusOf } from '../snapshots.mjs';
import { affectedDatasets, affectedPages } from '../surfaces.mjs';
import { Detector, DETECTOR_AGENT } from '../detector.mjs';
import { relationDelta, isUnrecorded, RELATION_STATUS } from './delta.mjs';
import { articleImpact } from './articles.mjs';

export const RELATIONS_QUERY = 'relations-v1';
export const TEXT_COMPARISONS = Object.freeze(['text_changed', 'text_changed_outside_articles', 'text_changed_not_located']);
export const NO_DETECTION_COMPARISONS = Object.freeze(['no_previous', 'identical', 'metadata_only']);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}/;
const csvRow = (r) => [r.rel, r.celex, r.date ?? ''].join(',');

/** The last check that counts, per CELEX and lane and format (or query), as simulated as asked. */
export function latestChecks(store, { simulated, celex = null }) {
  const out = [];
  for (const [, lane, rel] of store.histories()) {
    const lines = SnapshotStore.effective(store.readLines(rel)).filter((l) => l.simulated === simulated);
    if (!lines.length) continue;
    if (celex && !celex.includes(lines[0].celex)) continue;
    const keys = new Map();
    for (const l of lines) keys.set(`${l.format}|${l.query_id ?? ''}`, l);
    for (const l of keys.values()) out.push({ ...l, lane });
  }
  return out.sort((a, b) => `${a.celex}|${a.lane}|${a.format}|${a.query_id}`.localeCompare(`${b.celex}|${b.lane}|${b.format}|${b.query_id}`));
}

export class StoreDetector {
  /**
   * @param {{tracer:object, records:object, store:SnapshotStore, corpus:object, asOf:string, simulated?:boolean}} opts
   *   `records`: where contract records are written (a MemoryRecordStore in the suite).
   *   `corpus`: agent/integrate/canonical.mjs loadCorpus() — of the real data/, or of a copy (§F.1).
   */
  constructor({ tracer, records, store, corpus, asOf, simulated = false }) {
    if (!asOf || !ISO_DATE.test(String(asOf))) throw new Error('StoreDetector needs an explicit asOf date (YYYY-MM-DD): docs/AUDIT-2026-09-01.md F-15.');
    if (!(store instanceof SnapshotStore)) throw new Error('StoreDetector reads a SnapshotStore (agent/snapshots/store.mjs)');
    this.tracer = tracer;
    this.records = records;
    this.store = store;
    this.corpus = corpus;
    this.asOf = String(asOf).slice(0, 10);
    this.simulated = simulated === true;
    this.ids = new IdMinter();
    /* The same agent's impact map, not a second one: Detector.assess() is the one
       way a change becomes an ImpactAssessment. */
    this.detector = new Detector({ tracer, store: records, corpus, asOf: this.asOf, simulated: this.simulated });
  }

  #now() { return isoOf(this.tracer.clock.now()); }
  #builder(contract, span) { return new RecordBuilder({ contract, agent: DETECTOR_AGENT, now: this.#now(), span, simulated: this.simulated }); }
  #ship(span, record, derived_from) {
    emit(span, record, { allowSimulated: this.simulated, derived_from });
    this.records.write(record);
    return record;
  }

  #entitiesFor(celex) {
    const ins = this.corpus.instruments.filter((i) => i.celex === celex).map((i) => ({ kind: 'instrument', id: i.id }));
    if (ins.length) return ins;
    return this.corpus.sources.filter((s) => s.tier === 'tier:1' && celexOf(s.url) === celex).map((s) => ({ kind: 'source', id: s.id }));
  }

  #retrieved(line, { locator, quote = null }) {
    return {
      evidence_id: 'ev-doc', kind: 'retrieved_document', source_id: null,
      url: line.manifestation_uri, locator, title: null, publisher: null, quote,
      retrieved_at: line.retrieved_at, checksum: line.sha256,
      supports: 'supports:direct', role: 'primary',
    };
  }

  /** The source_snapshot block of the approved extension, from one diff. */
  static snapshotBlock(diff, note) {
    return {
      previous_verification_id: null,
      previous_checksum: diff.previous_sha256,
      current_checksum: diff.current_sha256,
      bytes_changed: diff.bytes_changed,
      note,
      previous_snapshot_id: diff.previous_snapshot_id,
      current_snapshot_id: diff.current_snapshot_id,
      comparison: diff.comparison,
      /* Null on every S3 detection: no kind exists for an Article's text changing, so a
         text change is a DataGap (§8, «Track M automation S3: an Article's text changed,
         with the transition table unchanged»); a SPARQL comparison has no Articles. */
      article_changes: null,
    };
  }

  /* -------------------------------------------------------- relations */

  #relationRecord(span, { line, diff, entry, subject, status, classification }) {
    const b = this.#builder('RegulatoryChange', span);
    const quote = csvRow(entry.row);
    b.addEvidence(this.#retrieved(line, { locator: `the CSV answer to ${RELATIONS_QUERY}, row ${entry.row_index + 1}`, quote }));
    b.addEvidence({
      evidence_id: 'ev-corpus', kind: 'dataset_record', source_id: null, url: null,
      locator: `data/instruments.json ${subject}`, title: null, publisher: null,
      quote: `${status.why} ${entry.why}`, retrieved_at: null, checksum: null,
      supports: 'supports:direct', role: 'primary',
    });
    const entities = [{ kind: 'instrument', id: subject, path: HOME_OF.instrument, field: 'legislative_status', note: `The act ${line.celex}; SPARQL relates ${entry.row.celex} to it as «${entry.row.rel}», which the corpus does not record.` }];
    for (const e of entities) b.addEntity(e);
    const datasets = affectedDatasets(entities);
    const { pages, caveats } = affectedPages(datasets);
    const candidate = { attribute: 'legislative_status', old_value: status.taxonomy, new_value: quote };
    const mat = materialityOf({ change_kind: classification.kind, ...candidate, values_equal: false, bytes_changed: diff.bytes_changed, entity_kind: 'instrument' });
    const block = StoreDetector.snapshotBlock(diff, `The ${RELATIONS_QUERY} answer ${diff.current_snapshot_id} (SHA-256 ${diff.current_sha256}) holds the row «${quote}»; compared with the previous answer: ${diff.comparison}. A row is the endpoint's metadata at one moment, not a reading of either act; no row is not «no relation».`);

    b.set('change_id', this.ids.mint('rchg', { kind: classification.kind, entities, subject: 'legislative_status', discriminator: `${status.taxonomy ?? ''} -> ${quote}` }));
    b.set('attribute', 'legislative_status');
    b.set('source_snapshot', block);
    b.set('confidence', confidenceOf({ via: classification.via, hasDocument: true, hasSnapshot: diff.comparison !== 'no_previous', bothValuesRead: status.taxonomy !== null, datesComparable: null, statusFromDocument: true }));
    b.set('affected_datasets', datasets);
    b.set('autonomy_class', autonomyFor(mat.level));
    b.set('detected_at', this.#now());
    b.set('as_of', this.asOf);
    b.set('supersedes', null);
    if (status.taxonomy) b.fact('old_value', status.taxonomy, status.why, ['ev-corpus']);
    else b.openNull('old_value', 'What status does the corpus record for this act?', 'A legislative_status on the instrument record; it carries none.');
    b.fact('new_value', quote, `Row ${entry.row_index + 1} of the ${RELATIONS_QUERY} answer, as the endpoint returned it (CSV: rel, celex, date).`, ['ev-doc']);
    b.ep.fact.push({ field: 'source_snapshot', statement: block.note, evidence_refs: ['ev-doc'] });
    b.inference('change_kind', classification.kind, classification.why.split('.')[0], ['ev-doc', 'ev-corpus'],
      `${classification.why} The row's relation «${entry.row.rel}» is read as the status «${RELATION_STATUS[entry.row.rel]}» the relation would place the act in (agent/detector/store/delta.mjs RELATION_STATUS), and the corpus's status as the other side; the table itself is unchanged.`);
    b.inference('materiality', mat.level, `This change is ${mat.level.replace(/_/g, ' ')}.`, ['ev-doc', 'ev-corpus'], mat.why);
    b.inference('affected_pages', pages, `${pages.length} page(s) render a value from ${datasets.join(', ')}.`, ['ev-corpus'],
      `Derived in agent/detector/surfaces.mjs from the modules each page loads.${caveats.length ? ` ${caveats.join(' ')}` : ''}`);
    b.ep.unresolved.push({
      field: null,
      question: `Does the text of ${entry.row.celex} name ${line.celex}?`,
      missing: 'The independent check: the Legal Verifier looking for the act\'s identifier in the stored text of the act SPARQL says relates to it (agent/verifier/naming.mjs). LEGAL_CHANGE forbids a detection verifying itself, and this one has not been.',
      absence_kind: 'null_not_researched', blocks: false,
    });
    b.ep.unresolved.push({
      field: null,
      question: `What does «${entry.row.rel}» by ${entry.row.celex} change for the rules and claims that cite ${line.celex}?`,
      missing: 'A person reading the act that relates to it. No text was read for its meaning here (docs/AI-SAFE-BOUNDARIES.md §0).',
      absence_kind: 'null_not_researched', blocks: false,
    });
    return this.#ship(span, b.build(), [diff.current_snapshot_id]);
  }

  /* -------------------------------------------------------- unclassified */

  /** One DataGap for a candidate the table has no kind for. Exported through emitCandidate for the suite. */
  #gap(span, { entities, attribute, what, why, leads, derived_from, question }) {
    const b = this.#builder('DataGap', span);
    b.addEvidence({ evidence_id: 'ev-absent', kind: 'absent', source_id: null, url: null, locator: null, title: null, publisher: null, quote: null, retrieved_at: null, checksum: null, supports: null, role: 'unresolved' });
    for (const e of entities.length ? entities : [{ kind: 'instrument', id: null }]) {
      b.addEntity({ kind: e.kind, id: e.id, path: HOME_OF[e.kind] ?? null, field: attribute, note: e.id ? 'The record the unclassified change is about.' : 'The unclassified change names no single record.' });
    }
    b.set('gap_id', this.ids.mint('gap', { kind: 'coverage_gap', entities: entities.map((e) => ({ kind: e.kind, id: e.id, path: HOME_OF[e.kind] ?? null })), subject: attribute, discriminator: what }));
    b.set('gap_kind', 'coverage_gap');
    b.set('absence_kind', 'no_rule_matched');
    b.set('what_is_missing', what);
    b.set('why_open', `${why} Filing it under the nearest of the fourteen kinds would report a change nobody established. NOT DETERMINED is the answer, and it is never «probably nothing».`);
    b.set('closes_with', 'A person deciding what this is — reading the text where a text moved — and, if the corpus needs to distinguish it, the author deciding a kind for it (a change to the agent layer\'s vocabulary, with its own §8 row).');
    b.set('candidate_leads', leads);
    b.set('blocking', false);
    b.set('first_seen_at', this.#now());
    b.set('last_reviewed_at', null);
    b.set('state', 'open');
    b.set('closed_by', null);
    b.ep.unresolved.push({ field: null, question, missing: 'A decision about what this change is. The transition table is deliberately incomplete and reports its holes.', absence_kind: 'no_rule_matched', blocks: false });
    return this.#ship(span, b.build(), derived_from);
  }

  /**
   * A candidate through the existing table: a RegulatoryChange where it has a kind, a
   * DataGap where it has none, nothing where the table says «not a change». The one path
   * every candidate of this module takes; exported so the suite can drive the table's
   * holes (an earlier date) through it.
   */
  emitCandidate(span, c) {
    const classification = classify({
      corpus_has_no_record: c.corpus_has_no_record === true,
      corpus_status_unmappable: c.corpus_status_unmappable === true,
      entity_kind: c.entity_kind, attribute: c.attribute,
      old_value: c.old_value, new_value: c.new_value,
      old_status: c.old_status, new_status: c.new_status,
      bytes_changed: c.bytes_changed, values_equal: c.values_equal,
    });
    span.decide({
      decision: classification.kind ?? 'unclassified',
      rationale: classification.why,
      alternatives: classification.considered.map((r) => ({ option: r, why_not: 'tested first and did not match' })),
      confidence: classification.kind ? 0.7 : 0.4, risk: 'medium', inputs_ref: c.derived_from,
    });
    if (!classification.kind && classification.not_a_change) return { kind: 'not_a_change', why: classification.why };
    if (!classification.kind) {
      return {
        kind: 'gap',
        record: this.#gap(span, {
          entities: c.entities, attribute: c.attribute,
          what: c.what ?? `A kind for «${c.old_value ?? 'nothing'}» → «${c.new_value ?? 'nothing'}»${c.attribute ? ` at ${c.attribute}` : ''}.`,
          why: classification.why,
          leads: [...(c.leads ?? []), ...classification.considered.map((r) => `Tested and did not match: ${r}`)],
          derived_from: c.derived_from, question: c.question ?? `What kind of change is «${c.old_status ?? c.old_value}» → «${c.new_status ?? c.new_value}»?`,
        }),
      };
    }
    if (!c.build) throw new Error(`a candidate classified ${classification.kind} with no way to build its record`);
    return { kind: 'change', record: c.build(classification) };
  }

  /* -------------------------------------------------------- the run */

  /**
   * @param {{celex?:string[]|null, assess?:boolean}} opts  restrict to these CELEX (all the store
   *   holds by default); `assess: false` leaves the impact to a later stage — LEGAL_CHANGE assesses
   *   only a change the Verifier has confirmed (agent/orchestrator/legal-change-dispatchers.mjs).
   */
  async run({ celex = null, assess = true } = {}) {
    this.assessHere = assess !== false;
    const run = this.tracer.startRun({
      kind: 'agent', agent: DETECTOR_AGENT,
      task: 'Detect, from the snapshot store, relations the corpus does not record and texts that moved; classify each through the existing transition table.',
      inputs: { as_of: this.asOf, celex, simulated: this.simulated },
    });
    const out = {
      as_of: this.asOf, changes: [], assessments: [], gaps: [], concordant: [], not_compared: [], no_detection: [],
      text_changes: [], retrieval_gaps: [], refused: [],
    };
    try {
      const checks = latestChecks(this.store, { simulated: this.simulated, celex });

      for (const line of checks) {
        const span = run.startTool({ name: line.lane === SPARQL_LANE ? 'detector.store.relations' : 'detector.store.text', inputs: { celex: line.celex, snapshot_id: line.snapshot_id } });
        try {
          if (line.lane === SPARQL_LANE) {
            if (line.query_id !== RELATIONS_QUERY) { span.end({ status: 'ok', outputs: { skipped: line.query_id } }); continue; }
            this.#relations(span, line, out);
          } else {
            this.#text(span, line, out);
          }
          span.end({ status: 'ok' });
        } catch (err) {
          /* A comparison that broke is a comparison that did not happen — never «no change». */
          span.error(err, { fatal: false });
          span.end({ status: 'failed' });
          out.refused.push({ celex: line.celex, snapshot_id: line.snapshot_id, reason: err.message });
        }
      }

      /* A retrieval that failed stays what it was: a DataGap the connector emitted, carried
         here so a run's report cannot read as complete. Not re-emitted (one home). */
      for (const id of this.store.runIds()) {
        const r = this.store.readRun(id);
        if (r.run_type !== 'acquire' || r.simulated !== this.simulated) continue;
        for (const g of r.gaps ?? []) if (!celex || celex.includes(g.celex)) out.retrieval_gaps.push({ run_id: id, ...g });
      }

      run.end({ status: 'ok', outputs: { changes: out.changes.length, gaps: out.gaps.length, no_detection: out.no_detection.length } });
      return { trace_id: run.trace_id, ...out };
    } catch (err) {
      run.error(err, { fatal: true });
      run.end({ status: 'failed' });
      throw err;
    }
  }

  #relations(span, line, out) {
    const diff = diffOfLine(this.store, line);
    const rows = parseCsv(this.store.readObject(line.object)).rows;
    const delta = relationDelta({ db: this.corpus.db, celex: line.celex, rows });
    if (!rows.length) {
      out.no_detection.push({ celex: line.celex, snapshot_id: line.snapshot_id, comparison: diff.comparison, why: `The ${RELATIONS_QUERY} answer has no row. Not «no relation»: the query asks for three relations, and an answer is what the endpoint held at that moment (architecture §H).` });
    }
    for (const entry of delta.entries) {
      if (entry.recorded === 'not_compared') { out.not_compared.push({ celex: line.celex, row: entry.row, why: entry.why }); continue; }
      if (!isUnrecorded(entry)) { out.concordant.push({ celex: line.celex, row: entry.row, recorded: entry.recorded, edges: entry.edges, mentions: entry.mentions, why: entry.why }); continue; }
      if (delta.subjects.length !== 1) {
        out.not_compared.push({ celex: line.celex, row: entry.row, why: `${delta.subjects.length} instruments carry ${line.celex} (${delta.subjects.join(', ')}); comparing against one of them would choose which record the row is about.` });
        continue;
      }
      const subject = delta.subjects[0];
      const status = corpusStatusOf(this.corpus, subject);
      const r = this.emitCandidate(span, {
        entity_kind: 'instrument', attribute: 'legislative_status',
        old_value: status.taxonomy, new_value: csvRow(entry.row),
        old_status: status.status, new_status: RELATION_STATUS[entry.row.rel],
        corpus_has_no_record: false,
        corpus_status_unmappable: status.present === true && status.taxonomy !== null && status.status === null,
        bytes_changed: diff.bytes_changed, values_equal: false,
        entities: [{ kind: 'instrument', id: subject }],
        derived_from: [diff.current_snapshot_id],
        leads: [`${RELATIONS_QUERY} row ${entry.row_index + 1} of ${diff.current_snapshot_id}: «${csvRow(entry.row)}». ${entry.why}`],
        what: `A kind for «${status.taxonomy ?? 'no status'}» → «${csvRow(entry.row)}» on ${subject}, from ${diff.current_snapshot_id}.`,
        build: (classification) => this.#relationRecord(span, { line, diff, entry, subject, status, classification }),
      });
      if (r.kind === 'change') {
        out.changes.push(r.record);
        if (!this.assessHere) continue;
        const a = this.detector.assess(span, r.record, { derived_from: [diff.current_snapshot_id] });
        if (a) out.assessments.push(a);
      } else if (r.kind === 'gap') out.gaps.push(r.record);
      else out.not_compared.push({ celex: line.celex, row: entry.row, why: r.why });
    }
  }

  #text(span, line, out) {
    const diff = diffOfLine(this.store, line);
    if (!TEXT_COMPARISONS.includes(diff.comparison)) {
      out.no_detection.push({ celex: line.celex, snapshot_id: line.snapshot_id, language: line.language, format: line.format, comparison: diff.comparison, why: diff.note });
      return;
    }
    const impact = articleImpact({ db: this.corpus.db, celex: line.celex, comparison: diff.comparison, article_changes: diff.article_changes });
    const keys = (diff.article_changes ?? []).map((a) => `${a.article} (${a.change})`);
    const entities = this.#entitiesFor(line.celex);
    const r = this.emitCandidate(span, {
      entity_kind: entities[0]?.kind ?? 'instrument', attribute: null,
      old_value: diff.previous_sha256, new_value: diff.current_sha256,
      old_status: null, new_status: null, bytes_changed: true, values_equal: false,
      entities,
      derived_from: [diff.previous_snapshot_id, diff.current_snapshot_id].filter(Boolean),
      what: `A kind for the text of ${line.celex} (${line.language}, ${line.format}) moving between ${diff.previous_snapshot_id} and ${diff.current_snapshot_id}: ${diff.comparison}${keys.length ? `, Articles ${keys.join(', ')}` : ', no Article located'}.`,
      question: `What changed in the text of ${line.celex}${keys.length ? ` at ${keys.join(', ')}` : ''}, and does it matter to what the corpus says?`,
      leads: [
        diff.note,
        impact.located
          ? `Cited at the moved Articles by: ${impact.articles.map((a) => `${a.unit} → rules ${a.rules.join(', ') || 'none'}; claims ${a.claims.join(', ') || 'none'}`).join(' · ') || 'nothing'}.`
          : `Not located: everything citing the act's tier-1 text — ${impact.reached.rules.length} rule(s), ${impact.reached.claims.length} claim(s).`,
      ],
    });
    out.text_changes.push({ celex: line.celex, snapshot_id: line.snapshot_id, comparison: diff.comparison, article_changes: diff.article_changes, impact, gap_id: r.record?.gap_id ?? null });
    if (r.kind === 'gap') out.gaps.push(r.record);
    else if (r.kind === 'change') out.changes.push(r.record);
  }
}

export { laneOf };
