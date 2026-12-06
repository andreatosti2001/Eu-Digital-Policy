/* ============================================================
   agent/verifier/naming.mjs — the independent check of a relation
   (Track M automation S3, S3.3; architecture §C.4 step 7)

   A relation the detector found in SPARQL's metadata — «X amends Y»
   — is checked in a SECOND CHANNEL: the stored text of X, the act
   said to relate to Y. The check is whether that text contains Y's
   identifier. It is a COMPARISON OF IDENTIFIERS in the text the
   snapshot store holds, not a reading of the law: it never says what
   X does to Y, only whether X's own text names Y.

   THE IDENTIFIER, AND WHY IT IS DERIVED THE WAY IT IS. A CELEX of an
   act of secondary law (sector 3) is the year, a type letter and a
   number padded to four digits — `32016R0679`. The Official Journal
   cites such an act by its year and number: «2016/679» in the
   numbering used from 2015, «679/2016» in the regulations' older
   one. Both strings are formed from the CELEX deterministically, as
   tools/attestation-audit.mjs `celexOf` forms a CELEX from an ELI;
   neither is a fact taken from memory. A number alone could be
   another act's of the same year and number, so in English the
   type's word (Regulation, Directive, Decision — the CELEX letter
   R, L, D) must occur within forty characters before it; in Italian
   or French (a corrigendum, by the author's decision on corrigenda)
   the word is not checked and the record says so.

   THREE OUTCOMES, AND THE ASYMMETRY.

     confirmed           the number, with the type's word, occurs in
                         the stored text of X. Narrowly: X's text
                         NAMES Y. Not that X amends Y.
     not_determinable    the text is held and the identifier is not
                         found (or found without the type's word, or
                         Y's CELEX is not one the form applies to).
                         THE RELATION STAYS UNCONFIRMED — absence of a
                         string is not a contradiction of SPARQL, and
                         this never returns `contradicted`.
     source_unavailable  X's text is not in the store. A DataGap is
                         written beside the record: a gap of the store
                         stays a gap, and is never a confirmation.

   Agent `legal-verifier`: a different agent from the detector that
   found the relation (H3), reading what the detector did not.
   ============================================================ */

import { isoOf } from '../observability/ids.mjs';
import { emit } from '../schemas/gateway.mjs';
import { IdMinter } from '../schemas/identity.mjs';
import { SnapshotStore } from '../snapshots/store.mjs';
import { normalise, bodyOf } from '../snapshots/extract.mjs';
import { RecordBuilder } from './build.mjs';
import { VERIFIER_AGENT } from './verifier.mjs';

const TYPE_WORD = Object.freeze({ R: 'Regulation', L: 'Directive', D: 'Decision' });
const WINDOW = 40;

/** The strings an act's CELEX is cited by, or null where the form does not apply. */
export function identifiersOf(celex) {
  const m = String(celex ?? '').match(/^3(\d{4})([A-Z])(\d{4})$/);
  if (!m) return null;
  const [, year, letter, padded] = m;
  const n = String(Number(padded));
  return { year, letter, number: n, type_word: TYPE_WORD[letter] ?? null, forms: [`${year}/${n}`, `${n}/${year}`] };
}

/** Every place the identifier occurs in a normalised text, with whether the type's word precedes it. */
export function findIdentifier(text, ids) {
  const hits = [];
  for (const form of ids.forms) {
    const re = new RegExp(`(?<![0-9/])${form.replace('/', '\\/')}(?![0-9])`, 'g');
    let m;
    while ((m = re.exec(text))) {
      const before = text.slice(Math.max(0, m.index - WINDOW), m.index);
      hits.push({ form, offset: m.index, type_word_before: ids.type_word ? before.includes(ids.type_word) : false });
    }
  }
  return hits.sort((a, b) => a.offset - b.offset);
}

/** The last manifestation the store holds for a CELEX, in any language, as simulated as asked. */
export function heldText(store, celex, { simulated }) {
  const lines = store.histories()
    .filter(([, lane]) => lane !== 'sparql')
    .flatMap(([, , rel]) => SnapshotStore.effective(store.readLines(rel)))
    .filter((l) => l.celex === celex && l.kind === 'manifestation' && l.simulated === simulated)
    .sort((a, b) => String(a.retrieved_at).localeCompare(String(b.retrieved_at)));
  return lines.length ? lines[lines.length - 1] : null;
}

export class NamingCheck {
  /** @param {{tracer:object, records:object, store:SnapshotStore, simulated?:boolean}} opts */
  constructor({ tracer, records, store, simulated = false }) {
    this.tracer = tracer;
    this.records = records;
    this.store = store;
    this.simulated = simulated === true;
    this.ids = new IdMinter();
  }

