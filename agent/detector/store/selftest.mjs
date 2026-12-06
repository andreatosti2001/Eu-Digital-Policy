/* ============================================================
   agent/detector/store/selftest.mjs — the maintenance engine's suite
   (Track M automation S3)

     node --test agent/detector/store/selftest.mjs

   No network. Every retrieval goes through the real Cellar agent and
   the real snapshot store of S1–S2, with the scripted world of
   agent/snapshots/fixtures.mjs in place of the socket; every store is
   a temporary directory; the corpus is a scenario corpus written to a
   temporary directory and read with the real loadCorpus(). What it
   holds, in the order of docs/prompts/v2-track-m-automation-s3.md
   «I test»:

     · an unrecorded amendment is found (AMENDED), and a recorded one
       is not
     · a corrigendum is CORRECTED
     · an implementing act by «based on» — OPEN: the query is not
       registered (docs/RULE-MAINTENANCE.md §2), so the test is
       skipped with that reason rather than written against an
       invented query
     · an earlier date is unclassified: a DataGap, never DELAYED
     · a conflict set aside: a row whose subject two records claim is
       not compared, and is not resolved by choosing one; and the
       conflict gate no longer names an upstream stage or a sibling
       record as the downstream one (I-1, I-2)
     · metadata_only produces no detection
     · text_changed_not_located declares no Article
     · a SPARQL relation not confirmed in the relating act's text
       stays unconfirmed, and is not assessed; a text not held is a
       DataGap, never a confirmation
     · the dispatchers are unreachable outside this suite
     · data/ byte-identical before and after
     · fixtures on .invalid hosts, placeholder text, no legal text, no
       real date
   and, besides: a located Article change reaches the rules and claims
   that cite it; V-3's «examined nothing»; a LEGAL_CHANGE run through
   the Orchestrator with the dispatchers stops at
   `human_review_required`, naming editorial_impact as not run.

   NOTHING HERE IS ABOUT EU LAW. Every CELEX is of the year 0000,
   which has no acts; every body is a placeholder sentence; every date
   is in the year 0000; every host is `.invalid`.
   ============================================================ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Tracer } from '../../observability/tracer.mjs';
import { MemorySink } from '../../observability/sink.mjs';
import { deterministicClock, deterministicIds } from '../../observability/ids.mjs';
import { validate } from '../../schemas/validate.mjs';
import { HttpTransport } from '../../scout/transport.mjs';
import { MemoryRecordStore } from '../../scout/store.mjs';
import { MOCK_HOST, MOCK_LIMITS, MOCK_OPTIONS } from '../../cellar/fixtures.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { acquire } from '../../snapshots/record.mjs';
import { scriptedWorld, scenarioDb, eliDoc, unparsedDoc, para } from '../../snapshots/fixtures.mjs';
import { loadCorpus } from '../../integrate/canonical.mjs';
import { detectConflicts } from '../../orchestrator/conflict.mjs';
import { rollbackGate } from '../../orchestrator/policy.mjs';
import { Orchestrator } from '../../orchestrator/orchestrator.mjs';
import { WorkflowJournal } from '../../orchestrator/state.mjs';
import { getWorkflow } from '../../orchestrator/workflows.mjs';
import { legalChangeDispatchers, rowOf } from '../../orchestrator/legal-change-dispatchers.mjs';
import { NamingCheck, identifiersOf, findIdentifier } from '../../verifier/naming.mjs';

import { StoreDetector } from './detect.mjs';
import { relationDelta, isUnrecorded } from './delta.mjs';
import { articleImpact, unitOfKey } from './articles.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const sha = (b) => createHash('sha256').update(b).digest('hex');

/* ---------------------------------------------------------- the scenario */

const A = '30000R0101';        // the act the relations query asks about
const X = '30000R0199';        // an act said to amend A, whose text names A
const Y = '30000R0198';        // an act said to amend A, whose text does not name it
const Z = '30000R0197';        // an act said to repeal A, whose text the store does not hold
const AC = '30000R0101R(01)';  // a corrigendum of A
const T = '30000L0103';        // an act whose text no extractor path can read
const AS_OF = '0000-12-31';
const SRC_A = 'sim-src-a';
const SRC_T = 'sim-src-t';
const SRC_URL = (c) => `https://${MOCK_HOST}/resource/celex/${c}`;

