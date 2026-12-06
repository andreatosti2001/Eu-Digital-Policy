/* ============================================================
   agent/snapshots/diff.mjs — one snapshot against the one before it

   Against the previous check of the same CELEX, language and format
   (or, for a SPARQL answer, the same query): first the bytes, then
   the normalised text of the whole body, then the normalised text of
   each Article. A PLAIN OBJECT, NOT A CONTRACT: the extension of
   RegulatoryChange.source_snapshot that would carry it was deferred
   to S3 by the author (docs/ROADMAP-v2.md §8, «Track M automation S2:
   the RegulatoryChange.source_snapshot extension»), so nothing here is
   a detection, and nothing here is emitted as a record.

   THE OUTCOMES (`comparison`), and what each does and does not say:

     no_previous                 nothing to compare with. bytes_changed
                                 is null — never false (§C.5).
     identical                   the same bytes.
     metadata_only               the bytes moved and the normalised text
                                 of the whole body did not: a new
                                 rendering. NOT a change in the law, and
                                 also not a reading of the text.
     text_changed                the text moved, and the Articles whose
                                 text moved are listed.
     text_changed_outside_articles  the text moved and no Article's did:
                                 a recital, an annex, a heading, a
                                 footnote — somewhere this extractor
                                 does not separate. Reported, never
                                 folded into metadata_only.
     text_changed_not_located    the text moved and the Articles cannot
                                 be compared (either side `unparsed`, or
                                 the two read by different paths).
                                 article_changes is null: not located is
                                 not "none".

   For a SPARQL answer: identical; metadata_only (the bytes moved, the
   rows as a set did not); rows_changed, with the rows added and
   removed. A row is reported, not read: what a relation means is S3's.

   Nothing here says what an Article says, or whether a change matters.
   A machine comparison of text says THAT and WHERE, never WHAT FOR.
   ============================================================ */

import { extractArticles } from './extract.mjs';
import { parseCsv } from '../cellar/sparql.mjs';

/* 5 Dec 2026, Track M automation S3: the list moved to agent/schemas/types.mjs
   (SNAPSHOT_COMPARISONS), its one home now that a contract carries a value of it;
   re-exported here under its old name. */
export { SNAPSHOT_COMPARISONS as COMPARISONS } from '../schemas/types.mjs';

const base = (prev, cur) => ({
  celex: cur.celex,
  kind: cur.kind,
  language: cur.language ?? null,
  format: cur.format,
  query_id: cur.query_id ?? null,
  previous_snapshot_id: prev?.snapshot_id ?? null,
  current_snapshot_id: cur.snapshot_id,
  previous_sha256: prev?.sha256 ?? null,
  current_sha256: cur.sha256,
});

/** The Articles that moved: added, removed, or with a different normalised text. In the current text's order, then the removed. */
export function articleChanges(before, after) {
  const b = new Map(before.map((a) => [a.article, a.sha256]));
  const a = new Map(after.map((x) => [x.article, x.sha256]));
  const out = [];
  for (const [article, sha] of a) {
    if (!b.has(article)) out.push({ article, change: 'added', before_sha256: null, after_sha256: sha });
    else if (b.get(article) !== sha) out.push({ article, change: 'text_changed', before_sha256: b.get(article), after_sha256: sha });
  }
  for (const [article, sha] of b) if (!a.has(article)) out.push({ article, change: 'removed', before_sha256: sha, after_sha256: null });
  return out;
}

/**
 * @param {object|null} prev  the previous history line (null when there is none)
 * @param {object} cur        the current history line
 * @param {(line:object)=>Buffer} bytesOf  the object's bytes, read through the store (which checks their name)
 */
export function diffSnapshots(prev, cur, bytesOf) {
  const out = base(prev, cur);
  if (!prev) {
    return { ...out, comparison: 'no_previous', bytes_changed: null, text_changed: null, article_changes: null, rows_added: null, rows_removed: null,
      note: 'No earlier check of the same CELEX, language and format in the history: nothing was compared, which is not a finding that nothing changed.' };
  }
  if (prev.format !== cur.format || prev.celex !== cur.celex || (cur.kind === 'sparql' && prev.query_id !== cur.query_id)) {
    throw new Error('a diff compares two checks of the same CELEX, language and format (or query)');
  }
  if (prev.sha256 === cur.sha256) {
    return { ...out, comparison: 'identical', bytes_changed: false, text_changed: false, article_changes: cur.kind === 'sparql' ? null : [], rows_added: null, rows_removed: null,
      note: 'The same bytes. Says nothing about what the endpoint would answer at another moment, nor about any act this one does not name.' };
  }
  if (cur.kind === 'sparql') {
    const rowsOf = (l) => parseCsv(bytesOf(l)).rows.map((r) => JSON.stringify(Object.entries(r).sort(([x], [y]) => x.localeCompare(y))));
    const before = new Set(rowsOf(prev));
    const after = new Set(rowsOf(cur));
    const added = [...after].filter((r) => !before.has(r)).map((r) => Object.fromEntries(JSON.parse(r)));
    const removed = [...before].filter((r) => !after.has(r)).map((r) => Object.fromEntries(JSON.parse(r)));
    const moved = added.length + removed.length > 0;
    return { ...out, comparison: moved ? 'rows_changed' : 'metadata_only', bytes_changed: true, text_changed: null, article_changes: null,
      rows_added: added, rows_removed: removed,
      note: moved
        ? 'The rows of the answer differ. Reported, not read: whether a row is a change in the law is a detection (S3), and an absent row is not an absent relation.'
        : 'The bytes moved and the rows, as a set, did not.' };
  }
  const meta = { format: cur.format, language: cur.language };
  const x0 = extractArticles(bytesOf(prev), meta);
  const x1 = extractArticles(bytesOf(cur), meta);
  if (x0.text_sha256 === x1.text_sha256) {
    return { ...out, comparison: 'metadata_only', bytes_changed: true, text_changed: false, article_changes: [], rows_added: null, rows_removed: null,
      structure: { before: x0.structure, after: x1.structure },
      note: 'The bytes moved and the normalised text of the whole body did not: a new rendering, not a change in the law. Normalisation: agent/snapshots/extract.mjs.' };
  }
  const comparable = x0.structure === x1.structure && x0.structure !== 'unparsed';
  if (!comparable) {
    return { ...out, comparison: 'text_changed_not_located', bytes_changed: true, text_changed: true, article_changes: null, rows_added: null, rows_removed: null,
      structure: { before: x0.structure, after: x1.structure },
      note: `The normalised text moved, and the Articles cannot be compared (${x0.structure} before, ${x1.structure} after). Not located is not "none".` };
  }
  const changes = articleChanges(x0.articles, x1.articles);
  return { ...out, comparison: changes.length ? 'text_changed' : 'text_changed_outside_articles', bytes_changed: true, text_changed: true,
    article_changes: changes, rows_added: null, rows_removed: null,
    structure: { before: x0.structure, after: x1.structure },
    note: changes.length
      ? 'The normalised text of the Articles listed differs. A comparison of text, not a reading of it: what changed, and whether it matters, is a person\'s.'
      : 'The normalised text moved and no Article\'s did: the change is somewhere the extractor does not separate (a recital, an annex, a heading, a footnote). Not metadata_only.' };
}
