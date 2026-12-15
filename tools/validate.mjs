#!/usr/bin/env node
/**
 * Data integrity validator for the EU Digital Regulation Intelligence System.
 *
 * Zero dependencies. The site does NOT need this to run — it is a development
 * aid only. Run from the repository root:
 *
 *     node tools/validate.mjs
 *
 * Exits 1 if any ERROR is reported. WARNINGs and the unverified-data report do
 * not fail the run: unverified data is an honest state, not a defect.
 *
 * SESSION 30 added §3's source-record shape check. Referential integrity
 * asked whether four fields on a source RESOLVE; nothing asked whether
 * the record had the other eight at all, so the governance layer could
 * allowlist eight fields of which six existed nowhere and no validator
 * could tell. The contract is tools/source-contract.mjs and
 * tools/selftest.mjs plants a violation of each rule in it.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { violations as sourceViolations, reliabilityViolations } from './source-contract.mjs';
import { checkDerivation, claimKind, openBacklog } from '../js/evidence-model.js';
import { attestationAudit, roadmapAudit } from './attestation-audit.mjs';
import { noticeAudit } from './notice-audit.mjs';
import { basisIndex, checkFineBasis } from './fine-basis.mjs';
import { auditReadings } from './register-reading.mjs';
import { contractAudit } from './metric-contract.mjs';
import { EDGE_BASES } from './map-audit.mjs';
import { conformance, taxonomyProblems, danglingTermLiterals, consumerFiles, readContract, CONTRACT_PATH, repoPath } from './data-contract.mjs';
import { machineRecordAudit } from './machine-record.mjs';

const DATA = 'data';
const errors = [];
const warnings = [];
const err = (m) => errors.push(m);
const warn = (m) => warnings.push(m);

/* ---------- 1. every file parses ---------- */
const files = readdirSync(DATA).filter((f) => f.endsWith('.json')).sort();
const db = {};
for (const f of files) {
  const path = join(DATA, f);
  try {
    db[f.replace(/\.json$/, '')] = JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    err(`PARSE ${path}: ${e.message}`);
  }
}
/* A file that does not parse leaves nothing to count or cross-check, and
   report() depends on helpers and indexes built further down (arr, ids,
   unverified) — calling it here crashed with a ReferenceError that never
   named the file. So this path reports the parse errors alone. */
if (errors.length) {
  console.log(`\nFILES  ${files.length} found; ${errors.length} did not parse — nothing else was checked`);
  console.log(`\nERRORS   ${errors.length}`);
  for (const e of errors) console.log('  ✗ ' + e);
  console.log('');
  process.exit(1);
}

/* ---------- helpers ---------- */
const BASIS_IX = basisIndex({ claims: db.claims, sources: db.sources });
const arr = (x) => (Array.isArray(x) ? x : []);
const WILDCARD = /\*$/;

function collectIds() {
  const ids = { instrument: new Set(), provision: new Set(), institution: new Set(), source: new Set(), claim: new Set(), enforcement: new Set(), timeline: new Set(), glossary: new Set(), relationship: new Set(), taxonomy: new Set(), part: new Set() };

  for (const i of arr(db.instruments?.instruments)) {
    ids.instrument.add(i.id);
    for (const a of arr(i.aliases)) ids.instrument.add(a);
    for (const p of arr(i.provisions)) ids.provision.add(p.id);
  }
  for (const r of arr(db.instruments?.relationships)) ids.relationship.add(r.id);
  for (const x of arr(db.institutions?.institutions)) ids.institution.add(x.id);
  for (const x of arr(db.sources?.sources)) ids.source.add(x.id);
  for (const x of arr(db.claims?.claims)) ids.claim.add(x.id);
  for (const x of arr(db.enforcement?.enforcement)) ids.enforcement.add(x.id);
  for (const x of arr(db.timeline?.events)) ids.timeline.add(x.id);
  for (const x of arr(db.glossary?.terms)) ids.glossary.add(x.id);
  for (const x of arr(db.brief?.parts)) ids.part.add(x.id);
  for (const [k, v] of Object.entries(db.taxonomy || {})) {
    if (k.startsWith('$') || !Array.isArray(v)) continue;
    for (const t of v) ids.taxonomy.add(t.id);
  }
  return ids;
}