/** A text that names A by its number, after the type's word. Placeholder words; not a legal text. */
const NAMES_A = `Placeholder paragraph. Regulation 0000/101 is named here. Not a legal text.`;

/** The scenario corpus: data/ as the engine reads it, for the scenario only. */
function scenarioData({ edge = false, twin = false } = {}) {
  const instruments = [
    { id: 'sim-a', celex: A, legislative_status: 'status:in-force', provisions: [{ id: 'sim-a-p2', number: '2', sources: [SRC_A] }] },
    { id: 'sim-t', celex: T, legislative_status: 'status:in-force', provisions: [] },
    ...(edge ? [{ id: 'sim-x', celex: X, legislative_status: 'status:in-force', provisions: [] }] : []),
    ...(twin ? [{ id: 'sim-a-twin', celex: A, legislative_status: 'status:in-force', provisions: [] }] : []),
  ];
  return {
    instruments: {
      instruments,
      relationships: edge ? [{ id: 'sim-rel-x-a', kind: 'rel-kind:amends', from: 'sim-x', to: 'sim-a', sources: [] }] : [],
    },
    sources: { sources: [
      { id: SRC_A, tier: 'tier:1', url: SRC_URL(A) },
      { id: SRC_T, tier: 'tier:1', url: SRC_URL(T) },
    ] },
    applicability: { rules: [
      { id: 'sim-rule-2', sources: [{ source_id: SRC_A, locator: 'Art. 2' }], exemptions: [], obligations: [] },
      { id: 'sim-rule-3', sources: [{ source_id: SRC_A, locator: 'Art. 3' }], exemptions: [], obligations: [] },
      { id: 'sim-rule-t', sources: [{ source_id: SRC_T, locator: 'Art. 1' }], exemptions: [], obligations: [] },
    ] },
    claims: { claims: [
      { id: 'sim-claim-2', sources: [{ source_id: SRC_A, locator: 'Art. 2' }], provisions: [] },
      { id: 'sim-claim-p2', sources: [], provisions: ['sim-a-p2'] },
      { id: 'sim-claim-t', sources: [{ source_id: SRC_T, locator: 'Art. 1' }], provisions: [] },
    ] },
    timeline: { events: [] },
  };
}

/** A temporary data/ directory holding the scenario, read by the real loadCorpus(). */
function scenarioCorpus(opts) {
  const dir = mkdtempSync(join(tmpdir(), 'store-detect-corpus-'));
  for (const [name, body] of Object.entries(scenarioData(opts))) writeFileSync(join(dir, `${name}.json`), JSON.stringify(body));
  return { corpus: loadCorpus({ dir }), done: () => rmSync(dir, { recursive: true, force: true }) };
}

const newTracer = (seed = 1) => new Tracer({ service: 'store-detect-suite', sink: new MemorySink({ strict: true }), ids: deterministicIds(seed), clock: deterministicClock('2000-01-01T00:00:00.000Z', 100) });

/** A temporary store, a scripted world, and Cellar runs into it — as agent/snapshots/selftest.mjs does. */
function bench({ held = [A, X, Y, T] } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'store-detect-store-'));
  const store = new SnapshotStore({ root });
  const world = scriptedWorld();
  world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2), para(3)] }) });
  world.set(X, { xhtml: eliDoc({ articles: [NAMES_A] }) });
  world.set(Y, { xhtml: eliDoc({ articles: [para(1)] }) });
  world.set(T, { html: unparsedDoc() });
  const run = async (seed) => {
    const transport = new HttpTransport(MOCK_LIMITS, { request: world.responder });
    return acquire({ tracer: newTracer(seed), transport, records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb(held), all: true, mode: 'mock' });
  };
  const done = () => rmSync(root, { recursive: true, force: true });
  return { root, store, world, run, done };
}

const detector = (store, corpus, records = new MemoryRecordStore({ allowSimulated: true })) =>
  new StoreDetector({ tracer: newTracer(7), records, store, corpus, asOf: AS_OF, simulated: true });

/** Every record must pass its own contract: a record the gateway let through and validate() refuses is a defect here. */
const valid = (r) => assert.deepEqual(validate(r, { allowSimulated: true }), [], `${r?.contract} refused by its own contract`);

/* ---------------------------------------------------------- data/ before */

