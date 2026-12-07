/* ============================================================
   agent/maintenance/plan.mjs — from a confirmed detection to an
   operation on a file (Track M automation S4, S4.1; architecture
   §C.2, the `data/instruments.json` row)

   THE INPUT is what S3's engine leaves: a `RegulatoryChange` the
   StoreDetector raised from a `relations-v1` answer, and the
   `VerificationRecord` the naming check wrote about it
   (agent/verifier/naming.mjs). THE OUTPUT is a `DataProposal` of
   kind `create_relationship` — one exact edit to
   `data/instruments.json` that `agent/implement/apply.mjs` can apply
   — behind an `ApprovalRequest`, or a refusal saying which condition
   failed. NOTHING HERE WRITES A FILE: the edit is computed and
   proposed; applying it is agent/maintenance/preview.mjs's, in a
   temporary clone, and deciding it is a person's.

   ONLY A CONFIRMED RELATION BECOMES AN OPERATION, AND ONLY IF EVERY
   VALUE IT WOULD WRITE IS ALREADY IN THE REPOSITORY OR IN THE STORE.
   In order, each a refusal with its reason, never a substitute:

     1  the relation is amends or repeals — a corrigendum has no
        structured home in data/ (docs/MAINTENANCE-ENGINE.md §8, C-3),
        so it becomes nothing until the author decides one;
     2  the naming check came back `confirmed` — `not_determinable`
        and `source_unavailable` stay what they are;
     3  exactly one instrument carries each end's CELEX — creating an
        instrument is not an edge, and choosing between two is a
        decision nobody made;
     4  exactly one tier-1 source record carries the relating act's
        CELEX — creating a source record is red tier, and the
        machine's retrieval is not a reading (§C.2, the sources row);
     5  the identifier is found inside one Article block of the
        relating act's stored text — the locator is that block's key,
        «Art. N», a POSITION IN THE MARKUP and not an article number
        read as a fact (agent/detector/store/articles.mjs);
     6  no edge of that kind already joins the two, and the edge's id
        is free — ids are never renamed;
     7  the file has the shape the edit assumes: byte-identical to its
        own JSON.stringify(…, null, 2), so the one inserted record is
        the whole diff (a wholesale reformat of data/ is red tier).

   WHAT THE EDGE CARRIES, BY THE AUTHOR'S DECISIONS (docs/ROADMAP-v2.md
   §8, 6 Dec 2026): `last_verified: null` and `requires_verification:
   true` — the machine never writes a date of human reading, so the
   preview and the decided branch fail `tools/validate.mjs`
   DATA-CONTRACT and `tools/evidence-audit.mjs` M-09 until a person
   adds it; `supports:direct` at «Art. N», flagged in a composed note
   that says the text NAMES the act and that what it amends has not
   been read. The summary and the note are COMPOSED from ids, CELEX,
   snapshot ids and SHA-256 — `agent/proposals/data/annotate.mjs`'s
   method: no sentence here is written freely, and the suite
   recomputes them.

   EVERY OPERATION IS `human_only`. The contract forces it for
   `create_relationship` (agent/schemas/contracts/data-proposal.mjs),
   and `CLASS_TODAY` below states it once more so the suite can assert
   that no path here produces another class.
   ============================================================ */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isoOf } from '../observability/ids.mjs';
import { emit } from '../schemas/gateway.mjs';
import { IdMinter, contentId } from '../schemas/identity.mjs';
import { RELATIONSHIP_OPERATION_KIND } from '../schemas/types.mjs';
import { RecordBuilder } from '../verifier/build.mjs';
import { heldText, identifiersOf, findIdentifier } from '../verifier/naming.mjs';
import { extractArticles } from '../snapshots/extract.mjs';
import { unitOfKey } from '../detector/store/articles.mjs';
import { RELATIONS_QUERY } from '../detector/store/detect.mjs';
import { RELATION_EDGE, rowOf } from '../detector/store/delta.mjs';
import { FOUR_VALIDATORS, datasetEvidence } from '../integrate/propose.mjs';
import { PROPOSER_AGENT } from '../proposals/data/proposals.mjs';
import { celexOf } from '../../tools/attestation-audit.mjs';

const arr = (x) => (Array.isArray(x) ? x : []);