/* ---------- 2. duplicate IDs ---------- */
function checkDuplicates() {
  const seen = new Map();
  const add = (id, where) => {
    if (id === undefined || id === null) return;
    if (seen.has(id)) err(`DUPLICATE ID "${id}" in ${seen.get(id)} and ${where}`);
    else seen.set(id, where);
  };
  for (const i of arr(db.instruments?.instruments)) {
    add(i.id, 'instruments');
    for (const p of arr(i.provisions)) add(p.id, `instruments/${i.id}/provisions`);
  }
  for (const r of arr(db.instruments?.relationships)) add(r.id, 'relationships');
  for (const x of arr(db.institutions?.institutions)) add(x.id, 'institutions');
  for (const x of arr(db.sources?.sources)) add(x.id, 'sources');
  for (const x of arr(db.claims?.claims)) add(x.id, 'claims');
  for (const x of arr(db.enforcement?.enforcement)) add(x.id, 'enforcement');
  for (const x of arr(db.timeline?.events)) add(x.id, 'timeline');
  for (const x of arr(db.glossary?.terms)) add(x.id, 'glossary');
  for (const x of arr(db.applicability?.rules)) add(x.id, 'applicability');
  for (const [k, v] of Object.entries(db.taxonomy || {})) {
    if (k.startsWith('$') || !Array.isArray(v)) continue;
    for (const t of v) add(t.id, `taxonomy/${k}`);
  }
}

/* ---------- 3a. an applicability rule in the v2 shape ----------
   v2 Session 13 (docs/ROADMAP-v2.md §8, 13.0 question 2): the fields of
   docs/v2-design/applicability-rule.schema.json, checked for whether they
   RESOLVE and are in their vocabulary. What a rule can CARRY — a scope
   reference to a tier-1 text, a provision for every condition, a basis for
   every exemption, and so whether it is publishable — is
   tools/trigger-audit.mjs's (T-01…T-11), not this file's. A bare source id
   and a string exemption are the v1 forms and validate as they always did. */
const RULE_FOR = ['scope', 'obligation', 'date', 'rationale'];
const RULE_DIMENSIONS = ['actor', 'activity', 'territory'];
const RULE_EFFECTS = ['excludes', 'narrows', 'reinstates'];
const RULE_EXEMPTION_KEYS = ['text', 'effect', 'basis', 'outside_dataset'];

function checkRuleV2(r, w, resolves) {
  const rule = `RULE "${r.id}"`;
  /* one reference object, wherever a rule carries one */
  const ref = (field, s) => {
    if (!s || typeof s !== 'object' || Array.isArray(s)) return err(`${rule} ${field}: MALFORMED reference ${JSON.stringify(s)} — a bare source id or an object {source_id, supports, locator, for}`);
    if (typeof s.source_id !== 'string' || !s.source_id) return err(`${rule} ${field}: reference without a source_id`);
    if (!resolves('source', s.source_id)) err(`${rule} ${field}: DANGLING source ref "${s.source_id}"`);
    if (!(typeof s.supports === 'string' && s.supports.startsWith('supports:') && resolves('taxonomy', s.supports)))
      err(`${rule} ${field}: supports ${JSON.stringify(s.supports)} is not a supports: term of the taxonomy`);
    if (s.for !== undefined && !RULE_FOR.includes(s.for))
      err(`${rule} ${field}: for ${JSON.stringify(s.for)} is not one of ${RULE_FOR.join(', ')}`);
    if (!(s.locator === null || typeof s.locator === 'string'))
      err(`${rule} ${field}: locator ${JSON.stringify(s.locator)} is neither a string nor null`);
  };

  /* (1) sources: a bare id (v1) or a reference object (v2) */
  arr(r.sources).forEach((s, n) => {
    if (typeof s === 'string') { if (!resolves('source', s)) err(`DANGLING source ref "${s}" in ${w}`); }
    else ref(`sources[${n}]`, s);
  });

  /* (2) condition_provisions: for each dimension, the provisions that define it */
  if (r.condition_provisions !== undefined) {
    const cp = r.condition_provisions;
    if (!cp || typeof cp !== 'object' || Array.isArray(cp)) err(`${rule} condition_provisions: not an object`);
    else for (const [d, list] of Object.entries(cp)) {
      if (!RULE_DIMENSIONS.includes(d)) err(`${rule} condition_provisions: "${d}" is not one of ${RULE_DIMENSIONS.join(', ')}`);
      if (!Array.isArray(list) || !list.length) { err(`${rule} condition_provisions.${d}: not a non-empty array of provision ids`); continue; }
      for (const p of list) if (typeof p !== 'string' || WILDCARD.test(p) || !resolves('provision', p))
        err(`${rule} condition_provisions.${d}: DANGLING provision ref ${JSON.stringify(p)}`);
    }
  }

  /* (3) threshold_basis: one entry per threshold key, each a list of references */
  if (r.threshold_basis !== undefined) {
    const tb = r.threshold_basis;
    const keys = Object.keys((r.conditions || {}).thresholds || {});
    if (!tb || typeof tb !== 'object' || Array.isArray(tb)) err(`${rule} threshold_basis: not an object`);
    else for (const [k, list] of Object.entries(tb)) {
      if (!keys.includes(k)) err(`${rule} threshold_basis: "${k}" is not a key of conditions.thresholds`);
      if (!Array.isArray(list) || !list.length) { err(`${rule} threshold_basis.${k}: not a non-empty array of references`); continue; }
      list.forEach((s, n) => ref(`threshold_basis.${k}[${n}]`, s));
    }
  }

  /* (4) exemptions: a string (v1) or an object with an effect and a basis (v2) */
  arr(r.exemptions).forEach((e, n) => {
    const f = `exemptions[${n}]`;
    if (typeof e === 'string') return;
    if (!e || typeof e !== 'object' || Array.isArray(e)) return err(`${rule} ${f}: MALFORMED exemption ${JSON.stringify(e)} — a string or an object {text, effect, basis}`);
    for (const k of Object.keys(e)) if (!RULE_EXEMPTION_KEYS.includes(k)) err(`${rule} ${f}: "${k}" is not one of ${RULE_EXEMPTION_KEYS.join(', ')}`);
    if (typeof e.text !== 'string') err(`${rule} ${f}.text: not a string`);
    if (!RULE_EFFECTS.includes(e.effect)) err(`${rule} ${f}.effect: ${JSON.stringify(e.effect)} is not one of ${RULE_EFFECTS.join(', ')}`);
    if (!Array.isArray(e.basis)) err(`${rule} ${f}.basis: not an array of references`);
    else e.basis.forEach((s, m) => ref(`${f}.basis[${m}]`, s));
    if (e.outside_dataset !== undefined && typeof e.outside_dataset !== 'boolean') err(`${rule} ${f}.outside_dataset: not a boolean`);
  });
}