const dataFiles = () => {
  const out = [];
  const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(`${relative(REPO, p)}:${sha(readFileSync(p))}`); } };
  walk(join(REPO, 'data'));
  return out;
};
const DATA_BEFORE = dataFiles();

/* ---------------------------------------------------------- relations */

test('an unrecorded amendment is found: AMENDED through the unchanged table, with the snapshot it came from; a recorded one is not', async () => {
  const b = bench();
  const c = scenarioCorpus();
  try {
    b.world.rows(A, 'relations', `rel,celex,date\r\namends,${X},0000-01-03\r\n`);
    await b.run(1);
    const out = await detector(b.store, c.corpus).run({ celex: [A], assess: false });
    assert.equal(out.changes.length, 1, JSON.stringify(out.gaps.map((g) => g.why_open)));
    const ch = out.changes[0];
    valid(ch);
    assert.equal(ch.change_kind, 'AMENDED');
    assert.equal(ch.agent, 'regulatory-change-detector');
    assert.deepEqual(ch.affected_entities.map((e) => e.id), ['sim-a']);
    assert.equal(ch.old_value, 'status:in-force');
    assert.equal(ch.new_value, `amends,${X},0000-01-03`);
    assert.deepEqual(rowOf(ch), { rel: 'amends', celex: X, date: '0000-01-03' });
    /* the approved extension: the comparison and the snapshot, never an Article */
    assert.equal(ch.source_snapshot.comparison, 'no_previous');
    assert.match(ch.source_snapshot.current_snapshot_id, /^snap-/);
    assert.equal(ch.source_snapshot.previous_snapshot_id, null);
    assert.equal(ch.source_snapshot.article_changes, null);
    /* the detection does not verify itself */
    assert.ok(ch.epistemic.unresolved.some((u) => u.question === `Does the text of ${X} name ${A}?`));

    /* the same row, with the edge recorded: concordant, no detection */
    const d = scenarioCorpus({ edge: true });
    try {
      const again = await detector(b.store, d.corpus).run({ celex: [A], assess: false });
      assert.equal(again.changes.length, 0);
      assert.equal(again.concordant.length, 1);
      assert.equal(again.concordant[0].recorded, 'edge');
      assert.deepEqual(again.concordant[0].edges, ['sim-rel-x-a']);
    } finally { d.done(); }
  } finally { b.done(); c.done(); }
});

test('a corrigendum is CORRECTED, and a corrigendum the corpus mentions is not detected again (a mention is the only home data/ has)', async () => {
  const b = bench();
  const c = scenarioCorpus();
  try {
    b.world.rows(A, 'relations', `rel,celex,date\r\ncorrects,${AC},0000-01-01\r\n`);
    await b.run(1);
    const out = await detector(b.store, c.corpus).run({ celex: [A], assess: false });
    assert.equal(out.changes.length, 1);
    valid(out.changes[0]);
    assert.equal(out.changes[0].change_kind, 'CORRECTED');

    const db = structuredClone(c.corpus.db);
    db.instruments.instruments[0].status_note = `Placeholder note naming ${AC}.`;
    const delta = relationDelta({ db, celex: A, rows: [{ rel: 'corrects', celex: AC, date: '0000-01-01' }] });
    assert.equal(delta.entries[0].recorded, 'mention');
    assert.equal(isUnrecorded(delta.entries[0]), false, 'for a corrigendum, a mention is what «recorded» can mean');
    const amend = relationDelta({ db: { ...db, instruments: { ...db.instruments, instruments: [...db.instruments.instruments, { id: 'p', note: X }] } }, celex: A, rows: [{ rel: 'amends', celex: X, date: null }] });
    assert.equal(amend.entries[0].recorded, 'mention');
    assert.equal(isUnrecorded(amend.entries[0]), true, 'for an amendment, a mention is not an edge: T-12 does not read prose');
  } finally { b.done(); c.done(); }
});

test('an implementing act by «based on» — OPEN: the query is not registered', { skip: 'docs/RULE-MAINTENANCE.md §2 registers relations-v1 and corrigenda-eng-v1 only; no query for «based on» was registered in S3 (no CDM ontology was read), and the S3 prompt forbids an unregistered one. This test stays open until one is.' }, () => {});

