#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/shadow.mjs — the shadow mode of «mode 2»:
   what mode 2 WOULD have published, and nothing published (Track M
   automation S7, S7.3; docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §E.4,
   «Earned by measurement»; the design: docs/MODE-2-DESIGN.md)

     node agent/maintenance/schedule/shadow.mjs --assessment FILE --root STORE [--dir DIR] [--simulated] [--data DIR] [--reviews DIR]

   DIR is agent/records/shadow/ by default — git-ignored, as every run
   store here is (docs/ROADMAP-v2.md §8, «Track M automation S7: where
   the shadow ledger lives»). Nothing of it is committed.

   Input: the output of `assess` — its assessment.json — and the
   snapshot store it was computed from. Output, under DIR and nowhere
   else: shadow.json (this run), shadow.md (the same, for a person) and
   one line appended to shadow-ledger.jsonl, the append-only register
   of shadow runs, each line chained to the one before by its SHA-256.
   *(12 Dec 2026, the Shadow → Propose integration: the CLI also writes
   shadow-handoff.json — the workflow run, the record's id and the two
   hashes, nothing classified — which `propose` checks before it builds
   anything; agent/maintenance/schedule/handoff.mjs.)*

   For every detection of the assessment it writes the class (A0, A1,
   A2 — or none: outside every class), the reason, and one of:
     would_publish: true    every mechanism of §E.4 this module can
                            evaluate held, with the author's numbers
     would_publish: false   it would not, and the reason why
     would_publish: null    NOT DETERMINED: a number the decision needs
                            is the author's and has not been given
                            (docs/ROADMAP-v2.md §8). Never read as false,
                            never counted with either.

   WHAT IT NEVER DOES. It publishes nothing: no write to data/, to a
   page, to a branch, to agent/records/ — it writes the directory it is
   given and no other path. It reads data/ (the corpus) and the store,
   and nothing else; it makes no request. It decides nothing: a «would
   publish» is a measurement for the author's promotion criteria, and
   no code path reads one to act on it. It never writes last_verified,
   attestation, or any field a person owns. *(7 Dec 2026, S9.2: it also
   reads the review ledger, agent/maintenance/review/reviews.jsonl, to
   attach a person's verdict to an A0 or A2 entry by key; it never
   writes it.)*

   THE NUMBERS ARE THE AUTHOR'S. SHADOW_POLICY below holds the values the
   author decided, each with its §8 row; a value not decided is null, and
   a null leaves would_publish null wherever it matters. The module never
   substitutes a default for an undecided number.
   ============================================================ */

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { contradictionsOf } from './contradiction.mjs';
import { join } from 'node:path';
import { loadCorpus } from '../../integrate/canonical.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { SnapshotStore, SPARQL_LANE } from '../../snapshots/store.mjs';
import { latestChecks } from '../../detector/store/detect.mjs';
import { RELATIONS } from '../../detector/store/delta.mjs';
import { parseCsv } from '../../cellar/sparql.mjs';
import { CELEX_PATTERN } from '../../schemas/contracts/document-snapshot.mjs';

export const LEDGER_FILE = 'shadow-ledger.jsonl';
export const DEFAULT_SHADOW_DIR = join(REPO_ROOT, 'agent', 'records', 'shadow');
export const SHADOW_FILES = Object.freeze(['shadow.json', 'shadow.md', LEDGER_FILE]);
export const SHADOW_SCHEMA = 'shadow-run-v1';
export const CORRIGENDA_QUERY = 'corrigenda-eng-v1';

/** The classes of §E.4. B (dates) and C (meaning) are never produced: no input here carries either. */
export const CLASSES = Object.freeze(['A0', 'A1', 'A2', 'none']);
/** Which promotion stage a class answers to: an A2 corrigendum is published «as an A0 alert» (§E.4). */
export const STAGE_OF = Object.freeze({ A0: 'A0', A2: 'A0', A1: 'A1' });
/** The entity kinds an amendment reaching makes an A0 alert: «a rule, provision or claim» (§E.4). */
export const A0_KINDS = Object.freeze(['applicability_rule', 'provision', 'claim']);
/** What an A0 alert may reach (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: T4, the grants»): data/claims.json
 *  stays never-automatic, so a claim reached is listed as held for a person, and an alert that reaches only claims is not
 *  eligible. */