/* ---------- 3. referential integrity ---------- */
function checkRefs(ids) {
  const resolves = (kind, ref) => {
    if (ref === null || ref === undefined) return true;
    if (ref === '*') return true;
    if (WILDCARD.test(ref)) {
      const prefix = ref.slice(0, -1);
      if (ids[kind].has(ref)) return true;
      for (const id of ids[kind]) if (id.startsWith(prefix)) return true;
      return false;
    }
    return ids[kind].has(ref);
  };
  const check = (where, kind, refs) => {
    for (const r of arr(refs)) if (!resolves(kind, r)) err(`DANGLING ${kind} ref "${r}" in ${where}`);
  };
  const checkOne = (where, kind, ref) => {
    if (ref === null || ref === undefined) return;
    if (!resolves(kind, ref)) err(`DANGLING ${kind} ref "${ref}" in ${where}`);
  };
  /* a source reference in the claims' shape, {source_id, supports, locator} */
  const checkRef = (where, s) => {
    if (!s || typeof s !== 'object') return err(`MALFORMED source reference ${JSON.stringify(s)} in ${where}`);
    if (!s.source_id) return err(`MALFORMED source reference without source_id in ${where}`);
    checkOne(`${where}/sources`, 'source', s.source_id);
    checkOne(`${where}/sources`, 'taxonomy', s.supports);
  };

  for (const i of arr(db.instruments?.instruments)) {
    const w = `instruments/${i.id}`;
    check(w, 'timeline', i.milestones);
    check(w, 'instrument', i.amended_by);
    check(w, 'instrument', i.amends);
    check(w, 'instrument', i.repeals);
    check(w, 'instrument', i.proposes_to_amend);
    check(w, 'provision', i.legal_basis);
    check(w, 'claim', i.claims);
    check(w, 'source', i.sources);
    checkOne(w, 'taxonomy', i.kind);
    checkOne(w, 'taxonomy', i.scope_class);
    checkOne(w, 'taxonomy', i.legislative_status);
    checkOne(w, 'part', i.brief_part);
    /* v2 (item 2.1, 27 Oct 2026): the basis of the status and the scope
       decision cite sources the way claims do. Only resolution lives here;
       what a reference can carry is tools/evidence-audit.mjs's (M-04, M-07). */
    for (const s of arr(i.status_basis)) checkRef(`${w}/status_basis`, s);
    if (i.scope_decision) {
      const d = i.scope_decision, dw = `${w}/scope_decision`;
      check(dw, 'taxonomy', d.criterion);
      check(dw, 'source', d.refer_to);
      checkOne(dw, 'taxonomy', d.watch_for?.event_type);
      for (const s of arr(d.sources)) checkRef(dw, s);
    }
    if (i.transposition) {
      checkOne(`${w}/transposition`, 'timeline', i.transposition.deadline);
      check(`${w}/transposition`, 'source', i.transposition.sources);
      for (const [ms, st] of Object.entries(i.transposition.state || {}))
        checkOne(`${w}/transposition/${ms}`, 'taxonomy', st);
    }
    if (i.dna) {
      check(`${w}/dna`, 'taxonomy', i.dna.regulated_actor);
      check(`${w}/dna`, 'taxonomy', i.dna.protected_party);
      check(`${w}/dna`, 'taxonomy', i.dna.territorial_scope);
      check(`${w}/dna`, 'provision', i.dna.obligation_anchor);
      checkOne(`${w}/dna`, 'provision', i.dna.sanction_ceiling?.basis);
    }
    for (const p of arr(i.provisions)) {
      const pw = `${w}/${p.id}`;
      check(pw, 'taxonomy', p.obligation_on);
      check(pw, 'claim', p.claims);
      check(pw, 'source', p.sources);
      checkOne(pw, 'institution', p.obligation_on_institution);
      if (!p.id.startsWith(i.id + ':')) err(`PROVISION ID "${p.id}" is not namespaced to its instrument "${i.id}"`);
    }
  }
  for (const r of arr(db.instruments?.relationships)) {
    const w = `relationships/${r.id}`;
    checkOne(w, 'instrument', r.from);
    checkOne(w, 'instrument', r.to);
    checkOne(w, 'taxonomy', r.kind);
    check(w, 'provision', r.provisions);
    check(w, 'claim', r.claims);
    /* a bare id is the v1 form; an object is v2 (docs/V2-DATA-DESIGN.md §1.1) */
    for (const s of arr(r.sources)) {
      if (typeof s === 'string') checkOne(w, 'source', s);
      else checkRef(w, s);
    }
  }
  /* M-16 (V2C-13, 16 Nov 2026; docs/V2-DATA-DESIGN.md §1.5): every relationship_kind term says what kind of
     evidence an edge of that kind needs — the textual/analytical split tools/map-audit.mjs M-10, M-11 and M-14
     read. One home for the fact, in the vocabulary that owns the kinds. */
  for (const t of arr(db.taxonomy?.relationship_kind))
    if (!EDGE_BASES.includes(t.basis)) err(`M-16 taxonomy/relationship_kind ${t.id}: basis ${JSON.stringify(t.basis)} is none of ${EDGE_BASES.join(', ')}`);
  for (const x of arr(db.institutions?.institutions)) {
    const w = `institutions/${x.id}`;
    checkOne(w, 'taxonomy', x.type);
    checkOne(w, 'institution', x.parent);
    check(w, 'institution', x.children);
    check(w, 'claim', x.claims);
    check(w, 'source', x.sources);
    for (const c of arr(x.competences)) {
      checkOne(`${w}/competence`, 'instrument', c.instrument);
      checkOne(`${w}/competence`, 'institution', null);
      checkOne(`${w}/competence`, 'taxonomy', c.role);
      check(`${w}/competence`, 'provision', c.basis);
    }
  }
  for (const x of arr(db.sources?.sources)) {
    const w = `sources/${x.id}`;
    checkOne(w, 'taxonomy', x.tier);
    checkOne(w, 'taxonomy', x.type);
    checkOne(w, 'taxonomy', x.url_status);
    checkOne(w, 'institution', x.publisher === 'eu' ? null : x.publisher);

    /* And the record's SHAPE, which the four checks above do not touch.
       They ask whether four values resolve; a record with no `title`,
       no `accessed` and no `note` at all resolved just as well and
       passed every check in this repository. The contract those
       questions are asked against is tools/source-contract.mjs, which
       is derived from what the 77 records actually carry and states,
       per field, why it exists, who writes it and who reads it. */
    for (const v of sourceViolations(x)) err(`SOURCE "${x.id}" ${v}`);
    /* Who may carry which tier, offline (docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 4, the check on every
       source record»): the register of tools/source-contract.mjs and the CELEX class in the address. No request is made. */
    const reliability = reliabilityViolations(x);
    for (const v of reliability.errors) err(`SOURCE "${x.id}" ${v}`);
    for (const v of reliability.warnings) warn(`SOURCE "${x.id}" ${v}`);
  }
  for (const x of arr(db.claims?.claims)) {
    const w = `claims/${x.id}`;
    checkOne(w, 'taxonomy', x.type);
    check(w, 'instrument', x.instruments);
    check(w, 'provision', x.provisions);
    check(w, 'institution', x.institutions);
    check(w, 'enforcement', x.enforcement);
    check(w, 'provision', x.legal_basis);
    checkOne(w, 'part', x.brief_part);
    for (const s of arr(x.sources)) {
      checkOne(`${w}/sources`, 'source', s.source_id);
      checkOne(`${w}/sources`, 'taxonomy', s.supports);
    }
    if (!arr(x.sources).length) err(`CLAIM "${x.id}" has no sources at all`);
  }
  for (const x of arr(db.enforcement?.enforcement)) {
    const w = `enforcement/${x.id}`;
    checkOne(w, 'instrument', x.instrument);
    checkOne(w, 'institution', x.authority);
    check(w, 'provision', x.legal_basis);
    check(w, 'timeline', x.timeline_events);
    check(w, 'claim', x.claims);
    check(w, 'source', x.sources);
    checkOne(w, 'taxonomy', x.entity_type);
    checkOne(w, 'taxonomy', x.action_status);
    checkOne(w, 'taxonomy', x.payment_status);
    checkOne(w, 'taxonomy', x.remedy_status);
    checkOne(w, 'taxonomy', x.appeal?.status);
    if (!x.appeal) err(`ENFORCEMENT "${x.id}" has no appeal block — the axis must be present even when unknown`);
    // preliminary findings are not decisions and cannot carry a fine or a payment state
    if (x.action_status === 'action:announced') {
      if (x.fine_eur != null) err(`ENFORCEMENT "${x.id}" is preliminary findings but carries a fine amount`);
      if (x.payment_status && x.payment_status !== 'payment:not-applicable')
        err(`ENFORCEMENT "${x.id}" is preliminary findings but carries payment status "${x.payment_status}"`);
    }
    /* audit of 21 Oct 2026 item 11: a recorded inaction asserts that NO action
       exists, so it may carry nothing an action carries, and an untyped record
       with no action is an inaction that every counter would count. The
       counters exclude it through js/pipeline.js actionsOnly(). */
    checkOne(w, 'taxonomy', x.record_type);
    if (x.record_type === 'record-type:inaction') {
      for (const [k, v] of [['action_status', x.action_status], ['decision_date', x.decision_date], ['fine_eur', x.fine_eur], ['opened', x.opened]])
        if (v != null) err(`ENFORCEMENT "${x.id}" is a recorded inaction but carries ${k} ${JSON.stringify(v)} — an absence of action has none`);
      if (x.payment_status !== 'payment:not-applicable') err(`ENFORCEMENT "${x.id}" is a recorded inaction but its payment status is "${x.payment_status}", not payment:not-applicable`);
      if (!x.last_verified) err(`ENFORCEMENT "${x.id}" is a recorded inaction with no last_verified — an absence is true only at the date it was checked`);
    } else if (x.action_status == null) {
      err(`ENFORCEMENT "${x.id}" records no action but is not typed record-type:inaction, so it would be counted as an enforcement action`);
    }
    /* P0.2/P0.3, 11 Nov 2026 (docs/DATA-READINESS.md F-A5, MC-4). An amount
       enters a sum, so its type is checked where the record is: an integer
       ≥ 0 in euros, or null. "unknown", a string of digits, a negative or a
       fraction used to pass every check and turn three sums into string
       concatenation. Never coerced: the record is named and refused. */
    if (x.fine_eur !== null && x.fine_eur !== undefined && !(Number.isInteger(x.fine_eur) && x.fine_eur >= 0))
      err(`ENFORCEMENT "${x.id}" fine_eur ${JSON.stringify(x.fine_eur)} is not an integer ≥ 0 in euros (null where no amount is recorded; "unknown" is never an amount)`);
    /* and where it is stated (tools/fine-basis.mjs): a fine with no basis, or
       a basis that does not check, is an error; a declared gap is not. */
    {
      const fb = checkFineBasis(x, BASIS_IX);
      for (const pr of fb.problems) err(`ENFORCEMENT "${x.id}" ${pr}`);
    }
    // a collected or paid state without an amount cannot be aggregated honestly
    if ((x.payment_status === 'payment:collected' || x.payment_status === 'payment:paid') && x.fine_eur == null)
      warn(`ENFORCEMENT "${x.id}" is marked ${x.payment_status} but records no amount`);
  }
  for (const x of arr(db.timeline?.events)) {
    const w = `timeline/${x.id}`;
    checkOne(w, 'instrument', x.instrument);
    /* the amending instrument (js/regulatory-model.js, js/instrument-view.js
       read it); unresolved until 5 Dec 2026, when a dangling id rendered as
       nothing at all rather than failing */
    checkOne(w, 'instrument', x.introduced_by);
    checkOne(w, 'taxonomy', x.event_type);
    checkOne(w, 'taxonomy', x.date_precision);
    check(w, 'provision', x.provisions);
    check(w, 'taxonomy', x.affected_actors);
    check(w, 'taxonomy', x.sectors);
    check(w, 'institution', x.authority);
    check(w, 'claim', x.claims);
    check(w, 'source', x.sources);
  }
  for (const x of arr(db.glossary?.terms)) {
    const w = `glossary/${x.id}`;
    check(w, 'instrument', x.instruments);
    check(w, 'provision', x.provisions);
    check(w, 'institution', x.institutions);
    check(w, 'enforcement', x.enforcement);
    check(w, 'taxonomy', x.actors);
    check(w, 'glossary', x.related_terms);
    check(w, 'claim', x.claims);
    check(w, 'source', x.sources);
  }
  for (const r of arr(db.applicability?.rules)) {
    const w = `applicability/${r.id}`;
    checkOne(w, 'instrument', r.instrument);
    checkOne(w, 'taxonomy', r.outcome);
    check(w, 'provision', r.obligations);
    check(w, 'institution', r.authority);
    check(w, 'timeline', r.dates);
    check(w, 'claim', r.claims);
    checkRuleV2(r, w, resolves);
    const c = r.conditions || {};
    check(`${w}/conditions`, 'taxonomy', c.actor);
    check(`${w}/conditions`, 'taxonomy', c.activity);
    check(`${w}/conditions`, 'taxonomy', c.territory);
    if (!r.rationale) err(`RULE "${r.id}" has no rationale — a result the reader cannot inspect is worse than no result`);
    if (r.outcome === 'outcome:undetermined')
      err(`RULE "${r.id}" claims outcome:undetermined, which only the engine may emit for an uncovered combination`);
  }
  for (const e of arr(db.brief?.reading_graph)) {
    checkOne('brief/reading_graph', 'part', e.from);
    checkOne('brief/reading_graph', 'part', e.to);
  }
}

