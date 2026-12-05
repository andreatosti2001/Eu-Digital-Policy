/* ============================================================
   agent/cellar/fixtures.mjs — a scripted Publications Office

   A responder for HttpTransport's `request` hook: it answers the way
   Cellar has been measured to answer (303 to an http:// manifestation,
   300 with a list, 404 where there is no XHTML or no expression in a
   language, 400) so that the real redirect, retry, allowlist and
   truncation logic runs against it without a network.

   STRUCTURE ONLY. Every host ends in `.invalid`; every body is a
   neutral placeholder; every scenario CELEX is in the year 0000, which
   has no acts; no date here is a date of anything. Nothing in this
   file is legal text, and nothing it serves may be read as such. A
   transport built with this responder is simulated, and every record
   from it says so.

   For a CELEX no scenario names — the real watchlist in a mock run —
   it answers 200 with a placeholder that names the CELEX and nothing
   else, and every SPARQL query with a header and no rows.
   ============================================================ */

export const MOCK_HOST = 'cellar.example.invalid';
export const MOCK_BASE = `https://${MOCK_HOST}/resource/celex/`;
export const MOCK_ENDPOINT = `https://${MOCK_HOST}/webapi/rdf/sparql`;
export const MOCK_OPTIONS = Object.freeze({ base: MOCK_BASE, endpoint: MOCK_ENDPOINT, allowed_hosts: [MOCK_HOST] });

/** The limits a mock run uses: no politeness pause and no backoff, because nothing is being asked of anyone. */
export const MOCK_LIMITS = Object.freeze({ delay_ms: 0, backoff_ms: 0, max_bytes: 4096 });

const XHTML = 'application/xhtml+xml;charset=UTF-8';
const HTML = 'text/html;charset=UTF-8';
const CSV = 'text/csv;charset=UTF-8';

export const placeholder = (what) => `<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Simulated ${what}. Placeholder text; not a legal text.</p></body></html>`;

const answer = (status, { body = '', type = HTML, location = null, truncated = false } = {}) => ({
  status,
  headers: { 'content-type': type, ...(location ? { location } : {}) },
  body: Buffer.from(body, 'utf8'),
  truncated,
});

const manifestation = (path) => `http://${MOCK_HOST}/cellar/${path}`;

/** The scenarios, by CELEX. Each answers per (format, language); a missing entry is a 404. */
export const SCENARIOS = Object.freeze({
  /* a 303 to an http:// manifestation, as measured for 32016R0679 (§A.1) */
  '30000R0001': { 'xhtml:eng': () => answer(303, { location: manifestation('sim-0001.01/DOC_1') }) },
  /* a 300 listing two manifestations; the practice follows DOC_1 */
  '30000R0002': {
    'xhtml:eng': () => answer(300, {
      body: `<html><body><ul><li><a href="${manifestation('sim-0002.01/DOC_1')}">DOC_1</a></li><li><a href="${manifestation('sim-0002.01/DOC_2')}">DOC_2</a></li></ul></body></html>`,
    }),
  },
  /* no XHTML (404), HTML 200, as measured for 32002L0058 */
  '30000L0003': { 'html:eng': () => answer(200, { body: placeholder('HTML manifestation'), type: HTML }) },
  /* a 400, as Cellar answers a request it cannot serve */
  '30000R0004': { 'xhtml:eng': () => answer(400, { body: 'Bad Request' }), 'html:eng': () => answer(400, { body: 'Bad Request' }) },
  /* a body cut at the transport's limit */
  '30000R0005': { 'xhtml:eng': () => answer(200, { body: placeholder('manifestation, cut'), type: XHTML, truncated: true }) },
  /* a redirect off the allowed hosts */
  '30000R0006': { 'xhtml:eng': () => answer(303, { location: 'https://elsewhere.example.invalid/cellar/sim-0006/DOC_1' }) },
  /* a corrigendum with no English or Italian expression: French answers */
  '30000R0007R(01)': { 'xhtml:fra': () => answer(200, { body: placeholder('corrigendum, French expression'), type: XHTML }) },
  /* a corrigendum with no English expression: Italian answers */
  '30000R0007R(02)': { 'xhtml:ita': () => answer(200, { body: placeholder('corrigendum, Italian expression'), type: XHTML }) },
  /* a corrigendum with no expression in any of the three */
  '30000R0008R(01)': {},
  /* a 300 whose list has no DOC_1 */
  '30000R0010': { 'xhtml:eng': () => answer(300, { body: `<a href="${manifestation('sim-0010.01/DOC_2')}">DOC_2</a>` }) },
});

