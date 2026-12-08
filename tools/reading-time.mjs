#!/usr/bin/env node
/* ============================================================
   tools/reading-time.mjs — a Part's reading time, derived from its
   text instead of typed in by hand.

   Until 8 Dec 2026 (docs/ROADMAP-v2.md §8, «The scope of the
   content-readability session W0») each Part's minutes were written by
   hand in five places and compared by nothing: data/brief.json
   `reading_minutes`, the contents tree (`data-mins` and `.tli-mins` in
   index.html), the Part's eyebrow («Part I · 3 min · …»), and the
   eyebrow's three translations in i18n/<code>.json. Measured that day
   they understated the text by about half: Part XI said «3 min» over
   some 2,800 words.

   THE DERIVATION. The words a Part's <section class="part"> shows —
   its headings, prose, boxes, tables and term list — with script,
   style, svg, template and noscript removed, and the eyebrow itself
   left out (it holds the figure being computed). Minutes are
   words / READING_WPM, rounded to the nearest minute, never below 1.
   READING_WPM is an assumption, stated here and nowhere else: a round
   figure for attentive reading of dense non-fiction. Change it here
   and run --write; every home follows.

   WHY STILL STORED. The figure has to be in the static HTML (readers
   without JavaScript, the generated language editions, search
   engines) and in brief.json (which the prototypes read). So the
   copies stay, and this makes them generated: --write sets every copy
   from the derivation, and the check (run by tools/design-qa.mjs, so in
   CI and before every deploy) fails when any copy differs from it.
   The same pattern as tools/_footer.mjs --check.

   WHAT --write TOUCHES IN A TRANSLATION. Only the numeral before
   « min » in i18n/<code>.json `part-N.span1`: a number is not a
   translation, so the key is not declared superseded. A person's
   recorded review of that string (i18n/review/<code>.json) no longer
   matches its fingerprint and reads as stale until that person records
   it again — which only a person does (docs/AI-SAFE-BOUNDARIES.md §3).

     node tools/reading-time.mjs            report: words, derived, stored
     node tools/reading-time.mjs --check    exit 1 if any copy differs
     node tools/reading-time.mjs --write    set every copy; then run
                                            node tools/_footer.mjs

   Zero dependencies.
   ============================================================ */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const READING_WPM = 230;

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', mdash: '—', ndash: '–',
  rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', hellip: '…', times: '×', rarr: '→' };
const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(n) ? String.fromCodePoint(n) : ' '; }
  return ENT[e.toLowerCase()] ?? ' ';
});

/* Each <section class="part …" id="…"> of the source markup, cut at the
   next such section or at the end of <main>. Sections do not nest. */
export function partSections(html) {
  const re = /<section class="part[^"]*"[^>]*\bid="([a-z0-9-]+)"[^>]*>/g;
  const starts = [...html.matchAll(re)].map((m) => ({ id: m[1], at: m.index }));
  return starts.map((s, i) => {
    const end = i + 1 < starts.length ? starts[i + 1].at : html.indexOf('</main>', s.at) > 0 ? html.indexOf('</main>', s.at) : html.length;
    return { id: s.id, html: html.slice(s.at, end) };
  });
}