/* ---------- 4. duplicate canonical facts ---------- */
function checkCanonicalFacts() {
  // (a) no ISO dates stored on instruments — dates belong in timeline.json
  const ISO = /^\d{4}-\d{2}-\d{2}$/;
  const DATE_FIELDS_ALLOWED = new Set(['status_as_of', 'last_verified', 'accessed', 'published', 'date', 'decision_date', 'opened']);
  const walk = (node, path, file) => {
    if (node === null || typeof node !== 'object') return;
    for (const [k, v] of Object.entries(node)) {
      /* the date of the docs/ROADMAP-v2.md §8 row that approved a scope
         decision is a fact about the site's editing, not about the law, and
         has no timeline event to point at — admitted there and nowhere else */
      const approval = k === 'approved_on' && path.endsWith('.scope_decision');
      if (typeof v === 'string' && ISO.test(v) && !DATE_FIELDS_ALLOWED.has(k) && !approval) {
        warn(`POSSIBLE DUPLICATE FACT: ISO date in ${file}${path}.${k} = "${v}" — dates should live in timeline.json and be referenced by ID`);
      }
      if (typeof v === 'object') walk(v, `${path}.${k}`, file);
    }
  };
  for (const i of arr(db.instruments?.instruments)) walk(i, `/${i.id}`, 'instruments');

  // (b) each timeline event unique on (instrument, date, event_type)
  const seen = new Map();
  for (const e of arr(db.timeline?.events)) {
    const key = `${e.instrument}|${e.date}|${e.event_type}`;
    if (seen.has(key)) err(`DUPLICATE CANONICAL EVENT ${key}: "${seen.get(key)}" and "${e.id}"`);
    else seen.set(key, e.id);
  }

  // (c) each enforcement action unique on (entity, authority, decision_date)
  const seenE = new Map();
  for (const x of arr(db.enforcement?.enforcement)) {
    if (!x.decision_date) continue;
    const key = `${x.entity}|${x.authority}|${x.decision_date}`;
    if (seenE.has(key)) err(`DUPLICATE ENFORCEMENT RECORD ${key}: "${seenE.get(key)}" and "${x.id}"`);
    else seenE.set(key, x.id);
  }

  // (d) A repeated fine amount is only suspicious when the surrounding context
  //     also overlaps. Regulators pick round numbers, and two unrelated
  //     decisions landing on EUR 200 000 000 is a coincidence, not a copy-paste.
  //     The rule fired on Temu (28 May 2026, DSA) and Meta (2025, DMA), which
  //     are plainly distinct actions, and a warning that cries wolf every run
  //     trains the reader to ignore the warning list.
  //
  //     It now fires only when the amount repeats AND the records share at
  //     least two of: entity, instrument, authority, decision date — which is
  //     the shape an actual duplicated record would have.
  const byAmount = new Map();
  for (const x of arr(db.enforcement?.enforcement)) {
    if (x.fine_eur == null) continue;
    if (!byAmount.has(x.fine_eur)) byAmount.set(x.fine_eur, []);
    byAmount.get(x.fine_eur).push(x);
  }
  for (const [amount, group] of byAmount) {
    if (group.length < 2) continue;
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b2 = group[j];
        const overlap = ['entity', 'instrument', 'authority', 'decision_date']
          .filter((k) => a[k] != null && a[k] === b2[k]);
        if (overlap.length >= 2) {
          warn(`Same fine amount ${amount} on "${a.id}" and "${b2.id}", sharing ${overlap.join(' + ')} — confirm these are not one action recorded twice`);
        }
      }
    }
  }

  // (d2) no two rules with identical instrument + conditions
  const seenR = new Map();
  for (const r of arr(db.applicability?.rules)) {
    const key = r.instrument + '|' + JSON.stringify(r.conditions || {});
    if (seenR.has(key)) err(`DUPLICATE RULE ${key}: "${seenR.get(key)}" and "${r.id}"`);
    else seenR.set(key, r.id);
  }

  // (e) a competence should be declared once per (institution, instrument, role)
  const seenC = new Set();
  for (const x of arr(db.institutions?.institutions))
    for (const c of arr(x.competences)) {
      const key = `${x.id}|${c.instrument}|${c.role}`;
      if (seenC.has(key)) err(`DUPLICATE COMPETENCE ${key}`);
      seenC.add(key);
    }

  // (f) supervisor / date / ceiling must not be duplicated onto instruments
  for (const i of arr(db.instruments?.instruments)) {
    for (const k of ['supervisor', 'authority', 'competent_authority', 'entry_into_force', 'application_date'])
      if (k in i) err(`instruments/${i.id} carries "${k}" — that fact belongs in institutions.json or timeline.json`);
  }

  // (g) brief.json is the document's STRUCTURE — part identity, order and the
  //     reading graph — and not its text. It used to carry a `meta` block (title,
  //     standfirst, dateline…) that no module read, beside the masthead a reader
  //     sees in index.html, and its standfirst kept a miscount the markup had
  //     already corrected. The brief's words live in index.html's markup;
  //     docs/CURRENT-ARCHITECTURE.md §8. A new top-level key is a decision to
  //     make there, not here.
  const BRIEF_KEYS = new Set(['$schema_version', '$description', '$last_verified', '$note', 'parts', 'reading_graph']);
  for (const k of Object.keys(db.brief ?? {}))
    if (!BRIEF_KEYS.has(k)) err(`brief.json carries "${k}" — the brief's text lives in index.html's markup; brief.json holds only its parts and reading graph`);
}