test('an earlier date is unclassified: a DataGap through the table, never DELAYED', () => {
  const c = scenarioCorpus();
  const records = new MemoryRecordStore({ allowSimulated: true });
  try {
    const sd = new StoreDetector({ tracer: newTracer(3), records, store: new SnapshotStore({ root: mkdtempSync(join(tmpdir(), 'store-detect-empty-')) }), corpus: c.corpus, asOf: AS_OF, simulated: true });
    const run = sd.tracer.startRun({ kind: 'agent', agent: 'regulatory-change-detector', task: 'suite' });
    const span = run.startTool({ name: 'suite.earlier' });
    let built = false;
    const base = { entity_kind: 'timeline_event', attribute: 'date', old_status: null, new_status: null, bytes_changed: true, values_equal: false, entities: [{ kind: 'timeline_event', id: 'sim-event' }], derived_from: [], build: () => { built = true; return null; } };
    const earlier = sd.emitCandidate(span, { ...base, old_value: '0000-06-01', new_value: '0000-03-01' });
    assert.equal(earlier.kind, 'gap');
    assert.equal(built, false, 'no RegulatoryChange is built for a hole in the table');
    valid(earlier.record);
    assert.equal(earlier.record.gap_kind, 'coverage_gap');
    assert.equal(earlier.record.absence_kind, 'no_rule_matched');
    assert.ok(earlier.record.candidate_leads.some((l) => /moved later/.test(l)), 'the DELAYED rule was tested and did not match');
    const later = sd.emitCandidate(span, { ...base, old_value: '0000-03-01', new_value: '0000-06-01', build: (k) => ({ kind: k.kind }) });
    assert.deepEqual(later, { kind: 'change', record: { kind: 'DELAYED' } }, 'the same path does reach DELAYED for a later date');
    span.end({ status: 'ok' });
    run.end({ status: 'ok' });
  } finally { c.done(); }
});

test('a conflict set aside: a row two records could be about is not compared, and nothing chooses between them', async () => {
  const b = bench();
  const c = scenarioCorpus({ twin: true });
  try {
    b.world.rows(A, 'relations', `rel,celex,date\r\namends,${X},0000-01-03\r\n`);
    await b.run(1);
    const out = await detector(b.store, c.corpus).run({ celex: [A], assess: false });
    assert.equal(out.changes.length, 0);
    assert.equal(out.gaps.length, 0);
    assert.equal(out.not_compared.length, 1);
    assert.match(out.not_compared[0].why, /2 instruments carry 30000R0101 \(sim-a, sim-a-twin\)/);
  } finally { b.done(); c.done(); }
});

test('the conflict gate: an upstream stage and a sibling record are not «downstream» (I-1, I-2), a later stage still is', () => {
  const workflow = getWorkflow('LEGAL_CHANGE');
  const ent = [{ kind: 'instrument', id: 'sim-a', path: null }];
  const blocking = (id) => ({ id, record: { affected_entities: ent, epistemic: { unresolved: [{ question: 'Q?', blocks: true }], fact: [], interpretation: [] } } });
  const proposal = (id) => ({ id, record: { agent: 'p', affected_entities: ent, proposed_change: { summary: 's', operations: [] }, epistemic: { unresolved: [], fact: [{ field: 'f', statement: 'stated' }], interpretation: [] } } });
  const held = (id) => ({ id, record: { affected_entities: ent, epistemic: { unresolved: [], fact: [], interpretation: [{ field: 'f', statement: 'held' }] } } });
  const kinds = (stages) => detectConflicts({ workflow, stages }).conflicts.map((x) => `${x.kind}:${x.records.join('>')}`).sort();

  /* I-2: two records one dispatch returned together */
  assert.deepEqual(kinds([{ stage: 'verify', agent: 'v', records: [blocking('b1'), proposal('p1'), held('h1')] }]), []);
  /* I-1: the proposal is upstream of the refusal */
  assert.deepEqual(kinds([{ stage: 'detect', agent: 'd', records: [proposal('p1')] }, { stage: 'verify', agent: 'v', records: [blocking('b1'), held('h1')] }]), []);
  /* and the rule itself still fires, on a later stage */
  assert.deepEqual(kinds([{ stage: 'detect', agent: 'd', records: [blocking('b1'), held('h1')] }, { stage: 'verify', agent: 'v', records: [proposal('p1')] }]), ['epistemic_upgraded:h1>p1', 'refusal_softened:b1>p1']);
  /* the prior is the nearest upstream, chosen by position, not by iteration order */
  const three = detectConflicts({ workflow, stages: [
    { stage: 'detect', agent: 'd', records: [held('h-early')] },
    { stage: 'verify', agent: 'v', records: [held('h-near')] },
    { stage: 'assess_impact', agent: 'a', records: [proposal('p1')] },
  ] }).conflicts.filter((x) => x.kind === 'epistemic_upgraded');
  assert.deepEqual(three.map((x) => x.records), [['h-near', 'p1']]);
});

