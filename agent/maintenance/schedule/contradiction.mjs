/* ============================================================
   agent/maintenance/schedule/contradiction.mjs — Q-4: a published
   machine edge, read again on each run (Track M automation S10, S10.4;
   docs/ROADMAP-v2.md §8, «Track M automation S8: Q-4, revert on an
   absence» and «Track M automation S10: Q-4, the revert, read against
   §0a»; docs/MODE-2-DESIGN.md §2 mechanism 6)

   For every edge of data/instruments.json relationships[] that carries
   `machine_record` of class A1 — none does today, so on the real data/
   this reports nothing — it says one of:

     contradicted  the relating act's text MOVED in this run (a text
                   change in the assessment) and, on the stored text,
                   the related act is no longer named inside an Article
                   (agent/maintenance/plan.mjs locateNaming, the
                   comparison the edge was composed on). A positive
                   contradiction: reported, and put at the head of the
                   review queue.
     gone          the related act's latest relations-v1 answer holds no
                   row for this relation. An absence: reported to the
                   review queue and causes nothing — «no relation found»
                   is not «none exists» (mechanism 3).
     held          neither. Nothing to say.
     not_checked   the store holds no relations-v1 answer for the
                   related act, or no text of the relating act: nothing
                   is known from this run, which is not «held».

   WHAT IT NEVER DOES. It removes nothing and proposes no removal: by
   docs/AI-SAFE-BOUNDARIES.md §0a mode 2 never covers a removal, and the
   release gate refuses one in a machine commit. The removal is a
   person's (mode 1). Pure: it reads the corpus, the assessment and the
   store; no request, no git, no write.
   ============================================================ */

import { SnapshotStore } from '../../snapshots/store.mjs';
import { parseCsv } from '../../cellar/sparql.mjs';
import { RELATION_EDGE } from '../../detector/store/delta.mjs';
import { RELATIONS_QUERY } from '../../detector/store/detect.mjs';
import { locateNaming } from '../plan.mjs';

const arr = (x) => (Array.isArray(x) ? x : []);
const RELATION_OF = Object.freeze(Object.fromEntries(Object.entries(RELATION_EDGE).filter(([, k]) => k).map(([rel, k]) => [k, rel])));

/** The edges of the corpus a machine wrote: relationships[] with machine_record of class A1. */
export function machineEdges(db) {
  return arr(db?.instruments?.relationships).filter((e) => e && e.machine_record && e.machine_record.class === 'A1');
}

/** The rows of the latest relations-v1 answer the store holds for `celex`, or null when it holds none. */
function latestRows(store, celex, simulated) {
  const lines = store.histories()
    .filter(([, lane]) => lane === 'sparql')
    .flatMap(([, , rel]) => SnapshotStore.effective(store.readLines(rel)))
    .filter((l) => l.celex === celex && l.query_id === RELATIONS_QUERY && l.simulated === simulated)
    .sort((a, b) => String(a.retrieved_at).localeCompare(String(b.retrieved_at)));
  if (!lines.length) return null;
  return parseCsv(store.readObject(lines.at(-1).object)).rows;
}

/**
 * Every machine edge, read against this run.
 * @param {{db:object, store:SnapshotStore, report:object, simulated?:boolean}} a  `report`: the assessment
 * @returns {{checked:number, contradicted:object[], gone:object[], held:object[], not_checked:object[]}}
 */
export function contradictionsOf({ db, store, report, simulated = false }) {
  const byId = new Map(arr(db?.instruments?.instruments).map((i) => [i.id, i]));
  const moved = new Set(arr(report?.text_changes).map((t) => t.celex));
  const out = { checked: 0, contradicted: [], gone: [], held: [], not_checked: [] };
  for (const e of machineEdges(db)) {
    out.checked += 1;
    const relating = byId.get(e.from)?.celex ?? null;
    const related = byId.get(e.to)?.celex ?? null;
    const rel = RELATION_OF[e.kind] ?? null;
    const base = { edge_id: e.id, kind: e.kind, relating, related, change_id: e.machine_record.change_id, recorded_at: e.machine_record.recorded_at };
    if (!relating || !related || !rel) { out.not_checked.push({ ...base, why: 'the edge\'s ends carry no CELEX, or its kind is not amends or repeals: nothing to read it against' }); continue; }

    if (moved.has(relating)) {
      const loc = locateNaming(store, { relating, related, simulated });
      if (!loc.line) { out.not_checked.push({ ...base, why: `the text of ${relating} moved and the store holds none to read` }); continue; }
      if (!loc.located) {
        out.contradicted.push({ ...base, snapshot_id: loc.line.snapshot_id, why: `Positive contradiction: the text of ${relating} moved (${loc.line.snapshot_id}) and no longer names ${related} inside an Article — ${loc.why}. Reported for removal by a person; mode 2 removes nothing (docs/AI-SAFE-BOUNDARIES.md §0a).` });
        continue;
      }
    }

    const rows = latestRows(store, related, simulated);
    if (rows === null) { out.not_checked.push({ ...base, why: `the store holds no ${RELATIONS_QUERY} answer for ${related}: nothing is known from this run about the row` }); continue; }
    if (!rows.some((r) => r.rel === rel && r.celex === relating)) {
      out.gone.push({ ...base, why: `The latest ${RELATIONS_QUERY} answer for ${related} holds no «${rel}» row for ${relating}. An absence: to the review queue; it causes nothing (Q-4, mechanism 3).` });
      continue;
    }
    out.held.push(base);
  }
  return out;
}