/* ---------- 5. status model discipline ---------- */
function checkStatusModel() {
  for (const i of arr(db.instruments?.instruments)) {
    if (i.kind === 'kind:proposal') {
      const bad = ['status:in-force', 'status:applicable', 'status:partly-applicable', 'status:published'];
      if (bad.includes(i.legislative_status))
        err(`instruments/${i.id} is a proposal but has legislative_status "${i.legislative_status}" — proposals must never be presented as binding law`);
    }
    if (i.kind === 'kind:directive' && i.transposition === null && i.scope_class === 'scope:core')
      warn(`instruments/${i.id} is a core directive with no transposition block — transposition is not the same as applicability`);
    if (i.kind === 'kind:regulation' && i.transposition !== null && i.transposition !== undefined)
      warn(`instruments/${i.id} is a regulation but carries a transposition block`);
    /* audit of 21 Oct 2026 item 10: a status assessed on a date is part of
       the record, so the record cannot have been verified BEFORE its status
       was. Seven instruments said "status as of 14 Oct" over a last_verified
       of 27 Aug or 27 Sep; ISO dates compare as strings. */
    if (i.last_verified && i.status_as_of && i.last_verified < i.status_as_of)
      err(`instruments/${i.id}: last_verified ${i.last_verified} is earlier than status_as_of ${i.status_as_of} — the status cannot have been assessed after the record was last verified`);
    // an instrument claiming applicability should have at least one application milestone
    if (['status:applicable', 'status:partly-applicable'].includes(i.legislative_status)) {
      const ms = arr(i.milestones);
      const hasApp = ms.some((m) => m.includes('-application'));
      if (!hasApp) warn(`instruments/${i.id} is marked ${i.legislative_status} but has no application milestone`);
    }
  }
  // entry into force must never share an ID suffix with application for the same date
  for (const e of arr(db.timeline?.events)) {
    if (e.event_type === 'event:entry-into-force' && /application/.test(e.id))
      err(`timeline/${e.id}: entry-into-force event with "application" in its ID`);
  }
}

