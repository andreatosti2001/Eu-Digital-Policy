/* ============================================================
   agent/cellar/resolve.mjs — CELEX → the manifestation Cellar serves

   The address scheme and the headers are the ones a person has used
   since v2 Session 21, recorded in docs/RULE-MAINTENANCE.md §1:
   `https://publications.europa.eu/resource/celex/<CELEX>`, with
   `Accept: application/xhtml+xml` and `Accept-Language: eng` — Cellar
   answers 400 without the second. Nothing else is assumed about it.

   IN ORDER, and each step is something the practice has met:

   1. XHTML. Where Cellar has none it answers 404 (measured for
      32002L0058, §A.1 of the architecture), and HTML is asked next.
   2. A 303 to the manifestation, whose Location has been http:// —
      fetched over https:// explicitly, and the chain records it.
   3. A 300 lists several manifestations; the recorded practice is to
      follow the list's DOC_1 (docs/COVERAGE-READING-2026-12-04.md,
      docs/V2C-03-05-READING.md). A list with no DOC_1 is not chosen
      from: it is a DataGap, because the choice is a person's.
   4. A corrigendum's parentheses percent-encoded: unencoded, Cellar
      answers 404 (measured 4 Nov 2026, §1).
   5. A corrigendum with no English expression is asked in Italian,
      then in French — the author's decision (docs/ROADMAP-v2.md §8,
      «The corrigenda without an English expression»). Only a 404
      moves to the next language: a 400, a 5xx, a refusal or a
      truncated body is a failure of THIS request, and asking another
      language would hide it. One that answers in none of the three
      stays a DataGap.

   Everything else is a failure, returned with its reason, which the
   agent turns into a DataGap. Nothing here reads the text it gets.
   ============================================================ */

import { isCorrigendum } from '../schemas/contracts/document-snapshot.mjs';

export const CELLAR_HOST = 'publications.europa.eu';
export const CELLAR_BASE = `https://${CELLAR_HOST}/resource/celex/`;

/** XHTML first, then HTML — and nothing else. */
export const FORMATS = Object.freeze([
  Object.freeze({ format: 'xhtml', accept: 'application/xhtml+xml' }),
  Object.freeze({ format: 'html', accept: 'text/html' }),
]);

/** English; and for a corrigendum, Italian then French (§8). */
export const languagesFor = (celex) => (isCorrigendum(celex) ? ['eng', 'ita', 'fra'] : ['eng']);

/** A corrigendum's "(04)" as "%2804%29". */
export const encodeCelex = (celex) => String(celex).replace(/\(/g, '%28').replace(/\)/g, '%29');

/** The manifestations a 300 body lists on the allowed hosts, in document order, distinct. Reads addresses
 *  only — absolute ones anywhere in the body, relative ones in an href. */
export function listedManifestations(body, baseUrl, allowedHosts) {
  const text = Buffer.isBuffer(body) ? body.toString('utf8') : String(body ?? '');
  const found = [];
  const push = (raw) => {
    let u;
    try { u = new URL(raw.replace(/&amp;/g, '&'), baseUrl); } catch { return; }
    if (!allowedHosts.includes(u.hostname)) return;
    const s = u.toString();
    if (!found.includes(s)) found.push(s);
  };
  for (const m of text.matchAll(/href\s*=\s*["']([^"']+)["']/gi)) push(m[1]);
  for (const m of text.matchAll(/https?:\/\/[^\s"'<>]+/g)) push(m[0]);
  return found;
}

const isDoc1 = (u) => { try { return /\/DOC_1$/.test(new URL(u).pathname); } catch { return false; } };

/**
 * @param {object} transport  an HttpTransport
 * @param {string} celex
 * @param {{base?:string, allowed_hosts?:string[], attempts?:number, onRequest?:Function}} [opts]
 * @returns {Promise<object>} `{ ok:true, … }` with everything a DocumentSnapshot records and the bytes,
 *   or `{ ok:false, reason, status, blocked_by, truncated, tried }`. `tried` lists every request, in order.
 */
export async function resolveManifestation(transport, celex, opts = {}) {
  const base = opts.base ?? CELLAR_BASE;
  const allowed_hosts = opts.allowed_hosts ?? [CELLAR_HOST];
  const attempts = opts.attempts ?? 3;
  const url = `${base}${encodeCelex(celex)}`;
  const tried = [];
  const languages = languagesFor(celex);

  const fail = (res, why) => ({
    ok: false, celex, url, tried,
    status: res?.status ?? null,
    reason: why ?? res?.reason ?? 'no answer',
    blocked_by: res?.blocked_by ?? null,
    truncated: res?.truncated === true,
    language: null, format: null,
  });

  for (const language of languages) {
    for (const { format, accept } of FORMATS) {
      const headers = { accept, accept_language: language };
      const common = { ...headers, allowed_hosts, upgrade_http: true, refuse_truncated: true, read_300: true, attempts };
      let res = await transport.get(url, common);
      tried.push({ url, language, format, status: res.status ?? null, ok: res.ok, reason: res.ok ? null : res.reason });
      if (opts.onRequest) opts.onRequest({ url, language, format, res });

      let redirects = res.redirects ?? [];
      if (!res.ok && res.multiple_choices) {
        const listed = listedManifestations(res.choices_body, res.final_url ?? url, allowed_hosts);
        const chosen = listed.find(isDoc1);
        if (!chosen) {
          return fail(res, `Cellar answered 300 listing ${listed.length} manifestation(s) on the allowed hosts and none is DOC_1; which one is the document is a person's choice, not this resolver's`);
        }
        const target = new URL(chosen);
        const upgraded = target.protocol === 'http:';
        if (upgraded) target.protocol = 'https:';
        redirects = [...redirects, { status: 300, location: chosen, upgraded_to_https: upgraded }];
        const followed = await transport.get(target.toString(), common);
        tried.push({ url: target.toString(), language, format, status: followed.status ?? null, ok: followed.ok, reason: followed.ok ? null : followed.reason });
        res = { ...followed, redirects: [...redirects, ...(followed.redirects ?? [])], listed };
        redirects = res.redirects;
      }

      if (res.ok) {
        return {
          ok: true, celex, url, tried, language, format,
          request: { url, method: 'GET', accept, accept_language: language, query_id: null, query_sha256: null },
          redirects,
          manifestation_uri: res.final_url,
          http_status: res.status,
          content_type: res.content_type ?? null,
          byte_length: res.byte_length,
          sha256: res.sha256,
          truncated: false,
          bytes: res.bytes,
          listed: res.listed ?? null,
          fell_back: languages.indexOf(language) > 0 || format !== 'xhtml',
        };
      }
      if (res.status === 404) {
        if (format === 'xhtml') continue;          // no XHTML: ask for HTML
        break;                                     // no expression in this language: the next one, if any
      }
      return fail(res);                            // anything else is this request's failure, not an absence
    }
  }
  return fail(null, `no manifestation answered in ${languages.join(', then ')} (404 to XHTML and to HTML in each)${languages.length === 1 ? '; only a corrigendum is asked in another language' : ''}`);
}