/** The one class an operation of this module has today (architecture §E; S4 prompt S4.1). */
export const CLASS_TODAY = 'human_only';

/** The dataset every operation here targets. */
export const EDGE_HOME = 'data/instruments.json';

/** The end of data/instruments.json as JSON.stringify(…, null, 2) writes it: the last
 *  relationship's closing brace, the array's, the file's. The edit replaces it. */
export const FILE_TAIL = '\n    }\n  ]\n}';

/** Two further checks the edge fails by design until a person reads the act (§8, 6 Dec 2026). */
export const EXPECTED_FAILURES = Object.freeze([
  { check: 'tools/validate.mjs', code: 'DATA-CONTRACT', why: 'relationships[].last_verified is null where the accepted shape admits a string' },
  { check: 'tools/evidence-audit.mjs', code: 'M-09', why: 'last_verified missing or not a date' },
]);

/** The word an edge id ends with, read off the edge kind. */
const kindWord = (kind) => String(kind).split(':')[1];

/** The verb of the composed sentences, per relation. */
const VERB = Object.freeze({ amends: 'amends', repeals: 'repeals' });

/**
 * Where, in the relating act's stored text, the identifier of the related act occurs.
 * The same comparison agent/verifier/naming.mjs makes on the whole body, made per Article
 * block, so the result is the block's key, never a number read from the text.
 */
export function locateNaming(store, { relating, related, simulated }) {
  const line = heldText(store, relating, { simulated });
  if (!line) return { located: false, why: `the store holds no text of ${relating}` };
  const ids = identifiersOf(related);
  if (!ids) return { located: false, why: `no identifier can be formed from ${related}` };
  const x = extractArticles(store.readObject(line.object), { format: line.format, language: line.language });
  if (x.structure === 'unparsed') return { located: false, why: `the text ${line.snapshot_id} has no Article structure either extractor path reads (${x.reason})`, line };
  const english = line.language === 'eng';
  for (const a of x.articles) {
    const hit = findIdentifier(a.text, ids).find((h) => (english ? h.type_word_before : true));
    if (!hit) continue;
    const unit = unitOfKey(a.article);
    if (!unit) return { located: false, why: `the identifier occurs in the block ${a.article}, which maps to no locator unit`, line };
    return { located: true, line, article_key: a.article, unit, form: hit.form, article_sha256: a.sha256, structure: x.structure };
  }
  return { located: false, why: `«${ids.forms.join('» or «')}» occurs in no Article block of ${line.snapshot_id}${english ? ` after «${ids.type_word}»` : ''} (it may occur outside the Articles, in a recital or a citation)`, line };
}

/** The edge the operation would add, composed: every value an id, a CELEX, a snapshot id or a hash. */
export function composeEdge({ from, to, kind, rel, relatingCelex, relatedCelex, sourceId, loc, sparql, verificationId, asOf }) {
  const verb = VERB[rel];
  return {
    id: `rel-${from}-${to}-${kindWord(kind)}`,
    from,
    to,
    kind,
    symmetric: false,
    summary: `${from} ${verb} ${to}, as the Publications Office's metadata record (CELEX ${relatingCelex} ${verb} CELEX ${relatedCelex}). Proposed by the maintenance pipeline; what it ${verb} has not been read.`,
    provisions: [],
    claims: [],
    sources: [{ source_id: sourceId, supports: 'supports:direct', locator: loc.unit }],
    last_verified: null,
    requires_verification: true,
    verification_note: `Proposed by agent/maintenance/ as of ${asOf}; not read by a person. The Publications Office's metadata relate CELEX ${relatingCelex} to CELEX ${relatedCelex} as «${rel}» (${RELATIONS_QUERY} answer ${sparql.snapshot_id}, SHA-256 ${sparql.sha256}). The text of ${relatingCelex} held as ${loc.line.snapshot_id} (SHA-256 ${loc.line.sha256}) names ${relatedCelex} as «${loc.form}» in the block keyed ${loc.article_key}, recorded as «${loc.unit}»: a position in the markup, not an article number read as a fact (verification ${verificationId}). What ${relatingCelex} ${verb} in ${relatedCelex} has not been read, and last_verified stays null until a person reads it.`,
  };
}