/* ---------- 5a. the structured attestation of a rule's reading ----------
   v2 Session 22 (docs/ROADMAP-v2.md §8, 22.2 question 9): checks A-1…A-8 of
   docs/ATTESTATION-FORM.md live in tools/attestation-audit.mjs and are reported
   here, so CI and pages.yml enforce them. A-6 reads roadmap §8's row titles; if
   the file cannot be read, a decision title cannot be checked and A-6 says so. */
function checkAttestations() {
  let roadmap = null;
  try { roadmap = readFileSync(join('docs', 'ROADMAP-v2.md'), 'utf8'); } catch { /* A-6 reports it */ }
  const a = attestationAudit(db, roadmap);
  a.errors.forEach(err);
  a.warnings.forEach(warn);
  /* 22.4 (b): every §8 row titled, no title twice — what A-6 relies on */
  const t = roadmapAudit(roadmap);
  t.errors.forEach(err);
  t.warnings.forEach(warn);
  /* 22.4 (c): the factual clauses of the notice on applies.html (P-07) */
  const read = (f) => { try { return readFileSync(f, 'utf8'); } catch { return null; } };
  const n = noticeAudit({ db, appliesHtml: read('applies.html'), evidenceAuditSrc: read(join('tools', 'evidence-audit.mjs')), appliesJsSrc: read(join('js', 'applies.js')) });
  n.errors.forEach(err);
  n.warnings.forEach(warn);
}

