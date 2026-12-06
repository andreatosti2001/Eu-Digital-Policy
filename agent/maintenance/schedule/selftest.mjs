/* ============================================================
   agent/maintenance/schedule/selftest.mjs — the scheduled execution
   (Track M automation S5)

     node --test agent/maintenance/schedule/selftest.mjs

   No network. Every store here is filled by the scripted world of
   agent/cellar/fixtures.mjs and agent/snapshots/fixtures.mjs on
   .invalid hosts; every repository is temporary. What it holds, in the
   order of docs/prompts/v2-track-m-automation-s5.md «I test»:

     · the evidence guard accepts a first commit and an appended run,
       and refuses an object rewritten, an object deleted, a history
       line changed, a history cut, a partial line, a run rewritten, a
       path outside the store, a link, an object whose bytes do not
       hash to its name
     · `record` commits and never pushes: a remote it could reach
       holds no ref afterwards
     · the workflow does not publish and pages.yml stays the only
       publisher; no job writes main; `propose` is off without the
       owner's variable; no step reads a secret or a key; `acquire` is
       held to one host — on the real file, and each check failing on
       a planted variant
     · `propose` switched off by anything but «on», doing nothing and
       saying so; switched on, a preview built in a temporary clone and
       bundled, refused by C7, and nothing pushed
     · the simulated dispatch: acquire → assess → record (guarded, in
       a temporary repository) → the monitor regenerated → propose off,
       twice, the second run starting from the first's branch as the
       workflow's start step does
     · data/ of this repository byte-identical before and after;
       agent/orchestrator/dispatchers.mjs absent; no evidence/cellar
       or maintenance/* ref created in this repository
   ============================================================ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync, appendFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { Tracer } from '../../observability/tracer.mjs';
import { MemorySink } from '../../observability/sink.mjs';
import { deterministicClock, deterministicIds } from '../../observability/ids.mjs';
import { HttpTransport } from '../../scout/transport.mjs';
import { MemoryRecordStore } from '../../scout/store.mjs';
import { MOCK_HOST, MOCK_LIMITS, MOCK_OPTIONS, cellarResponder } from '../../cellar/fixtures.mjs';
import { loadData } from '../../cellar/watchlist.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { acquire } from '../../snapshots/record.mjs';
import { scriptedWorld, scenarioDb, eliDoc, para } from '../../snapshots/fixtures.mjs';
import { auditWorkflows } from '../../release/workflows.mjs';
import { FAIL } from '../../release/gate.mjs';
import { cloneRepository, gateReading } from '../preview.mjs';
import { renderMonitor } from '../monitor.mjs';

import { guardEvidence, evidenceViolations, kindOf, EVIDENCE_BRANCH } from './evidence-guard.mjs';
import { recordRun } from './record.mjs';
import { assess, summaryOf, writeAssessment, ASSESS_FILES } from './assess.mjs';
import { propose, isOn, OFF_MESSAGE, PROPOSE_VARIABLE } from './propose.mjs';
import { auditMaintenance, auditMaintenanceWorkflow, MAINTENANCE_WORKFLOW, JOBS } from './workflow.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..', '..');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const cleanup = [];
const tmp = (p) => { const d = mkdtempSync(join(tmpdir(), p)); cleanup.push(d); return d; };
process.on('exit', () => { for (const d of cleanup) try { rmSync(d, { recursive: true, force: true }); } catch { /* temp */ } });

const GIT_ENV = { GIT_AUTHOR_NAME: 'Fixture', GIT_AUTHOR_EMAIL: 'fixture@example.invalid', GIT_COMMITTER_NAME: 'Fixture', GIT_COMMITTER_EMAIL: 'fixture@example.invalid' };
const git = (cwd, args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, ...GIT_ENV }, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const newTracer = (seed = 1) => new Tracer({ service: 'schedule-suite', sink: new MemorySink({ strict: true }), ids: deterministicIds(seed), clock: deterministicClock('2000-01-01T00:00:00.000Z', 100) });

/* ---------------------------------------------------------- this repository, before */

const dataFiles = () => {
  const out = [];
  const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(`${relative(REPO, p)}:${sha(readFileSync(p))}`); } };
  walk(join(REPO, 'data'));
  return out;
};
const DATA_BEFORE = dataFiles();
const refsOf = (root) => git(root, ['for-each-ref', '--format=%(refname)']).split('\n').filter(Boolean);
const REFS_BEFORE = refsOf(REPO);

