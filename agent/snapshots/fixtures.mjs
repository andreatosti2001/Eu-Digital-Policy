/* ============================================================
   agent/snapshots/fixtures.mjs — a scripted world that can change
   between two runs

   The Cellar connector's responder (agent/cellar/fixtures.mjs)
   answers the same way every time. The store and the diff need a
   document that is re-rendered, edited, or replaced by one whose
   structure cannot be read — so this responder serves whatever the
   test has put in its world at the moment of the request.

   STRUCTURE ONLY, as in S1's fixtures: every host is `.invalid` (the
   connector's MOCK_HOST); every CELEX is of the year 0000, which has
   no acts; every body is a neutral placeholder; the headings
   "Article N" are markup for the legacy path to find, and nothing
   here is a legal text or a date of anything.
   ============================================================ */

import { MOCK_HOST } from '../cellar/fixtures.mjs';

const XHTML = 'application/xhtml+xml;charset=UTF-8';
const HTML = 'text/html;charset=UTF-8';
const CSV = 'text/csv;charset=UTF-8';

/** Placeholder paragraphs: neutral words, numbered so two can differ. */
export const para = (n, variant = '') => `Placeholder paragraph ${n}${variant}. Not a legal text.`;

/**
 * An XHTML manifestation with ELI-style article blocks.
 * @param {{articles:string[], recital?:string, rendering?:number}} doc
 *   rendering 2 changes everything a re-rendering changes — the converter comment, attributes, classes,
 *   whitespace, wrappers, an entity for a space — and nothing of the text.
 */
export function eliDoc({ articles, recital = para('r'), rendering = 1 }) {
  const r2 = rendering === 2;
  const art = (t, i) => (r2
    ? `\n  <div id="art_${i + 1}" class="eli-subdivision eli-rendered"  data-r="2">\n    <p class="title-article-norm" id="art_${i + 1}.tit_1">Article&#160;${i + 1}</p>\n    <div class="norm"><span>${t}</span></div>\n  </div>`
    : `<div class="eli-subdivision" id="art_${i + 1}"><p class="title-article-norm" id="art_${i + 1}.tit_1">Article ${i + 1}</p><p class="norm">${t}</p></div>`);
  return `<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml"><!-- converter:sim-${rendering} --><head><title>Simulated</title></head><body${r2 ? ' class="r2"' : ''}>`
    + `<div class="eli-subdivision" id="rct_1"><p>${recital}</p></div>${articles.map(art).join('')}</body></html>`;
}

/** An HTML manifestation with no ids, whose Articles are announced by "Article N" paragraphs. */
export function legacyDoc({ articles, recital = para('r'), rendering = 1, numbers = null }) {
  const n = (i) => (numbers ? numbers[i] : i + 1);
  const sep = rendering === 2 ? '\n' : '';
  return `<html><head><title>Simulated</title></head><body><p>${recital}</p>${sep}`
    + articles.map((t, i) => `<p${rendering === 2 ? ' class="x"' : ''}>Article ${n(i)}</p>${sep}<p>${t}</p>${sep}`).join('')
    + '</body></html>';
}

/** An HTML manifestation with no structure either path can read. */
export const unparsedDoc = (text = para('u')) => `<html><body><div><p>${text}</p></div></body></html>`;

/**
 * The world. `set(celex, {xhtml?, html?})` puts the bodies Cellar would serve for that CELEX in English;
 * `rows(celex, query, csv)` the answer of a query ('relations' or 'corrigenda'); `fail(celex, status)` makes
 * the manifestation answer with that status; `cut(celex)` makes it a truncated body.
 */
export function scriptedWorld() {
  const docs = new Map();
  const answers = new Map();
  const failing = new Map();
  const cutting = new Set();
  const sent = [];
  const reply = (status, body, type) => ({ status, headers: { 'content-type': type }, body: Buffer.from(body, 'utf8'), truncated: false });

  const responder = async (url, headers) => {
    sent.push({ url, headers });
    const u = new URL(url);
    const done = (r) => ({ ...r, final_url: url });
    if (u.hostname !== MOCK_HOST) return done(reply(404, 'Not Found', HTML));
    if (u.pathname === '/webapi/rdf/sparql') {
      const q = u.searchParams.get('query') ?? '';
      const celex = (q.match(/"([^"]+)"\^\^/) ?? [])[1] ?? '';
      const which = /SELECT DISTINCT \?rel/.test(q) ? 'relations' : /COUNT\(\?e\)/.test(q) ? 'corrigenda' : null;
      if (!which) return done(reply(400, 'Unknown query', HTML));
      const csv = answers.get(`${celex}|${which}`) ?? (which === 'relations' ? 'rel,celex,date\r\n' : 'celex,eng\r\n');
      return done(reply(200, csv, CSV));
    }
    if (!u.pathname.startsWith('/resource/celex/')) return done(reply(404, 'Not Found', HTML));
    if (!headers['Accept-Language']) return done(reply(400, 'Bad Request: no Accept-Language', HTML));
    const celex = decodeURIComponent(u.pathname.slice('/resource/celex/'.length));
    if (failing.has(celex)) return done(reply(failing.get(celex), 'Failure', HTML));
    const fmt = /xhtml/.test(headers.Accept ?? '') ? 'xhtml' : 'html';
    const d = headers['Accept-Language'] === 'eng' ? docs.get(celex) : null;
    if (!d?.[fmt]) return done(reply(404, 'Not Found', HTML));
    return done({ ...reply(200, d[fmt], fmt === 'xhtml' ? XHTML : HTML), truncated: cutting.has(celex) });
  };

  return {
    responder,
    sent,
    set(celex, bodies) { docs.set(celex, bodies); failing.delete(celex); cutting.delete(celex); },
    rows(celex, which, csv) { answers.set(`${celex}|${which}`, csv); },
    fail(celex, status = 503) { failing.set(celex, status); },
    cut(celex) { cutting.add(celex); },
  };
}

/** data/ as the watchlist reads it, for the scenario CELEX only. */
export const scenarioDb = (celexes) => ({
  instruments: { instruments: celexes.map((c, i) => ({ id: `sim-instrument-${i}`, celex: c, sources: [] })) },
  sources: { sources: [] },
  applicability: { rules: [] },
});