/* ---------- 5b. the accepted shape, and the readers that hard-code terms ----------
   5 Dec 2026 (docs/SCHEMA-EVOLUTION.md; tools/data-contract.mjs). §3 asks
   whether a reference RESOLVES; nothing asked whether a field has the TYPE
   its readers were written for, whether every record still carries a field
   every record carried, whether an enum value is a term of the right
   DIMENSION rather than of any, or whether `$schema_version` names the shape
   the file has (docs/DATA-GOVERNANCE.md §4). Those are the contract's. */
function checkContract() {
  let contract = null;
  try { contract = readContract(); } catch (e) { return err(`DATA-CONTRACT ${CONTRACT_PATH}: ${e.message}`); }
  if (!contract) return err('DATA-CONTRACT tools/data-contract.json is missing — no dataset has an accepted shape (node tools/data-contract.mjs accept --all)');
  conformance(db, contract, { files: files.map((f) => f.replace(/\.json$/, '')) }).forEach(err);
  taxonomyProblems(db.taxonomy).forEach(err);
  /* A term written into a reader as a literal resolves against nothing when
     the term is renamed or never existed: the branch it guards goes dead and
     every check stays green (agent/health/knowledge.mjs named a "prediction"
     claim type, which the vocabulary calls a forecast, until this date). */
  const sources = consumerFiles().map((path) => ({ path: repoPath(path), text: readFileSync(path, 'utf8') }));
  for (const d of danglingTermLiterals(sources, db.taxonomy))
    err(`DANGLING TERM LITERAL "${d.literal}" in ${d.path}:${d.line} — no dimension of data/taxonomy.json has it; a reader comparing against it never matches (tools/data-contract.mjs NOT_TERMS lists the literals that are deliberately not terms)`);
}