/* The words a section shows. */
export function wordsOf(sectionHtml) {
  let h = sectionHtml;
  for (const t of ['script', 'style', 'svg', 'template', 'noscript']) h = h.replace(new RegExp(`<${t}\\b[\\s\\S]*?</${t}>`, 'gi'), ' ');
  /* the eyebrow holds nested count spans and sits on one line of the
     source markup: it is dropped to the end of that line */
  h = h.replace(/<span class="part-eyebrow"[^\n]*/, ' ');
  const text = decode(h.replace(/<[^>]+>/g, ' '));
  return (text.match(/[\p{L}\p{N}][\p{L}\p{N}'’.\-^/]*/gu) || []).length;
}

export const minutesFor = (words) => Math.max(1, Math.round(words / READING_WPM));

/* The derived figure for every Part and Annex of index.html. */
export function derive(root = ROOT) {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  return partSections(html).map((s) => { const words = wordsOf(s.html); return { id: s.id, words, minutes: minutesFor(words) }; });
}

const LOCALES = (root) => {
  const reg = JSON.parse(readFileSync(join(root, 'i18n', 'locales.json'), 'utf8'));
  const list = Array.isArray(reg) ? reg : reg.locales || Object.values(reg).find(Array.isArray) || [];
  return list.map((l) => (typeof l === 'string' ? l : l.code)).filter((c) => c && c !== 'en' && existsSync(join(root, 'i18n', c + '.json')));
};

/* Every stored copy, read: [{ where, id, stored }]. */
export function storedCopies(root = ROOT) {
  const out = [];
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  for (const m of html.matchAll(/data-mins="(\d+)" data-node="([a-z0-9-]+)"/g)) out.push({ where: 'index.html data-mins', id: m[2], stored: +m[1] });
  for (const m of html.matchAll(/data-node="([a-z0-9-]+)"(?:(?!<button).)*?<span class="tli-mins">(\d+)’<\/span>/gs)) out.push({ where: 'index.html .tli-mins', id: m[1], stored: +m[2] });
  for (const m of html.matchAll(/data-i18n="((?:part|annex)-[a-z0-9]+)\.span1">[^<·]*· (\d+) min ·/g)) out.push({ where: 'index.html eyebrow', id: m[1], stored: +m[2] });
  const brief = JSON.parse(readFileSync(join(root, 'data', 'brief.json'), 'utf8'));
  for (const p of brief.parts) out.push({ where: 'data/brief.json reading_minutes', id: p.id, stored: p.reading_minutes });
  for (const c of LOCALES(root)) {
    const o = JSON.parse(readFileSync(join(root, 'i18n', c + '.json'), 'utf8'));
    for (const [k, v] of Object.entries(o)) {
      const m = /^((?:part|annex)-[a-z0-9]+)\.span1$/.exec(k);
      const n = m && typeof v === 'string' && /&middot; (\d+) min &middot;|· (\d+) min ·/.exec(v);
      if (n) out.push({ where: `i18n/${c}.json`, id: m[1], stored: +(n[1] || n[2]) });
    }
  }
  return out;
}

/* What differs: [{ where, id, stored, derived }]. A copy for a Part the
   markup does not hold is reported with derived: undefined. */
export function drift(root = ROOT) {
  const d = new Map(derive(root).map((p) => [p.id, p.minutes]));
  return storedCopies(root).filter((c) => d.get(c.id) !== c.stored).map((c) => ({ ...c, derived: d.get(c.id) }));
}

/* Set every copy to the derived figure. Returns the files written. */
export function write(root = ROOT) {
  const d = new Map(derive(root).map((p) => [p.id, p.minutes]));
  const written = [];
  const idx = join(root, 'index.html');
  let html = readFileSync(idx, 'utf8');
  const before = html;
  html = html.replace(/data-mins="(\d+)" data-node="([a-z0-9-]+)"/g, (m, n, id) => (d.has(id) ? `data-mins="${d.get(id)}" data-node="${id}"` : m));
  html = html.replace(/(data-node="([a-z0-9-]+)"(?:(?!<button).)*?<span class="tli-mins">)(\d+)(’<\/span>)/gs, (m, a, id, n, z) => (d.has(id) ? a + d.get(id) + z : m));
  html = html.replace(/(data-i18n="((?:part|annex)-[a-z0-9]+)\.span1">[^<·]*· )(\d+)( min ·)/g, (m, a, id, n, z) => (d.has(id) ? a + d.get(id) + z : m));
  if (html !== before) { writeFileSync(idx, html); written.push('index.html'); }

  /* brief.json: the numeral only, in place, so the diff shows nothing else */
  const bf = join(root, 'data', 'brief.json');
  let b = readFileSync(bf, 'utf8');
  const bb = b;
  b = b.replace(/("id":\s*"([a-z0-9-]+)"[\s\S]*?"reading_minutes":\s*)(\d+)/g, (m, a, id, n) => (d.has(id) ? a + d.get(id) : m));
  if (b !== bb) { writeFileSync(bf, b); written.push('data/brief.json'); }

  for (const c of LOCALES(root)) {
    const f = join(root, 'i18n', c + '.json');
    let s = readFileSync(f, 'utf8');
    const ss = s;
    s = s.replace(/("((?:part|annex)-[a-z0-9]+)\.span1":\s*"[^"]*?&middot; )(\d+)( min &middot;)/g, (m, a, id, n, z) => (d.has(id) ? a + d.get(id) + z : m));
    if (s !== ss) { writeFileSync(f, s); written.push(`i18n/${c}.json`); }
  }
  return written;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2];
  if (arg && !['--check', '--write'].includes(arg)) { console.error('usage: node tools/reading-time.mjs [--check | --write]'); process.exit(2); }
  if (arg === '--write') {
    const w = write();
    console.log(w.length ? 'written: ' + w.join(', ') + '\nnow run: node tools/_footer.mjs' : 'every copy already matches the derivation');
    process.exit(0);
  }
  const parts = derive();
  const stored = storedCopies();
  console.log(`reading time · ${READING_WPM} words a minute, rounded, at least 1`);
  for (const p of parts) {
    const s = [...new Set(stored.filter((c) => c.id === p.id).map((c) => c.stored))];
    console.log(`  ${p.id.padEnd(8)} ${String(p.words).padStart(5)} words → ${String(p.minutes).padStart(2)} min   stored: ${s.join(', ') || '—'}`);
  }
  const bad = drift();
  for (const b of bad) console.log(`  DRIFT   ${b.where} ${b.id}: stored ${b.stored}, derived ${b.derived ?? 'no such Part in index.html'}`);
  console.log(bad.length ? `${bad.length} stored cop${bad.length === 1 ? 'y differs' : 'ies differ'} from the derivation — node tools/reading-time.mjs --write` : 'every stored copy matches the derivation');
  process.exit(arg === '--check' && bad.length ? 1 : 0);
}
