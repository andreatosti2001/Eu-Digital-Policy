/* ============================================================
   agent/snapshots/extract.mjs — the two article extractors (Track M S2)

   A manifestation's bytes → its normalised text, and, where the markup
   lets it be separated, the normalised text of each Article and that
   text's SHA-256. Two paths, and only two
   (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §A.1, G13):

     eli     XHTML whose Articles are `<… id="art_N">` blocks — the ELI
             subdivisions Cellar serves for recent acts (99 such blocks
             counted as markup in 32016R0679, §A.1).
     legacy  an English text with no ELI ids, whose Articles are
             announced by a paragraph that holds nothing but
             "Article N" (32002L0058, §A.1). Accepted only when those
             headings run 1, 2, 3 … with no gap, no repeat and no
             suffix; anything else is `unparsed`.
     unparsed  neither. NO ARTICLE IS DECLARED: a text whose structure
             was not read does not claim one (the S2 prompt, S2.2).

   WHAT IT DOES NOT DO. It does not read what an Article says. An
   Article's key is the markup's own id (`art_1`) or, on the legacy
   path, the number in its heading (`legacy:1`) — a position in the
   markup, never an article number asserted as a legal fact, and
   nothing it returns enters data/. It decodes, strips and counts.

   THE NORMALISATION, in order: the body only (what lies between
   <body> and </body>, the whole text where there is none); comments,
   <script> and <style> removed; every tag replaced by one space; the
   five XML entities, &nbsp; and numeric references decoded (any other
   named entity is left as written); Unicode NFC; every run of
   whitespace one space; trimmed. So a re-rendering that moves
   attributes, classes, line breaks or wrappers does not change the
   text, and a change in a word does.

   BOUNDED. A regular expression finds a start tag; its end is found by
   counting the same tag name opening and closing, and a block that
   never closes, or an Article that contains another, makes the whole
   document `unparsed` rather than half-parsed.
   ============================================================ */

import { createHash } from 'node:crypto';

/** Bump when the normalisation or either path changes: an index made by another version is drift. */
export const EXTRACTOR_VERSION = 'articles-v1';
export const STRUCTURES = Object.freeze(['eli', 'legacy', 'unparsed']);

const sha256 = (s) => createHash('sha256').update(s, 'utf8').digest('hex');

const NAMED = Object.freeze({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' });

/** The five XML entities, &nbsp; and numeric references; any other named entity stays as written. */
export function decodeEntities(s) {
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#[0-9]{1,7}|[a-zA-Z]{2,8});/g, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
    }
    return Object.hasOwn(NAMED, e) ? NAMED[e] : m;
  });
}

/** Markup → normalised text (the order is the module header's). */
export function normalise(markup) {
  const stripped = String(markup)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ');
  return decodeEntities(stripped).normalize('NFC').replace(/\s+/g, ' ').trim();
}

const toText = (bytes) => (Buffer.isBuffer(bytes) || bytes instanceof Uint8Array
  ? new TextDecoder('utf-8').decode(bytes)
  : String(bytes ?? ''));

/** What lies between <body …> and </body>; the whole text where there is no body. */
export function bodyOf(text) {
  const open = /<body\b[^>]*>/i.exec(text);
  if (!open) return text;
  const from = open.index + open[0].length;
  const close = text.toLowerCase().lastIndexOf('</body');
  return text.slice(from, close > from ? close : text.length);
}

/** The index just past the end tag that closes the element whose start tag ends at `from`; -1 if none. */
function closeOf(text, name, from) {
  const re = new RegExp(`<(/?)${name}\\b[^>]*?(/?)>`, 'gi');
  re.lastIndex = from;
  let depth = 1;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m[1] === '/') depth--;
    else if (m[2] !== '/') depth++;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

const ARTICLE_START = /<([a-zA-Z][\w:-]*)\b[^>]*?\bid\s*=\s*["'](art_[^"'.]+)["'][^>]*>/g;

