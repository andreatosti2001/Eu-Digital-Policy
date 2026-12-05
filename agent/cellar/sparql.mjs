/* ============================================================
   agent/cellar/sparql.mjs — the recorded queries, asked by a machine

   Until 5 Dec 2026 these two queries were texts a person copied and
   ran (docs/RULE-MAINTENANCE.md §2, P-09). They are the ONLY queries
   here: each template is that document's text with its example CELEX
   replaced by a placeholder, and the suite holds the two equal byte
   for byte. A third query — the languages of every expression, the
   acts «based on» an act (docs/TRACK-M-EIDAS2-READING.md §3 names the
   property and records no query text) — is not added: a query nobody
   recorded is a query nobody has checked, and a property of the CDM
   ontology is used here only if it was read in the ontology itself.

   VERSIONED. A template has a `query_id` and its text a SHA-256; a
   snapshot names both, so an answer can always be traced to the exact
   text that produced it, and a changed text is a different query.

   ONE CELEX PER CALL, checked against the CELEX pattern before it is
   put into the text: nothing that could close the quoted string ever
   reaches the endpoint.

   Sent as P-09 says: GET to the endpoint with the form field `query`,
   `Accept: text/csv`. The CSV answer is parsed here (RFC 4180:
   quoted fields, commas and doubled quotes inside them, CRLF); the
   raw bytes are hashed by the transport, as for a document.
   ============================================================ */

import { createHash } from 'node:crypto';
import { CELEX_PATTERN } from '../schemas/contracts/document-snapshot.mjs';
import { CELLAR_HOST } from './resolve.mjs';

/** As recorded in docs/RULE-MAINTENANCE.md §2 (from docs/prompts/v2-session-7.md and v2-session-8.md). */
export const SPARQL_ENDPOINT = `https://${CELLAR_HOST}/webapi/rdf/sparql`;

export const PLACEHOLDER = '{{CELEX}}';

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

const template = (query_id, recorded_in, recorded_celex, text) => Object.freeze({
  query_id, recorded_in, recorded_celex, text, query_sha256: sha256(text),
});

/** The two recorded queries. `recorded_celex` is the example CELEX the document's text carries, which the
 *  suite substitutes back to compare the two texts byte for byte. */
export const QUERIES = Object.freeze({
  'relations-v1': template('relations-v1', 'docs/RULE-MAINTENANCE.md §2, «The query, as a text a person copies and runs»', '32016R0679', `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?rel ?celex ?date WHERE {
  ?w cdm:resource_legal_id_celex "${PLACEHOLDER}"^^<http://www.w3.org/2001/XMLSchema#string> .
  { ?a cdm:resource_legal_amends_resource_legal ?w . BIND("amends" AS ?rel) }
  UNION { ?a cdm:resource_legal_repeals_resource_legal ?w . BIND("repeals" AS ?rel) }
  UNION { ?a cdm:resource_legal_corrects_resource_legal ?w . BIND("corrects" AS ?rel) }
  ?a cdm:resource_legal_id_celex ?celex .
  OPTIONAL { ?a cdm:work_date_document ?date }
} ORDER BY ?rel ?celex`),
  'corrigenda-eng-v1': template('corrigenda-eng-v1', 'docs/RULE-MAINTENANCE.md §2, «Which corrigenda have an English expression»', '32022L2555', `PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>
SELECT ?celex (COUNT(?e) AS ?eng) WHERE {
  ?w cdm:resource_legal_id_celex "${PLACEHOLDER}"^^<http://www.w3.org/2001/XMLSchema#string> .
  ?a cdm:resource_legal_corrects_resource_legal ?w ; cdm:resource_legal_id_celex ?celex .
  OPTIONAL { ?e cdm:expression_belongs_to_work ?a ; cdm:expression_uses_language <http://publications.europa.eu/resource/authority/language/ENG> . }
} GROUP BY ?celex ORDER BY ?celex`),
});

