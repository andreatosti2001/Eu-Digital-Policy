/* ============================================================
   DocumentSnapshot — what one request to the Publications Office
   returned, recorded so that nothing about it has to be remembered

   The nineteenth contract, added by Track M automation S1 (5 Dec
   2026) to the shape of docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.3.
   Kind `record`: something that happened. A snapshot says which
   bytes came back from which address, by which chain of redirects,
   in answer to which headers or which versioned query. It does NOT
   say what the bytes mean. No field here holds a reading of a legal
   text, and the agent that writes it (agent/cellar/) reads none.

   FOUR THINGS IT REFUSES, each a way a retrieval turns into a false
   statement about the law:

   · a truncated body. Its SHA-256 is the hash of part of a document,
     and in a history that reads as "the document changed" (G3). A
     cut retrieval is a DataGap, never a snapshot.
   · "unchanged". There is no field for it: whether the bytes moved
     is DERIVED by comparing `sha256` with `previous_sha256`, and a
     null previous is "no previous snapshot", which is not "no
     change". A statement in the epistemic block claiming the text is
     unchanged while there is nothing to compare it with is refused.
   · anything other than HTTP 200. A 300 is a list, a 404 is an
     absence, a 400 is a malformed request: each is a DataGap.
   · `last_verified` and `attestation`. Those are a person's, and a
     record written by the pipeline is not one a person verified
     (§E.1; docs/ATTESTATION-FORM.md).

   `simulated` is the envelope's field and it comes from the
   transport: a snapshot taken through a scripted responder is
   simulated, and the gate refuses it as actionable.
   ============================================================ */

import { F } from '../fields.mjs';
import { defineContract } from '../define.mjs';

export const SNAPSHOT_KINDS = ['manifestation', 'sparql'];
export const SNAPSHOT_FORMATS = ['xhtml', 'html', 'sparql-csv'];
/** The languages a manifestation is asked in: English, and for a corrigendum with no English expression
 *  Italian, then French — the author's decision (docs/ROADMAP-v2.md §8, «The corrigenda without an English
 *  expression»; G14). No other language is asked, so no other may be recorded. */
export const SNAPSHOT_LANGUAGES = ['eng', 'ita', 'fra'];
export const SNAPSHOT_STRUCTURES = ['eli', 'legacy', 'unparsed'];

/** A CELEX as the watchlist yields it: digits and capitals, a corrigendum's number in parentheses. Nothing
 *  that could close a quoted string in a query or a path segment in an address. */
export const CELEX_PATTERN = /^[0-9][0-9A-Z]{4,15}(\(\d{1,3}\))?$/;
export const isCorrigendum = (celex) => /R\(\d{1,3}\)$/.test(String(celex ?? ''));

/** The CELEX as it may appear inside an id: lower case, a corrigendum's "(01)" as ".01". */
export const celexKey = (celex) => String(celex).toLowerCase().replace(/\((\d+)\)$/, '.$1');

const SNAP_ID = /^snap-([0-9a-f]{12})-([0-9a-z.]+)-([a-z0-9.-]+)-(xhtml|html|sparql-csv)$/;