/** Answers twice with 503, then with the document: the retry scenario. Stateful, so made per test. */
export function flakyScenario() {
  let calls = 0;
  return { 'xhtml:eng': () => (++calls <= 2 ? answer(503, { body: 'Service Unavailable' }) : answer(200, { body: placeholder('manifestation after two 503s'), type: XHTML })) };
}

const formatOf = (accept) => (/xhtml/.test(accept) ? 'xhtml' : /csv/.test(accept) ? 'csv' : 'html');

/** The SPARQL answers: a header and no rows, except the relations of 30000R0001, which carry a quoted comma. */
function sparqlAnswer(url) {
  const q = new URL(url).searchParams.get('query') ?? '';
  const celex = (q.match(/"([^"]+)"\^\^/) ?? [])[1] ?? '';
  if (/SELECT DISTINCT \?rel/.test(q)) {
    if (celex === '30000R0001') {
      return answer(200, { type: CSV, body: 'rel,celex,date\r\ncorrects,30000R0001R(01),0000-01-01\r\ncorrects,"30000R0001R(02), simulated",\r\n' });
    }
    return answer(200, { type: CSV, body: 'rel,celex,date\r\n' });
  }
  if (/COUNT\(\?e\)/.test(q)) return answer(200, { type: CSV, body: 'celex,eng\r\n' });
  return answer(400, { body: 'Unknown query' });
}

/**
 * The responder for `new HttpTransport(MOCK_LIMITS, { request: cellarResponder() })`.
 * @param {object} [extra] more scenarios by CELEX, for one test
 */
export function cellarResponder(extra = {}) {
  const scenarios = { ...SCENARIOS, ...extra };
  return async (url, headers) => {
    const u = new URL(url);
    const accept = headers.Accept ?? '';
    const lang = headers['Accept-Language'] ?? null;
    if (u.hostname !== MOCK_HOST) return { ...answer(200, { body: placeholder('page on another host') }), final_url: url };
    const done = (r) => ({ ...r, final_url: url });
    if (u.pathname === '/webapi/rdf/sparql') return done(sparqlAnswer(url));
    if (u.pathname.startsWith('/cellar/')) {
      const fmt = formatOf(accept);
      return done(answer(200, { body: placeholder(`manifestation ${u.pathname.slice(8)}`), type: fmt === 'xhtml' ? XHTML : HTML }));
    }
    if (!u.pathname.startsWith('/resource/celex/')) return done(answer(404, { body: 'Not Found' }));
    if (!lang) return done(answer(400, { body: 'Bad Request: no Accept-Language' }));
    const raw = decodeURIComponent(u.pathname.slice('/resource/celex/'.length));
    /* An unencoded parenthesis is a 404, as Cellar answers one (§1, measured 4 Nov 2026). */
    if (/[()]/.test(u.pathname)) return done(answer(404, { body: 'Not Found' }));
    const scenario = scenarios[raw];
    if (!scenario) {
      return done(lang === 'eng'
        ? answer(200, { body: placeholder(`manifestation of ${raw}`), type: formatOf(accept) === 'xhtml' ? XHTML : HTML })
        : answer(404, { body: 'Not Found' }));
    }
    const hit = scenario[`${formatOf(accept)}:${lang}`];
    return done(hit ? hit() : answer(404, { body: 'Not Found' }));
  };
}