export const QUERY_IDS = Object.freeze(Object.keys(QUERIES));

/** The template's text for one CELEX. Throws on an unknown query or a CELEX of the wrong form. */
export function instantiate(query_id, celex) {
  const q = QUERIES[query_id];
  if (!q) throw new Error(`unknown query "${query_id}" — the recorded ones are ${QUERY_IDS.join(', ')}`);
  if (!CELEX_PATTERN.test(String(celex))) throw new Error(`"${celex}" is not a CELEX of the expected form; it is not put into a query`);
  return q.text.split(PLACEHOLDER).join(celex);
}

/** RFC 4180. Returns { header, rows } with each row an object keyed by the header. A field may hold commas,
 *  line breaks and doubled quotes inside quotes; a row shorter or longer than the header is an error. */
export function parseCsv(input) {
  const text = Buffer.isBuffer(input) ? input.toString('utf8') : String(input ?? '');
  const records = [];
  let row = [];
  let field = '';
  let quoted = false;
  let i = 0;
  const endField = () => { row.push(field); field = ''; };
  const endRow = () => { endField(); records.push(row); row = []; };
  while (i < text.length) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i += 2; continue; }
        quoted = false; i++; continue;
      }
      field += c; i++; continue;
    }
    if (c === '"' && field === '') { quoted = true; i++; continue; }
    if (c === ',') { endField(); i++; continue; }
    if (c === '\r' && text[i + 1] === '\n') { endRow(); i += 2; continue; }
    if (c === '\n') { endRow(); i++; continue; }
    field += c; i++;
  }
  if (quoted) throw new Error('the CSV ends inside a quoted field: the answer is incomplete');
  if (field !== '' || row.length) endRow();
  if (!records.length) throw new Error('the CSV answer is empty: not even a header');
  const [header, ...body] = records;
  const rows = body.map((r, n) => {
    if (r.length !== header.length) throw new Error(`CSV row ${n + 1} has ${r.length} field(s); the header has ${header.length}`);
    return Object.fromEntries(header.map((h, k) => [h, r[k]]));
  });
  return { header, rows };
}

/**
 * Ask one recorded query about one CELEX.
 * @returns {Promise<object>} `{ ok:true, request, redirects, manifestation_uri, …, rows }` or `{ ok:false, reason, … }`
 */
export async function ask(transport, query_id, celex, opts = {}) {
  const endpoint = opts.endpoint ?? SPARQL_ENDPOINT;
  const allowed_hosts = opts.allowed_hosts ?? [CELLAR_HOST];
  const q = QUERIES[query_id];
  const text = instantiate(query_id, celex);
  const url = `${endpoint}?${new URLSearchParams({ query: text }).toString()}`;
  const accept = 'text/csv';
  const res = await transport.get(url, { accept, allowed_hosts, upgrade_http: true, refuse_truncated: true, attempts: opts.attempts ?? 3 });
  const request = { url, method: 'GET', accept, accept_language: null, query_id, query_sha256: q.query_sha256 };
  if (!res.ok) {
    return { ok: false, celex, query_id, request, status: res.status ?? null, reason: res.reason, blocked_by: res.blocked_by ?? null, truncated: res.truncated === true };
  }
  let parsed;
  try { parsed = parseCsv(res.bytes); } catch (err) {
    return { ok: false, celex, query_id, request, status: res.status, reason: `the answer is not a CSV this parser can read: ${err.message}`, blocked_by: null, truncated: false };
  }
  return {
    ok: true, celex, query_id, request,
    redirects: res.redirects ?? [],
    manifestation_uri: res.final_url,
    http_status: res.status,
    content_type: res.content_type ?? null,
    byte_length: res.byte_length,
    sha256: res.sha256,
    truncated: false,
    header: parsed.header,
    rows: parsed.rows,
    /* Track M S2 (5 Dec 2026): the raw answer, for the snapshot store's object; not put in the record. */
    bytes: res.bytes,
  };
}