test('V-3, bounded: a rollback gate handed no proposal says it examined nothing', () => {
  const g = rollbackGate([]);
  assert.equal(g.ok, true);
  assert.equal(g.examined, 0);
  assert.equal(g.vacuous, true);
  assert.equal(rollbackGate([{ proposed_change: {}, rollback_plan: null }]).vacuous, false);
});

/* ---------------------------------------------------------- text */

test('metadata_only produces no detection — and neither does no_previous or identical', async () => {
  const b = bench({ held: [A] });
  const c = scenarioCorpus();
  try {
    await b.run(1);
    const first = await detector(b.store, c.corpus).run({ celex: [A] });
    assert.deepEqual(first.no_detection.map((x) => x.comparison).sort(), ['no_previous', 'no_previous']);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2), para(3)], rendering: 2 }) });
    await b.run(2);
    const out = await detector(b.store, c.corpus).run({ celex: [A] });
    assert.equal(out.changes.length, 0);
    assert.equal(out.gaps.length, 0);
    assert.equal(out.text_changes.length, 0);
    const text = out.no_detection.filter((x) => x.format === 'xhtml');
    assert.deepEqual(text.map((x) => x.comparison), ['metadata_only']);
    assert.ok(out.no_detection.some((x) => /Not «no relation»/.test(x.why)), 'an empty answer is listed with what it is not');
    await b.run(3);
    const same = await detector(b.store, c.corpus).run({ celex: [A] });
    assert.deepEqual(same.no_detection.filter((x) => x.format === 'xhtml').map((x) => x.comparison), ['identical']);
  } finally { b.done(); c.done(); }
});

test('a located Article change is a DataGap with the rules, provisions and claims that cite that Article beside it', async () => {
  const b = bench({ held: [A] });
  const c = scenarioCorpus();
  try {
    await b.run(1);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2, ' changed'), para(3)] }) });
    await b.run(2);
    const out = await detector(b.store, c.corpus).run({ celex: [A] });
    assert.equal(out.changes.length, 0, 'the table has no kind for a text change');
    assert.equal(out.gaps.length, 1);
    valid(out.gaps[0]);
    const tc = out.text_changes[0];
    assert.equal(tc.comparison, 'text_changed');
    assert.equal(tc.gap_id, out.gaps[0].gap_id);
    assert.equal(tc.impact.located, true);
    assert.deepEqual(tc.impact.articles.map((a) => [a.key, a.unit, a.rules, a.provisions, a.claims]),
      [['art_2', 'Art. 2', ['sim-rule-2'], ['sim-a-p2'], ['sim-claim-2', 'sim-claim-p2']]]);
    assert.ok(!tc.impact.articles[0].rules.includes('sim-rule-3'), 'a rule citing another Article is not reached');
    assert.equal(unitOfKey('art_5a'), 'Art. 5a');
    assert.equal(unitOfKey('legacy:7'), 'Art. 7');
    assert.equal(unitOfKey('rct_1'), null, 'a key that is not an Article is not mapped, never guessed');
  } finally { b.done(); c.done(); }
});

test('text_changed_not_located declares no Article: the whole act\'s citations, marked whole_act', async () => {
  const b = bench({ held: [T] });
  const c = scenarioCorpus();
  try {
    await b.run(1);
    b.world.set(T, { html: unparsedDoc(para('u', ' changed')) });
    await b.run(2);
    const out = await detector(b.store, c.corpus).run({ celex: [T] });
    const tc = out.text_changes.find((x) => x.celex === T);
    assert.equal(tc.comparison, 'text_changed_not_located');
    assert.equal(tc.article_changes, null);
    assert.equal(tc.impact.located, false);
    assert.equal(tc.impact.whole_act, true);
    assert.deepEqual(tc.impact.articles, []);
    assert.deepEqual(tc.impact.reached.rules, ['sim-rule-t']);
    assert.deepEqual(tc.impact.reached.claims, ['sim-claim-t']);
    assert.equal(out.gaps.length, 1);
    assert.match(out.gaps[0].what_is_missing, /no Article located/);
    /* and the contract refuses an Article on a not-located change (S3.1 rule 2) */
    const direct = articleImpact({ db: c.corpus.db, celex: T, comparison: 'text_changed_not_located', article_changes: [{ article: 'art_1', change: 'text_changed' }] });
    assert.equal(direct.located, false, 'not located stays not located, whatever is handed in');
  } finally { b.done(); c.done(); }
});