export const A0_REACHABLE = Object.freeze(['applicability_rule']);
/* 7 Dec 2026, S9 (§8, «Track M automation S9: provisions and the pre-rendered pages»): rules only. A provision's page,
   instruments/<id>/index.html, is pre-rendered by tools/seo.mjs outside every eligible path, so an alert that reaches a
   provision is held for a person, as one reaching a claim is — until S10 answers the regeneration for A1 and A0 alike. */
const HELD_WHY = 'no grant reaches a claim (T4), and a provision\'s page is pre-rendered outside every eligible path (S9)';

/**
 * The author's numbers. null = not decided. Each decided value names its §8 row.
 *   stable_runs[stage]   mechanism 2: the same result in N consecutive runs
 *   cap_per_run[stage]   mechanism 4: above it, everything of that stage goes to a person
 *   halt_new             mechanism 5: more NEW detections than this in one run halts it
 */
export const SHADOW_POLICY = Object.freeze({
  /* docs/ROADMAP-v2.md §8, 7 Dec 2026: «Track M automation S7: the promotion criteria of the A0 stage» and
     «… of the A1 stage» — the author's words, «N=4, ≥10 cases, cap 10» and «N=4, ≥20 cases, 0 FP, cap 3». */
  stable_runs: Object.freeze({ A0: 4, A1: 4 }),
  cap_per_run: Object.freeze({ A0: 10, A1: 3 }),
  halt_new: 20,
});

/**
 * The promotion criteria, the same rows: what the shadow ledger must show before S9 (A0) or S10 (A1) may
 * switch a stage on. Read by no code that acts: `promotionOf` reports against them, nothing more.
 * `review_deadline_days` is mechanism 8's, for a published record; nothing here publishes one.
 */
export const PROMOTION_CRITERIA = Object.freeze({
  A0: Object.freeze({ min_cases: 10, stable_runs: 4, false_positives: 0, refused: 0, cap_per_run: 10, halt_new: 20, review_deadline_days: 30, compared_with: 'a person reading each case' }),
  A1: Object.freeze({ min_cases: 20, stable_runs: 4, false_positives: 0, refused: 0, cap_per_run: 3, halt_new: 20, review_deadline_days: 30, compared_with: 'a person\'s decision on the pull request of each case' }),
});

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const arr = (x) => (Array.isArray(x) ? x : []);

/** The corrigenda-eng-v1 answers in the store: Map(asked CELEX → Map(corrigendum CELEX → eng count)). */
export function corrigendaAnswers(store, { simulated }) {
  const out = new Map();
  for (const line of latestChecks(store, { simulated })) {
    if (line.lane !== SPARQL_LANE || line.query_id !== CORRIGENDA_QUERY) continue;
    const rows = parseCsv(store.readObject(line.object)).rows;
    out.set(line.celex, new Map(rows.map((r) => [String(r.celex), Number.parseInt(r.eng, 10)])));
  }
  return out;
}

/** Mechanism 5, what it can see in an assessment: a check that failed, a source that did not answer, a source whose answer changed shape. */
export function anomaliesOf(report) {
  const out = [];
  for (const f of arr(report.comparisons_failed)) out.push({ kind: 'comparison_failed', celex: f.celex ?? null, why: `A comparison broke: ${f.reason ?? 'no reason given'}. A comparison that did not happen is never «no change».` });
  /* S10.3 (7 Dec 2026): a relating act M-2 failed to retrieve does not halt — its candidate stays held by criterion 1,
     `source_unavailable`, exactly as before M-2 existed; M-2 adds a chance to confirm, never a reason to halt. A gap on a
     CELEX of the watchlist halts, as before. */
  for (const g of arr(report.retrieval_gaps)) if (!g.on_demand) out.push({ kind: 'retrieval_gap', celex: g.celex ?? null, why: `A retrieval failed (${g.discriminator ?? 'unknown'}): what the source holds for it now is not known.` });
  for (const n of arr(report.not_compared)) {
    const rel = String(n.row?.rel ?? '');
    const celex = String(n.row?.celex ?? '');
    if (!RELATIONS.includes(rel)) out.push({ kind: 'source_shape', celex: n.celex ?? null, why: `The relations answer carries a relation «${rel}» the registered query does not ask for: the source changed shape.` });
    else if (!CELEX_PATTERN.test(celex)) out.push({ kind: 'source_shape', celex: n.celex ?? null, why: `The relations answer carries a CELEX «${celex}» of a form the pattern does not admit: the source changed shape.` });
  }
  return out;
}