/** The exact edit: the file's tail, and the tail with the edge inserted before it. */
export function edgeOperation(fileText, edge) {
  const parsed = JSON.parse(fileText);
  if (JSON.stringify(parsed, null, 2) !== fileText) {
    return { ok: false, why: `${EDGE_HOME} is not byte-identical to its own JSON.stringify(…, null, 2), so an inserted record would not be the whole diff` };
  }
  if (!fileText.endsWith(FILE_TAIL) || fileText.split(FILE_TAIL).length !== 2) {
    return { ok: false, why: `${EDGE_HOME} does not end with relationships[] as the edit expects (its last record, the array, the file)` };
  }
  const block = JSON.stringify(edge, null, 2).split('\n').map((l) => `    ${l}`).join('\n');
  return {
    ok: true,
    operation: {
      op: 'modify',
      target: EDGE_HOME,
      current: FILE_TAIL,
      proposed: `\n    },\n${block}\n  ]\n}`,
      rationale: `Inserts ${edge.id} as the last record of relationships[]. Every value is composed by agent/maintenance/plan.mjs from ids, CELEX, snapshot ids and SHA-256; the suite recomputes it. Applied, the file equals JSON.stringify of the parsed file with the edge appended, so the record is the whole diff.`,
    },
  };
}

/** The parts a composed edge's proposal id is derived from, and the id itself — one function, so the DataProposal
 *  (`propose`), the assessment's composed[] and the shadow mode's entry carry the same key (Track M automation S8,
 *  7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: the comparison with the person, A1»). Content-derived:
 *  the same change and check give the same id in any run. */
export function edgeProposalParts({ edge, kind, change, verification }) {
  return { kind: RELATIONSHIP_OPERATION_KIND, entities: [{ kind: 'relationship', id: edge.id, path: EDGE_HOME }], subject: kind, discriminator: `${change.change_id}|${verification.verification_id}` };
}
export const edgeProposalId = (composed) => contentId('prop-edge', edgeProposalParts(composed));