  #now() { return isoOf(this.tracer.clock.now()); }
  #builder(contract, span) { return new RecordBuilder({ contract, agent: VERIFIER_AGENT, now: this.#now(), span, simulated: this.simulated }); }
  #ship(span, record, derived_from) {
    emit(span, record, { allowSimulated: this.simulated, derived_from });
    this.records.write(record);
    return record;
  }

  /**
   * Check one relation.
   * @param {object} span   the span to work in
   * @param {{relating:string, related:string, relation:string, subject?:string|null, change_id?:string|null}} q
   *   `relating`: the CELEX of the act SPARQL says relates (X); `related`: the CELEX it relates to (Y).
   * @returns {{verification:object, gap:object|null}}
   */
  check(span, { relating, related, relation, subject = null, change_id = null }) {
    const tool = span.startTool({ name: 'verifier.naming', inputs: { relating, related, relation } });
    const statement = `The text of ${relating} names ${related}, the act the Publications Office's metadata says it ${relation === 'corrects' ? 'corrects' : relation === 'repeals' ? 'repeals' : 'amends'}.`;
    const derived = change_id ? [change_id] : [];
    const line = heldText(this.store, relating, { simulated: this.simulated });
    const ids = identifiersOf(related);
    const b = this.#builder('VerificationRecord', tool);
    const entities = [
      ...(subject ? [{ kind: 'instrument', id: subject, path: null, field: null, note: `The act ${related}, which the relation is about.` }] : []),
      { kind: 'document', id: line?.snapshot_id ?? `celex:${relating.toLowerCase().replace(/[()]/g, '.')}`, path: null, field: null, note: `The text of ${relating} as the snapshot store holds it.` },
    ];
    for (const e of entities) b.addEntity(e);
    b.set('verification_id', this.ids.mint('ver', { kind: 'naming', entities: entities.map((e) => ({ kind: e.kind, id: e.id, path: null })), subject: `${relating} ${relation} ${related}` }));
    b.set('statement', statement);
    b.set('checked_at', this.#now());
    b.set('checked_by_kind', 'agent');
    b.set('checked_by', VERIFIER_AGENT);
    b.set('conflicting_evidence', []);
    b.set('supersedes', null);
    b.set('recheck_after', null);
    for (const [f, q, m] of [
      ['document_id', 'What identifier does the document give itself?', 'Not read: this check looks for another act\'s identifier in the text, not for the text\'s own.'],
      ['legal_status', 'What state is the act in?', 'Not this check\'s question: it compares identifiers and reads no status.'],
      ['publication_date', 'When was it published?', 'Not this check\'s question.'],
      ['entry_into_force_date', 'When did it enter into force?', 'Not this check\'s question.'],
      ['applicability_date', 'From when does it apply?', 'Not this check\'s question.'],
    ]) b.openNull(f, q, m);

    /* ---- not held: a DataGap, never a confirmation ---- */
    if (!line) {
      b.addEvidence({ evidence_id: 'ev-absent', kind: 'absent', source_id: null, url: null, locator: null, title: null, publisher: null, quote: null, retrieved_at: null, checksum: null, supports: null, role: 'unresolved' });
      b.set('method', `Looked in the snapshot store for a manifestation of ${relating} (any language, ${this.simulated ? 'simulated' : 'live'}); none is held. Nothing was compared.`);
      b.inference('verdict', 'source_unavailable', `The text of ${relating} is not in the store.`, ['ev-absent'], 'The store holds no manifestation of the act SPARQL names. A text not held is not read, and a relation not read in its text is not confirmed.');
      b.set('confidence', 0.9);
      b.openNull('supporting_location', 'Where does the text name the act?', 'The text, which is not held.');
      b.openNull('source_tier', 'Which tier is the text?', 'A text that is not held.');
      b.openNull(null, `Does the text of ${relating} name ${related}?`, `A retrieval of ${relating} into the snapshot store (node agent/snapshots/cli.mjs acquire --celex ${relating}); it is not on the watchlist unless data/ cites it.`, { blocks: true });
      b.set('residual_gap', `Everything: the text of ${relating} is not in the store, so the relation SPARQL reports stays unconfirmed.`);
      const verification = this.#ship(tool, b.build(), derived);

      const g = this.#builder('DataGap', tool);
      g.addEvidence({ evidence_id: 'ev-absent', kind: 'absent', source_id: null, url: null, locator: null, title: null, publisher: null, quote: null, retrieved_at: null, checksum: null, supports: null, role: 'unresolved' });
      g.addEntity({ kind: 'document', id: entities[entities.length - 1].id, path: null, field: null, note: `The text of ${relating}, not held.` });
      g.set('gap_id', this.ids.mint('gap', { kind: 'missing_source', entities: [{ kind: 'document', id: entities[entities.length - 1].id, path: null }], subject: relating }));
      g.set('gap_kind', 'missing_source');
      g.set('absence_kind', 'null_not_researched');
      g.set('what_is_missing', `The text of ${relating} in the snapshot store, to check that it names ${related}.`);
      g.set('why_open', 'The independent check of a relation reads the relating act\'s own text; the store holds none for it. A gap of the store stays a gap: it is never a confirmation.');
      g.set('closes_with', `Retrieving ${relating} into the store and running the check again.`);
      g.set('candidate_leads', [statement]);
      g.set('blocking', false);
      g.set('first_seen_at', this.#now());
      g.set('last_reviewed_at', null);
      g.set('state', 'open');
      g.set('closed_by', null);
      g.ep.unresolved.push({ field: null, question: `Does the text of ${relating} name ${related}?`, missing: `The text of ${relating}.`, absence_kind: 'null_not_researched', blocks: false });
      const gap = this.#ship(tool, g.build(), [verification.verification_id]);
      tool.end({ status: 'ok', outputs: { verdict: 'source_unavailable' } });
      return { verification, gap };
    }

    /* ---- held: compare identifiers ---- */
    const text = normalise(bodyOf(this.store.readObject(line.object).toString('utf8')));
    const hits = ids ? findIdentifier(text, ids) : [];
    const english = line.language === 'eng';
    const named = hits.filter((h) => (english ? h.type_word_before : true));
    const confirmed = Boolean(ids && named.length && (english ? true : hits.length));
    const first = named[0] ?? hits[0] ?? null;

    b.addEvidence({
      evidence_id: 'ev-doc', kind: 'retrieved_document', source_id: null,
      url: line.manifestation_uri,
      locator: first ? `normalised body, character ${first.offset}` : 'the normalised body, searched whole',
      title: null, publisher: null,
      quote: first ? first.form : null,
      retrieved_at: line.retrieved_at, checksum: line.sha256,
      supports: confirmed ? 'supports:direct' : 'supports:context', role: 'primary',
    });
    b.set('method', `Read ${line.snapshot_id} (${line.language}, ${line.format}) from the snapshot store, normalised as agent/snapshots/extract.mjs does, and searched it for ${ids ? `«${ids.forms.join('» or «')}»${english && ids.type_word ? ` preceded within ${WINDOW} characters by «${ids.type_word}»` : ''}` : 'an identifier — none can be formed from this CELEX'}. A comparison of identifiers; no sentence was read for its meaning.`);
    b.inference('source_tier', 'tier:1', 'The Official Journal text as the Publications Office\'s Cellar serves it.', ['ev-doc'], 'The address is the manifestation Cellar resolved for the CELEX (docs/CELLAR-CONNECTOR.md §4). An estimate of the tier, as the contract types it; the settled tier is a source record\'s.');
    b.set('confidence', confirmed ? 0.6 : 0.4);

    if (confirmed) {
      b.inference('verdict', 'confirmed', `The text of ${relating} contains «${first.form}»${english ? ` after «${ids.type_word}»` : ''}.`, ['ev-doc'], 'An identifier formed from the CELEX found in the stored, normalised text. It confirms that the text NAMES the act; what it does to it is not read.');
      b.fact(null, true, `«${first.form}» occurs at character ${first.offset} of the normalised body of ${line.snapshot_id}${english ? `, «${ids.type_word}» within ${WINDOW} characters before it` : ''}.`, ['ev-doc']);
      b.fact('supporting_location', { raw: `normalised body, character ${first.offset}`, article: null, paragraph: null, page: null }, 'The offset of the first occurrence in the text as normalised.', ['ev-doc']);
      b.set('residual_gap', `What ${relating} does to ${related}: this check found that it names it, not that it ${relation === 'corrects' ? 'corrects' : relation} it, and not which Articles it reaches.${english ? '' : ` The text is in ${line.language}; the type's word was not checked.`}`);
    } else {
      const why = !ids
        ? `No identifier can be formed from ${related} (only a sector-3 CELEX of one type letter has the year/number form).`
        : hits.length
          ? `«${hits[0].form}» occurs, but not after «${ids.type_word}» within ${WINDOW} characters, so it may be another act's number.`
          : `Neither «${ids.forms.join('» nor «')}» occurs in the text.`;
      b.inference('verdict', 'not_determinable', why, ['ev-doc'], 'The text is held and was searched. Not finding an identifier does not contradict the metadata — an act may cite another by a title or a reference this search does not form — so the relation stays unconfirmed, never contradicted.');
      b.openNull('supporting_location', 'Where does the text name the act?', why);
      b.openUnknown(null, `Does the text of ${relating} name ${related}?`, `${why} A person reading the text, or a search for another form of reference.`);
      b.set('residual_gap', `Whether ${relating} names ${related} at all: ${why} The relation SPARQL reports stays unconfirmed.`);
    }
    const verification = this.#ship(tool, b.build(), derived);
    tool.end({ status: 'ok', outputs: { verdict: verification.verdict } });
    return { verification, gap: null };
  }
}