export const DocumentSnapshot = defineContract({
  name: 'DocumentSnapshot',
  kind: 'record',
  id_field: 'snapshot_id',
  doc: 'One retrieval from the Publications Office, as it happened: the address, the headers or the versioned query, the redirects, the final location, and the length and SHA-256 of the complete body. Never a reading of the text, never "unchanged", never a truncated body.',
  fields: {
    snapshot_id: F.id('"snap-<sha12>-<celex>-<language>-<format>" for a manifestation, "snap-<sha12>-<celex>-<query_id>-sparql-csv" for a SPARQL answer; <sha12> is the first twelve hex digits of sha256, the CELEX in lower case with a corrigendum\'s "(01)" written ".01". Derived from the content, so the same bytes always have the same id.'),
    kind: F.enum(SNAPSHOT_KINDS, 'A manifestation of a work (a document), or the answer of a SPARQL query about one.'),
    celex: F.string('The CELEX number asked about. From data/instruments.json `celex` or from celexOf() of a cited source\'s URL — never typed, never recalled.', { epistemic: 'factual' }),
    language: F.enum(SNAPSHOT_LANGUAGES, 'The Accept-Language sent for the manifestation that answered: "eng", or "ita" then "fra" for a corrigendum with no English expression. Null for a SPARQL answer, which has no language.', { nullable: true }),
    format: F.enum(SNAPSHOT_FORMATS, 'What was asked for and received: XHTML, HTML where no XHTML exists, or a SPARQL CSV answer.'),
    request: F.object({
      url: F.url('The address first requested.'),
      method: F.literal('GET', 'Always GET.'),
      accept: F.string('The Accept header sent.'),
      accept_language: F.string('The Accept-Language header sent. Null for a SPARQL query.', { nullable: true }),
      query_id: F.id('The versioned query template, for a SPARQL answer. Null for a manifestation.', { nullable: true }),
      query_sha256: F.hex(64, 'SHA-256 of the query template\'s text, so a changed template is a different query. Null for a manifestation.', { nullable: true }),
    }, 'What was asked, exactly.'),
    redirects: F.array(F.object({
      status: F.int('The redirect status answered.'),
      location: F.string('The Location header, as sent by the origin.'),
      upgraded_to_https: F.bool('True when an http:// location was fetched over https:// — done explicitly, and recorded here.'),
    }, 'One redirect followed.'), 'The chain from the request to the final location, in order. Empty when the first answer was the document.'),
    manifestation_uri: F.url('The final location the bytes were read from, after every redirect.', { epistemic: 'factual' }),
    retrieved_at: F.iso('When the bytes were received, from the run\'s clock.'),
    http_status: F.int('The final status. Always 200: anything else is a DataGap, not a snapshot.'),
    content_type: F.string('The Content-Type the origin sent, verbatim.', { nullable: true }),
    byte_length: F.int('The length of the complete body, in bytes.'),
    sha256: F.hex(64, 'SHA-256 of the complete body. The bytes themselves are not in the record.'),
    truncated: F.bool('Whether the body was cut at the transport\'s limit. Always false in a valid snapshot: a cut body is a DataGap.'),
    /* 5 Dec 2026, Track M S2 (docs/SNAPSHOT-STORE.md): the two descriptions below said «Null until S2 builds the history» and
       «Null until S2 exists». S2 exists; they now say when each is null. Text only — the fields and the rules are unchanged. */
    previous_sha256: F.hex(64, 'The SHA-256 of the previous snapshot of the same CELEX, language and format, read from the snapshot store\'s history (agent/snapshots/). Null when the run was given no history or the history holds no earlier check — and null means there is nothing to compare with, never that nothing changed.', { nullable: true }),
    structure: F.enum(SNAPSHOT_STRUCTURES, 'What the article extractor (agent/snapshots/extract.mjs) found: ELI article ids, a legacy layout, or nothing it could parse. Null for a SPARQL answer, and for a manifestation taken by a run given no history.', { nullable: true }),
    rows: F.array(F.data('One row of the CSV answer, keyed by its header.'), 'The parsed rows of a SPARQL answer. Null for a manifestation.', { nullable: true }),
  },
  forbidden: {
    unchanged: 'Whether the bytes moved is derived from sha256 and previous_sha256, never stored; and a null previous_sha256 is "nothing to compare with", not "unchanged".',
    changed: 'Same: derived, never stored.',
    bytes_changed: 'The diff is S2\'s, on RegulatoryChange.source_snapshot — not a property of one retrieval.',
    article_changes: 'Belongs to RegulatoryChange.source_snapshot (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.3), which compares two snapshots.',
    last_verified: 'A person\'s field. A record written by the pipeline is not one a person verified (§E.1).',
    attestation: 'Same: the attestation is a person\'s declaration of what they read (docs/ATTESTATION-FORM.md).',
    body: 'The bytes are not stored in the record: their length and SHA-256 are, and the bytes live in the store S2 builds.',
    text: 'Same — and a snapshot reads nothing, so it has no text to give.',
  },
  rules: [
    (r) => (r.truncated === true
      ? ['truncated is true: a body cut at the transport\'s limit has the hash of part of a document, and in a history that reads as a change. The retrieval is a DataGap, never a snapshot (G3)']
      : []),
    (r) => (r.http_status !== 200
      ? [`http_status is ${r.http_status}: only a 200 is a document; a 300, 4xx or 5xx is a DataGap`]
      : []),
    (r) => (typeof r.celex === 'string' && !CELEX_PATTERN.test(r.celex)
      ? [`celex "${r.celex}" is not a CELEX as the watchlist yields one (digits and capitals, a corrigendum's number in parentheses)`]
      : []),
    (r) => {
      const m = SNAP_ID.exec(String(r.snapshot_id ?? ''));
      if (!m) return [`snapshot_id "${r.snapshot_id}" is not "snap-<sha12>-<celex>-<language|query_id>-<format>"`];
      const errs = [];
      if (typeof r.sha256 === 'string' && m[1] !== r.sha256.slice(0, 12)) errs.push('snapshot_id does not begin with the first twelve hex digits of sha256: the id is derived from the bytes');
      if (typeof r.celex === 'string' && m[2] !== celexKey(r.celex)) errs.push(`snapshot_id names ${m[2]}, not this record's CELEX ${r.celex}`);
      const middle = r.kind === 'sparql' ? r.request?.query_id : r.language;
      if (middle && m[3] !== middle) errs.push(`snapshot_id names "${m[3]}" where this record's ${r.kind === 'sparql' ? 'query_id' : 'language'} is "${middle}"`);
      if (m[4] !== r.format) errs.push(`snapshot_id names format ${m[4]}, the record says ${r.format}`);
      return errs;
    },
    (r) => {
      const errs = [];
      if (r.kind === 'manifestation') {
        if (r.format === 'sparql-csv') errs.push('a manifestation is xhtml or html, never sparql-csv');
        if (!r.language) errs.push('a manifestation names the language it was asked in');
        if (r.request && r.request.accept_language !== r.language) errs.push(`language is "${r.language}" but the request sent Accept-Language "${r.request.accept_language}": the record names what was sent`);
        if (r.request && (r.request.query_id !== null || r.request.query_sha256 !== null)) errs.push('a manifestation was asked by address, not by query: query_id and query_sha256 are null');
        if (r.rows !== null) errs.push('a manifestation has no rows; rows are a SPARQL answer\'s');
        if (r.language && r.language !== 'eng' && !isCorrigendum(r.celex)) errs.push(`language "${r.language}" for ${r.celex}, which is not a corrigendum: only a corrigendum with no English expression is asked in Italian or French (§8, «The corrigenda without an English expression»)`);
      }
      if (r.kind === 'sparql') {
        if (r.format !== 'sparql-csv') errs.push('a SPARQL answer is sparql-csv');
        if (r.language !== null) errs.push('a SPARQL answer has no language');
        if (r.request && (!r.request.query_id || !r.request.query_sha256)) errs.push('a SPARQL answer names the versioned query that produced it: query_id and query_sha256');
        if (!Array.isArray(r.rows)) errs.push('a SPARQL answer carries its parsed rows (an empty array when there are none — which is an answer, not an absence)');
        if (r.structure !== null) errs.push('a SPARQL answer has no article structure');
      }
      return errs;
    },
    (r) => (Number.isInteger(r.byte_length) && r.byte_length < 1
      ? ['byte_length is 0: an empty body is not a document']
      : []),
    /* The record's bytes are bound to its evidence: the retrieved document it stands on is the one at
       manifestation_uri, with the same hash. A snapshot whose evidence points elsewhere is two records. */
    (r) => {
      const ev = (Array.isArray(r.evidence) ? r.evidence : []).filter((e) => e?.kind === 'retrieved_document');
      if (!ev.some((e) => e.url === r.manifestation_uri && e.checksum === r.sha256)) {
        return ['no retrieved_document evidence at manifestation_uri carrying this sha256: the record\'s bytes and the evidence it cites must be the same retrieval'];
      }
      return [];
    },
    (r) => {
      if (r.previous_sha256 !== null && r.previous_sha256 !== undefined) return [];
      const said = [...(r.epistemic?.fact ?? []), ...(r.epistemic?.inference ?? [])].map((e) => String(e?.statement ?? ''));
      return said.some((t) => /\bunchanged\b|\bno change\b|\bnot changed\b|\bidentical to\b/i.test(t))
        ? ['previous_sha256 is null, yet the epistemic block says the document is unchanged: with nothing to compare, nothing can be said to be unchanged']
        : [];
    },
  ],
});