export class MaintenancePlanner {
  /**
   * @param {{tracer:object, records:object, store:object, corpus:object, dataDir:string, asOf:string, simulated?:boolean}} opts
   *   `corpus`: loadCorpus() of the data/ the edit is computed against; `dataDir`: that data/ directory, read for the
   *   exact bytes of data/instruments.json.
   */
  constructor({ tracer, records, store, corpus, dataDir, asOf, simulated = false }) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(asOf ?? ''))) throw new Error('MaintenancePlanner needs an explicit asOf date (YYYY-MM-DD)');
    Object.assign(this, { tracer, records, store, corpus, dataDir, asOf, simulated: simulated === true });
    this.ids = new IdMinter();
  }

  #now() { return isoOf(this.tracer.clock.now()); }
  #builder(contract, span) { return new RecordBuilder({ contract, agent: PROPOSER_AGENT, now: this.#now(), span, simulated: this.simulated }); }
  #ship(span, record, derived_from) {
    emit(span, record, { allowSimulated: this.simulated, derived_from });
    this.records.write(record);
    return record;
  }

  /**
   * Compose the operation for one change, or say why there is none. Pure apart from reading the
   * store and the file: nothing is emitted, so the preview can measure what the edit regenerates
   * before the proposal is written (`propose`).
   */
  compose(change, verification) {
    const row = rowOf(change);
    const refuse = (code, why) => ({ ok: false, change_id: change?.change_id ?? null, code, why });
    if (change?.contract !== 'RegulatoryChange') return refuse('not_a_change', 'only a RegulatoryChange is planned');
    if (row.rel === 'corrects') return refuse('corrigendum', 'a corrigendum has no structured home in data/ (docs/MAINTENANCE-ENGINE.md §8, C-3): nothing is proposed until the author decides one');
    const kind = RELATION_EDGE[row.rel];
    if (!kind) return refuse('relation_not_planned', `the relation «${row.rel}» has no edge kind`);
    if (!verification) return refuse('unchecked', 'no independent check of this change: a detection does not verify itself (H3)');
    if (verification.verdict !== 'confirmed') return refuse(`check_${verification.verdict}`, `the naming check is ${verification.verdict}: the relation stays unconfirmed, and an unconfirmed relation is not an operation`);

    const to = change.affected_entities.find((e) => e.kind === 'instrument')?.id ?? null;
    const relatedCelex = this.corpus.instrumentById.get(to)?.celex ?? null;
    const froms = this.corpus.instruments.filter((i) => i.celex === row.celex).map((i) => i.id);
    if (!to || !relatedCelex) return refuse('no_subject', 'the change names no instrument the corpus carries');
    if (froms.length !== 1) return refuse('relating_act_not_one_record', `${froms.length} instrument records carry ${row.celex}${froms.length ? ` (${froms.join(', ')}): choosing one is a decision nobody made` : ': creating an instrument is not an edge'}`);
    const from = froms[0];

    const srcs = this.corpus.sources.filter((s) => s.tier === 'tier:1' && celexOf(s.url) === row.celex).map((s) => s.id);
    if (srcs.length !== 1) return refuse('relating_source_not_one_record', `${srcs.length} tier-1 source records carry ${row.celex}${srcs.length ? ` (${srcs.join(', ')})` : ': creating a source record is red tier, and the machine\'s retrieval is not a reading'}`);

    const loc = locateNaming(this.store, { relating: row.celex, related: relatedCelex, simulated: this.simulated });
    if (!loc.located) return refuse('not_located', loc.why);

    const edges = arr(this.corpus.db.instruments?.relationships);
    const sparql = { snapshot_id: change.source_snapshot.current_snapshot_id, sha256: change.source_snapshot.current_checksum };
    const edge = composeEdge({ from, to, kind, rel: row.rel, relatingCelex: row.celex, relatedCelex, sourceId: srcs[0], loc, sparql, verificationId: verification.verification_id, asOf: this.asOf });
    const same = edges.filter((e) => e.kind === kind && e.from === from && e.to === to).map((e) => e.id);
    if (same.length) return refuse('edge_recorded', `data/ already records ${same.join(', ')}`);
    if (edges.some((e) => e.id === edge.id)) return refuse('id_taken', `the id ${edge.id} is taken by an edge of another kind or direction; ids are never renamed`);

    const text = readFileSync(join(this.dataDir, 'instruments.json'), 'utf8');
    const op = edgeOperation(text, edge);
    if (!op.ok) return refuse('file_shape', op.why);
    return { ok: true, change, verification, row, from, to, relatedCelex, kind, edge, operation: op.operation, loc, sparql, edges_compared: edges.length };
  }

  /**
   * Write the proposal and its request. `regenerated`: the paths `node tools/_footer.mjs` changed when
   * the preview applied this operation (agent/maintenance/preview.mjs), named so the approved scope
   * holds every file the decided commit will carry — C7 refuses one outside it.
   */
  propose(span, composed, { regenerated = [] } = {}) {
    const { change, verification, row, from, to, relatedCelex, kind, edge, operation, loc, sparql } = composed;
    const b = this.#builder('DataProposal', span);
    b.addEvidence({ evidence_id: 'ev-change', kind: 'agent_output', source_id: null, url: null, locator: `RegulatoryChange ${change.change_id}`, title: null, publisher: null, quote: change.new_value, retrieved_at: change.created_at ?? null, checksum: null, supports: 'supports:context', role: 'secondary' });
    b.addEvidence({ evidence_id: 'ev-check', kind: 'agent_output', source_id: null, url: null, locator: `VerificationRecord ${verification.verification_id}`, title: null, publisher: null, quote: verification.statement, retrieved_at: verification.checked_at ?? null, checksum: null, supports: 'supports:context', role: 'secondary' });
    b.addEvidence({ evidence_id: 'ev-text', kind: 'retrieved_document', source_id: edge.sources[0].source_id, url: loc.line.manifestation_uri, locator: `${loc.article_key} (${loc.unit})`, title: null, publisher: null, quote: loc.form, retrieved_at: loc.line.retrieved_at, checksum: loc.line.sha256, supports: 'supports:direct', role: 'primary' });
    b.addEvidence(datasetEvidence('ev-file', { path: EDGE_HOME, locator: `relationships[] — ${composed.edges_compared} edge(s), none ${kind} from ${from} to ${to}`, quote: null, simulated: this.simulated }));

    b.addEntity({ kind: 'relationship', id: edge.id, path: EDGE_HOME, field: 'relationships', note: 'The edge proposed. It does not exist, and this proposal does not create it.' });
    b.addEntity({ kind: 'instrument', id: from, path: EDGE_HOME, field: null, note: `The act carrying CELEX ${row.celex}, from which the edge runs. Not changed.` });
    b.addEntity({ kind: 'instrument', id: to, path: EDGE_HOME, field: null, note: 'The act the edge points to. Not changed.' });
    for (const p of [...new Set(regenerated)].filter((x) => x !== EDGE_HOME).sort()) {
      b.addEntity({ kind: 'page', id: null, path: p, field: null, note: 'Regenerated by node tools/_footer.mjs from data/ after the edit (P-12); its bytes are the generator\'s, compared between the preview and the decided commit.' });
    }

    const proposal_id = this.ids.mint('prop-edge', edgeProposalParts({ edge, kind, change, verification }));
    b.set('proposal_id', proposal_id);
    b.set('dataset', EDGE_HOME);
    b.set('record_kind', 'relationship');
    b.set('record_id', null);
    b.set('operation_kind', RELATIONSHIP_OPERATION_KIND);
    b.set('existing_search', { performed: true, strategies: ['from_to_kind', 'edge_id'], candidates_considered: composed.edges_compared, best_candidate_id: null, best_score: null, why_not_that_one: null });
    b.set('preserves_record_id', true);
    b.set('provenance_disposition', []);
    b.set('substantive', true);
    b.set('verification_refs', [verification.verification_id]);
    b.set('prose_anchor', null);
    b.set('retrieved_and_read', false);
    b.set('supersedes', null);
    b.set('reason', `The ${RELATIONS_QUERY} answer ${sparql.snapshot_id} relates ${row.celex} to ${to} as «${row.rel}», data/ records no ${kind} edge between them, and the naming check ${verification.verification_id} found the identifier in the relating act's stored text. The edge is proposed for a person to read and decide.`);
    b.set('confidence', 0.5);
    b.set('risk', 'high');
    b.set('autonomy_class', CLASS_TODAY);
    b.set('proposed_change', {
      summary: `Add one edge to ${EDGE_HOME} relationships[]: ${edge.id} (${from} ${VERB[row.rel]} ${to}), last_verified null and requires_verification true.`,
      operations: [operation],
      scope_note: `One record added; no existing record, id, source or status changes. Expected to fail ${EXPECTED_FAILURES.map((f) => `${f.check} ${f.code}`).join(' and ')} until a person, having read the act, adds last_verified in a commit of their own (docs/ROADMAP-v2.md §8, 6 Dec 2026). ${regenerated.length ? `Regenerated alongside: ${regenerated.filter((x) => x !== EDGE_HOME).join(', ')}.` : 'What node tools/_footer.mjs regenerates is not yet measured.'}`,
    });
    b.set('validation_requirements', FOUR_VALIDATORS);
    b.set('rollback_plan', {
      method: 'restore_from_commit',
      steps: [`git checkout <base> -- ${[EDGE_HOME, ...regenerated.filter((x) => x !== EDGE_HOME)].join(' ')}`, 'run the four validators and compare with the base'],
      verification: 'every path hashes back to the base commit, and the validators return to the base output',
      irreversible_reason: null,
    });

    b.fact(null, true, `${row.celex} is carried by exactly one instrument (${from}) and one tier-1 source (${edge.sources[0].source_id}); data/ records no ${kind} edge from ${from} to ${to}.`, ['ev-file']);
    b.inference('existing_search', undefined, `${composed.edges_compared} edge(s) compared by kind, from and to, and by id; none is this one.`, ['ev-file'], 'Exact comparison of the three fields and of the composed id; no similarity score.');
    b.inference('substantive', true, 'A new edge changes what the site states about how two acts relate.', ['ev-change'], 'An edge is rendered on the network page and the instrument pages; that it exists is a statement about the law.');
    b.inference(null, undefined, `The edge's locator «${loc.unit}» is the block ${loc.article_key} of ${loc.line.snapshot_id}, where «${loc.form}» occurs.`, ['ev-text'], 'agent/maintenance/plan.mjs locateNaming: the naming check\'s comparison, per Article block. A position in the markup, not an article number read as a fact.');
    b.openNull(null, `What does ${row.celex} ${VERB[row.rel]} in ${relatedCelex}?`, 'A person reading the act. The machine found that its text names the other act and that the metadata relate them; it read no sentence for its meaning.');
    b.openNull(null, 'Does «supports:direct» hold?', 'A person confirming that the Article named states the relation, not only names the act (docs/ROADMAP-v2.md §8, «what a machine-composed edge\'s reference says it supports»).');
    b.openNull(null, 'When was it read?', 'last_verified, written by the person who reads it and by nothing else.');
    const proposal = this.#ship(span, b.build(), [change.change_id, verification.verification_id]);

    const r = this.#builder('ApprovalRequest', span);
    r.addEvidence({ evidence_id: 'ev-proposal', kind: 'agent_output', source_id: null, url: null, locator: `DataProposal ${proposal.proposal_id}`, title: null, publisher: null, quote: null, retrieved_at: proposal.created_at, checksum: null, supports: 'supports:direct', role: 'secondary' });
    for (const e of proposal.affected_entities) r.addEntity(e);
    r.set('approval_id', this.ids.mint('appr', { kind: 'approval', subject: proposal.proposal_id }));
    r.set('proposal_ids', [proposal.proposal_id]);
    r.set('tier', 'red');
    r.set('requested_of', 'the repository owner');
    r.set('why_human_required', 'create_relationship adds an edge that states what the law does to an act: red tier (docs/AI-SAFE-BOUNDARIES.md §3). An agent may propose it; a person reads the act, decides, and dates the reading.');
    r.set('what_to_check', [
      `Open ${loc.line.manifestation_uri} (or the act's Official Journal text) and read the Article the locator «${loc.unit}» names: does it ${VERB[row.rel] === 'amends' ? 'amend' : 'repeal'} ${relatedCelex}, or only cite it?`,
      'Correct the locator, summary or supports value in your own commit if the reading differs; the composed values are the machine\'s.',
      `Add last_verified with the date of your reading; until then ${EXPECTED_FAILURES.map((f) => `${f.check} ${f.code}`).join(' and ')} fail by design.`,
    ]);
    r.set('risk_if_wrong', 'high');
    r.set('consequence_if_wrong', 'The network page and the instrument pages would show a relation between two acts that no person read.');
    r.set('expires_at', null);
    r.set('state', 'requested');
    r.set('decision', null);
    r.inference(null, undefined, 'The tier follows from the class: human_only → red.', ['ev-proposal'], 'AUTONOMY_TIER in agent/schemas/types.mjs.');
    r.openNull(null, 'Has anyone decided this?', 'A signed human decision in agent/implement/decisions/; pending is never granted.', { blocks: true });
    const approval = this.#ship(span, r.build(), [proposal.proposal_id]);
    return { proposal, approval };
  }

  /**
   * Everything a run of S3's engine left, sorted into what becomes an operation and what does not.
   * @param {{changes:object[], checks:Map<string,object>, text_changes?:object[]}} input
   *   `checks`: change_id → the VerificationRecord the naming check wrote about it. A record does
   *   not carry the change it checked (the pairing is the dispatcher's, state.checks), so it is
   *   handed in as pairs rather than guessed from the record's text.
   */
  plan({ changes, checks = new Map(), text_changes = [] }) {
    const out = { composed: [], refused: [], text_changes: [] };
    for (const c of arr(changes)) {
      const r = this.compose(c, checks.get(c.change_id) ?? null);
      (r.ok ? out.composed : out.refused).push(r);
    }
    /* An Article's text changing is a DataGap (§8 of 6 Dec 2026). The operation the architecture
       foresees for it — requires_verification: true on what cites it (§C.2) — is a checkpoint, not
       an assumption (S4 prompt): nothing is composed for it here. */
    for (const t of arr(text_changes)) out.text_changes.push({ celex: t.celex, comparison: t.comparison, gap_id: t.gap_id, operation: null, why: 'an Article\'s text changing becomes no operation: the move toward requires_verification awaits the author (S4 prompt, «un testo cambiato è un DataGap»)' });
    return out;
  }
}
