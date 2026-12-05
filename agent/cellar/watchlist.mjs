/* ============================================================
   agent/cellar/watchlist.mjs — which CELEX numbers to ask about

   DERIVED ON EVERY RUN AND NEVER SAVED. The watchlist is a function
   of data/: the CELEX every instrument carries, united with the
   CELEX of every tier-1 source an applicability rule cites, in its
   `sources[]` or in its `attestation.read[]`
   (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.4, step 1). A stored
   copy would be a second home for a fact data/ already holds, and
   would go stale the day a rule cites a new text.

   No CELEX is typed here or anywhere in agent/cellar/. Each comes
   from `instruments[].celex` or from `celexOf()` of a source's URL
   — the function in tools/attestation-audit.mjs, imported rather
   than copied: there are already three, and this module adds no
   fourth (§A.3, point 3).

   A DISAGREEMENT IS REPORTED, NOT RESOLVED. Where an instrument's
   own CELEX and the CELEX of the tier-1 sources it cites do not
   meet, the watchlist says so in `findings` and asks about both;
   it never picks one, and it never fills a missing CELEX with the
   one its source happens to carry — that source may be an act that
   amends the instrument rather than the instrument itself.

   Pure: reads what it is given. `loadData()` is the only function
   here that touches the file system, and it only reads.
   ============================================================ */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { celexOf } from '../../tools/attestation-audit.mjs';
import { CELEX_PATTERN } from '../schemas/contracts/document-snapshot.mjs';
import { REPO_ROOT } from '../schemas/types.mjs';

const TIER_1 = 'tier:1';
const arr = (x) => (Array.isArray(x) ? x : []);

/** The three datasets the derivation reads. Read-only. */
export function loadData(root = REPO_ROOT) {
  const read = (name) => JSON.parse(readFileSync(join(root, 'data', `${name}.json`), 'utf8'));
  return { instruments: read('instruments'), sources: read('sources'), applicability: read('applicability') };
}

/**
 * @param {{instruments:object, sources:object, applicability:object}} db
 * @returns {{entries: {celex:string, from:object[]}[], findings: object[]}}
 *   entries  one per CELEX, sorted, each naming every record it was derived from
 *   findings what the derivation could not reconcile — reported, never resolved
 */
export function deriveWatchlist(db) {
  const sources = new Map(arr(db.sources?.sources).map((s) => [s.id, s]));
  const byCelex = new Map();
  const findings = [];
  const add = (celex, origin) => {
    if (!CELEX_PATTERN.test(celex)) {
      findings.push({ kind: 'celex_not_wellformed', celex, origin, note: 'Not asked: a CELEX that does not have the expected form is not put into an address or a query.' });
      return;
    }
    if (!byCelex.has(celex)) byCelex.set(celex, []);
    const from = byCelex.get(celex);
    const same = from.find((f) => f.kind === origin.kind && f.id === origin.id);
    if (!same) from.push({ ...origin, cited_by: [...arr(origin.cited_by)] });
    else for (const r of arr(origin.cited_by)) if (!same.cited_by.includes(r)) same.cited_by.push(r);
  };

  /* 1 · every instrument's own CELEX */
  for (const i of arr(db.instruments?.instruments)) {
    if (i.celex) add(i.celex, { kind: 'instrument', id: i.id, path: 'data/instruments.json', field: 'celex' });
  }

  /* 2 · the CELEX of every tier-1 source a rule cites, in sources[] or attestation.read[] */
  for (const r of arr(db.applicability?.rules)) {
    const cited = [...arr(r.sources), ...arr(r.attestation?.read)].map((s) => s?.source_id).filter(Boolean);
    for (const sid of new Set(cited)) {
      const s = sources.get(sid);
      if (s?.tier !== TIER_1) continue;
      const celex = celexOf(s.url);
      if (!celex) {
        if (!findings.some((f) => f.kind === 'tier1_source_without_celex' && f.source === sid)) {
          findings.push({ kind: 'tier1_source_without_celex', source: sid, url: s.url ?? null, note: 'A rule cites this tier-1 source, and its URL yields no CELEX; it is not on the watchlist.' });
        }
        continue;
      }
      add(celex, { kind: 'source', id: sid, path: 'data/sources.json', field: 'url', cited_by: [r.id] });
    }
  }

  /* 3 · an instrument's CELEX against the CELEX of the tier-1 sources it cites */
  for (const i of arr(db.instruments?.instruments)) {
    const cited = arr(i.sources)
      .map((sid) => [sid, sources.get(sid)])
      .filter(([, s]) => s?.tier === TIER_1)
      .map(([sid, s]) => ({ source: sid, celex: celexOf(s.url) }))
      .filter((x) => x.celex);
    if (!cited.length) continue;
    if (!i.celex) {
      findings.push({ kind: 'instrument_without_celex_cites_celex', instrument: i.id, celex: null, source_celex: cited, note: 'The instrument carries no CELEX and a tier-1 source it cites yields one. Not taken as the instrument\'s: the source may be another act.' });
    } else if (!cited.some((x) => x.celex === i.celex)) {
      findings.push({ kind: 'instrument_celex_not_in_its_sources', instrument: i.id, celex: i.celex, source_celex: cited, note: 'None of the tier-1 sources the instrument cites yields its CELEX. Both are asked about; neither is chosen.' });
    }
  }

  const entries = [...byCelex.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([celex, from]) => ({ celex, from }));
  return { entries, findings };
}