/* ---------------------------------------------------------- the independent check */

test('the naming check: confirmed where the text names the act; not_determinable — never contradicted — where it does not; source_unavailable and a DataGap where no text is held', async () => {
  const b = bench();
  try {
    await b.run(1);
    assert.deepEqual(identifiersOf(A).forms, ['0000/101', '101/0000']);
    assert.equal(identifiersOf(AC), null, 'a corrigendum CELEX has no year/number form');
    assert.deepEqual(findIdentifier('see 10000/101 and 0000/1010', identifiersOf(A)), [], 'a number inside another number is not the act');

    const records = new MemoryRecordStore({ allowSimulated: true });
    const tracer = newTracer(5);
    const run = tracer.startRun({ kind: 'agent', agent: 'legal-verifier', task: 'suite' });
    const span = run.startAgent({ agent: 'legal-verifier', task: 'suite', name: 'naming' });
    const nc = new NamingCheck({ tracer, records, store: b.store, simulated: true });

    const yes = nc.check(span, { relating: X, related: A, relation: 'amends', subject: 'sim-a' });
    valid(yes.verification);
    assert.equal(yes.verification.verdict, 'confirmed');
    assert.equal(yes.verification.agent, 'legal-verifier');
    assert.equal(yes.gap, null);
    assert.match(yes.verification.residual_gap, /not that it amends it/);

    const no = nc.check(span, { relating: Y, related: A, relation: 'amends', subject: 'sim-a' });
    valid(no.verification);
    assert.equal(no.verification.verdict, 'not_determinable');
    assert.notEqual(no.verification.verdict, 'contradicted');
    assert.match(no.verification.residual_gap, /stays unconfirmed/);

    const none = nc.check(span, { relating: Z, related: A, relation: 'repeals', subject: 'sim-a' });
    valid(none.verification);
    valid(none.gap);
    assert.equal(none.verification.verdict, 'source_unavailable');
    assert.equal(none.gap.gap_kind, 'missing_source');
    assert.ok(none.verification.epistemic.unresolved.some((u) => u.blocks === true));
    span.end({ status: 'ok' });
    run.end({ status: 'ok' });
  } finally { b.done(); }
});

/* ---------------------------------------------------------- the dispatchers */