/* ---------- 5c. machine_record, the reader before the field ----------
   7 Dec 2026, Track M automation S9 (docs/ROADMAP-v2.md §8, «Track M
   automation S9: the data contract for `machine_record`, A0 and A2»):
   expand, then contract. No record carries the field yet, and the
   contract above still refuses it; this checks its shape wherever it
   appears, so the first machine record meets a reader. */
function checkMachineRecords() {
  machineRecordAudit(db).errors.forEach(err);
}

/* ---------- 6. unverified data report ---------- */
/* The rule itself lives in js/evidence-model.js openBacklog(), shared with
   the Evidence page so the site and CI count the same thing. */
const unverifiedReport = () => openBacklog(db);

/* ---------- run ---------- */
const ids = collectIds();
checkDuplicates();
checkRefs(ids);
checkCanonicalFacts();
checkStatusModel();
checkAttestations();
checkContract();
checkMachineRecords();
const unverified = unverifiedReport();

function report() {
  console.log(`\nFILES  ${files.length} parsed: ${files.join(', ')}`);
  const counts = {
    instruments: arr(db.instruments?.instruments).length,
    provisions: arr(db.instruments?.instruments).reduce((n, i) => n + arr(i.provisions).length, 0),
    relationships: arr(db.instruments?.relationships).length,
    institutions: arr(db.institutions?.institutions).length,
    competences: arr(db.institutions?.institutions).reduce((n, i) => n + arr(i.competences).length, 0),
    sources: arr(db.sources?.sources).length,
    claims: arr(db.claims?.claims).length,
    enforcement: arr(db.enforcement?.enforcement).length,
    timeline: arr(db.timeline?.events).length,
    glossary: arr(db.glossary?.terms).length,
    parts: arr(db.brief?.parts).length,
    'applicability rules': arr(db.applicability?.rules).length,
    'taxonomy terms': ids.taxonomy.size,
  };
  console.log('RECORDS ' + Object.entries(counts).map(([k, v]) => `${k}=${v}`).join('  '));
  console.log(`METRICS ${CONTRACT.metrics.map((m) => `${m.id}: ${m.publishable ? 'MC-1…MC-15 hold, publishable' : `${m.findings.length} finding(s), NOT publishable`}`).join('  ')}`);

  console.log(`\nERRORS   ${errors.length}`);
  for (const e of errors) console.log('  ✗ ' + e);
  console.log(`\nWARNINGS ${warnings.length}`);
  for (const w of warnings) console.log('  ! ' + w);

  if (typeof unverified !== 'undefined') {
    console.log(`\nUNVERIFIED / REQUIRES VERIFICATION  ${unverified.length}`);
    for (const r of unverified) console.log(`  · [${r.kind}] ${r.id}\n      ${r.note}`);
  }
  console.log('');
}

/* ---------- the metric contract (P0.2, 11 Nov 2026) ----------
   tools/metric-contract.mjs: MC-1…MC-15 against every declared metric. A
   failing declaration is an error and its figure is not publishable. */
const CONTRACT = await contractAudit({ db });
for (const e of CONTRACT.errors) err(e);

/* ---------- a court-register reading, where a record carries one (12 Nov 2026, P1) ----------
   tools/register-reading.mjs auditReadings(): E1–E5 over every enforcement record that has an `attestation`. A record with
   none is not an error — making it mandatory is the author's decision (docs/AUDIT-2026-11-11-P1.md §8, D-P1-5). */
for (const e of auditReadings(db)) err(e);

report();
process.exit(errors.length ? 1 : 0);