/** The ELI path. null when the text has no art_ ids at all; `{ unparsed: reason }` when it has them and they do not separate. */
function eliArticles(body) {
  const starts = [...body.matchAll(ARTICLE_START)];
  if (!starts.length) return null;
  const seen = new Set();
  const blocks = [];
  for (const m of starts) {
    const id = m[2];
    if (seen.has(id)) return { unparsed: `the id ${id} occurs more than once` };
    seen.add(id);
    const end = closeOf(body, m[1], m.index + m[0].length);
    if (end < 0) return { unparsed: `the block ${id} is never closed` };
    blocks.push({ article: id, start: m.index, end });
  }
  for (let i = 1; i < blocks.length; i++) {
    if (blocks[i].start < blocks[i - 1].end) return { unparsed: `the block ${blocks[i].article} lies inside ${blocks[i - 1].article}` };
  }
  return { articles: blocks.map((b) => ({ article: b.article, text: normalise(body.slice(b.start, b.end)) })) };
}

const LEGACY_HEADING = /<p\b[^>]*>([\s\S]*?)<\/p\s*>/gi;

/** The legacy path: paragraphs holding nothing but "Article N", N = 1, 2, 3 … without a gap. */
function legacyArticles(body, language) {
  if (language !== 'eng') return { unparsed: `the legacy path reads English headings only; this manifestation is in ${language}` };
  const heads = [];
  for (const m of body.matchAll(LEGACY_HEADING)) {
    const t = normalise(m[1]);
    const h = /^Article (\d{1,4})$/.exec(t);
    if (h) heads.push({ n: Number(h[1]), start: m.index });
    else if (/^Article \S+$/.test(t)) return { unparsed: `a heading "${t}" is not a plain number` };
  }
  if (!heads.length) return { unparsed: 'no element carries an art_ id, and no paragraph holds only "Article N"' };
  for (let i = 0; i < heads.length; i++) {
    if (heads[i].n !== i + 1) return { unparsed: `the headings do not run 1, 2, 3 …: heading ${i + 1} reads ${heads[i].n}` };
  }
  return {
    articles: heads.map((h, i) => ({
      article: `legacy:${h.n}`,
      text: normalise(body.slice(h.start, i + 1 < heads.length ? heads[i + 1].start : body.length)),
    })),
    note: 'The legacy path cuts each Article from its heading to the next one; the last runs to the end of the body, and so holds whatever follows it.',
  };
}

/**
 * @param {Buffer|string} bytes  a manifestation, as retrieved
 * @param {{format:'xhtml'|'html', language:string}} meta
 * @returns {{extractor:string, structure:string, reason:string|null, note:string|null,
 *            text_sha256:string, text_length:number, articles:{article:string, text:string, sha256:string, length:number}[]}}
 */
export function extractArticles(bytes, { format, language } = {}) {
  if (format !== 'xhtml' && format !== 'html') throw new Error(`extractArticles reads a manifestation (xhtml or html), not ${format}`);
  const body = bodyOf(toText(bytes));
  const text = normalise(body);
  const base = { extractor: EXTRACTOR_VERSION, text_sha256: sha256(text), text_length: text.length };
  let got = eliArticles(body);
  let structure = 'eli';
  if (!got) { got = legacyArticles(body, language); structure = 'legacy'; }
  if (got.unparsed) return { ...base, structure: 'unparsed', reason: got.unparsed, note: null, articles: [] };
  return {
    ...base,
    structure,
    reason: null,
    note: got.note ?? null,
    articles: got.articles.map((a) => ({ article: a.article, text: a.text, sha256: sha256(a.text), length: a.text.length })),
  };
}

/** The article index: what extractArticles found, without the texts — they are regenerated from the object. */
export function articleIndex(bytes, { object_sha256, format, language }) {
  const x = extractArticles(bytes, { format, language });
  return {
    $comment: 'Derived from the object named here by agent/snapshots/extract.mjs; regenerated and compared by `node agent/snapshots/cli.mjs verify`. Never edited. The keys are positions in the markup, not article numbers read as facts.',
    object_sha256,
    format,
    language,
    extractor: x.extractor,
    structure: x.structure,
    reason: x.reason,
    note: x.note,
    text_sha256: x.text_sha256,
    text_length: x.text_length,
    articles: x.articles.map(({ article, sha256: h, length }) => ({ article, sha256: h, length })),
  };
}

/** The one serialisation of an index, so "saved ≠ regenerated" is a comparison of strings. */
export const serialiseIndex = (index) => `${JSON.stringify(index, null, 1)}\n`;