test('LEGAL_CHANGE through the Orchestrator with the dispatchers: a confirmed relation is assessed, an unconfirmed one is not, and the workflow stops for a person with editorial_impact named as not run', async () => {
  const b = bench();
  const c = scenarioCorpus();
  try {
    b.world.rows(A, 'relations', `rel,celex,date\r\namends,${X},0000-01-03\r\namends,${Y},0000-01-04\r\nrepeals,${Z},0000-01-05\r\n`);
    await b.run(1);
    const tracer = newTracer(9);
    const records = new MemoryRecordStore({ allowSimulated: true });
    const { dispatchers, state } = legalChangeDispatchers({ tracer, records, store: b.store, corpus: c.corpus, asOf: AS_OF, simulated: true });
    const o = new Orchestrator({ allowSimulated: true, /* the suite drives the Orchestrator with scripted-world records: V-1 */
      tracer, journal: new WorkflowJournal({ memory: true }), dispatchers, now: () => '2000-01-01T00:00:00Z' });
    const r = await o.handle({ source: 'agent', kind: 'store_check', workflow_type: 'LEGAL_CHANGE', subject: { contract: 'RegulatoryChange', id: 'sim-store-run' }, summary: 'A simulated store run.', payload: { celex: [A] } });
    const stage = (n) => r.workflow.stages.find((s) => s.stage === n);

    assert.equal(stage('detect').status, 'ok', stage('detect').why);
    assert.equal(stage('detect').records.length, 3);
    assert.equal(stage('verify').status, 'ok', stage('verify').why);
    const verdicts = stage('verify').records.map((x) => x.record.verdict).sort();
    assert.deepEqual(verdicts, ['confirmed', 'not_determinable', 'source_unavailable']);
    assert.equal(stage('assess_impact').status, 'ok', stage('assess_impact').why);
    assert.equal(stage('assess_impact').records.length, 1, 'only the confirmed relation is assessed');
    assert.deepEqual(state.not_assessed.map((x) => x.verdict).sort(), ['not_determinable', 'source_unavailable']);
    assert.equal(stage('editorial_impact').status, 'not_dispatched');
    assert.equal(stage('conflict_gate').status, 'not_reached', 'a gate after a stage that did not run is not recorded as passed');
    /* LEGAL_CHANGE never completes without a person; the stage that did not run is one of the reasons named */
    assert.equal(r.workflow.state, 'human_review_required');
    const codes = r.workflow.human_review_reasons.map((x) => x.code);
    assert.ok(r.workflow.human_review_reasons.some((x) => x.code === 'stage_refused' && /editorial_impact/.test(x.why)));
    assert.ok(codes.includes('workflow_type'));
    assert.ok(codes.includes('ambiguous_legal_status'), 'the unconfirmed relations are named for a person, not settled');
    /* the DataGap of the text not held went to the record store, not through the stage: the grant is VerificationRecord */
    assert.deepEqual(records.written.filter((x) => x.contract === 'DataGap').map((x) => x.gap_kind), ['missing_source']);
    assert.ok(stage('verify').records.every((x) => x.record.contract === 'VerificationRecord'));
  } finally { b.done(); c.done(); }
});

test('the dispatchers are unreachable outside this suite: nothing else imports them, the Orchestrator wires none by default, and the production dispatcher path is not created', () => {
  /* Every file of the tree, tracked or not yet (git-ignored ones aside), searched for an import of the module. */
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: REPO, encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(mjs|js|cjs|html)$/.test(f));
  const self = relative(REPO, fileURLToPath(import.meta.url));
  const imports = (f) => { try { return /(from|import)\s*\(?\s*['"][^'"]*legal-change-dispatchers\.mjs['"]/.test(readFileSync(join(REPO, f), 'utf8')); } catch { return false; } };
  assert.deepEqual(files.filter((f) => f !== self && imports(f)), []);
  assert.ok(imports(self), 'the check can see an import: it sees this one');
  assert.deepEqual(new Orchestrator({ tracer: newTracer() }).dispatchers, {});
  /* docs/ROADMAP-v2.md §8, 6 Nov 2026 and «Track M automation S3: where the LEGAL_CHANGE dispatchers live»:
     the path agent/production/readiness.mjs measures is not created, so production_dispatcher_wired keeps blocking. */
  assert.equal(existsSync(join(REPO, 'agent/orchestrator/dispatchers.mjs')), false);
});

/* ---------------------------------------------------------- fixtures and data/ */

test('fixtures: .invalid hosts only, CELEX of the year 0000, dates of the year 0000, placeholder text', async () => {
  const b = bench();
  try {
    b.world.rows(A, 'relations', `rel,celex,date\r\namends,${X},0000-01-03\r\n`);
    await b.run(1);
    assert.ok(b.world.sent.length > 0);
    for (const s of b.world.sent) assert.ok(new URL(s.url).hostname.endsWith('.invalid'), s.url);
    const data = JSON.stringify(scenarioData({ edge: true, twin: true }));
    for (const u of data.match(/https?:\/\/[^"]+/g) ?? []) assert.ok(new URL(u).hostname.endsWith('.invalid'), u);
    const src = readFileSync(fileURLToPath(import.meta.url), 'utf8');
    for (const c of src.match(/'3\d{4}[A-Z]\d{4}[^']*'/g) ?? []) assert.match(c, /^'30000/, `a CELEX that is not of the year 0000: ${c}`);
    for (const d of src.match(/\b\d{4}-\d{2}-\d{2}\b/g) ?? []) assert.ok(/^(0000|2000)-/.test(d), `a date that is not a placeholder: ${d}`);
    assert.match(NAMES_A, /Not a legal text/);
  } finally { b.done(); }
});

test('data/ byte-identical before and after', () => {
  assert.deepEqual(dataFiles(), DATA_BEFORE);
});