/* ---------------------------------------------------------- the scripted stores */

/** The default scripted world over the real watchlist, as `acquire --mock --all` runs it. */
async function mockRun(root, seed = 1) {
  const store = new SnapshotStore({ root });
  const transport = new HttpTransport(MOCK_LIMITS, { request: cellarResponder() });
  const r = await acquire({ tracer: newTracer(seed), transport, records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, all: true, mode: 'mock' });
  return { store, run: r };
}

/** A temporary evidence repository holding one recorded run: { repo, storeDir, head }. */
async function evidenceRepo() {
  const storeDir = tmp('sched-store-');
  await mockRun(storeDir);
  const repo = tmp('sched-evid-');
  git(repo, ['init', '-q', '-b', EVIDENCE_BRANCH]);
  const r = recordRun({ storeDir, repo });
  assert.ok(r.committed && r.guard.ok, JSON.stringify(r.guard.refused));
  return { repo, storeDir, head: r.head };
}

const filesOf = (repo, re) => git(repo, ['ls-files']).split('\n').filter((f) => re.test(f));
const commitAll = (repo, msg) => { git(repo, ['add', '-A']); git(repo, ['commit', '-q', '-m', msg]); };
const refusedFor = (repo, base) => guardEvidence({ repo, base, head: 'HEAD' }).refused;

/* ---------------------------------------------------------- S5.2 · the guard */