/** M-1, decided (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: M-1, `repeals` beside a status»): a repeals
 *  edge is eligible for A1 only beside this status, recorded by a person — it then confirms a status and never contradicts
 *  one. With any other status it is held, flagged M-1. */
export const M1_REPEALS_ONLY_BESIDE = 'status:repealed';

/** One entry per (detection, class). The key is stable across runs: the class and the detection's own id. */
function classify({ report, corpus, corrigenda }) {
  const entries = [];
  const composed = new Map(arr(report.composed).map((c) => [c.change_id, c]));
  const refused = new Map(arr(report.refused).map((r) => [r.change_id, r]));
  const impacts = new Map(arr(report.impacts).map((i) => [i.change_id, i]));

  for (const c of arr(report.changes)) {
    const subject = c.subject ?? null;
    const inst = subject ? corpus.instrumentById.get(subject) : null;
    const base = { change_id: c.change_id, rel: c.rel, celex: c.celex, subject, check: c.check ?? null, flags: [] };

    if (c.rel === 'corrects') {
      const asked = inst?.celex ?? null;
      const answer = asked ? corrigenda.get(asked) : undefined;
      const eng = answer ? (answer.has(c.celex) ? answer.get(c.celex) : undefined) : undefined;
      if (eng === undefined) {
        entries.push({ ...base, key: `none|${c.change_id}`, class: 'none', eligible: false, channels: 0, english: null,
          why: answer ? `The ${CORRIGENDA_QUERY} answer for ${asked} has no row for ${c.celex}: whether it has an English expression is not known (null, not «no»). Outside every class until it is.` : `No ${CORRIGENDA_QUERY} answer for ${asked ?? 'the act'} in the store: whether ${c.celex} has an English expression is not known. Outside every class until it is.` });
      } else if (eng > 0) {
        entries.push({ ...base, key: `A2|${c.change_id}`, class: 'A2', eligible: true, channels: 1, english: eng,
          why: `A corrigendum with an English expression (${CORRIGENDA_QUERY}: ${eng}). One channel by design (§E.4): published, if at all, as an alert, never as a change to a text.` });
      } else {
        entries.push({ ...base, key: `none|${c.change_id}`, class: 'none', eligible: false, channels: 1, english: 0,
          why: `A corrigendum with no English expression (${CORRIGENDA_QUERY}: 0): outside every class; a person judges it.` });
      }
      continue;
    }

    if (c.rel === 'amends' || c.rel === 'repeals') {
      const op = composed.get(c.change_id);
      const r = refused.get(c.change_id);
      if (c.rel === 'repeals' && inst?.legislative_status !== M1_REPEALS_ONLY_BESIDE) base.flags.push('M-1');
      let eligible = false;
      let why;
      if (c.check === 'confirmed' && op) {
        eligible = true;
        why = `Both channels agree: the SPARQL row and the relating act's text naming the act inside an Article (naming check confirmed); the edge ${op.edge_id} composed, add-only.`;
      } else if (c.check === 'confirmed') {
        why = `The naming check confirmed it, but no edge was composed (${r?.code ?? 'no operation'}): add-only publication needs a composed edge.`;
      } else if (c.check === 'source_unavailable') {
        why = 'Criterion 1: the second channel could not run — the relating act\'s text is not in the store (M-2). Held, never published.';
      } else {
        why = `Criterion 1: the second channel did not confirm it (naming check ${c.check ?? 'not run'}). Held, never published.`;
      }
      if (base.flags.includes('M-1')) {
        eligible = false;
        why += ` M-1 (decided 7 Dec 2026): a «repeals» edge beside a «${inst?.legislative_status ?? 'no'}» status is held for a person — it is eligible only beside ${M1_REPEALS_ONLY_BESIDE}, and mode 2 never changes a status (mechanism 3).`;
      }
      /* the join key with a person's decision (S8.4, 7 Dec 2026): the DataProposal's id, carried by composed[] */
      /* S10.2 (7 Dec 2026; §8, «Track M automation S10: «refused», and the join with `promotionOf` for A1»): the edge as
         composed — ids and the locator unit only — so a correction (a merge with the edge edited) can be told apart */
      const edge = op ? { id: op.edge_id, from: op.from, to: op.to, kind: op.kind, at: op.at } : null;
      entries.push({ ...base, key: `A1|${c.change_id}`, class: 'A1', eligible, channels: c.check === 'confirmed' ? 2 : 1, proposal_id: op?.proposal_id ?? null, edge, why });

      const imp = impacts.get(c.change_id);
      const reached = imp ? arr(imp.reaches).filter((n) => A0_KINDS.includes(n.kind)) : [];
      if (c.check === 'confirmed' && reached.length) {
        const pub = reached.filter((n) => A0_REACHABLE.includes(n.kind));
        const held = reached.filter((n) => !A0_REACHABLE.includes(n.kind)).map((n) => n.node_id).sort();
        entries.push({ ...base, flags: [...base.flags], key: `A0|${c.change_id}`, class: 'A0', eligible: pub.length > 0, channels: 2, reaches: reached, held_for_person: held,
          why: pub.length
            ? `A confirmed amendment reaches ${pub.map((n) => `${n.kind} ${n.node_id}`).join(', ')}: an alert that only adds uncertainty.${held.length ? ` Held for a person: ${held.join(', ')} — ${HELD_WHY}.` : ''}`
            : `A confirmed amendment reaches only ${held.join(', ')}: ${HELD_WHY}, so the alert is held for a person.` });
      }
      continue;
    }

    entries.push({ ...base, key: `none|${c.change_id}`, class: 'none', eligible: false, channels: 0, why: `A relation «${c.rel}» no class of §E.4 admits.` });
  }

  for (const t of arr(report.text_changes)) {
    const reach = t.impact?.located ? arr(t.impact.articles).flatMap((a) => [...arr(a.rules), ...arr(a.claims), ...arr(a.provisions)]) : [...arr(t.impact?.reached?.rules), ...arr(t.impact?.reached?.claims), ...arr(t.impact?.reached?.provisions)];
    if (!reach.length) continue;
    /* Q-3, decided 7 Dec 2026 (§8, «Track M automation S8: Q-3, A0 from a text alone»): one channel is enough for an
       alert, held to N like every A0; claims are held for a person (T4) */
    const claimIds = t.impact?.located ? arr(t.impact.articles).flatMap((a) => arr(a.claims)) : arr(t.impact?.reached?.claims);
    /* provisions held too (S9, rules only) */
    const provIds = t.impact?.located ? arr(t.impact.articles).flatMap((a) => arr(a.provisions)) : arr(t.impact?.reached?.provisions);
    const held = [...new Set([...claimIds, ...provIds])].sort();
    const pub = [...new Set(reach)].filter((id) => !held.includes(id));
    entries.push({ change_id: null, rel: null, celex: t.celex, subject: null, check: null, flags: ['A0-text'], key: `A0|text|${t.celex}|${t.snapshot_id}`, class: 'A0', eligible: pub.length > 0, channels: 1, reaches: [...new Set(reach)].sort().map((id) => ({ node_id: id })), held_for_person: held,
      why: pub.length
        ? `A text that moved (${t.comparison}) reaches ${pub.length} rule(s): one channel, the text itself — enough for an alert (Q-3, 7 Dec 2026), held to N like every A0 (A0-text).${held.length ? ` Held for a person: ${held.join(', ')} — ${HELD_WHY}.` : ''}`
        : `A text that moved (${t.comparison}) reaches only claim(s) or provision(s) ${held.join(', ')}: ${HELD_WHY}, so the alert is held for a person (A0-text).` });
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * One shadow run. Pure: reads the report, the corpus and the store; returns the run.
 * @param {{report:object, store:SnapshotStore, corpus:object, previous:object|null, policy?:object, simulated?:boolean}} a
 */
export function shadowRun({ report, store, corpus, previous = null, policy = SHADOW_POLICY, simulated = false, assessment_sha256 = null, reviews = null }) {
  const corrigenda = corrigendaAnswers(store, { simulated });
  const entries = classify({ report, corpus, corrigenda });
  const anomalies = anomaliesOf(report);
  const prev = new Map(arr(previous?.entries).map((e) => [e.key, e]));

  for (const e of entries) {
    const p = prev.get(e.key);
    e.new = !p;
    e.streak = p && p.class === e.class && p.eligible === e.eligible ? (p.streak ?? 1) + 1 : 1;
    /* A1: no preview pull request exists to compare with (S7.4). A0, A2: a person's verdict from the review ledger,
       by key (S9.2, 7 Dec 2026; agent/maintenance/review/review.mjs) — `reviews` is its honoured verdicts by key. */
    e.person = STAGE_OF[e.class] === 'A0' ? personOf(reviews?.get(e.key)) : null;
  }
  const newCount = entries.filter((e) => e.new).length;
  if (policy.halt_new !== null && newCount > policy.halt_new) anomalies.push({ kind: 'too_many_new', celex: null, why: `${newCount} new detection(s) in one run, above the author's ${policy.halt_new}.` });
  const halted = anomalies.length > 0;

  for (const stage of ['A0', 'A1']) {
    const mine = entries.filter((e) => STAGE_OF[e.class] === stage);
    const N = policy.stable_runs?.[stage] ?? null;
    const cap = policy.cap_per_run?.[stage] ?? null;
    for (const e of mine) {
      if (halted) { e.would_publish = false; e.why_not = 'The run halted on an anomaly (mechanism 5): nothing would be published.'; continue; }
      if (!e.eligible) { e.would_publish = false; e.why_not = e.why; continue; }
      if (N === null) { e.would_publish = null; e.why_not = `NOT DETERMINED: N, the stable runs for ${stage}, is the author's and not decided (mechanism 2).`; continue; }
      if (e.streak < N) { e.would_publish = false; e.why_not = `Stable in ${e.streak} consecutive run(s), fewer than the author's ${N} (mechanism 2).`; continue; }
      e.would_publish = true;
      e.why_not = null;
    }
    const ready = mine.filter((e) => e.would_publish === true);
    if (ready.length && cap === null) for (const e of ready) { e.would_publish = null; e.why_not = `NOT DETERMINED: the cap per run for ${stage} is the author's and not decided (mechanism 4).`; }
    else if (cap !== null && ready.length > cap) for (const e of ready) { e.would_publish = false; e.why_not = `${ready.length} ready in one run, above the author's cap of ${cap}: everything of ${stage} goes to a person (mechanism 4).`; }
  }
  for (const e of entries.filter((x) => x.class === 'none')) { e.would_publish = false; e.why_not = e.why; }

  const keys = new Set(entries.map((e) => e.key));
  const stability = previous ? {
    previous: true,
    compared_with: previous.shadow_run_id ?? null,
    same: entries.filter((e) => { const p = prev.get(e.key); return p && p.class === e.class && p.eligible === e.eligible && p.would_publish === e.would_publish; }).length,
    changed: entries.filter((e) => { const p = prev.get(e.key); return p && !(p.class === e.class && p.eligible === e.eligible && p.would_publish === e.would_publish); }).map((e) => e.key),
    new: entries.filter((e) => e.new).map((e) => e.key),
    gone: [...prev.keys()].filter((k) => !keys.has(k)),
  } : { previous: false, compared_with: null, same: 0, changed: [], new: entries.map((e) => e.key), gone: [] };

  const tally = (pred) => Object.fromEntries(CLASSES.map((c) => [c, entries.filter((e) => e.class === c && pred(e)).length]));
  return {
    schema: SHADOW_SCHEMA,
    as_of: report.as_of,
    simulated: report.simulated === true,
    assessment_sha256,
    policy: JSON.parse(JSON.stringify(policy)),
    halted,
    anomalies,
    counts: {
      entries: tally(() => true),
      eligible: tally((e) => e.eligible),
      would_publish: tally((e) => e.would_publish === true),
      not_determined: tally((e) => e.would_publish === null),
      would_not: tally((e) => e.would_publish === false),
      new: newCount,
      not_compared: arr(report.not_compared).length,
      coverage_gaps: arr(report.coverage_gaps).length,
    },
    stability,
    /* Q-4 (S10.4, 7 Dec 2026; §8, «Track M automation S10: Q-4, the revert, read against §0a»): every published machine
       edge read against this run — a positive contradiction or a row gone, each reported to the review queue; nothing removed */
    machine_edges: contradictionsOf({ db: corpus.db, store, report, simulated }),
    person_comparison: {
      available: entries.some((e) => e.person !== null),
      why: `A1: a person's decision on the preview pull request is joined at report time, by \`proposal_id\`, from the decision ledger and the review ledger (S10.2, agent/maintenance/review/review.mjs a1Verdicts) — never attached to a run; the pull request exists only once the owner switches \`propose\` on. A0, A2: ${entries.filter((e) => e.person !== null).length} case(s) carry a person's verdict from the review ledger (S9.2)${reviews ? '' : ' — no review ledger was read for this run'}.`,
    },
    entries,
  };
}

/** A review ledger line as a shadow entry carries it (agent/maintenance/review/review.mjs), or null. */
export function personOf(review) {
  return review ? { outcome: review.outcome, decided_by: review.decided_by, read_at: review.read_at, review_id: review.review_id } : null;
}

/* ---------------------------------------------------------- the ledger */

/** The ledger's lines, parsed, and whether the chain holds. */
export function readLedger(dir) {
  const path = join(dir, LEDGER_FILE);
  if (!existsSync(path)) return { ok: true, runs: [], errors: [] };
  return parseLedger(readFileSync(path, 'utf8'));
}

/** The same, on the ledger's text — wherever it was read from (a file, or a commit of shadow/ledger: shadow-branch.mjs, S9b.3). */
export function parseLedger(text) {
  const errors = [];
  if (text.length && !text.endsWith('\n')) errors.push('the last line is partial: an append was cut');
  const lines = text.split('\n').filter(Boolean);
  const runs = [];
  let prevSha = null;
  lines.forEach((line, i) => {
    let r;
    try { r = JSON.parse(line); } catch { errors.push(`line ${i + 1} is not JSON`); return; }
    if (r.schema !== SHADOW_SCHEMA) errors.push(`line ${i + 1}: schema ${r.schema}, not ${SHADOW_SCHEMA}`);
    if (r.previous_sha256 !== prevSha) errors.push(`line ${i + 1}: previous_sha256 does not chain to line ${i} — a line was rewritten, removed or inserted`);
    const { shadow_run_id, ...rest } = r;
    if (shadow_run_id !== `shd-${sha256(JSON.stringify(rest)).slice(0, 16)}`) errors.push(`line ${i + 1}: its id does not hash to its content`);
    prevSha = sha256(line);
    runs.push(r);
  });
  return { ok: errors.length === 0, runs, errors, last_sha256: prevSha };
}

/**
 * Record one run: append it to the ledger, write shadow.json and shadow.md. Writes under `dir` only.
 * Refuses a broken ledger; a run of the same assessment as the last line is not appended twice.
 */
export function recordShadow({ dir, run }) {
  mkdirSync(dir, { recursive: true });
  const ledger = readLedger(dir);
  if (!ledger.ok) throw new Error(`the shadow ledger does not verify — nothing appended: ${ledger.errors.join('; ')}`);
  const last = ledger.runs.at(-1) ?? null;
  if (last && run.assessment_sha256 && last.assessment_sha256 === run.assessment_sha256) {
    return { appended: false, run: last, why: 'the same assessment as the last recorded run: not appended twice' };
  }
  const body = { ...run, previous_sha256: ledger.last_sha256 ?? null, sequence: ledger.runs.length + 1 };
  const rec = { shadow_run_id: `shd-${sha256(JSON.stringify(body)).slice(0, 16)}`, ...body };
  appendFileSync(join(dir, LEDGER_FILE), `${JSON.stringify(rec)}\n`);
  writeFileSync(join(dir, 'shadow.json'), `${JSON.stringify(rec, null, 2)}\n`);
  writeFileSync(join(dir, 'shadow.md'), shadowSummary(rec));
  return { appended: true, run: rec };
}

/**
 * Where a ledger stands against PROMOTION_CRITERIA, per stage. Counts only runs on real stores
 * (`simulated: false`): a scripted case is never a real case. A case is one key that would have
 * published in some run; it is «compared» only when a person's verdict is attached to it, which no
 * code here can do (docs/MODE-2-DESIGN.md §7) — so `met` is false while `compared` is 0, whatever
 * else holds. A report, read by nothing that acts. *(7 Dec 2026, S9.2: for the A0 stage, `reviews` —
 * the review ledger's honoured verdicts by key, agent/maintenance/review/review.mjs — is joined here,
 * so a verdict a person wrote after the run counts. A1 is still compared with nothing.)*
 */
export function promotionOf(runs, criteria = PROMOTION_CRITERIA, reviews = null, a1 = null) {
  const real = arr(runs).filter((r) => r.simulated === false);
  const out = {};
  for (const stage of Object.keys(criteria)) {
    const c = criteria[stage];
    const seen = new Map();
    for (const r of real) for (const e of arr(r.entries)) if (STAGE_OF[e.class] === stage && e.would_publish === true) seen.set(e.key, e);
    /* a verdict written after the run counts: the review ledger is joined here, by key (S9.2); A1's comparison is S10's */
    /* S10.2: for A1, `a1` — a person's decision by key, as agent/maintenance/review/review.mjs a1Verdicts() joins it from
       the decision ledger (by proposal_id) and the review ledger — is joined here; a correction is counted apart */
    const cases = [...seen.values()].map((e) => {
      if (reviews && stage === 'A0' && reviews.has(e.key)) return { ...e, person: personOf(reviews.get(e.key)) };
      if (a1 && stage === 'A1' && a1.has(e.key)) return { ...e, person: a1.get(e.key) };
      return e;
    });
    const corrections = cases.filter((e) => e.person?.outcome === 'correction');
    const compared = cases.filter((e) => e.person !== null && e.person !== undefined && e.person.outcome !== 'correction');
    const refused = compared.filter((e) => e.person?.outcome === 'refused');
    const unmet = [];
    if (cases.length < c.min_cases) unmet.push(`${cases.length} real case(s) would have published, fewer than ${c.min_cases}`);
    if (compared.length < c.min_cases) unmet.push(`${compared.length} compared with ${c.compared_with}, fewer than ${c.min_cases}`);
    if (refused.length > c.refused) unmet.push(`${refused.length} refused by the person`);
    out[stage] = { real_runs: real.length, cases: cases.length, compared: compared.length, refused: refused.length, corrections: corrections.length, criteria: c, met: unmet.length === 0, unmet };
  }
  return out;
}

/** The person's view: what mode 2 would have done, and why not. */
export function shadowSummary(run) {
  const n = run.counts;
  const row = (k) => CLASSES.map((c) => `${c} ${n[k][c]}`).join(' · ');
  const L = [];
  L.push(`## Mode 2, shadow — as of ${run.as_of}${run.simulated ? ' (SIMULATED)' : ''}`);
  L.push('');
  L.push('**Nothing was published.** This records what mode 2 would have published; no code path acts on it.');
  L.push('');
  L.push(`- run ${run.shadow_run_id ?? '(unrecorded)'}${run.sequence ? `, #${run.sequence} in the ledger` : ''}${run.halted ? ' — **HALTED** on an anomaly (mechanism 5)' : ''}`);
  L.push(`- detections by class: ${row('entries')}`);
  L.push(`- would publish: ${row('would_publish')}`);
  L.push(`- NOT DETERMINED (a number the author has not given): ${row('not_determined')}`);
  L.push(`- would not: ${row('would_not')}`);
  L.push(`- new since the last recorded run: ${n.new}; not compared by the detector: ${n.not_compared}; coverage gaps: ${n.coverage_gaps}`);
  if (run.stability.previous) L.push(`- against ${run.stability.compared_with ?? 'an unrecorded run'}: ${run.stability.same} the same, ${run.stability.changed.length} changed, ${run.stability.new.length} new, ${run.stability.gone.length} gone`);
  else L.push('- no earlier run in this ledger: nothing to compare with, every detection new');
  const me = run.machine_edges;
  if (me) L.push(`- published machine edges read against this run (Q-4): ${me.checked} — ${me.contradicted.length} positively contradicted, ${me.gone.length} with their row gone, ${me.held.length} held, ${me.not_checked.length} not checked. Each contradicted or gone edge goes to the review queue; **the removal is a person's** (mode 2 removes nothing)`);
  L.push(`- compared with a person's decision: no — ${run.person_comparison.why}`);
  for (const a of run.anomalies) L.push(`- anomaly: ${a.kind}${a.celex ? ` (${a.celex})` : ''} — ${a.why}`);
  L.push('');
  for (const e of run.entries.filter((x) => x.class !== 'none')) {
    const verdict = e.would_publish === true ? 'would publish' : e.would_publish === null ? 'NOT DETERMINED' : 'would not';
    L.push(`- ${e.class} \`${e.change_id ?? e.key}\`${e.flags.length ? ` [${e.flags.join(', ')}]` : ''}: ${verdict} — ${e.would_publish === true ? e.why : e.why_not}`);
  }
  return `${L.join('\n')}\n`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const file = val('--assessment');
  const root = val('--root');
  const dir = val('--dir') ?? DEFAULT_SHADOW_DIR;
  if (!file || !root) {
    process.stderr.write('usage: node agent/maintenance/schedule/shadow.mjs --assessment FILE --root STORE [--dir DIR] [--simulated] [--data DIR] [--reviews DIR]\n');
    process.exit(2);
  }
  /* not awaited at the top level: the review ledger's module imports this one, and a top-level await on it would wait for
     this module to finish evaluating — a deadlock (S9.2) */
  (async () => { try {
    const bytes = readFileSync(file);
    const report = JSON.parse(bytes.toString('utf8'));
    const simulated = argv.includes('--simulated') || report.simulated === true;
    const corpus = loadCorpus({ dir: val('--data') ?? join(REPO_ROOT, 'data') });
    const ledger = readLedger(dir);
    if (!ledger.ok) throw new Error(`the shadow ledger does not verify: ${ledger.errors.join('; ')}`);
    /* the review ledger (S9.2): imported at run time, since it imports this module */
    const { readReviews, REVIEW_DIR } = await import('../review/review.mjs');
    const rev = readReviews(val('--reviews') ?? REVIEW_DIR);
    if (!rev.ok) throw new Error(`the review ledger does not verify: ${rev.errors.join('; ')}`);
    const run = shadowRun({ report, store: new SnapshotStore({ root }), corpus, previous: ledger.runs.at(-1) ?? null, simulated, assessment_sha256: sha256(bytes), reviews: rev.byKey });
    const { appended, run: rec, why } = recordShadow({ dir, run });
    /* the Shadow → Propose contract (12 Dec 2026; agent/maintenance/schedule/handoff.mjs): shadow.json is always the record
       of THIS assessment — when the ledger already held it, that line — and shadow-handoff.json names the workflow run,
       the record and both hashes, so `propose` reads this run's record and no other. Imported at run time, as review.mjs. */
    if (!appended) {
      writeFileSync(join(dir, 'shadow.json'), `${JSON.stringify(rec, null, 2)}\n`);
      writeFileSync(join(dir, 'shadow.md'), shadowSummary(rec));
    }
    const { HANDOFF_FILE, handoffOf, workflowIdentity } = await import('./handoff.mjs');
    const handoff = handoffOf({ shadowBytes: readFileSync(join(dir, 'shadow.json')), assessmentSha256: sha256(bytes), identity: workflowIdentity(), appended });
    writeFileSync(join(dir, HANDOFF_FILE), `${JSON.stringify(handoff, null, 2)}\n`);
    process.stdout.write(shadowSummary(rec));
    process.stdout.write(appended ? `\nappended to ${join(dir, LEDGER_FILE)}\n` : `\nnot appended: ${why}\n`);
    process.stdout.write(`handoff for propose: ${join(dir, HANDOFF_FILE)} (run ${handoff.workflow.run_id ?? 'none'}, ${rec.shadow_run_id})\n`);
    for (const [stage, p] of Object.entries(promotionOf(readLedger(dir).runs, PROMOTION_CRITERIA, rev.byKey))) {
      process.stdout.write(`promotion ${stage}: ${p.met ? 'criteria met — still a person\'s decision (S9/S10)' : `not met — ${p.unmet.join('; ')}`}\n`);
    }
  } catch (err) {
    process.stderr.write(`shadow: failed — ${err.message}\n`);
    process.exit(1);
  } })();
}
