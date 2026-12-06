/* ============================================================
   agent/detector/store/articles.mjs — what a changed Article reaches
   (Track M automation S3, S3.4; architecture §C.4 step 8; G7)

   Article → rule → provision → claim → page, for the Article keys
   S2's diff lists, with the locator parser that already exists —
   tools/attestation-audit.mjs `parseLocator` and `provisionArticle`
   (A-4) — and not a new one. The page list is
   agent/detector/surfaces.mjs `affectedPages`, the one derivation of
   which page renders which dataset.

   AN ARTICLE KEY IS A POSITION IN THE MARKUP, AND THE MAPPING SAYS SO.
   S2's extractors key an Article by the markup's own id (`art_5`, on
   the ELI path) or by the number in an «Article 5» heading
   (`legacy:5`). Mapping either to the locator unit «Art. 5» is the
   ELI naming convention and the heading's own number, read as a
   position — it is not an article number asserted as a legal fact,
   and nothing here checks that the block keyed `art_5` is the
   Article a reader would call Article 5. Any other key (`art_5a`
   is admitted; anything else is not) is reported as not mapped,
   never guessed.

   NOT LOCATED IS NOT NONE. Where the diff could not locate the change
   (`text_changed_not_located`) or found it outside every Article
   (`text_changed_outside_articles`), no Article is named, and what is
   reported is EVERYTHING that cites the act's tier-1 text at all —
   the set a person would have to look at — marked `whole_act`.

   Read-only. It answers which records cite a place; whether the
   change at that place matters to what they say is a person's.
   ============================================================ */

import { celexOf, parseLocator, provisionArticle } from '../../../tools/attestation-audit.mjs';
import { affectedPages } from '../surfaces.mjs';

const arr = (x) => (Array.isArray(x) ? x : []);
const TIER_1 = 'tier:1';

/** An Article key of S2's index as a locator unit, or null where the key is not one this maps. */
export function unitOfKey(key) {
  const k = String(key ?? '');
  let m;
  if ((m = k.match(/^art_(\d+[a-z]?)$/))) return `Art. ${m[1]}`;
  if ((m = k.match(/^legacy:(\d+)$/))) return `Art. ${m[1]}`;
  return null;
}

/** Everything in data/ that cites one tier-1 source, with the units each citation names. */
function citationsOf(db, sourceIds) {
  const ids = new Set(sourceIds);
  const out = { rules: [], claims: [], relationships: [], provisions: [] };
  const units = (loc) => parseLocator(loc);

  for (const r of arr(db.applicability?.rules)) {
    for (const s of arr(r.sources)) if (ids.has(s?.source_id)) out.rules.push({ id: r.id, where: 'sources', source_id: s.source_id, locator: s.locator ?? null, ...units(s.locator) });
    for (const e of arr(r.exemptions)) for (const b of arr(e?.basis)) if (ids.has(b?.source_id)) out.rules.push({ id: r.id, where: 'exemption', source_id: b.source_id, locator: b.locator ?? null, ...units(b.locator) });
  }
  for (const c of arr(db.claims?.claims)) {
    for (const s of arr(c.sources)) if (ids.has(s?.source_id)) out.claims.push({ id: c.id, where: 'sources', source_id: s.source_id, locator: s.locator ?? null, ...units(s.locator) });
  }
  for (const rel of arr(db.instruments?.relationships)) {
    for (const s of arr(rel.sources)) if (ids.has(s?.source_id)) out.relationships.push({ id: rel.id, where: 'sources', source_id: s.source_id, locator: s.locator ?? null, ...units(s.locator) });
  }
  for (const i of arr(db.instruments?.instruments)) {
    for (const p of arr(i.provisions)) {
      if (arr(p.sources).some((s) => ids.has(s))) out.provisions.push({ id: p.id, instrument: i.id, unit: provisionArticle(p.number) });
    }
  }
  return out;
}

/**
 * @param {{db:object, celex:string, comparison:string, article_changes:object[]|null, root?:string}} input
 * @returns {object} the map: the act's tier-1 sources, per Article what cites it, and the pages.
 */