test('the guard accepts the branch\'s first commit and an appended run, both verified as a store', async () => {
  const { repo, storeDir, head } = await evidenceRepo();
  assert.deepEqual(evidenceViolations({ repo, base: null, head }), [], 'the first commit, against the empty tree');
  await mockRun(storeDir, 2);
  const r = recordRun({ storeDir, repo });
  assert.equal(r.committed, true);
  assert.equal(r.base, head);
  assert.deepEqual(r.guard.refused, []);
  assert.equal(r.guard.verification.ok, true);
  const changed = git(repo, ['diff', '--name-status', '--no-renames', head, 'HEAD']).split('\n');
  assert.ok(changed.every((l) => /^A\t/.test(l) || /^M\tworks\/.+\/history\.jsonl$/.test(l)), 'a second run only adds files and appends to histories');
  assert.ok(changed.some((l) => /^M\t/.test(l)), 'and does append to some history');
  assert.match(git(repo, ['log', '-1', '--format=%s']), /^evidence: 1 run\(s\) of the snapshot store \(/);
  const again = recordRun({ storeDir, repo });
  assert.equal(again.committed, false, 'the same store recorded twice writes nothing');
});

test('the guard refuses an object rewritten, an object deleted, a run rewritten', async () => {
  const { repo, head } = await evidenceRepo();
  const [obj] = filesOf(repo, /^objects\//);
  writeFileSync(join(repo, obj), gzipSync(Buffer.from('a different body')));
  commitAll(repo, 'tamper: an object rewritten');
  const r1 = refusedFor(repo, head);
  assert.ok(r1.some((x) => x.path === obj && /rewritten/.test(x.why)), JSON.stringify(r1));

  git(repo, ['reset', '-q', '--hard', head]);
  git(repo, ['rm', '-q', obj]);
  commitAll(repo, 'tamper: an object deleted');
  assert.ok(refusedFor(repo, head).some((x) => x.path === obj && /deleted/.test(x.why)));

  git(repo, ['reset', '-q', '--hard', head]);
  const [run] = filesOf(repo, /^runs\//);
  appendFileSync(join(repo, run), ' ');
  commitAll(repo, 'tamper: a run record rewritten');
  assert.ok(refusedFor(repo, head).some((x) => x.path === run && /rewritten/.test(x.why)));
});

test('the guard refuses a history line changed, a history cut, and a partial line', async () => {
  const { repo, head } = await evidenceRepo();
  const [hist] = filesOf(repo, /history\.jsonl$/);
  const text = readFileSync(join(repo, hist), 'utf8');

  writeFileSync(join(repo, hist), text.replace('"line_type"', '"line_type" '));
  commitAll(repo, 'tamper: a line changed');
  const r1 = refusedFor(repo, head);
  assert.ok(r1.some((x) => x.path === hist && /not a prefix/.test(x.why)), JSON.stringify(r1));
  assert.ok(r1.some((x) => x.path === '(store)' && /chain is broken|not JSON/.test(x.why)) || r1.length >= 1);

  git(repo, ['reset', '-q', '--hard', head]);
  const lines = text.split('\n').filter(Boolean);
  writeFileSync(join(repo, hist), `${lines.concat(lines).join('\n')}\n`);
  commitAll(repo, 'setup: a longer history');
  const longer = git(repo, ['rev-parse', 'HEAD']);
  writeFileSync(join(repo, hist), `${lines.join('\n')}\n`);
  commitAll(repo, 'tamper: the history cut');
  assert.ok(evidenceViolations({ repo, base: longer, head: 'HEAD' }).some((x) => x.path === hist && /not a prefix/.test(x.why)));

  git(repo, ['reset', '-q', '--hard', head]);
  appendFileSync(join(repo, hist), '{"line_type":"check"');
  commitAll(repo, 'tamper: a partial line');
  assert.ok(refusedFor(repo, head).some((x) => x.path === hist && /whole lines/.test(x.why)));
});

test('the guard refuses a path outside the store, a link, and an object whose bytes do not hash to its name', async () => {
  const { repo, head } = await evidenceRepo();
  for (const p of ['README.md', 'data/instruments.json', '.github/workflows/x.yml', 'objects/ab/not-a-sha.xhtml.gz', 'works/x/sparql/notes.json', 'runs/sub/x.json']) {
    mkdirSync(dirname(join(repo, p)), { recursive: true });
    writeFileSync(join(repo, p), 'x');
  }
  commitAll(repo, 'tamper: paths outside the layout');
  const outside = refusedFor(repo, head).filter((x) => /outside the store/.test(x.why)).map((x) => x.path).sort();
  assert.deepEqual(outside, ['.github/workflows/x.yml', 'README.md', 'data/instruments.json', 'objects/ab/not-a-sha.xhtml.gz', 'runs/sub/x.json', 'works/x/sparql/notes.json']);

  git(repo, ['reset', '-q', '--hard', head]);
  symlinkSync('/etc/hostname', join(repo, 'runs', 'linked.json'));
  commitAll(repo, 'tamper: a link inside the layout');
  assert.ok(refusedFor(repo, head).some((x) => x.path === 'runs/linked.json' && /not a regular file/.test(x.why)));

  git(repo, ['reset', '-q', '--hard', head]);
  const name = '0'.repeat(64);
  mkdirSync(join(repo, 'objects', '00'), { recursive: true });
  writeFileSync(join(repo, 'objects', '00', `${name}.xhtml.gz`), gzipSync(Buffer.from('placeholder bytes')));
  commitAll(repo, 'tamper: an object misnamed');
  assert.ok(refusedFor(repo, head).some((x) => /hash to [0-9a-f]{64}, not to its name/.test(x.why)));

  assert.equal(kindOf('objects/ab/abc.gz'), null);
  assert.equal(kindOf(`works/32016r0679/eng/articles/${'a'.repeat(64)}.json`).kind, 'index');
  assert.equal(kindOf('works/32024l2853.01/sparql/history.jsonl').kind, 'history');
});

test('record commits and never pushes: a remote it could reach holds no ref, whether the guard passes or refuses', async () => {
  const { repo, storeDir, head } = await evidenceRepo();
  const remote = tmp('sched-remote-');
  git(remote, ['init', '-q', '--bare']);
  git(repo, ['remote', 'add', 'origin', remote]);
  await mockRun(storeDir, 3);
  assert.equal(recordRun({ storeDir, repo }).guard.ok, true);
  const [hist] = readdirSync(join(storeDir, 'runs'));
  writeFileSync(join(storeDir, 'runs', hist), '{}\n');
  const r = recordRun({ storeDir, repo });
  assert.equal(r.guard.ok, false, 'a run rewritten in the store is refused when copied');
  assert.equal(git(remote, ['for-each-ref']), '', 'nothing was pushed');
  assert.notEqual(r.base, head);
});

/* ---------------------------------------------------------- S5.3 · the workflow */

const REAL_WF = readFileSync(join(REPO, MAINTENANCE_WORKFLOW), 'utf8');
const REAL_PAGES = readFileSync(join(REPO, '.github/workflows/pages.yml'), 'utf8');

function plantedTree(text) {
  const root = tmp('sched-wf-');
  mkdirSync(join(root, '.github/workflows'), { recursive: true });
  writeFileSync(join(root, '.github/workflows/pages.yml'), REAL_PAGES);
  writeFileSync(join(root, MAINTENANCE_WORKFLOW), text);
  return auditMaintenanceWorkflow({ root });
}
const failing = (r) => r.checks.filter((c) => !c.ok).map((c) => c.id);

test('the real workflow: it does not publish, pages.yml stays the only publisher, and every check M0–M12 holds', () => {
  const r = auditMaintenanceWorkflow();
  assert.deepEqual(failing(r), [], JSON.stringify(r.checks.filter((c) => !c.ok)));
  assert.equal(r.checks.length, 13);
  const release = auditWorkflows({ root: REPO });
  assert.equal(release.ok, true, 'the release reader still passes every publisher check');
  assert.deepEqual(release.workflows.filter((w) => w.publishes).map((w) => w.path), ['.github/workflows/pages.yml']);
  assert.deepEqual(release.workflows.find((w) => w.path === MAINTENANCE_WORKFLOW).jobs, JOBS);
});

test('each check fails on a planted variant of the workflow', () => {
  const variants = {
    'M1-does-not-publish': REAL_WF.replace('      - name: Download the snapshot store\n        uses: actions/download-artifact@v8', '      - uses: actions/deploy-pages@v5\n      - name: Download the snapshot store\n        uses: actions/download-artifact@v8'),
    'M2-dispatch-only': REAL_WF.replace('on:\n  workflow_dispatch:', "on:\n  schedule:\n    - cron: '41 4 * * 3'\n  workflow_dispatch:"),
    'M3-read-only-default': REAL_WF.replace('permissions:\n  contents: read\n\nconcurrency', 'permissions:\n  contents: write\n\nconcurrency'),
    'M5-only-record-writes': REAL_WF.replace("    permissions:\n      contents: read\n    env:\n      PROPOSE_SWITCH", "    permissions:\n      contents: write\n    env:\n      PROPOSE_SWITCH"),
    'M6-record-disabled': REAL_WF.replace('    if: false\n', '    if: vars.EVIDENCE == \'on\'\n'),
    'M7-push-evidence-only': REAL_WF.replace('HEAD:refs/heads/evidence/cellar', 'HEAD:refs/heads/main'),
    'M8-propose-owner-switch': REAL_WF.replace("      - name: Build each preview in a temporary clone, and bundle it\n        if: steps.switch.outputs.on == 'true'\n", '      - name: Build each preview in a temporary clone, and bundle it\n'),
    'M9-no-secret-no-key': REAL_WF.replace('PUSH_TOKEN: ${{ github.token }}', 'PUSH_TOKEN: ${{ secrets.REVIEWER_ED25519 }}'),
    'M10-no-persisted-credential': REAL_WF.replace('persist-credentials: false', 'persist-credentials: true'),
    'M11-fork-guard-concurrency': REAL_WF.replace('cancel-in-progress: false', 'cancel-in-progress: true'),
    'M12-one-host': REAL_WF.replace('          cat "$RUNNER_TEMP/assessment/summary.md"', '          curl -s https://example.invalid/x\n          cat "$RUNNER_TEMP/assessment/summary.md"'),
  };
  for (const [id, text] of Object.entries(variants)) {
    assert.notEqual(text, REAL_WF, `the variant for ${id} changed nothing: its anchor moved`);
    assert.ok(failing(plantedTree(text)).includes(id), `${id} did not fail on its variant: ${JSON.stringify(failing(plantedTree(text)))}`);
  }
  /* and some second variants: a forced push, the token in another job, the fork guard removed, a fifth job */
  const forced = REAL_WF.replace('push "https://github.com/${GITHUB_REPOSITORY}" HEAD:refs/heads/evidence/cellar', 'push --force "https://github.com/${GITHUB_REPOSITORY}" HEAD:refs/heads/evidence/cellar');
  assert.ok(failing(plantedTree(forced)).includes('M7-push-evidence-only'));
  const token = REAL_WF.replace('      - name: Detect, check, plan (composed, not applied), monitor\n        run: |', '      - name: Detect, check, plan (composed, not applied), monitor\n        env:\n          T: ${{ github.token }}\n        run: |');
  assert.ok(failing(plantedTree(token)).includes('M9-no-secret-no-key'));
  const unguarded = REAL_WF.replace("    if: github.event_name != 'schedule' || github.repository == 'andreatosti2001/Eu-Digital-Policy'\n", '');
  assert.ok(failing(plantedTree(unguarded)).includes('M11-fork-guard-concurrency'));
  assert.ok(failing(plantedTree(`${REAL_WF}\n  extra:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n`)).includes('M4-four-jobs'));
  assert.deepEqual(auditMaintenance('name: broken\n').map((c) => [c.id, c.ok]), [['M0-readable', false]], 'an unreadable file fails closed');
});

/* ---------------------------------------------------------- propose */

test('propose is off for anything but the exact string «on», does nothing, and says so', async () => {
  for (const v of [undefined, null, '', 'true', 'ON', 'on ', 'yes', '1']) {
    assert.equal(isOn(v), false, String(v));
    const out = tmp('sched-off-');
    const r = await propose({ switchValue: v, out });
    assert.equal(r.switched_on, false);
    assert.equal(r.message, OFF_MESSAGE);
    assert.deepEqual(readdirSync(out), ['propose.json'], 'one file saying so, and nothing else');
  }
  assert.match(OFF_MESSAGE, new RegExp(PROPOSE_VARIABLE));
  assert.equal(isOn('on'), true);
});

/* The S4 scenario: two placeholder acts of the year 0000, A and X, X's text naming A in its Article 2 block. */
const A = '30000R0101';
const X = '30000R0199';
const NAMES_A = 'Placeholder paragraph. Regulation 0000/101 is named here. Not a legal text.';
const URL_OF = (c) => `https://${MOCK_HOST}/resource/celex/${c}`;
const instrument = (id, celex) => ({
  id, aliases: [], celex, short_name: id.toUpperCase(), full_name: `Simulated act ${id}: a fixture of the schedule suite, not an act`,
  kind: 'kind:regulation', scope_class: 'scope:core', brief_part: null, legislative_status: 'status:in-force', status_as_of: '0000-12-31',
  status_note: 'A fixture of the schedule suite; no act has this status.', milestones: [], transposition: null, dna: null,
  provisions: [], claims: [], sources: [`src-sim-${id.split('-')[1]}`], last_verified: '0000-12-31', legal_basis: null,
});
const source = (id, celex) => ({
  id, tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu', publisher_name: 'Simulated publisher',
  title: `Simulated text ${celex}: a fixture, not a document`, url: URL_OF(celex), url_status: 'url:live',
  published: '0000-12-31', accessed: '0000-12-31', language: 'en', note: 'A fixture of the schedule suite.',
});

async function amendsWorld() {
  const root = tmp('sched-amends-');
  const store = new SnapshotStore({ root });
  const w = scriptedWorld();
  w.set(A, { xhtml: eliDoc({ articles: [para(1), para(2)] }) });
  w.set(X, { xhtml: eliDoc({ articles: [para(1), NAMES_A] }) });
  w.rows(A, 'relations', `rel,celex,date\r\namends,${X},0000-01-03\r\n`);
  await acquire({ tracer: newTracer(1), transport: new HttpTransport(MOCK_LIMITS, { request: w.responder }), records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb([A, X]), all: true, mode: 'mock' });
  return { root, store };
}

function scenarioData() {
  const dir = tmp('sched-data-');
  const other = { id: 'rel-sim-x-sim-a-overlaps', from: 'sim-x', to: 'sim-a', kind: 'rel-kind:overlaps', symmetric: true, summary: 'A placeholder edge of the schedule suite.', provisions: [], claims: [], sources: [], last_verified: '0000-12-31', requires_verification: false, verification_note: 'A fixture.' };
  writeFileSync(join(dir, 'instruments.json'), JSON.stringify({ instruments: [instrument('sim-a', A), instrument('sim-x', X)], relationships: [other] }, null, 2));
  for (const [name, body] of Object.entries({ sources: { sources: [source('src-sim-a', A), source('src-sim-x', X)] }, applicability: { rules: [] }, claims: { claims: [] }, timeline: { events: [] } })) writeFileSync(join(dir, `${name}.json`), JSON.stringify(body, null, 2));
  return dir;
}

test('assess: a relation the corpus does not record is detected, checked, composed — and not applied', async () => {
  const { store } = await amendsWorld();
  const dir = scenarioData();
  const before = readFileSync(join(dir, 'instruments.json'));
  const { report } = await assess({ tracer: newTracer(5), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir: dir, asOf: '0000-12-31', simulated: true });
  assert.equal(report.counts.changes, 1);
  assert.equal(report.counts.confirmed, 1);
  assert.equal(report.counts.impacts, 1, 'the impact of the one confirmed change');
  assert.deepEqual(report.composed.map((c) => [c.edge_id, c.applied]), [['rel-sim-x-sim-a-amends', false]]);
  assert.deepEqual(readFileSync(join(dir, 'instruments.json')), before, 'composed, not applied');
  const out = tmp('sched-assess-');
  writeAssessment({ out, report, monitor: '# monitor\n' });
  assert.deepEqual(readdirSync(out).sort(), [...ASSESS_FILES].sort());
  assert.match(summaryOf(report), /composed, not applied\*\*: 1/);
  assert.match(summaryOf(report), /«no change detected» is not «no change»/);
  await assert.rejects(assess({ tracer: newTracer(6), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir: dir }), /explicit --as-of/);
});

test('propose switched on: the preview built in a temporary clone and bundled, refused by C7, and nothing pushed', async () => {
  /* the source repository: a temporary clone of this one, with the scenario commit S4's suite makes */
  const from = join(tmp('sched-from-'), 'repo');
  cloneRepository({ into: from });
  const ins = JSON.parse(readFileSync(join(from, 'data', 'instruments.json'), 'utf8'));
  ins.instruments.push(instrument('sim-a', A), instrument('sim-x', X));
  writeFileSync(join(from, 'data', 'instruments.json'), JSON.stringify(ins, null, 2));
  const rawSrc = readFileSync(join(from, 'data', 'sources.json'), 'utf8');
  const src = JSON.parse(rawSrc);
  src.sources.push(source('src-sim-a', A), source('src-sim-x', X));
  writeFileSync(join(from, 'data', 'sources.json'), JSON.stringify(src, null, 2) + (rawSrc.endsWith('\n') ? '\n' : ''));
  execFileSync(process.execPath, ['tools/_footer.mjs'], { cwd: from, stdio: 'ignore' });
  git(from, ['checkout', '-q', '-b', 'scenario']);
  commitAll(from, 'scenario: two placeholder acts of the year 0000 (a fixture)');
  const base = git(from, ['rev-parse', 'HEAD']);
  const refsBefore = refsOf(from);

  const { root: storeRoot } = await amendsWorld();
  const out = tmp('sched-previews-');
  const r = await propose({ switchValue: 'on', storeRoot, out, asOf: '2000-01-01', simulated: true, from, ref: base, tracer: newTracer(9), records: new MemoryRecordStore({ allowSimulated: true }) });
  assert.equal(r.switched_on, true);
  assert.equal(r.bundles.length, 1);
  const [b] = r.bundles;
  assert.equal(b.branch, 'maintenance/rel-sim-x-sim-a-amends');
  assert.equal(b.pushed, false);
  assert.equal(b.pull_request, null);
  assert.deepEqual(b.unexpected_check_failures, [], 'no check moved except as the proposal says');
  assert.deepEqual(readdirSync(out).sort(), ['propose.json', 'rel-sim-x-sim-a-amends.bundle']);
  assert.deepEqual(refsOf(from), refsBefore, 'the repository it was cloned from gained no ref: nothing pushed');

  /* a person fetches the bundle and reads it; the release gate refuses it */
  git(from, ['bundle', 'verify', join(out, b.bundle)]);
  git(from, ['fetch', '-q', join(out, b.bundle), `${b.branch}:${b.branch}`]);
  git(from, ['checkout', '-q', b.branch]);
  const msg = git(from, ['log', '-1', '--format=%B']);
  assert.match(msg, /Proposal: /);
  assert.doesNotMatch(msg, /Approval:|Dispatch-Key:/);
  assert.ok(git(from, ['show', '--name-only', '--format=', 'HEAD']).split('\n').includes('data/instruments.json'));
  const gate = gateReading({ root: from, since: base, now: Date.now() });
  assert.equal(gate.C7.status, FAIL, gate.C7.why);
  assert.match(gate.C7.why, /no Approval trailer/);
});

/* ---------------------------------------------------------- S5.4 · the simulated dispatch */

test('the simulated dispatch, twice: acquire → assess → record (guarded) → monitor → propose off; the second run starts from the first\'s branch', async () => {
  const evid = tmp('sched-dispatch-evid-');
  git(evid, ['init', '-q', '-b', EVIDENCE_BRANCH]);
  let previous = null;
  for (const seed of [1, 2]) {
    /* acquire: the store starts as the branch, as the workflow's start step does (git archive | tar) */
    const storeDir = tmp('sched-dispatch-store-');
    if (previous) execFileSync('sh', ['-c', `git -C "${evid}" archive HEAD | tar -x -C "${storeDir}"`]);
    const { store, run } = await mockRun(storeDir, seed);
    assert.ok(run.snapshots.length > 0);
    const hosts = new Set(store.histories().flatMap(([, , rel]) => store.readLines(rel).map(({ line }) => new URL(line.manifestation_uri).hostname)));
    assert.deepEqual([...hosts], [MOCK_HOST], 'every check on the scripted .invalid host');
    if (previous) assert.ok(run.diffs.some((d) => d.previous_snapshot_id), 'the second run compares with the first');

    /* assess: no transport at all, the real data/ read */
    const { report } = await assess({ tracer: newTracer(seed + 10), records: new MemoryRecordStore({ allowSimulated: true }), store, asOf: '2000-01-01', simulated: true });
    assert.equal(report.simulated, true);
    assert.equal(report.counts.comparisons_failed, 0);
    assert.ok(report.counts.no_detection > 0);

    /* record: in a temporary repository, behind the guard; nothing pushed */
    const rec = recordRun({ storeDir, repo: evid });
    assert.equal(rec.committed, true);
    assert.equal(rec.base, previous);
    assert.equal(rec.guard.ok, true, JSON.stringify(rec.guard.refused));
    previous = rec.head;

    /* the monitor regenerated from what was recorded */
    const monitor = renderMonitor({ db: loadData(), store: new SnapshotStore({ root: evid }), asOf: '2000-01-01', simulated: true });
    assert.match(monitor, /^# Regulatory monitor/);
    assert.doesNotMatch(monitor, /none with a check held/i);

    /* propose: off, and says so */
    const p = await propose({ switchValue: undefined, out: tmp('sched-dispatch-off-') });
    assert.equal(p.message, OFF_MESSAGE);
  }
  assert.equal(git(evid, ['rev-list', '--count', 'HEAD']), '2');
});

/* ---------------------------------------------------------- the boundaries */

test('agent/orchestrator/dispatchers.mjs is absent; nothing here imports a dispatcher; the workflow\'s commands exist', () => {
  assert.equal(existsSync(join(REPO, 'agent', 'orchestrator', 'dispatchers.mjs')), false);
  for (const f of readdirSync(HERE).filter((n) => n.endsWith('.mjs') && n !== 'selftest.mjs')) {
    assert.doesNotMatch(readFileSync(join(HERE, f), 'utf8'), /dispatchers\.mjs['"]/, `${f} imports a dispatcher`);
  }
  for (const cmd of REAL_WF.match(/node (?:--test )?(agent\/[^\s"]+\.mjs)/g)) {
    const path = cmd.replace(/^node (?:--test )?/, '');
    assert.ok(existsSync(join(REPO, path)), `${path}, run by the workflow, exists`);
  }
});

test('data/ byte-identical before and after; no evidence/cellar or maintenance/* ref created in this repository', () => {
  assert.deepEqual(dataFiles(), DATA_BEFORE);
  const added = refsOf(REPO).filter((r) => !REFS_BEFORE.includes(r));
  assert.deepEqual(added.filter((r) => /evidence\/|maintenance\//.test(r)), []);
});