export function articleImpact({ db, celex, comparison, article_changes, root }) {
  const sources = arr(db.sources?.sources).filter((s) => s.tier === TIER_1 && celexOf(s.url) === celex).map((s) => s.id);
  const instruments = arr(db.instruments?.instruments).filter((i) => i.celex === celex).map((i) => i.id);
  const cites = citationsOf(db, sources);
  const located = comparison === 'text_changed' && Array.isArray(article_changes);

  const pagesFor = (datasets) => affectedPages([...new Set(datasets)].sort(), root ? { root } : {}).pages;
  const datasetsOf = ({ rules, claims, relationships, provisions }) => [
    ...(rules.length ? ['data/applicability.json'] : []),
    ...(claims.length ? ['data/claims.json'] : []),
    ...(relationships.length || provisions.length ? ['data/instruments.json'] : []),
  ];

  if (!located) {
    /* Not located, or outside every Article: the whole act's citations, marked as such. */
    const all = {
      rules: [...new Set(cites.rules.map((x) => x.id))].sort(),
      claims: [...new Set([...cites.claims.map((x) => x.id), ...arr(db.claims?.claims).filter((c) => arr(c.provisions).some((p) => cites.provisions.some((q) => q.id === p))).map((c) => c.id)])].sort(),
      relationships: [...new Set(cites.relationships.map((x) => x.id))].sort(),
      provisions: cites.provisions.map((p) => p.id).sort(),
    };
    return {
      celex, comparison, instruments, sources, located: false, whole_act: true,
      articles: [], not_mapped: [],
      reached: { ...all, pages: pagesFor(datasetsOf(all)) },
      why: comparison === 'text_changed_outside_articles'
        ? 'The text moved and no Article\'s did, so no Article is named. Everything that cites this act\'s tier-1 text is listed, because a recital, an annex or a heading can be what a rule or a claim cites.'
        : `The text moved and the Articles could not be compared (${comparison}). Not located is not «none»: everything that cites this act's tier-1 text is listed.`,
    };
  }

  const articles = [];
  const not_mapped = [];
  for (const ch of article_changes) {
    const unit = unitOfKey(ch.article);
    if (!unit) { not_mapped.push({ key: ch.article, why: 'The key is neither art_<number> nor legacy:<number>, so no locator unit is derived from it.' }); continue; }
    const rules = cites.rules.filter((x) => x.units.includes(unit));
    const provisions = cites.provisions.filter((p) => p.unit === unit);
    const provIds = new Set(provisions.map((p) => p.id));
    for (const r of arr(db.applicability?.rules)) {
      const viaProv = [...arr(r.obligations), ...Object.values(r.condition_provisions ?? {}).flatMap(arr)].filter((id) => provIds.has(id));
      for (const id of viaProv) rules.push({ id: r.id, where: 'provision', provision: id });
    }
    const claims = [
      ...cites.claims.filter((x) => x.units.includes(unit)).map((x) => ({ id: x.id, where: 'sources', locator: x.locator })),
      ...arr(db.claims?.claims).filter((c) => arr(c.provisions).some((p) => provIds.has(p))).map((c) => ({ id: c.id, where: 'provision' })),
    ];
    const relationships = cites.relationships.filter((x) => x.units.includes(unit)).map((x) => ({ id: x.id, locator: x.locator }));
    const reach = { rules, claims, relationships, provisions };
    articles.push({
      key: ch.article, change: ch.change, unit,
      rules: [...new Set(rules.map((x) => x.id))].sort(),
      provisions: provisions.map((p) => p.id).sort(),
      claims: [...new Set(claims.map((x) => x.id))].sort(),
      relationships: [...new Set(relationships.map((x) => x.id))].sort(),
      pages: pagesFor(datasetsOf(reach)),
      citations: { rules, claims, relationships },
    });
  }
  const unreadable = [...cites.rules, ...cites.claims, ...cites.relationships].filter((x) => x.unresolved.length)
    .map((x) => ({ id: x.id, locator: x.locator, unresolved: x.unresolved }));

  return {
    celex, comparison, instruments, sources, located: true, whole_act: false,
    articles, not_mapped,
    /* A citation whose locator the parser cannot read cannot be placed on an Article,
       so it is listed rather than taken as not reached. */
    unplaced_citations: unreadable,
    why: 'Each Article key mapped to the locator unit «Art. N» by the ELI id or the heading number, read as a position (see the header of this module); every rule, provision, claim and relationship whose tier-1 citation of this act names that unit, through tools/attestation-audit.mjs parseLocator and provisionArticle.',
  };
}
