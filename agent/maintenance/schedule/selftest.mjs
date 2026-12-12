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

   Added by Track M automation S6 (6 Dec 2026; S6.2 and S6.3 of
   docs/prompts/v2-track-m-automation-s6.md), still without network:
     · each fault — 404, 429, 503, a cut body, an off-host redirect —
       on a watched CELEX carried through acquire → verify → assess,
       arriving as a named retrieval gap and never as «no detection»
     · a SPARQL row changed between two runs: a named change, checked
       and not composed; on a CELEX only a source cites, not_compared
     · an object rewritten after acquire: verify refuses it
     · the evidence branch moved between acquire and record: the
       committed workflow's own step, run with bash against a local
       bare repository, refuses it
     · replay: a run_id twice writes nothing; assess twice, the same
       report apart from the trace id

   Added by Track M automation S7 (6 Dec 2026; docs/prompts/v2-track-m-
   automation-s7.md), still without network:
     · F-1: the not_compared rows and the coverage gaps, listed in
       assessment.json and summary.md
     · the shadow mode (shadow.mjs): classes, «would publish», the
       ledger and its chain, stability between runs — writing nothing
       outside the directory it is given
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
import { MOCK_HOST, MOCK_LIMITS, MOCK_OPTIONS, cellarResponder, placeholder } from '../../cellar/fixtures.mjs';
import { loadData, deriveWatchlist } from '../../cellar/watchlist.mjs';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { verifyStore } from '../../snapshots/verify.mjs';
import { acquire } from '../../snapshots/record.mjs';
import { scriptedWorld, scenarioDb, eliDoc, para } from '../../snapshots/fixtures.mjs';
import { auditWorkflows } from '../../release/workflows.mjs';
import { FAIL } from '../../release/gate.mjs';
import { cloneRepository, gateReading } from '../preview.mjs';
import { renderMonitor } from '../monitor.mjs';

import { guardEvidence, evidenceViolations, kindOf, EVIDENCE_BRANCH } from './evidence-guard.mjs';
import { recordRun } from './record.mjs';
import { assess, summaryOf, writeAssessment, ASSESS_FILES } from './assess.mjs';
import { propose, isOn, OFF_MESSAGE, PROPOSE_VARIABLE, ShadowRefusal } from './propose.mjs';
import { HANDOFF_FILE, HANDOFF_SCHEMA, TRACE_SCHEMA, NOT_AN_APPROVAL, handoffOf, loadShadowHandoff, traceOf, verifyTrace, verifyPreviews, traceSection } from './handoff.mjs';
import { auditMaintenance, auditMaintenanceWorkflow, MAINTENANCE_WORKFLOW, JOBS } from './workflow.mjs';
import { shadowRun, recordShadow, readLedger, promotionOf, SHADOW_POLICY, PROMOTION_CRITERIA, SHADOW_FILES, LEDGER_FILE, CLASSES } from './shadow.mjs';
import { loadCorpus } from '../../integrate/canonical.mjs';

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

test('the real workflow: it does not publish, pages.yml stays the only publisher, and every check M0–M14 holds', () => {
  const r = auditMaintenanceWorkflow();
  assert.deepEqual(failing(r), [], JSON.stringify(r.checks.filter((c) => !c.ok)));
  assert.equal(r.checks.length, 15); /* M13 added by S9b, 7 Dec 2026; M14 by the Shadow → Propose integration, 12 Dec 2026 */
  const release = auditWorkflows({ root: REPO });
  assert.equal(release.ok, true, 'the release reader still passes every publisher check');
  assert.deepEqual(release.workflows.filter((w) => w.publishes).map((w) => w.path), ['.github/workflows/pages.yml']);
  assert.deepEqual(release.workflows.find((w) => w.path === MAINTENANCE_WORKFLOW).jobs, JOBS);
});

test('each check fails on a planted variant of the workflow', () => {
  const variants = {
    'M1-does-not-publish': REAL_WF.replace('      - name: Download the snapshot store\n        uses: actions/download-artifact@v8', '      - uses: actions/deploy-pages@v5\n      - name: Download the snapshot store\n        uses: actions/download-artifact@v8'),
    'M2-dispatch-and-one-schedule': REAL_WF.replace("    - cron: '41 4 * * 3'", "    - cron: '0 * * * *'"),
    'M3-read-only-default': REAL_WF.replace('permissions:\n  contents: read\n\nconcurrency', 'permissions:\n  contents: write\n\nconcurrency'),
    'M5-writers': REAL_WF.replace("    permissions:\n      contents: write\n      pull-requests: write\n    env:\n      PROPOSE_SWITCH", "    permissions:\n      contents: write\n      pull-requests: write\n      issues: write\n    env:\n      PROPOSE_SWITCH"),
    'M6-record-disabled': REAL_WF.replace('    if: false\n', '    if: vars.EVIDENCE == \'on\'\n'),
    'M7-push-own-branch': REAL_WF.replace('HEAD:refs/heads/evidence/cellar', 'HEAD:refs/heads/main'),
    'M13-shadow-live-only': REAL_WF.replace("      - name: Push to shadow/ledger, and nowhere else\n        if: env.MAINT_MODE == 'live'\n", '      - name: Push to shadow/ledger, and nowhere else\n'),
    'M8-propose-owner-switch': REAL_WF.replace("      - name: Build each preview traced to this run's shadow record, in a temporary clone, and bundle it\n        if: steps.switch.outputs.on == 'true'\n", "      - name: Build each preview traced to this run's shadow record, in a temporary clone, and bundle it\n"),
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
  assert.ok(failing(plantedTree(forced)).includes('M7-push-own-branch'));
  const token = REAL_WF.replace('      - name: Detect, check, plan (composed, not applied), monitor\n        run: |', '      - name: Detect, check, plan (composed, not applied), monitor\n        env:\n          T: ${{ github.token }}\n        run: |');
  assert.ok(failing(plantedTree(token)).includes('M9-no-secret-no-key'));
  const unguarded = REAL_WF.replace("    if: github.event_name != 'schedule' || github.repository == 'andreatosti2001/Eu-Digital-Policy'\n", '');
  assert.ok(failing(plantedTree(unguarded)).includes('M11-fork-guard-concurrency'));
  assert.ok(failing(plantedTree(`${REAL_WF}\n  extra:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hi\n`)).includes('M4-five-jobs'));
  /* S9b (7 Dec 2026; §8, «Track M automation S9b: the schedule, only the schedule»): one schedule, the author's, read as live */
  const M2 = 'M2-dispatch-and-one-schedule';
  assert.ok(failing(plantedTree(REAL_WF.replace("    - cron: '41 4 * * 3'", "    - cron: '41 4 * * 3'\n    - cron: '41 16 * * 3'"))).includes(M2), 'a second schedule');
  assert.ok(failing(plantedTree(REAL_WF.replace("  schedule:\n    - cron: '41 4 * * 3'\n", ''))).includes(M2), 'the schedule removed without a row');
  assert.ok(failing(plantedTree(REAL_WF.replace('on:\n  schedule:', 'on:\n  push:\n    branches: [main]\n  schedule:'))).includes(M2), 'another trigger');
  assert.ok(failing(plantedTree(REAL_WF.replace("github.event_name == 'schedule' && 'live' || inputs.mode || 'mock'", "inputs.mode || 'mock'"))).includes(M2), 'a scheduled run that would be mock');
  /* S9b (7 Dec 2026; §8, «Track M automation S9b: the shadow step …»): the shadow job's write, push, token and order */
  const SH_HEAD = '    name: Shadow of mode 2 (records, publishes nothing)\n    needs: [acquire, assess]\n    runs-on: ubuntu-latest\n    timeout-minutes: 15\n    permissions:\n      contents: write\n';
  const shadowWrites = (perm) => REAL_WF.replace(SH_HEAD, `${SH_HEAD}      ${perm}\n`);
  assert.notEqual(shadowWrites('actions: write'), REAL_WF, 'the shadow job\'s permissions anchor moved');
  assert.ok(failing(plantedTree(shadowWrites('actions: write'))).includes('M5-writers'), 'shadow holds contents only');
  const shadowToEvidence = REAL_WF.replace('HEAD:refs/heads/shadow/ledger', 'HEAD:refs/heads/evidence/cellar');
  assert.ok(failing(plantedTree(shadowToEvidence)).includes('M7-push-own-branch'), 'shadow pushes to its own branch, not record\'s');
  const shadowTokenTwice = REAL_WF.replace("      - name: Commit the ledger line and guard it (no push)\n        if: env.MAINT_MODE == 'live'\n        run:", "      - name: Commit the ledger line and guard it (no push)\n        if: env.MAINT_MODE == 'live'\n        env:\n          T: ${{ github.token }}\n        run:");
  assert.ok(failing(plantedTree(shadowTokenTwice)).includes('M9-no-secret-no-key'), 'the token once, in the push step');
  const commitAnyMode = REAL_WF.replace("      - name: Commit the ledger line and guard it (no push)\n        if: env.MAINT_MODE == 'live'\n", '      - name: Commit the ledger line and guard it (no push)\n');
  assert.ok(failing(plantedTree(commitAnyMode)).includes('M13-shadow-live-only'), 'a mock run commits nothing');
  const unguardedPush = REAL_WF.replace("      - name: Commit the ledger line and guard it (no push)\n        if: env.MAINT_MODE == 'live'\n        run: node agent/maintenance/schedule/shadow-branch.mjs --repo \"$RUNNER_TEMP/ledger\"\n\n", '');
  assert.notEqual(unguardedPush, REAL_WF, 'the guard step\'s anchor moved');
  assert.ok(failing(plantedTree(unguardedPush)).includes('M13-shadow-live-only'), 'no push without the guard before it');
  const beforeAssess = REAL_WF.replace('    name: Shadow of mode 2 (records, publishes nothing)\n    needs: [acquire, assess]', '    name: Shadow of mode 2 (records, publishes nothing)\n    needs: [acquire]');
  assert.ok(failing(plantedTree(beforeAssess)).includes('M13-shadow-live-only'), 'shadow runs after assess');
  assert.deepEqual(auditMaintenance('name: broken\n').map((c) => [c.id, c.ok]), [['M0-readable', false]], 'an unreadable file fails closed');
  /* M14 (12 Dec 2026; §8, «Track M: the Shadow → Propose integration»): propose after shadow, on this run's artifacts */
  const M14 = 'M14-propose-after-shadow';
  const m14 = (from, to, why) => { const t = REAL_WF.replace(from, to); assert.notEqual(t, REAL_WF, `the anchor for «${why}» moved`); assert.ok(failing(plantedTree(t)).includes(M14), why); };
  m14('    needs: [acquire, assess, shadow]\n', '    needs: [acquire, assess]\n', 'propose not waiting for shadow');
  m14(" && needs.shadow.result == 'success' }}", ' }}', 'propose running when shadow failed');
  m14('--out "$RUNNER_TEMP/previews" --shadow "$RUNNER_TEMP/shadow" --assessment "$RUNNER_TEMP/assessment/assessment.json" $SIM', '--out "$RUNNER_TEMP/previews" --as-of "$(date -u +%F)" $SIM', 'propose assessing on its own, with a date of its own');
  m14('--repo "$GITHUB_REPOSITORY" --shadow "$RUNNER_TEMP/shadow" --assessment "$RUNNER_TEMP/assessment/assessment.json"', '--repo "$GITHUB_REPOSITORY"', 'the pull request opened without the trace re-checked');
  m14('          name: regulatory-shadow\n          path: ${{ runner.temp }}/shadow\n', '          name: regulatory-shadow\n          path: ${{ runner.temp }}/shadow\n          run-id: 123\n', 'another run\'s shadow artifact');
  m14('            ${{ runner.temp }}/ledger/shadow-handoff.json\n', '', 'the handoff not uploaded');
  /* S10.2 (7 Dec 2026; §8, «Track M automation S10: the preview pull request, the permission»): propose's write */
  const PV_STEP = "      - name: Push each preview to maintenance/*, and open its draft pull request (live only)\n        if: steps.switch.outputs.on == 'true' && env.MAINT_MODE == 'live'\n";
  assert.ok(REAL_WF.includes(PV_STEP), 'the preview step\'s anchor moved');
  assert.ok(failing(plantedTree(REAL_WF.replace(PV_STEP, PV_STEP.replace(" && env.MAINT_MODE == 'live'", '')))).includes('M8-propose-owner-switch'), 'a mock run pushes nothing');
  assert.ok(failing(plantedTree(REAL_WF.replace(PV_STEP, PV_STEP.replace("steps.switch.outputs.on == 'true' && ", '')))).includes('M8-propose-owner-switch'), 'nothing without the owner\'s switch');
  const STORE_STEP = "      - name: Store the previews\n        if: ${{ !cancelled() && steps.switch.outputs.on == 'true' }}\n";
  const proposeToken = REAL_WF.replace(STORE_STEP, `${STORE_STEP}        env:\n          T: \${{ github.token }}\n`);
  assert.notEqual(proposeToken, REAL_WF);
  assert.ok(failing(plantedTree(proposeToken)).includes('M9-no-secret-no-key'), 'the token once in propose, in the push step');
  const inShadow = REAL_WF.replace('      - name: Enforce the write boundary\n        run: |\n          if [ -n "$(git status --porcelain)" ]; then\n            echo "::error title=Write boundary::The shadow run changed the tracked tree."', '      - name: planted\n        run: node agent/maintenance/schedule/preview-pr.mjs --previews x --repo a/b\n\n      - name: Enforce the write boundary\n        run: |\n          if [ -n "$(git status --porcelain)" ]; then\n            echo "::error title=Write boundary::The shadow run changed the tracked tree."');
  assert.notEqual(inShadow, REAL_WF);
  assert.ok(failing(plantedTree(inShadow)).includes('M7-push-own-branch'), 'only propose runs the preview module');
  const PV = readFileSync(join(HERE, 'preview-pr.mjs'), 'utf8');
  const pv = (src) => auditMaintenance(REAL_WF, { previewSource: src }).filter((c) => !c.ok).map((c) => c.id);
  assert.deepEqual(pv(PV), [], 'the real module passes');
  const PUSH = "git(['push', '-q', target, `refs/heads/${b.branch}:refs/heads/${b.branch}`]);";
  assert.ok(PV.includes(PUSH), 'the push line\'s anchor moved');
  assert.ok(pv(PV.replace(PUSH, PUSH.replace("'-q', ", "'-q', '--force', "))).includes('M7-push-own-branch'), 'a forced push');
  assert.ok(pv(PV.replace(PUSH, PUSH.replace('`refs/heads/${b.branch}:', '`+refs/heads/${b.branch}:'))).includes('M7-push-own-branch'), 'a + refspec');
  assert.ok(pv(PV.replace(PUSH, "git(['push', '-q', target, 'HEAD:refs/heads/main']);")).includes('M7-push-own-branch'), 'a push to main');
  assert.ok(pv(PV.replace('const why = branchProblem(b.branch);', 'const why = null;')).includes('M7-push-own-branch'), 'the branch check removed');
  assert.ok(pv(PV.replace("const url = new URL(path, `https://${GITHUB_API_HOST}`);", "const url = new URL(path, 'https://example.invalid');")).includes('M12-one-host'), 'another host');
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

/* ---------------------------------------------------------- the Shadow → Propose contract (12 Dec 2026)
   §8, «Track M: the Shadow → Propose integration»; agent/maintenance/schedule/handoff.mjs. The identity is a fixture's: no
   workflow run has these numbers. */
const TRACE_ID = Object.freeze({ repository: 'owner/repo', run_id: '1000001', run_attempt: '1', sha: null });

/** A source repository: a temporary clone of this one with the scenario commit S4's suite makes. */
function scenarioRepo() {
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
  return { from, base: git(from, ['rev-parse', 'HEAD']) };
}

/** The `assess` and `shadow` jobs of one workflow run, on `from`'s data: the shadow CLI as the workflow runs it, with the
 *  run's identity in its environment, as GitHub sets it. Returns the shadow job's artifact directory and the assessment. */
async function shadowArtifact({ from, storeRoot, identity, seed = 30 }) {
  const store = new SnapshotStore({ root: storeRoot });
  const dataDir = join(from, 'data');
  const { report } = await assess({ tracer: newTracer(seed), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir, asOf: '2000-01-01', simulated: true });
  const aDir = tmp('trace-assess-');
  writeAssessment({ out: aDir, report, monitor: '# monitor\n' });
  const shadowDir = join(tmp('trace-shadow-'), 'ledger');
  const env = { ...process.env, GITHUB_REPOSITORY: identity.repository, GITHUB_RUN_ID: identity.run_id, GITHUB_RUN_ATTEMPT: identity.run_attempt, GITHUB_SHA: identity.sha };
  execFileSync(process.execPath, [join(HERE, 'shadow.mjs'), '--assessment', join(aDir, 'assessment.json'), '--root', storeRoot, '--dir', shadowDir, '--data', dataDir, '--reviews', tmp('trace-reviews-'), '--simulated'], { cwd: REPO, env, stdio: 'pipe' });
  return { shadowDir, assessmentFile: join(aDir, 'assessment.json') };
}

/** A copy of a Shadow artifact, its shadow.json changed by `mutate` and RESEALED — the id and the handoff's hash made to
 *  hold again — so that what is tested is propose's reading of the content, not the integrity check. */
function resealed(shadowDir, mutate) {
  const dir = join(tmp('trace-reseal-'), 'ledger');
  mkdirSync(dir, { recursive: true });
  const rec = JSON.parse(readFileSync(join(shadowDir, 'shadow.json'), 'utf8'));
  const { shadow_run_id, ...rest } = rec;
  mutate(rest);
  const out = { shadow_run_id: `shd-${sha(JSON.stringify(rest)).slice(0, 16)}`, ...rest };
  const bytes = Buffer.from(`${JSON.stringify(out, null, 2)}\n`);
  writeFileSync(join(dir, 'shadow.json'), bytes);
  const h = JSON.parse(readFileSync(join(shadowDir, HANDOFF_FILE), 'utf8'));
  writeFileSync(join(dir, HANDOFF_FILE), JSON.stringify({ ...h, shadow_run_id: out.shadow_run_id, shadow_sha256: sha(bytes) }, null, 2));
  return dir;
}
const copyDir = (from) => { const d = join(tmp('trace-copy-'), 'ledger'); mkdirSync(d, { recursive: true }); for (const f of readdirSync(from)) writeFileSync(join(d, f), readFileSync(join(from, f))); return d; };

let traceFixture = null;
/** One scenario repository, one store, one Shadow artifact, shared by the contract's tests (each copies what it alters). */
async function traceWorld() {
  if (!traceFixture) traceFixture = (async () => {
    const { from, base } = scenarioRepo();
    const { root: storeRoot } = await amendsWorld();
    const identity = { ...TRACE_ID, sha: base };
    return { from, base, storeRoot, identity, ...(await shadowArtifact({ from, storeRoot, identity })) };
  })();
  return traceFixture;
}
const proposeWith = (w, over = {}) => propose({ switchValue: 'on', storeRoot: w.storeRoot, out: tmp('trace-out-'), from: w.from, ref: w.base, tracer: newTracer(11), records: new MemoryRecordStore({ allowSimulated: true }), shadowDir: w.shadowDir, assessmentFile: w.assessmentFile, identity: w.identity, ...over });

test('propose switched on: the preview built in a temporary clone and bundled, refused by C7, and nothing pushed by propose — then S10.2: preview-pr.mjs pushes it to maintenance/* and opens one draft pull request, once', async () => {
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
  /* 12 Dec 2026 (§8, «Track M: the Shadow → Propose integration»): the Shadow run of the same workflow run, first */
  const identity = { ...TRACE_ID, sha: base };
  const sa = await shadowArtifact({ from, storeRoot, identity });
  const out = tmp('sched-previews-');
  const r = await propose({ switchValue: 'on', storeRoot, out, asOf: '2000-01-01', simulated: true, from, ref: base, tracer: newTracer(9), records: new MemoryRecordStore({ allowSimulated: true }), shadowDir: sa.shadowDir, assessmentFile: sa.assessmentFile, identity });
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

  /* S10.2 (7 Dec 2026; §8, «Track M automation S10: the preview pull request, the permission»): the same bundle pushed
     to a temporary bare remote and opened as a draft pull request through a stub — once; main never pushed */
  const { publishPreviews, pullRequestOf, branchProblem, PUBLISHED_FILE } = await import('./preview-pr.mjs');
  assert.match(b.change_id ?? '', /^rchg-/, 'the bundle carries its change');
  const remote = tmp('sched-pr-remote-');
  git(remote, ['init', '-q', '--bare']);
  /* the remote holds main at the base, as GitHub does: a push from the workflow's shallow checkout sends the preview
     commit only, and an EMPTY remote would refuse it («shallow update not allowed») where GitHub would not — the
     scheduled run of 9 Dec 2026 ran this suite on a depth-1 checkout */
  git(remote, ['fetch', '-q', '--update-shallow', from, 'refs/heads/scenario:refs/heads/main']);
  assert.equal(git(remote, ['rev-parse', 'refs/heads/main']), base);
  const calls = [];
  const request = async (method, path, payload, token) => { calls.push({ method, path, payload, token }); return { number: 1, html_url: 'https://example.invalid/pull/1' }; };
  const traced = { shadowDir: sa.shadowDir, assessmentFile: sa.assessmentFile, identity };
  const first = await publishPreviews({ previewsDir: out, slug: 'owner/repo', remote, from, request, ...traced });
  assert.deepEqual([first.published.length, first.skipped.length, first.refused.length], [1, 0, 0]);
  assert.deepEqual(git(remote, ['for-each-ref', '--format=%(refname) %(objectname)']).split('\n'), [`refs/heads/main ${base}`, `refs/heads/${b.branch} ${b.commit}`], 'one branch added, the preview commit; main where it was, never pushed');
  assert.equal(calls.length, 1);
  assert.deepEqual([calls[0].method, calls[0].path, calls[0].payload.head, calls[0].payload.base, calls[0].payload.draft], ['POST', '/repos/owner/repo/pulls', b.branch, 'main', true]);
  assert.match(calls[0].payload.body, new RegExp(`Proposal: \`${b.proposal_id}\``));
  assert.match(calls[0].payload.body, new RegExp(`A1\\|${b.change_id}`), 'the shadow key, for a person who closes it unmerged');
  assert.match(calls[0].payload.body, /refused by the release gate \(C7/);
  assert.match(calls[0].payload.body, /### Shadow traceability/, 'the pull request carries its trace');
  assert.ok(calls[0].payload.body.includes(NOT_AN_APPROVAL), 'and says it is not an approval');
  assert.deepEqual(JSON.parse(readFileSync(join(out, PUBLISHED_FILE), 'utf8')).published.map((x) => x.pull_request), [1]);
  /* the next weekly run: the branch exists, nothing pushed, no second pull request */
  const again = await publishPreviews({ previewsDir: out, slug: 'owner/repo', remote, from, request, ...traced });
  assert.deepEqual([again.published.length, again.skipped.length, calls.length], [0, 1, 1], 'a proposal is opened once');
  /* refusals: a branch that is not maintenance/*, a slug that is not OWNER/NAME; switched off, nothing */
  for (const bad of ['main', 'maintenance/main', 'evidence/cellar', 'maintenance/../main', 'maintenance/a b', undefined]) assert.ok(branchProblem(bad), String(bad));
  const forged = tmp('sched-pr-forged-');
  writeFileSync(join(forged, 'propose.json'), JSON.stringify({ switched_on: true, bundles: [{ ...b, branch: 'main' }] }));
  const r2 = await publishPreviews({ previewsDir: forged, slug: 'owner/repo', remote, from, request, ...traced });
  assert.deepEqual([r2.published.length, r2.refused.length, calls.length], [0, 1, 1]);
  await assert.rejects(publishPreviews({ previewsDir: out, slug: 'not a slug', remote, from, request, ...traced }), /OWNER\/NAME/);
  const off = tmp('sched-pr-off-');
  await propose({ switchValue: undefined, out: off });
  const r3 = await publishPreviews({ previewsDir: off, slug: 'owner/repo', remote, from, request, ...traced });
  assert.deepEqual([r3.switched_on, r3.published.length, calls.length], [false, 0, 1], 'propose off: nothing pushed, no request');
  assert.equal(pullRequestOf(b).maintainer_can_modify, false);
  assert.deepEqual(refsOf(from).filter((r) => !refsBefore.includes(r)), [`refs/heads/${b.branch}`], 'the source repository gained only the branch fetched by hand above: publishPreviews pushes to its remote alone');
});

/* 12 Dec 2026 (§8, «Track M: the Shadow → Propose integration»; agent/maintenance/schedule/handoff.mjs): every preview traces
   to the Shadow record of the same workflow run, or is not built. The numbered cases are the integration's ten. */
test('Shadow → Propose · (1, 10) a valid Shadow artifact: the preview is built with its trace — run, assessment hash, change, class, both eligibilities, proposal — and every identifier agrees with the assessment, the Shadow entry and the ledger', async () => {
  const w = await traceWorld();
  const h = JSON.parse(readFileSync(join(w.shadowDir, HANDOFF_FILE), 'utf8'));
  const shadow = JSON.parse(readFileSync(join(w.shadowDir, 'shadow.json'), 'utf8'));
  const assessment = JSON.parse(readFileSync(w.assessmentFile, 'utf8'));
  assert.equal(h.schema, HANDOFF_SCHEMA);
  assert.deepEqual(h.workflow, { repository: 'owner/repo', run_id: '1000001', run_attempt: '1', sha: w.base }, 'the shadow CLI read the run from the environment');
  assert.equal(h.assessment_sha256, sha(readFileSync(w.assessmentFile)));
  assert.equal(h.shadow_sha256, sha(readFileSync(join(w.shadowDir, 'shadow.json'))));
  assert.equal(shadow.schema, 'shadow-run-v1', 'the Shadow schema is unchanged');
  assert.equal(readLedger(w.shadowDir).ok, true, 'the ledger still chains');
  assert.ok(!('workflow' in shadow), 'no run identity entered the ledger line: the handoff holds it');

  const r = await proposeWith(w);
  assert.equal(r.bundles.length, 1);
  assert.deepEqual([r.untraced, r.duplicates, r.not_reproduced], [[], [], []]);
  assert.equal(r.shadow.shadow_run_id, shadow.shadow_run_id);
  assert.equal(r.as_of, assessment.as_of, 'the as-of date is the assessment\'s');
  const [b] = r.bundles;
  const t = b.trace;
  const entry = shadow.entries.find((e) => e.key === `A1|${b.change_id}`);
  const comp = assessment.composed.find((c) => c.change_id === b.change_id);
  assert.equal(t.schema, TRACE_SCHEMA);
  assert.deepEqual([t.shadow_run_id, t.assessment_sha256, t.workflow.run_id, t.workflow.sha], [shadow.shadow_run_id, h.assessment_sha256, '1000001', w.base]);
  assert.deepEqual([t.change_id, t.shadow_key, t.classification, t.edge_id], [b.change_id, `A1|${b.change_id}`, 'A1', comp.edge_id]);
  /* (10) one proposal_id across the four homes it is read from: the bundle, the trace, the Shadow entry, the assessment */
  assert.deepEqual([b.proposal_id, t.proposal_id, entry.proposal_id, comp.proposal_id].filter((x) => x === b.proposal_id).length, 4);
  assert.match(b.proposal_id, /^prop-edge-/, 'the id scheme the decision ledger joins on is unchanged');
  assert.deepEqual(t.automatic_publication, { eligible: entry.eligible, would_publish: entry.would_publish, reason: entry.why, why_not: entry.why_not, run_halted: false });
  assert.equal(t.automatic_publication.would_publish, false, 'one run is fewer than the author\'s N: mode 2 would not publish it');
  assert.equal(t.human_review.proposed, true, 'and a person still gets the draft');
  assert.equal(t.authorises_publication, false);
  assert.equal(t.statement, NOT_AN_APPROVAL);
  /* the artifact verifies on its own, from the three files, by the CLI a person runs */
  const outDir = tmp('trace-verify-');
  writeFileSync(join(outDir, 'propose.json'), JSON.stringify(r));
  assert.equal(verifyPreviews({ previewsDir: outDir, shadowDir: w.shadowDir, assessmentFile: w.assessmentFile, expect: w.identity }).ok, true);
  const said = execFileSync(process.execPath, [join(HERE, 'handoff.mjs'), 'verify', '--previews', outDir, '--shadow', w.shadowDir, '--assessment', w.assessmentFile, '--run-id', '1000001'], { cwd: REPO, encoding: 'utf8' });
  assert.match(said, /every preview \(1\) traces to its Shadow record/);
  /* the trace read in the pull request: a person's lines and the same as JSON */
  const sec = traceSection(t);
  for (const needle of [t.shadow_run_id, t.assessment_sha256, t.change_id, '**A1**', t.proposal_id, NOT_AN_APPROVAL, '```json']) assert.ok(sec.includes(needle), needle);
  assert.deepEqual(JSON.parse(sec.split('```json\n')[1].split('\n```')[0]), t, 'the JSON block is the trace');
});

test('Shadow → Propose · (2) no Shadow artifact, or any one of its files missing: no clone, no preview, propose.json says why — and preview-pr opens nothing', async () => {
  const w = await traceWorld();
  const cases = {
    'no --shadow': { shadowDir: null },
    'an empty directory': { shadowDir: tmp('trace-empty-') },
    'no assessment': { assessmentFile: join(tmp('trace-noa-'), 'assessment.json') },
  };
  const noShadowJson = copyDir(w.shadowDir); unlinkSync(join(noShadowJson, 'shadow.json')); cases['no shadow.json'] = { shadowDir: noShadowJson };
  const noHandoff = copyDir(w.shadowDir); unlinkSync(join(noHandoff, HANDOFF_FILE)); cases['no handoff'] = { shadowDir: noHandoff };
  for (const [name, over] of Object.entries(cases)) {
    const out = tmp('trace-refused-');
    await assert.rejects(proposeWith(w, { ...over, out }), (e) => e instanceof ShadowRefusal, name);
    assert.deepEqual(readdirSync(out), ['propose.json'], `${name}: nothing but the refusal`);
    const said = JSON.parse(readFileSync(join(out, 'propose.json'), 'utf8'));
    assert.deepEqual([said.switched_on, said.shadow.ok, said.bundles.length], [true, false, 0], name);
  }
  /* preview-pr on a propose.json whose bundle is real, with the Shadow artifact gone: nothing pushed, no request */
  const r = await proposeWith(w);
  const outDir = tmp('trace-pr-');
  writeFileSync(join(outDir, 'propose.json'), JSON.stringify(r));
  const { publishPreviews } = await import('./preview-pr.mjs');
  const calls = [];
  const p = await publishPreviews({ previewsDir: outDir, slug: 'owner/repo', remote: tmp('trace-noremote-'), from: w.from, request: async (...a) => { calls.push(a); return {}; }, shadowDir: tmp('trace-gone-'), assessmentFile: w.assessmentFile, identity: w.identity });
  assert.deepEqual([p.published.length, p.refused.length, calls.length, p.shadow.ok], [0, 1, 0, false]);
});

test('Shadow → Propose · (3, 4) another workflow run, repository or commit, an assessment that is not the one Shadow classified, an altered record: refused before anything is built', async () => {
  const w = await traceWorld();
  for (const [name, identity, re] of [
    ['run id', { ...w.identity, run_id: '1000002' }, /run_id 1000001, this run is 1000002/],
    ['repository', { ...w.identity, repository: 'someone/else' }, /repository owner\/repo, this run is someone\/else/],
    ['commit', { ...w.identity, sha: 'f'.repeat(40) }, /sha /],
  ]) await assert.rejects(proposeWith(w, { identity }), (e) => e instanceof ShadowRefusal && re.test(e.message), name);
  /* (4) one byte added to the assessment */
  const aDir = tmp('trace-a-');
  writeFileSync(join(aDir, 'assessment.json'), `${readFileSync(w.assessmentFile, 'utf8')} `);
  await assert.rejects(proposeWith(w, { assessmentFile: join(aDir, 'assessment.json') }), /not the same assessment/);
  /* a shadow.json edited without resealing: its bytes and its id no longer hold */
  const edited = copyDir(w.shadowDir);
  const rec = JSON.parse(readFileSync(join(edited, 'shadow.json'), 'utf8'));
  const a1 = rec.entries.find((e) => e.class === 'A1');
  a1.eligible = !a1.eligible;
  writeFileSync(join(edited, 'shadow.json'), JSON.stringify(rec, null, 2));
  const l = loadShadowHandoff({ shadowDir: edited, assessmentFile: w.assessmentFile, expect: w.identity });
  assert.equal(l.ok, false);
  assert.ok(l.errors.some((e) => /does not hash to the handoff/.test(e)) && l.errors.some((e) => /altered/.test(e)), l.errors.join('; '));
  /* an as-of date of its own, or a simulated flag that is not the assessment's */
  await assert.rejects(proposeWith(w, { asOf: '2000-01-02' }), /propose uses the date Shadow assessed/);
  await assert.rejects(proposeWith(w, { simulated: false }), /simulated false/);
});

test('Shadow → Propose · (5) an operation with no matching Shadow record is refused, named, and never bundled; a Shadow proposal the plan does not reproduce is named, never built', async () => {
  const w = await traceWorld();
  const loaded = loadShadowHandoff({ shadowDir: w.shadowDir, assessmentFile: w.assessmentFile, expect: w.identity });
  assert.equal(loaded.ok, true);
  const comp = loaded.assessment.composed[0];
  const op = { change_id: comp.change_id, edge_id: comp.edge_id, proposal_id: comp.proposal_id };
  assert.equal(traceOf({ loaded, op }).ok, true);
  assert.equal(traceOf({ loaded, op: { ...op, change_id: 'rchg-000000000000' } }).code, 'not_in_assessment');
  assert.equal(traceOf({ loaded, op: { ...op, change_id: null } }).code, 'no_change_id');
  assert.equal(traceOf({ loaded, op: { ...op, proposal_id: 'prop-edge-000000000000' } }).code, 'assessment_mismatch');
  /* the A1 entry removed from the record, resealed: the plan composes the operation, Shadow does not hold it */
  const noEntry = resealed(w.shadowDir, (r) => { r.entries = r.entries.filter((e) => e.key !== `A1|${comp.change_id}`); });
  const out5 = tmp('trace-untraced-');
  const r = await proposeWith(w, { shadowDir: noEntry, out: out5 });
  assert.deepEqual([r.bundles.length, r.untraced.length, r.untraced[0].code], [0, 1, 'no_shadow_record']);
  assert.deepEqual(readdirSync(out5), ['propose.json'], 'no bundle written for it');
  /* the entry's proposal changed: a mismatch, refused */
  const other = resealed(w.shadowDir, (r2) => { r2.entries.find((e) => e.key === `A1|${comp.change_id}`).proposal_id = 'prop-edge-000000000000'; });
  const lo = loadShadowHandoff({ shadowDir: other, assessmentFile: w.assessmentFile, expect: w.identity });
  assert.equal(traceOf({ loaded: lo, op }).code, 'shadow_mismatch');
  /* a Shadow A1 entry with a proposal no operation reproduces: named as not_reproduced */
  const extra = resealed(w.shadowDir, (r3) => { r3.entries.push({ ...r3.entries.find((e) => e.key === `A1|${comp.change_id}`), key: 'A1|rchg-ffffffffffff', change_id: 'rchg-ffffffffffff', proposal_id: 'prop-edge-ffffffffffff' }); });
  const r4 = await proposeWith(w, { shadowDir: extra });
  assert.deepEqual([r4.bundles.length, r4.not_reproduced.map((n) => n.key)], [1, ['A1|rchg-ffffffffffff']]);
});

test('Shadow → Propose · (6, 7, 8) a halted run with an anomaly, an entry not eligible for mode 2 (M-1): the human-review preview is still built, and the halt, the anomaly and the restriction are disclosed in its pull request; nothing authorises publication', async () => {
  const w = await traceWorld();
  const { pullRequestOf } = await import('./preview-pr.mjs');
  const halted = resealed(w.shadowDir, (r) => {
    r.halted = true;
    r.anomalies = [{ kind: 'retrieval_gap', celex: X, why: 'A retrieval failed (a fixture): what the source holds for it now is not known.' }];
    for (const e of r.entries) { e.would_publish = false; e.why_not = 'The run halted on an anomaly (mechanism 5): nothing would be published.'; }
    const e = r.entries.find((x) => x.class === 'A1');
    e.eligible = false; e.flags = ['M-1']; e.why = `${e.why} M-1 (a fixture): held for a person.`;
  });
  const r = await proposeWith(w, { shadowDir: halted });
  assert.equal(r.bundles.length, 1, '(7) not eligible for automatic publication, still proposed for a person');
  assert.equal(r.shadow.halted, true);
  const t = r.bundles[0].trace;
  assert.deepEqual([t.automatic_publication.eligible, t.automatic_publication.would_publish, t.automatic_publication.run_halted, t.flags], [false, false, true, ['M-1']]);
  assert.equal(t.authorises_publication, false, '(8) a halt: no automatic publication, and the preview never authorises one');
  assert.deepEqual(t.anomalies.map((a) => a.kind), ['retrieval_gap']);
  const body = pullRequestOf(r.bundles[0]).body;
  assert.match(body, /\*\*not eligible\*\*/);
  assert.match(body, /the Shadow run HALTED/);
  assert.match(body, /Anomaly: retrieval_gap \(30000R0199\)/, '(6) the anomaly is in the pull request');
  assert.match(body, /flags \*\*M-1\*\*/);
  assert.match(body, /M-1 \(a fixture\): held for a person/, 'the restriction\'s reason, as Shadow wrote it');
  assert.match(body, /Why not published: The run halted/);
  assert.ok(body.includes(NOT_AN_APPROVAL));
  assert.equal(pullRequestOf(r.bundles[0]).draft, true);
  /* a real halt, computed by shadowRun on the author's mechanism 5 with a threshold of 0: would_publish false everywhere */
  const dataDir = join(w.from, 'data');
  const report = JSON.parse(readFileSync(w.assessmentFile, 'utf8'));
  const run = shadowRun({ report, store: new SnapshotStore({ root: w.storeRoot }), corpus: loadCorpus({ dir: dataDir }), policy: { ...SHADOW_POLICY, halt_new: 0 }, simulated: true });
  assert.equal(run.halted, true);
  assert.ok(run.entries.every((e) => e.would_publish === false), 'a global halt blocks every automatic publication');
});

test('Shadow → Propose · (9) duplicates: a Shadow record with a key twice is refused; a second bundle of the same proposal opens no second pull request; a stored trace that was altered is refused', async () => {
  const w = await traceWorld();
  const dup = resealed(w.shadowDir, (r) => { r.entries.push({ ...r.entries.find((e) => e.class === 'A1') }); });
  const l = loadShadowHandoff({ shadowDir: dup, assessmentFile: w.assessmentFile, expect: w.identity });
  assert.equal(l.ok, false);
  assert.match(l.errors.join(' '), /more than once/);
  const r = await proposeWith(w);
  const [b] = r.bundles;
  const loaded = loadShadowHandoff({ shadowDir: w.shadowDir, assessmentFile: w.assessmentFile, expect: w.identity });
  assert.equal(verifyTrace({ loaded, trace: b.trace, bundle: b }).ok, true);
  assert.match(verifyTrace({ loaded, trace: { ...b.trace, automatic_publication: { ...b.trace.automatic_publication, eligible: !b.trace.automatic_publication.eligible } }, bundle: b }).why, /differs/);
  assert.match(verifyTrace({ loaded, trace: undefined, bundle: b }).why, /no shadow-trace-v1 trace/);
  assert.match(verifyTrace({ loaded, trace: b.trace, bundle: { ...b, proposal_id: 'prop-edge-000000000000' } }).why, /its trace names/);
  /* preview-pr: the same bundle twice, and one with no trace; one pull request, two refusals */
  const dir = tmp('trace-dup-');
  const remote = tmp('trace-remote-');
  git(remote, ['init', '-q', '--bare']);
  git(remote, ['fetch', '-q', '--update-shallow', w.from, `${w.base}:refs/heads/main`]);
  const built = (await proposeWith(w, { out: dir })).bundles[0];
  writeFileSync(join(dir, 'propose.json'), JSON.stringify({ ...r, bundles: [built, built, { ...built, trace: undefined, branch: 'maintenance/rel-other' }] }));
  const calls = [];
  const { publishPreviews } = await import('./preview-pr.mjs');
  const p = await publishPreviews({ previewsDir: dir, slug: 'owner/repo', remote, from: w.from, request: async (...a) => { calls.push(a); return { number: 7 }; }, shadowDir: w.shadowDir, assessmentFile: w.assessmentFile, identity: w.identity });
  assert.deepEqual([p.published.length, p.refused.length, calls.length], [1, 2, 1]);
  assert.match(p.refused.map((x) => x.why).join(' | '), /proposed once/);
  assert.match(p.refused.map((x) => x.why).join(' | '), /not traceable/);
  assert.equal(p.published[0].shadow_key, `A1|${built.change_id}`);
});

test('Shadow → Propose · the shadow CLI writes the handoff on every run — appended, and again when the same assessment is not appended twice — and a handoff of a run with no identity compares nothing it was not given', async () => {
  const w = await traceWorld();
  const dir = copyDir(w.shadowDir);
  const env = { ...process.env, GITHUB_REPOSITORY: 'owner/repo', GITHUB_RUN_ID: '1000003', GITHUB_RUN_ATTEMPT: '2', GITHUB_SHA: w.base };
  const said = execFileSync(process.execPath, [join(HERE, 'shadow.mjs'), '--assessment', w.assessmentFile, '--root', w.storeRoot, '--dir', dir, '--data', join(w.from, 'data'), '--reviews', tmp('trace-rv-'), '--simulated'], { cwd: REPO, env, encoding: 'utf8' });
  assert.match(said, /not appended: the same assessment/);
  assert.match(said, /handoff for propose: .*\(run 1000003, shd-/);
  const h = JSON.parse(readFileSync(join(dir, HANDOFF_FILE), 'utf8'));
  assert.deepEqual([h.appended, h.workflow.run_id, h.workflow.run_attempt], [false, '1000003', '2']);
  const l = loadShadowHandoff({ shadowDir: dir, assessmentFile: w.assessmentFile, expect: { ...w.identity, run_id: '1000003' } });
  assert.equal(l.ok, true, l.errors.join('; '));
  assert.equal(l.shadow.shadow_run_id, JSON.parse(readFileSync(join(w.shadowDir, 'shadow.json'), 'utf8')).shadow_run_id, 'shadow.json is the record of this assessment');
  assert.equal(readLedger(dir).runs.length, 1);
  const bare = handoffOf({ shadowBytes: readFileSync(join(dir, 'shadow.json')), assessmentSha256: h.assessment_sha256, identity: {}, appended: true });
  assert.deepEqual(bare.workflow, { repository: null, run_id: null, run_attempt: null, sha: null });
});

/* 9 Dec 2026 (docs/ROADMAP-v2.md §8, «The maintenance suites in `.github/workflows/qa.yml`, on the scheduled run's
   checkout»): the scheduled run failed on a fault of the depth-1 checkout that no pull request could show. qa.yml now
   runs the maintenance workflow's step-4 commands on the same checkout; this holds the two lists equal. */
test('qa.yml runs the maintenance workflow\'s step-4 suites and contract check, on the same depth-1 checkout — one list, held equal', () => {
  const maint = readFileSync(join(REPO, MAINTENANCE_WORKFLOW), 'utf8');
  const qa = readFileSync(join(REPO, '.github', 'workflows', 'qa.yml'), 'utf8');
  const nodeLines = (t) => t.split('\n').map((l) => l.trim().replace(/^run:\s*/, '')).filter((l) => /^node\s/.test(l));
  const from = maint.indexOf('- name: Test the connector');
  const to = maint.indexOf('- name: Start the store');
  assert.ok(from > 0 && to > from, 'the maintenance workflow\'s step 4 and step 5 are where they were');
  const step4 = nodeLines(maint.slice(from, to));
  assert.ok(step4.includes('node --test agent/maintenance/schedule/selftest.mjs') && step4.includes('node agent/schemas/cli.mjs check'), step4.join('\n'));
  const job = /^  maintenance:\n([\s\S]*?)(?=^  [a-z][a-z-]*:\n)/m.exec(qa);
  assert.ok(job, 'qa.yml has a job named maintenance');
  assert.deepEqual(nodeLines(job[1]), step4, 'the same commands, in the same order, as the scheduled run\'s step 4 and 5');
  assert.match(job[1], /uses: actions\/checkout@/);
  assert.doesNotMatch(job[1], /fetch-depth/, 'actions/checkout\'s default depth-1 checkout, as the scheduled run has — a full history hides the fault of 9 Dec 2026');
  assert.match(qa, /^  report:[\s\S]*?needs: \[[^\]]*\bmaintenance\b[^\]]*\]/m, 'report waits for it');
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

/* ---------------------------------------------------------- S6.2 · faults, end to end
   Track M automation S6 (docs/prompts/v2-track-m-automation-s6.md,
   S6.2–S6.3). The connector's and the store's own suites inject each
   fault into one unit. Here each is carried through the whole chain
   the workflow runs — acquire → verify → assess — and must arrive as a
   named gap or a refusal: never as a comparison that found nothing.
   The faulted CELEX is the first of the watchlist derived from the real
   data/ (a key, not a fact: its answer is scripted on .invalid hosts). */

const WATCHED = deriveWatchlist(loadData()).entries.map((e) => e.celex);
const FAULTED = WATCHED.find((c) => !/[()]/.test(c));
const SIM_RESOURCE = `https://${MOCK_HOST}/resource/celex/`;
const faultAnswer = (status, { body = '', type = 'application/xhtml+xml', location = null, truncated = false } = {}) =>
  ({ status, headers: { 'content-type': type, ...(location ? { location } : {}) }, body: Buffer.from(body, 'utf8'), truncated });

/** Each fault, as the scripted world answers every manifestation request for FAULTED. */
const FAULTS = Object.freeze({
  '404': () => faultAnswer(404, { body: 'Not Found', type: 'text/html' }),
  '429': () => faultAnswer(429, { body: 'Too Many Requests', type: 'text/html' }),
  '503': () => faultAnswer(503, { body: 'Service Unavailable', type: 'text/html' }),
  truncated: () => faultAnswer(200, { body: placeholder('manifestation, cut'), truncated: true }),
  'off-host redirect': () => faultAnswer(303, { location: 'https://elsewhere.example.invalid/cellar/sim/DOC_1' }),
});

/** The scripted world with one fault on FAULTED's manifestation (SPARQL untouched); counts the requests it saw. */
function faultyResponder(fault, seen = []) {
  const base = cellarResponder();
  return async (url, headers) => {
    seen.push(url);
    if (url.startsWith(SIM_RESOURCE) && decodeURIComponent(new URL(url).pathname.slice('/resource/celex/'.length)) === FAULTED) {
      return { ...FAULTS[fault](), final_url: url };
    }
    return base(url, headers);
  };
}

/* The agent's default of three attempts (agent/cellar/acquire.mjs), as in a live run: the retry path runs, and a fault that persists still ends. */
async function runWith(root, responder, seed) {
  const store = new SnapshotStore({ root });
  const transport = new HttpTransport(MOCK_LIMITS, { request: responder });
  const r = await acquire({ tracer: newTracer(seed), transport, records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, all: true, mode: 'mock' });
  return { store, run: r };
}

const assessOf = async (store, seed = 50) => (await assess({ tracer: newTracer(seed), records: new MemoryRecordStore({ allowSimulated: true }), store, asOf: '2000-01-01', simulated: true })).report;

test('S6.2 · each fault on a watched CELEX — 404, 429, 503, a cut body, an off-host redirect — arrives in the assessment as a named retrieval gap, never as no change', async () => {
  assert.ok(FAULTED, 'the watchlist derived from data/ is not empty');
  for (const fault of Object.keys(FAULTS)) {
    /* a first, clean run, so the faulted run has a previous check it could wrongly report as unchanged */
    const root = tmp(`sched-fault-${fault.replace(/\W+/g, '-')}-`);
    await mockRun(root, 1);
    const seen = [];
    const { store, run } = await runWith(root, faultyResponder(fault, seen), 2);

    assert.ok(run.history.gaps.some((g) => g.celex === FAULTED && g.discriminator === 'manifestation'), `${fault}: the connector named a gap for ${FAULTED}`);
    assert.equal(verifyStore(store).ok, true, `${fault}: a gap leaves the store verifiable`);

    const report = await assessOf(store);
    const named = report.retrieval_gaps.filter((g) => g.celex === FAULTED);
    assert.ok(named.length > 0, `${fault}: the assessment lists the gap`);
    for (const g of named) {
      assert.equal(g.last_known_is_current, false, `${fault}: the last known hash is carried, never as current`);
      assert.ok(g.what_is_missing, `${fault}: the gap says what is missing`);
    }
    /* the faulted run's manifestation of FAULTED is not among the comparisons that found nothing */
    const secondRun = store.runIds().find((id) => store.readRun(id).gaps?.some((g) => g.celex === FAULTED));
    assert.ok(secondRun, `${fault}: the run that met the fault records it`);
    const silent = report.no_detection.filter((n) => n.celex === FAULTED && store.history(FAULTED, 'eng').some((l) => l.snapshot_id === n.snapshot_id && l.run_id === secondRun));
    assert.deepEqual(silent, [], `${fault}: no comparison of the faulted retrieval reads as «no detection»`);
    assert.equal(report.counts.retrieval_gaps, report.retrieval_gaps.length);
    assert.match(summaryOf(report), new RegExp(`retrieval gaps: ${report.counts.retrieval_gaps}`));

    /* the off-host redirect: the other host is never asked */
    if (fault === 'off-host redirect') assert.ok(!seen.some((u) => new URL(u).hostname !== MOCK_HOST), 'no request left the allowed host');
    /* 429 and 503 are retried, and still end as a gap */
    if (fault === '429' || fault === '503') {
      const asked = seen.filter((u) => u.startsWith(SIM_RESOURCE) && u.includes(encodeURIComponent(FAULTED).replace(/%2F/g, '/')));
      assert.ok(asked.length >= 3, `${fault}: retried (${asked.length} requests for ${FAULTED})`);
    }
  }
});

/** The scripted world, with one more relations row for `celex`: a placeholder act of the year 3000. */
function withExtraRow(celex) {
  const base = cellarResponder();
  return async (url, headers) => {
    const u = new URL(url);
    const q = u.searchParams.get('query') ?? '';
    if (u.pathname === '/webapi/rdf/sparql' && /SELECT DISTINCT \?rel/.test(q) && q.includes(`"${celex}"^^`)) {
      return { ...faultAnswer(200, { type: 'text/csv', body: 'rel,celex,date\r\namends,30000R9999,\r\n' }), final_url: url };
    }
    return base(url, headers);
  };
}

test('S6.2 · a SPARQL row that changes between two runs: on an instrument\'s CELEX a named change, checked and not applied; on a CELEX only a source cites, named not_compared by the detector', async () => {
  const entries = deriveWatchlist(loadData()).entries;
  const onInstrument = entries.find((e) => !/[()]/.test(e.celex) && e.from.some((f) => f.kind === 'instrument'))?.celex;
  const onSourceOnly = entries.find((e) => !/[()]/.test(e.celex) && e.from.every((f) => f.kind !== 'instrument'))?.celex;
  assert.ok(onInstrument && onSourceOnly, 'the watchlist derived from data/ has both kinds of entry');

  const root = tmp('sched-fault-row-');
  await mockRun(root, 1);
  const { store, run } = await runWith(root, withExtraRow(onInstrument), 2);
  assert.ok(run.diffs.some((d) => d.comparison === 'rows_changed'), 'the diff names the row change');
  const report = await assessOf(store);
  const c = report.changes.find((x) => x.celex === '30000R9999');
  assert.ok(c, 'the new row is a change the assessment names');
  assert.notEqual(c.check, 'confirmed', 'the relating act was never retrieved: its naming cannot be confirmed');
  assert.equal(report.composed.length, 0, 'nothing composed without a confirmed check');

  /* the same row on a CELEX no instrument carries: the detector names it not_compared, with its reason.
     (S6 finding: assessment.json and summary.md carry no not_compared field — the report names it.)
     (6 Dec 2026, Track M automation S7: fixed — both carry it now; the test «S7.1 · F-1» below.) */
  const root2 = tmp('sched-fault-row-src-');
  await mockRun(root2, 1);
  const second = await runWith(root2, withExtraRow(onSourceOnly), 2);
  const det = await assess({ tracer: newTracer(51), records: new MemoryRecordStore({ allowSimulated: true }), store: second.store, asOf: '2000-01-01', simulated: true });
  const nc = det.detection.not_compared.filter((n) => n.celex === onSourceOnly && n.row.celex === '30000R9999');
  assert.equal(nc.length, 1, 'the detector names the row it could not compare');
  assert.match(nc[0].why, /No instrument in data\/instruments\.json carries the CELEX/);
  assert.ok(!det.report.changes.some((x) => x.celex === '30000R9999'), 'and it is not a change');
});

test('S6.2 · an object rewritten in the store after acquire fails verify — the workflow\'s «Verify the store, twice» step — before assess runs', async () => {
  const root = tmp('sched-fault-object-');
  const { store } = await mockRun(root, 1);
  assert.equal(verifyStore(store).ok, true);
  const obj = store.objects()[0];
  writeFileSync(store.abs(obj), gzipSync(Buffer.from('rewritten')));
  const v = verifyStore(store);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some((e) => e.includes(obj)), 'the error names the object');
});

/* ---------------------------------------------------------- S6.2 · the evidence branch moved between acquire and record
   The workflow's own shell step, extracted from the committed file and run with bash against a local bare
   repository standing in for github.com (url.insteadOf, file protocol only: no request leaves the machine). */

function recordCheckoutStep() {
  const lines = REAL_WF.split('\n');
  const at = lines.findIndex((l) => /- name: Check out the evidence branch, outside the working tree/.test(l));
  assert.ok(at > 0, 'the step exists in the committed workflow');
  const runAt = lines.findIndex((l, i) => i > at && /^\s+run: \|\s*$/.test(l));
  const indent = lines[runAt + 1].match(/^\s*/)[0].length;
  const body = [];
  for (let i = runAt + 1; i < lines.length && (lines[i].trim() === '' || lines[i].match(/^\s*/)[0].length >= indent); i++) body.push(lines[i].slice(indent));
  return body.join('\n');
}

function runCheckoutStep({ remote, evidenceBase }) {
  const runnerTemp = tmp('sched-runner-');
  const env = {
    ...process.env, ...GIT_ENV, RUNNER_TEMP: runnerTemp, GITHUB_REPOSITORY: 'sim/evidence', EVIDENCE_BASE: evidenceBase,
    GIT_ALLOW_PROTOCOL: 'file', GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: `url.file://${remote}.insteadOf`, GIT_CONFIG_VALUE_0: 'https://github.com/sim/evidence',
    GIT_TERMINAL_PROMPT: '0',
  };
  try {
    const out = execFileSync('bash', ['-e', '-c', recordCheckoutStep()], { env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { code: 0, out };
  } catch (err) {
    return { code: err.status, out: `${err.stdout ?? ''}${err.stderr ?? ''}` };
  }
}

test('S6.2 · the evidence branch moved between acquire and record: the workflow\'s own step refuses it, and accepts an unmoved one', async () => {
  const { repo, head } = await evidenceRepo();
  const remote = tmp('sched-remote-');
  git(remote, ['init', '-q', '--bare']);
  git(repo, ['push', '-q', remote, `${EVIDENCE_BRANCH}:refs/heads/${EVIDENCE_BRANCH}`]);

  const same = runCheckoutStep({ remote, evidenceBase: head });
  assert.equal(same.code, 0, same.out);

  /* someone appends to the branch after acquire started from `head` */
  const storeDir = tmp('sched-moved-store-');
  execFileSync('sh', ['-c', `git -C "${repo}" archive HEAD | tar -x -C "${storeDir}"`]);
  await mockRun(storeDir, 7);
  const rec = recordRun({ storeDir, repo });
  assert.ok(rec.committed && rec.guard.ok);
  git(repo, ['push', '-q', remote, `${EVIDENCE_BRANCH}:refs/heads/${EVIDENCE_BRANCH}`]);

  const moved = runCheckoutStep({ remote, evidenceBase: head });
  assert.equal(moved.code, 1);
  assert.match(moved.out, /Evidence branch moved::acquire started from [0-9a-f]{40}, the branch is at [0-9a-f]{40}\. Nothing is recorded\./);

  /* acquire found no branch, and one appeared before record */
  const appeared = runCheckoutStep({ remote, evidenceBase: 'none' });
  assert.equal(appeared.code, 1);
  assert.match(appeared.out, /the branch is at [0-9a-f]{40}/);

  /* no branch at either moment: the step starts an empty one */
  const empty = tmp('sched-remote-empty-');
  git(empty, ['init', '-q', '--bare']);
  assert.equal(runCheckoutStep({ remote: empty, evidenceBase: 'none' }).code, 0);
});

/* ---------------------------------------------------------- S6.3 · replay */

test('S6.3 · replay: the same run_id twice writes nothing; assess twice on the same store, at the same --as-of, gives the same assessment byte for byte', async () => {
  const root = tmp('sched-replay-');
  await mockRun(root, 1);
  const listing = () => {
    const out = [];
    const walk = (d) => { for (const f of readdirSync(d).sort()) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(`${relative(root, p)}:${sha(readFileSync(p))}`); } };
    walk(root);
    return out;
  };
  const before = listing();
  await mockRun(root, 1); /* the same seed mints the same run_id */
  assert.deepEqual(listing(), before, 'a replayed run_id wrote nothing');

  const store = new SnapshotStore({ root });
  const a = JSON.stringify(await assessOf(store, 60), null, 2);
  const b = JSON.stringify(await assessOf(store, 60), null, 2);
  assert.equal(a, b, 'the same tracer seed: byte-identical');
  /* across two processes the tracer's ids differ: what differs must be the trace id and nothing else */
  const c = JSON.parse(JSON.stringify(await assessOf(store, 61)));
  const pa = JSON.parse(a);
  delete pa.trace_id; delete c.trace_id;
  assert.deepEqual(c, pa, 'apart from trace_id, a different run of assess says the same');
  assert.deepEqual(listing(), before, 'assess wrote nothing in the store');
});

/* ---------------------------------------------------------- S7.1 · F-1, what the assessment leaves out
   Track M automation S7 (docs/prompts/v2-track-m-automation-s7.md, S7.1;
   docs/ROADMAP-v2.md §8, «Track M automation S6: what the assessment leaves
   out»). The detector names rows it could not compare and coverage gaps it
   could not classify; assessment.json and summary.md carried neither the
   rows nor the gaps, only a count of the gaps. This test failed on the code
   of S5/S6 (measured in S7: report.not_compared and report.coverage_gaps
   undefined) and passes after. Keys from the watchlist derived from the
   real data/; every answer scripted on .invalid hosts. */

/** The scripted world, with extra relations rows on given CELEX: { celex: 'rel,celex,date' lines }. */
function withRows(extra) {
  const base = cellarResponder();
  return async (url, headers) => {
    const u = new URL(url);
    const q = u.searchParams.get('query') ?? '';
    if (u.pathname === '/webapi/rdf/sparql' && /SELECT DISTINCT \?rel/.test(q)) {
      const hit = Object.keys(extra).find((c) => q.includes(`"${c}"^^`));
      if (hit) return { ...faultAnswer(200, { type: 'text/csv', body: `rel,celex,date\r\n${extra[hit].join('\r\n')}\r\n` }), final_url: url };
    }
    return base(url, headers);
  };
}

test('S7.1 · F-1: assessment.json and summary.md list the detector\'s not_compared rows with their reason and its coverage gaps, not only a count', async () => {
  const db = loadData();
  const entries = deriveWatchlist(db).entries;
  const onSourceOnly = entries.find((e) => !/[()]/.test(e.celex) && e.from.every((f) => f.kind !== 'instrument'))?.celex;
  /* a corrigendum row on an act whose status the transition table has no kind for: a coverage gap (S6 §9 measured 18 such on GH-1) */
  const partly = db.instruments.instruments.find((i) => i.legislative_status === 'status:partly-applicable' && i.celex && entries.some((e) => e.celex === i.celex));
  assert.ok(onSourceOnly && partly, 'the watchlist derived from data/ has a source-only CELEX and a partly-applicable instrument');

  const root = tmp('sched-f1-');
  await mockRun(root, 1);
  const { store } = await runWith(root, withRows({ [onSourceOnly]: ['amends,30000R9998,'], [partly.celex]: [`corrects,${partly.celex}R(99),`] }), 2);
  const { report, detection } = await assess({ tracer: newTracer(70), records: new MemoryRecordStore({ allowSimulated: true }), store, asOf: '2000-01-01', simulated: true });

  assert.ok(detection.not_compared.length >= 1 && detection.gaps.length >= 1, 'the detector names both');
  assert.ok(Array.isArray(report.not_compared), 'assessment.json carries not_compared');
  assert.deepEqual(report.not_compared, detection.not_compared.map((n) => ({ celex: n.celex, row: n.row, why: n.why })), 'every not_compared row, with its reason');
  assert.equal(report.counts.not_compared, detection.not_compared.length);
  assert.ok(Array.isArray(report.coverage_gaps), 'assessment.json carries the coverage gaps');
  assert.equal(report.coverage_gaps.length, report.counts.gaps);
  assert.deepEqual(report.coverage_gaps.map((g) => g.gap_id), detection.gaps.map((g) => g.gap_id));
  const gap = report.coverage_gaps.find((g) => g.entities.some((e) => e.id === partly.id));
  assert.ok(gap?.what_is_missing && gap?.closes_with, 'a gap says what is missing and what closes it');

  const md = summaryOf(report);
  assert.match(md, new RegExp(`not compared by the detector: ${detection.not_compared.length}`));
  assert.ok(md.includes('30000R9998'), 'the summary names the row it could not compare');
  for (const g of report.coverage_gaps) assert.ok(md.includes(g.gap_id), `the summary names ${g.gap_id}`);
});

/* ---------------------------------------------------------- S7.3 · the shadow mode
   docs/MODE-2-DESIGN.md; docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §E.4. A
   scenario of placeholder acts of the year 30000 in a temporary data/ and
   the scripted world: X amends A and its text names A in an Article
   (confirmed), Y amends A and does not name it, Z repeals A and is not in
   the store, three corrigenda of A (an English expression, none, no row),
   and a corrigendum of B, whose status the transition table has no kind
   for. THE NUMBERS IN `FIXTURE_POLICY` ARE A FIXTURE, NOT THE AUTHOR'S:
   SHADOW_POLICY holds the author's, and the suite asserts it below. */

const S_A = '30000R0101', S_X = '30000R0199', S_Y = '30000R0198', S_Z = '30000R0197', S_B = '30000R0102';
const S_AC1 = '30000R0101R(01)', S_AC2 = '30000R0101R(02)', S_AC3 = '30000R0101R(03)', S_BC = '30000R0102R(01)';
const S_NAMES_A = 'Placeholder paragraph. Regulation 0000/101 is named here. Not a legal text.';
const FIXTURE_POLICY = Object.freeze({ stable_runs: { A0: 2, A1: 2 }, cap_per_run: { A0: 5, A1: 5 }, halt_new: null });
/** Every number undecided: the path a run takes before the author gives one — NOT DETERMINED, never yes or no. */
const UNDECIDED_POLICY = Object.freeze({ stable_runs: { A0: null, A1: null }, cap_per_run: { A0: null, A1: null }, halt_new: null });

function shadowData() {
  const dir = tmp('shadow-data-');
  const url = (c) => `https://${MOCK_HOST}/resource/celex/${c}`;
  const inst = (id, celex, status = 'status:in-force') => ({ id, aliases: [], celex, short_name: id.toUpperCase(), full_name: `Simulated act ${id}: a fixture, not an act`, kind: 'kind:regulation', scope_class: 'scope:core', brief_part: null, legislative_status: status, status_as_of: '0000-12-31', status_note: 'A fixture.', milestones: [], transposition: null, dna: null, provisions: [], claims: [], sources: [`src-${id}`], last_verified: '0000-12-31', legal_basis: null });
  const src = (id, celex) => ({ id, tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu', publisher_name: 'Simulated publisher', title: `Simulated text ${celex}: a fixture`, url: url(celex), url_status: 'url:live', published: '0000-12-31', accessed: '0000-12-31', language: 'en', note: 'A fixture.' });
  const edge = { id: 'rel-sim-y-sim-b-overlaps', from: 'sim-y', to: 'sim-b', kind: 'rel-kind:overlaps', symmetric: true, summary: 'A placeholder edge.', provisions: [], claims: [], sources: [], last_verified: '0000-12-31', requires_verification: false, verification_note: 'A fixture.' };
  const ins = { instruments: [inst('sim-a', S_A), inst('sim-x', S_X), inst('sim-y', S_Y), inst('sim-b', S_B, 'status:partly-applicable')], relationships: [edge] };
  writeFileSync(join(dir, 'instruments.json'), JSON.stringify(ins, null, 2));
  const files = { sources: { sources: [src('src-sim-a', S_A), src('src-sim-x', S_X), src('src-sim-y', S_Y), src('src-sim-b', S_B)] }, applicability: { rules: [] }, claims: { claims: [] }, timeline: { events: [] } };
  for (const [n, b] of Object.entries(files)) writeFileSync(join(dir, `${n}.json`), JSON.stringify(b, null, 2));
  return dir;
}

/** One acquisition of the scenario into `root` (fresh or not), then assess: { store, report }. */
async function shadowWorld(root, dataDir, { seed = 1, shape = false } = {}) {
  const store = new SnapshotStore({ root });
  const w = scriptedWorld();
  w.set(S_A, { xhtml: eliDoc({ articles: [para(1), para(2)] }) });
  w.set(S_X, { xhtml: eliDoc({ articles: [para(1), S_NAMES_A] }) });
  w.set(S_Y, { xhtml: eliDoc({ articles: [para(1)] }) });
  w.set(S_B, { xhtml: eliDoc({ articles: [para(1)] }) });
  w.rows(S_A, 'relations', ['rel,celex,date', `amends,${S_X},`, `amends,${S_Y},`, `repeals,${S_Z},`, `corrects,${S_AC1},`, `corrects,${S_AC2},`, `corrects,${S_AC3},`, ...(shape ? [`cites,${S_X},`] : []), ''].join('\r\n'));
  w.rows(S_A, 'corrigenda', ['celex,eng', `${S_AC1},1`, `${S_AC2},0`, ''].join('\r\n'));
  w.rows(S_B, 'relations', ['rel,celex,date', `corrects,${S_BC},`, ''].join('\r\n'));
  const transport = new HttpTransport(MOCK_LIMITS, { request: w.responder });
  await acquire({ tracer: newTracer(seed), transport, records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb([S_A, S_X, S_Y, S_B]), all: true, mode: 'mock' });
  const { report } = await assess({ tracer: newTracer(seed + 100), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir, asOf: '0000-12-31', simulated: true });
  return { store, report };
}

const entryOf = (run, rel, celex) => run.entries.find((e) => e.rel === rel && e.celex === celex);

test('S7.3 · the shadow mode classifies each detection — A1 confirmed and composed, A1 held by criterion 1, M-1 flagged, A2 with an English expression, a corrigendum outside every class — and with the author\'s numbers undecided says NOT DETERMINED, never yes or no', async () => {
  /* the author's numbers, as §8 records them on 7 Dec 2026 («… the promotion criteria of the A0 stage», «… of the A1 stage») */
  assert.deepEqual(JSON.parse(JSON.stringify(SHADOW_POLICY)), { stable_runs: { A0: 4, A1: 4 }, cap_per_run: { A0: 10, A1: 3 }, halt_new: 20 });
  assert.deepEqual([PROMOTION_CRITERIA.A0.min_cases, PROMOTION_CRITERIA.A1.min_cases, PROMOTION_CRITERIA.A1.false_positives], [10, 20, 0]);

  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const run = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true });
  assert.equal(run.halted, false);

  const x = entryOf(run, 'amends', S_X);
  assert.equal(x.class, 'A1'); assert.equal(x.check, 'confirmed'); assert.equal(x.eligible, true); assert.equal(x.channels, 2);
  assert.equal(x.would_publish, null, 'eligible, but N is the author\'s: NOT DETERMINED');
  assert.match(x.why_not, /NOT DETERMINED/);
  const y = entryOf(run, 'amends', S_Y);
  assert.equal(y.class, 'A1'); assert.equal(y.eligible, false); assert.equal(y.would_publish, false); assert.match(y.why_not, /Criterion 1/);
  const z = entryOf(run, 'repeals', S_Z);
  assert.equal(z.class, 'A1'); assert.equal(z.check, 'source_unavailable'); assert.equal(z.would_publish, false);
  assert.deepEqual(z.flags, ['M-1'], 'a repeals edge beside an in-force status is flagged');
  const c1 = entryOf(run, 'corrects', S_AC1);
  assert.equal(c1.class, 'A2'); assert.equal(c1.english, 1); assert.equal(c1.eligible, true); assert.equal(c1.would_publish, null);
  const c2 = entryOf(run, 'corrects', S_AC2);
  assert.equal(c2.class, 'none'); assert.equal(c2.english, 0); assert.equal(c2.would_publish, false);
  const c3 = entryOf(run, 'corrects', S_AC3);
  assert.equal(c3.class, 'none'); assert.equal(c3.english, null, 'no row is not «no English expression»'); assert.match(c3.why, /not known/);
  assert.ok(!run.entries.some((e) => e.celex === S_BC), 'a coverage gap is not a detection the shadow classifies');
  assert.equal(run.counts.coverage_gaps, 1);

  for (const e of run.entries) assert.ok([true, false, null].includes(e.would_publish), 'three states, no other');
  const n = run.counts;
  for (const c of CLASSES) assert.equal(n.would_publish[c] + n.not_determined[c] + n.would_not[c], n.entries[c], `${c}: every entry counted once, NOT DETERMINED apart`);
  assert.equal(run.person_comparison.available, false);
  for (const e of run.entries) assert.equal(e.person, null, 'no person\'s decision exists to compare with');

  /* with the author's numbers, one run is never enough: N = 4 */
  const authors = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), simulated: true });
  assert.equal(entryOf(authors, 'amends', S_X).would_publish, false);
  assert.match(entryOf(authors, 'amends', S_X).why_not, /fewer than the author's 4/);

  /* promotion: a scripted run is never a real case, and without a person's verdict nothing is met */
  const p = promotionOf([authors]);
  assert.equal(p.A0.real_runs, 0); assert.equal(p.A0.met, false); assert.equal(p.A1.met, false);
  const realish = { ...authors, simulated: false, entries: authors.entries.map((e) => (e.class === 'A1' && e.eligible ? { ...e, would_publish: true } : e)) };
  const q = promotionOf([realish]);
  assert.equal(q.A1.cases, 1); assert.equal(q.A1.compared, 0); assert.equal(q.A1.met, false);
  assert.ok(q.A1.unmet.some((u) => /compared with a person's decision/.test(u)));
});

/* Track M automation S8 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: M-1, `repeals` beside a status»): a
   repeals edge is eligible for A1 only when the act it repeals already carries status:repealed, recorded by a person. The
   scenario's one confirmed, composed relation is turned into a repeals in a copy of the report; placeholders only. */
test('S8.3 · M-1: a confirmed, composed repeals is held beside any status but status:repealed, and eligible beside it', async () => {
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const asRepeals = structuredClone(report);
  const ch = asRepeals.changes.find((c) => c.rel === 'amends' && c.celex === S_X);
  assert.equal(ch.check, 'confirmed'); ch.rel = 'repeals';
  const held = entryOf(shadowRun({ report: asRepeals, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }), 'repeals', S_X);
  assert.equal(held.class, 'A1'); assert.deepEqual(held.flags, ['M-1']);
  assert.equal(held.eligible, false, 'beside status:in-force a repeals edge is held for a person');
  assert.equal(held.would_publish, false); assert.match(held.why, /M-1/); assert.match(held.why, /status:repealed/);
  /* the same, with a person having recorded the act as repealed: eligible, no flag */
  const ins = JSON.parse(readFileSync(join(dataDir, 'instruments.json'), 'utf8'));
  ins.instruments.find((i) => i.id === ch.subject).legislative_status = 'status:repealed';
  writeFileSync(join(dataDir, 'instruments.json'), JSON.stringify(ins, null, 2));
  const ok = entryOf(shadowRun({ report: asRepeals, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }), 'repeals', S_X);
  assert.equal(ok.eligible, true); assert.deepEqual(ok.flags, []); assert.equal(ok.would_publish, null, 'eligible; N is the author\'s: NOT DETERMINED');
  /* amends is unchanged */
  assert.equal(entryOf(shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }), 'amends', S_X).eligible, true);
});

/* Track M automation S8 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: the comparison with the person,
   A1»): composed[] carries the proposal_id — the key a person's decision is recorded under — and the A1 shadow entry carries
   it too. That it equals the DataProposal's own id is agent/maintenance/selftest.mjs's assertion. */
test('S8.4 · the join key: composed[] and the A1 shadow entry carry the proposal_id; nothing else changes', async () => {
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  assert.equal(report.composed.length, 1);
  const c = report.composed[0];
  assert.match(c.proposal_id ?? '', /^prop-edge-[0-9a-f]+$/);
  const run = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true });
  assert.equal(entryOf(run, 'amends', S_X).proposal_id, c.proposal_id);
  assert.equal(entryOf(run, 'amends', S_Y).proposal_id, null, 'nothing composed, no proposal to join');
  assert.equal(entryOf(run, 'amends', S_X).person, null, 'the key exists; a person\'s decision does not');
});

test('S7.3 · with numbers given (a fixture), stability gates publication: one run is not enough, two consecutive are; above the cap everything goes to a person; an anomaly halts the run', async () => {
  const dataDir = shadowData();
  const corpus = loadCorpus({ dir: dataDir });
  const root = tmp('shadow-store-');
  const first = await shadowWorld(root, dataDir, { seed: 1 });
  const r1 = shadowRun({ report: first.report, store: first.store, corpus, policy: FIXTURE_POLICY, simulated: true });
  assert.equal(entryOf(r1, 'amends', S_X).would_publish, false);
  assert.match(entryOf(r1, 'amends', S_X).why_not, /Stable in 1 consecutive run/);
  assert.equal(entryOf(r1, 'amends', S_X).new, true);

  const second = await shadowWorld(root, dataDir, { seed: 2 });
  const r2 = shadowRun({ report: second.report, store: second.store, corpus, previous: r1, policy: FIXTURE_POLICY, simulated: true });
  const x2 = entryOf(r2, 'amends', S_X);
  assert.equal(x2.new, false, 'the same change_id in the next run: not new');
  assert.equal(x2.streak, 2);
  assert.equal(x2.would_publish, true, 'stable in two runs, under the cap, no anomaly');
  assert.equal(entryOf(r2, 'corrects', S_AC1).would_publish, true, 'A2 answers to the A0 stage');
  assert.equal(entryOf(r2, 'amends', S_Y).would_publish, false, 'held by criterion 1 however stable');
  assert.deepEqual(r2.stability.new, []); assert.deepEqual(r2.stability.gone, []);
  assert.equal(r2.stability.compared_with, null, 'an unrecorded previous run has no id');

  const capped = shadowRun({ report: second.report, store: second.store, corpus, previous: r1, policy: { ...FIXTURE_POLICY, cap_per_run: { A0: 5, A1: 0 } }, simulated: true });
  assert.equal(entryOf(capped, 'amends', S_X).would_publish, false);
  assert.match(entryOf(capped, 'amends', S_X).why_not, /above the author's cap/);

  const halting = shadowRun({ report: second.report, store: second.store, corpus, previous: r1, policy: { ...FIXTURE_POLICY, halt_new: -1 }, simulated: true });
  assert.equal(halting.halted, true); assert.ok(halting.anomalies.some((a) => a.kind === 'too_many_new'));

  const shaped = await shadowWorld(tmp('shadow-store-'), dataDir, { shape: true });
  const r3 = shadowRun({ report: shaped.report, store: shaped.store, corpus, policy: FIXTURE_POLICY, simulated: true });
  assert.equal(r3.halted, true);
  assert.ok(r3.anomalies.some((a) => a.kind === 'source_shape'), 'a relation the query does not ask for: the source changed shape');
  for (const e of r3.entries) assert.equal(e.would_publish, false, 'a halted run publishes nothing');
});

test('S7.3 · A0: a confirmed amendment whose impact reaches a rule, provision or claim is an alert; a text that moved and reaches one is held, one channel', async () => {
  /* The impact graph is the repository's data/, built once per process (agent/detector/graph.mjs) — not the
     temporary data/ assess is given (S7 finding F-2, docs/MODE-2-DESIGN.md). So A0's rule is driven here with an
     impact entry in the shape assess emits, on the scenario's real report. */
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const x = report.changes.find((c) => c.celex === S_X);
  const withReach = { ...report, impacts: [{ change_id: x.change_id, assessment_id: 'imp-fixture', reaches: [{ node_id: 'clm-fixture', kind: 'claim', dataset: 'data/claims.json' }, { node_id: 'sim-a', kind: 'instrument', dataset: 'data/instruments.json' }] }],
    text_changes: [{ celex: S_A, snapshot_id: 'snap-fixture', comparison: 'text_changed', impact: { located: true, articles: [{ rules: ['rule-fixture'], claims: [], provisions: [] }] } }] };
  const run = shadowRun({ report: withReach, store, corpus: loadCorpus({ dir: dataDir }), policy: FIXTURE_POLICY, simulated: true });
  const a0 = run.entries.filter((e) => e.class === 'A0');
  assert.equal(a0.length, 2);
  const byChange = a0.find((e) => e.change_id === x.change_id);
  assert.deepEqual(byChange.reaches.map((r) => r.node_id), ['clm-fixture'], 'an instrument reached alone is not A0');
  /* 7 Dec 2026, S8: a claim is reached by no grant (§8, «… T4, the grants»), so an alert reaching only a claim is held;
     and a text alone is an eligible A0 (§8, «… Q-3, A0 from a text alone») — see «S8.3 · Q-3» below */
  assert.equal(byChange.eligible, false); assert.deepEqual(byChange.held_for_person, ['clm-fixture']);
  const byText = a0.find((e) => e.flags.includes('A0-text'));
  assert.equal(byText.eligible, true); assert.equal(byText.channels, 1);
  /* without the reach, no A0 at all — as on GH-1 (S6 §8, M-3) */
  assert.equal(shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), simulated: true }).entries.filter((e) => e.class === 'A0').length, 0);
});

/* Track M automation S8 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: Q-3, A0 from a text alone» and
   «… T4, the grants»): a text alone is an eligible A0, held to N like every A0; a claim is never reached by mode 2, so
   it is listed as held for a person, and an alert that reaches only claims is not eligible. Placeholders only. */
test('S8.3 · Q-3: an A0 from a text alone is eligible, flagged A0-text; a claim is held for a person in every A0', async () => {
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const x = report.changes.find((c) => c.celex === S_X);
  const run = (impacts, text_changes) => shadowRun({ report: { ...report, impacts, text_changes }, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }).entries.filter((e) => e.class === 'A0');
  const reach = (...r) => [{ change_id: x.change_id, assessment_id: 'imp-fixture', reaches: r.map(([node_id, kind]) => ({ node_id, kind })) }];
  const text = (articles) => [{ celex: S_A, snapshot_id: 'snap-fixture', comparison: 'text_changed', impact: { located: true, articles } }];
  /* by a relation: a rule and a claim — eligible on the rule, the claim held. (Until 7 Dec 2026 this read «a provision and
     a claim — eligible on the provision»; S9's row «provisions and the pre-rendered pages» holds provisions too: see S9.3.) */
  const [both] = run(reach(['rule-fixture', 'applicability_rule'], ['clm-fixture', 'claim']), []);
  assert.equal(both.eligible, true); assert.deepEqual(both.held_for_person, ['clm-fixture']); assert.equal(both.channels, 2);
  /* by a text: a rule — eligible, one channel, flagged, and held to N like every A0 */
  const [t] = run([], text([{ rules: ['rule-fixture'], claims: ['clm-fixture'], provisions: [] }]));
  assert.equal(t.eligible, true); assert.equal(t.channels, 1); assert.deepEqual(t.flags, ['A0-text']);
  assert.deepEqual(t.held_for_person, ['clm-fixture']); assert.equal(t.would_publish, null, 'eligible; N is the author\'s: NOT DETERMINED');
  /* by a text that reaches only claims — not eligible */
  const [onlyClaims] = run([], text([{ rules: [], claims: ['clm-fixture'], provisions: [] }]));
  assert.equal(onlyClaims.eligible, false); assert.equal(onlyClaims.would_publish, false); assert.match(onlyClaims.why, /claim/);
  /* the author's N = 4: one run is not enough for a text alone either */
  const authors = shadowRun({ report: { ...report, impacts: [], text_changes: text([{ rules: ['rule-fixture'], claims: [], provisions: [] }]) }, store, corpus: loadCorpus({ dir: dataDir }), simulated: true });
  const ta = authors.entries.find((e) => e.flags.includes('A0-text'));
  assert.equal(ta.would_publish, false); assert.match(ta.why_not, /fewer than the author's 4/);
});

test('S7.3 · the ledger: append-only and chained, the stability between consecutive recorded runs, the same assessment not appended twice, a rewritten or cut line refused — and nothing written outside the directory given', async () => {
  const dataDir = shadowData();
  const corpus = loadCorpus({ dir: dataDir });
  const root = tmp('shadow-store-');
  const parent = tmp('shadow-out-');
  const dir = join(parent, 'ledger');

  const first = await shadowWorld(root, dataDir, { seed: 1 });
  const a = recordShadow({ dir, run: shadowRun({ report: first.report, store: first.store, corpus, simulated: true, assessment_sha256: 'a'.repeat(64) }) });
  assert.equal(a.appended, true); assert.equal(a.run.sequence, 1); assert.equal(a.run.previous_sha256, null);
  const again = recordShadow({ dir, run: shadowRun({ report: first.report, store: first.store, corpus, simulated: true, assessment_sha256: 'a'.repeat(64) }) });
  assert.equal(again.appended, false, 'the same assessment is not recorded twice');

  const second = await shadowWorld(root, dataDir, { seed: 2 });
  const prev = readLedger(dir).runs.at(-1);
  const b = recordShadow({ dir, run: shadowRun({ report: second.report, store: second.store, corpus, previous: prev, simulated: true, assessment_sha256: 'b'.repeat(64) }) });
  assert.equal(b.run.sequence, 2);
  assert.equal(b.run.stability.compared_with, a.run.shadow_run_id);
  assert.equal(b.run.stability.same, b.run.entries.length, 'nothing changed in the world: every entry the same');
  assert.deepEqual([b.run.stability.changed, b.run.stability.new, b.run.stability.gone], [[], [], []]);
  const ledger = readLedger(dir);
  assert.equal(ledger.ok, true); assert.equal(ledger.runs.length, 2);
  assert.deepEqual(readdirSync(parent), ['ledger'], 'nothing outside the directory given');
  assert.deepEqual(readdirSync(dir).sort(), [...SHADOW_FILES].sort());
  assert.match(readFileSync(join(dir, 'shadow.md'), 'utf8'), /Nothing was published/);

  const path = join(dir, LEDGER_FILE);
  const good = readFileSync(path, 'utf8');
  writeFileSync(path, good.replace('"sequence":1', '"sequence":7'));
  assert.equal(readLedger(dir).ok, false, 'a rewritten line is refused');
  assert.throws(() => recordShadow({ dir, run: b.run }), /does not verify/);
  writeFileSync(path, good.split('\n')[1] + '\n');
  assert.ok(readLedger(dir).errors.some((e) => /does not chain/.test(e)), 'a removed line breaks the chain');
  writeFileSync(path, good.slice(0, -10));
  assert.ok(readLedger(dir).errors.some((e) => /partial/.test(e)), 'a cut line is named');
});

test('S7.3 · the CLIs end to end: assess writes assessment.json, shadow reads it with the store and writes its directory only — on the real data/, which stays byte-identical', async () => {
  const root = tmp('shadow-cli-store-');
  await mockRun(root, 1);
  const out = tmp('shadow-cli-out-');
  const records = tmp('shadow-cli-records-');
  execFileSync(process.execPath, [join(HERE, 'assess.mjs'), '--root', root, '--out', out, '--as-of', '2000-01-01', '--simulated', '--records', records], { cwd: REPO, stdio: 'pipe' });
  const dir = join(tmp('shadow-cli-ledger-'), 'l');
  const said = execFileSync(process.execPath, [join(HERE, 'shadow.mjs'), '--assessment', join(out, 'assessment.json'), '--root', root, '--dir', dir], { cwd: REPO, encoding: 'utf8' });
  assert.match(said, /Nothing was published/); assert.match(said, /appended to/);
  const twice = execFileSync(process.execPath, [join(HERE, 'shadow.mjs'), '--assessment', join(out, 'assessment.json'), '--root', root, '--dir', dir], { cwd: REPO, encoding: 'utf8' });
  assert.match(twice, /not appended: the same assessment/);
  assert.equal(readLedger(dir).runs.length, 1);
  assert.deepEqual(dataFiles(), DATA_BEFORE);
});

test('S7.3 · the shadow module publishes nothing: no write but its directory, no request, no dispatcher, no git', () => {
  const src = readFileSync(join(HERE, 'shadow.mjs'), 'utf8');
  assert.doesNotMatch(src, /fetch\(|HttpTransport|child_process|execFile|spawn\(|dispatchers\.mjs|last_verified\s*[:=]|attestation\s*[:=]/);
  const writes = src.match(/(writeFileSync|appendFileSync|mkdirSync)\(([^,)]+)/g) ?? [];
  for (const w of writes) assert.match(w, /\(join\(dir|\(dir/, `every write is under the directory given: ${w}`);
});

/* Track M automation S9 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S8: the comparison with the person, A0 and
   A2» — the design — and «Track M automation S9: where the review ledger lives»): the review ledger. A person's verdict, one
   line per shadow key, chained; an agent, the pipeline, a bot or a SIMULATED name refused at write and at read. Placeholders
   only: the names below are fixtures of a person, not people. */
test('S9.2 · the review ledger: a person\'s verdict per key, chained; an agent, a bot, a SIMULATED name, an unknown key, an A1 «upheld», a second verdict refused', async () => {
  const { recordReview, readReviews, notAPerson, REVIEW_FILE, REVIEWABLE_CLASSES } = await import('../review/review.mjs');
  assert.deepEqual([...REVIEWABLE_CLASSES], ['A0', 'A2', 'A1'], 'A1 since S10.2, for a pull request closed unmerged');
  const dataDir = shadowData();
  const dataBefore = readdirSync(dataDir).map((f) => sha(readFileSync(join(dataDir, f))));
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const shadowDir = tmp('shadow-ledger-');
  const { run } = recordShadow({ dir: shadowDir, run: shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }) });
  const a2 = entryOf(run, 'corrects', S_AC1);
  const a1 = entryOf(run, 'amends', S_X);
  assert.equal(a2.class, 'A2'); assert.equal(a1.class, 'A1');
  const dir = tmp('review-');
  const rec = (o) => recordReview({ dir, shadowDir, now: () => '0000-12-31T00:00:00.000Z', ...o });

  for (const by of ['legal-verifier', 'orchestrator', 'human', 'SIMULATED: reviewer', '', '  ', 'github-actions[bot]', 'regulatory-maintenance']) {
    assert.ok(notAPerson(by), `"${by}" is not a person's name`);
    assert.throws(() => rec({ key: a2.key, outcome: 'upheld', decided_by: by }), /refused/);
  }
  assert.throws(() => rec({ key: a2.key, outcome: 'maybe', decided_by: 'Placeholder Person' }), /outcome/);
  assert.throws(() => rec({ key: 'A2|rchg-0000', outcome: 'upheld', decided_by: 'Placeholder Person' }), /no recorded shadow run holds/);
  assert.throws(() => rec({ key: a1.key, outcome: 'upheld', decided_by: 'Placeholder Person' }), /upheld by a decision in the decision ledger/, 'an A1 case is upheld by a decision, never here (S10.2)');
  assert.ok(!existsSync(join(dir, REVIEW_FILE)), 'nothing written by a refusal');

  const line = rec({ key: a2.key, outcome: 'upheld', decided_by: 'Placeholder Person', note: 'a fixture' });
  assert.match(line.review_id, /^rev-[0-9a-f]{16}$/);
  assert.deepEqual([line.class, line.outcome, line.decided_by, line.shadow_run_id, line.sequence, line.previous_sha256], ['A2', 'upheld', 'Placeholder Person', run.shadow_run_id, 1, null]);
  assert.throws(() => rec({ key: a2.key, outcome: 'refused', decided_by: 'Another Placeholder' }), /already stands/);
  let led = readReviews(dir);
  assert.equal(led.ok, true); assert.equal(led.byKey.size, 1); assert.equal(led.refused.length, 0);

  /* a line written straight into the file, chained correctly, naming an agent: the chain holds, the verdict is not honoured */
  const forged = { schema: 'mode2-review-v1', key: 'A0|rchg-forged', class: 'A0', outcome: 'upheld', decided_by: 'implementation-qa', read_at: '0000-12-31T00:00:00.000Z', shadow_run_id: null, note: null, previous_sha256: led.last_sha256, sequence: 2 };
  appendFileSync(join(dir, REVIEW_FILE), `${JSON.stringify({ review_id: `rev-${sha(JSON.stringify(forged)).slice(0, 16)}`, ...forged })}\n`);
  led = readReviews(dir);
  assert.equal(led.ok, true, 'the chain is intact: the refusal is of the name, at read');
  assert.equal(led.byKey.has('A0|rchg-forged'), false);
  assert.match(led.refused[0].why.join(' '), /capability register/);

  /* a rewritten line breaks the chain, and nothing more is appended */
  const lines = readFileSync(join(dir, REVIEW_FILE), 'utf8').split('\n');
  writeFileSync(join(dir, REVIEW_FILE), [lines[0].replace('"upheld"', '"refused"'), ...lines.slice(1)].join('\n'));
  assert.equal(readReviews(dir).ok, false);
  assert.throws(() => rec({ key: a2.key, outcome: 'upheld', decided_by: 'Placeholder Person' }), /does not verify/);

  assert.deepEqual(readdirSync(dataDir).map((f) => sha(readFileSync(join(dataDir, f)))), dataBefore, 'data/ of the world untouched');
  assert.deepEqual(readdirSync(dir), [REVIEW_FILE], 'the review ledger writes its file and nothing else');
});

test('S9.2 · the join: shadowRun attaches a verdict to an A0/A2 entry by key and never to A1; promotionOf joins the ledger at report time, and a refusal fails the A0 stage', async () => {
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const corpus = loadCorpus({ dir: dataDir });
  const bare = shadowRun({ report, store, corpus, policy: UNDECIDED_POLICY, simulated: true });
  const a2 = entryOf(bare, 'corrects', S_AC1);
  const a1 = entryOf(bare, 'amends', S_X);
  const verdict = (key, outcome = 'upheld') => ({ review_id: `rev-${sha(key).slice(0, 16)}`, key, class: key.split('|')[0], outcome, decided_by: 'Placeholder Person', read_at: '0000-12-31T00:00:00.000Z' });
  const reviews = new Map([[a2.key, verdict(a2.key)], [a1.key, verdict(a1.key)]]);
  const joined = shadowRun({ report, store, corpus, policy: UNDECIDED_POLICY, simulated: true, reviews });
  assert.deepEqual(entryOf(joined, 'corrects', S_AC1).person, { outcome: 'upheld', decided_by: 'Placeholder Person', read_at: '0000-12-31T00:00:00.000Z', review_id: reviews.get(a2.key).review_id });
  assert.equal(entryOf(joined, 'amends', S_X).person, null, 'A1 is never joined to the review ledger');
  assert.equal(joined.person_comparison.available, true);
  assert.equal(bare.person_comparison.available, false);

  /* ten A0-stage cases that would have published in a real run: the person's verdicts decide, and only they */
  const keys = Array.from({ length: 10 }, (_, i) => `A0|rchg-placeholder-${i}`);
  const realRun = { simulated: false, entries: keys.map((key) => ({ key, class: 'A0', would_publish: true, person: null })) };
  assert.equal(promotionOf([realRun]).A0.met, false, 'no verdict: not met');
  const upheld = new Map(keys.map((k) => [k, verdict(k)]));
  const p = promotionOf([realRun], PROMOTION_CRITERIA, upheld);
  assert.equal(p.A0.compared, 10); assert.equal(p.A0.met, true, 'ten real cases, each read by a person, none refused: the criteria — and still not a switch');
  const oneRefused = new Map(upheld); oneRefused.set(keys[3], verdict(keys[3], 'refused'));
  const q = promotionOf([realRun], PROMOTION_CRITERIA, oneRefused);
  assert.equal(q.A0.refused, 1); assert.equal(q.A0.met, false);
  assert.equal(promotionOf([{ ...realRun, simulated: true }], PROMOTION_CRITERIA, upheld).A0.met, false, 'a scripted run is never a real case');
  assert.equal(promotionOf([realRun], PROMOTION_CRITERIA, upheld).A1.compared, 0, 'the review ledger never compares A1');
});

test('S9.2 · the review module writes only its file: no request, no git, no data/, no dispatcher; its directory is never-automatic', async () => {
  const src = readFileSync(join(HERE, '..', 'review', 'review.mjs'), 'utf8');
  assert.doesNotMatch(src, /fetch\(|HttpTransport|child_process|execFile|spawn\(|dispatchers\.mjs|last_verified\s*[:=]|attestation\s*[:=]|loadCorpus/);
  /* S10.2 (7 Dec 2026; §8, «Track M automation S10: «refused», and the join …»): a correction is read against the edge in
     data/, so one file of data/ is named — data/instruments.json, read and never written; no other data/ path */
  assert.deepEqual([...src.matchAll(/join\([^)]*'data'[^)]*\)/g)].map((m) => m[0]), ["join(REPO_ROOT, 'data', 'instruments.json')"]);
  assert.match(src, /readFileSync\(instrumentsPath/);
  const writes = src.match(/(writeFileSync|appendFileSync|mkdirSync)\(([^,)]+)/g) ?? [];
  for (const w of writes) assert.match(w, /\(join\(dir|\(dir/, `every write is under the directory given: ${w}`);
  const { NEVER_AUTOMATIC_PATHS } = await import('../../policy/governance.mjs');
  assert.ok(NEVER_AUTOMATIC_PATHS.some(([n]) => n === 'agent/maintenance/review/'));
});

/* Track M automation S10 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S10: «refused», and the join with
   `promotionOf` for A1»): a person's decision on an A1 case, joined at report time. Placeholders only: no decision here
   is a person's, and the keys, proposal ids and edges are fixtures. */
test('S10.2 · the A1 join: a decision by proposal_id, a refusal in either ledger, a correction apart, nothing yet when not merged — promotionOf counts only what a person decided', async () => {
  const { a1Verdicts, recordReview, readReviews, sameEdge } = await import('../review/review.mjs');
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const run = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true });
  const c = report.composed[0];
  assert.deepEqual(entryOf(run, 'amends', S_X).edge, { id: c.edge_id, from: c.from, to: c.to, kind: c.kind, at: c.at }, 'the A1 entry carries the edge as composed');
  assert.equal(entryOf(run, 'amends', S_Y).edge, null, 'nothing composed, no edge');

  /* twenty real A1 cases that would have published, each with its proposal and its composed edge */
  const n = 20;
  const cases = Array.from({ length: n }, (_, i) => ({ key: `A1|rchg-placeholder-${i}`, class: 'A1', would_publish: true, person: null, proposal_id: `prop-edge-placeholder-${i}`, edge: { id: `rel-p-${i}`, from: 'sim-x', to: 'sim-a', kind: 'rel-kind:amends', at: 'art-2' } }));
  const runs = [{ simulated: false, shadow_run_id: 'shd-placeholder', entries: cases }];
  const edgeOf = (e, over = {}) => ({ id: e.edge.id, from: e.edge.from, to: e.edge.to, kind: e.edge.kind, sources: [{ source_id: 'src-sim-x', supports: 'supports:direct', locator: e.edge.at }], last_verified: '0000-12-31', ...over });
  const edges = new Map(cases.map((e) => [e.edge.id, edgeOf(e)]));
  const decide = (e, outcome, over = {}) => ({ approval_id: `appr-${e.proposal_id}`, proposal_id: e.proposal_id, outcome, decided_by: 'Placeholder Person', decided_at: '0000-12-31T00:00:00.000Z', ...over });
  const granted = cases.map((e) => decide(e, 'granted'));

  assert.equal(promotionOf(runs).A1.met, false, 'no join: compared with nothing');
  let v = a1Verdicts({ runs, decisions: granted, edges });
  assert.equal(v.size, n);
  let p = promotionOf(runs, PROMOTION_CRITERIA, null, v);
  assert.deepEqual([p.A1.cases, p.A1.compared, p.A1.refused, p.A1.corrections, p.A1.met], [n, n, 0, 0, true], 'twenty granted, each edge in data/ as composed: the criteria — and still not a switch');
  assert.equal(sameEdge(cases[0].edge, edgeOf(cases[0], { last_verified: null, verification_note: 'read by a person' })), true, 'what a person adds by reading is not a correction');

  /* a denied decision is a refusal, whichever decision came first: the latest per proposal is read */
  v = a1Verdicts({ runs, decisions: [...granted, decide(cases[1], 'denied')], edges });
  assert.deepEqual([v.get(cases[1].key).outcome, v.get(cases[1].key).via], ['refused', 'decision']);
  p = promotionOf(runs, PROMOTION_CRITERIA, null, v);
  assert.deepEqual([p.A1.refused, p.A1.met], [1, false]);

  /* granted, but the merged edge edited: a correction, apart — neither upheld nor refused, and not a case compared */
  const edited = new Map(edges); edited.set(cases[2].edge.id, edgeOf(cases[2], { kind: 'rel-kind:repeals' }));
  v = a1Verdicts({ runs, decisions: granted, edges: edited });
  p = promotionOf(runs, PROMOTION_CRITERIA, null, v);
  assert.deepEqual([v.get(cases[2].key).outcome, p.A1.corrections, p.A1.compared, p.A1.refused, p.A1.met], ['correction', 1, n - 1, 0, false]);
  const moved = new Map(edges); moved.set(cases[2].edge.id, edgeOf(cases[2], { sources: [{ source_id: 'src-sim-x', locator: 'art-3' }] }));
  assert.equal(a1Verdicts({ runs, decisions: granted, edges: moved }).get(cases[2].key).outcome, 'correction', 'the locator unit edited');

  /* granted, not merged: nothing yet */
  const absent = new Map(edges); absent.delete(cases[3].edge.id);
  assert.equal(a1Verdicts({ runs, decisions: granted, edges: absent }).has(cases[3].key), false);

  /* a simulated decision, or one an agent or a bot wrote, is not read */
  const fakes = [decide(cases[4], 'granted', { provenance: 'simulated' }), decide(cases[5], 'granted', { decided_by: 'SIMULATED: reviewer' }), decide(cases[6], 'granted', { decided_by: 'implementation-qa' }), decide(cases[7], 'granted', { decided_by: 'github-actions[bot]' })];
  v = a1Verdicts({ runs, decisions: fakes, edges });
  assert.equal(v.size, 0, 'none of them is a person\'s decision');

  /* a pull request closed unmerged: the person records «refused» on the A1 key; it wins over a granted decision */
  const shadowDir = tmp('shadow-a1-ledger-');
  const { run: recorded } = recordShadow({ dir: shadowDir, run });
  const a1 = entryOf(recorded, 'amends', S_X);
  const dir = tmp('review-a1-');
  recordReview({ key: a1.key, outcome: 'refused', decided_by: 'Placeholder Person', note: 'closed unmerged (a fixture)', dir, shadowDir, now: () => '0000-12-31T00:00:00.000Z' });
  const byKey = readReviews(dir).byKey;
  const both = a1Verdicts({ runs: [recorded], decisions: [{ ...decide({ proposal_id: a1.proposal_id }, 'granted') }], byKey, edges: new Map([[a1.edge.id, { id: a1.edge.id, from: a1.edge.from, to: a1.edge.to, kind: a1.edge.kind, sources: [{ locator: a1.edge.at }] }]]) });
  assert.deepEqual([both.get(a1.key).outcome, both.get(a1.key).via], ['refused', 'review'], 'a refusal in either ledger is a refusal');
  assert.equal(promotionOf([recorded], PROMOTION_CRITERIA, null, both).A1.compared, 0, 'a scripted run is never a real case, whatever was decided');
});

/* Track M automation S10 (7 Dec 2026; §8, «Track M automation S10: M-2, built as measured»): the relating act of an A1
   candidate, retrieved on demand. Placeholders only, on .invalid hosts. */
test('S10.3 · M-2: the relating act of this run\'s A1 candidate is retrieved on demand — manifestation only — so the naming check can confirm it; a failed one leaves it held and halts nothing', async () => {
  const { relatingActsOf } = await import('../../cellar/acquire.mjs');
  const S_W = '30000R0196';
  const dataDir = shadowData();
  const root = tmp('m2-store-');
  const store = new SnapshotStore({ root });
  const w = scriptedWorld();
  w.set(S_A, { xhtml: eliDoc({ articles: [para(1), para(2)] }) });
  w.set(S_X, { xhtml: eliDoc({ articles: [para(1), S_NAMES_A] }) });
  w.fail(S_W, 404);
  w.rows(S_A, 'relations', ['rel,celex,date', `amends,${S_X},`, `repeals,${S_W},`, `corrects,${S_AC1},`, ''].join('\r\n'));
  /* the watchlist holds A alone: X and W are not acts data/ cites */
  const out = await acquire({ tracer: newTracer(1), transport: new HttpTransport(MOCK_LIMITS, { request: w.responder }), records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb([S_A]), all: true, mode: 'mock' });
  assert.deepEqual(out.relating.sort(), [S_W, S_X].sort(), 'the two relating acts of amends/repeals rows; a corrigendum is not a relating act');
  const sentFor = (c) => w.sent.filter((x) => x.url.includes(encodeURIComponent(c)) || x.url.includes(`"${c}"`) || x.url.includes(`/celex/${c}`));
  assert.ok(out.snapshots.some((x) => x.kind === 'manifestation' && x.celex === S_X), 'X\'s text is in the store');
  assert.equal(out.snapshots.filter((x) => x.kind === 'sparql' && x.celex === S_X).length, 0, 'no SPARQL question for a relating act');
  assert.ok(sentFor(S_X).every((x) => x.url.includes('/resource/celex/')), 'only its manifestation was asked for');
  assert.equal(sentFor(S_AC1).length, 0, 'the corrigendum is never fetched');
  const gap = store.readRun(out.run_id).gaps.find((g) => g.celex === S_W);
  assert.equal(gap?.on_demand, 'M-2', 'W\'s failure is a gap of its own kind');
  /* assess and shadow: X confirmed by its text; W held by criterion 1; nothing halted */
  const { report } = await assess({ tracer: newTracer(101), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir, asOf: '0000-12-31', simulated: true });
  const shadow = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true });
  const x = entryOf(shadow, 'amends', S_X);
  assert.deepEqual([x.check, x.eligible], ['confirmed', true], 'the second channel ran: before M-2 it was source_unavailable');
  assert.equal(entryOf(shadow, 'repeals', S_W).check, 'source_unavailable');
  assert.equal(shadow.halted, false, 'an M-2 retrieval that failed halts nothing');
  assert.ok(report.retrieval_gaps.some((g) => g.celex === S_W && g.on_demand === 'M-2'), 'and it is still reported');
  /* a relation data/ already records as an edge has no candidate, so no fetch */
  const db = { instruments: { instruments: [{ id: 'sim-a', celex: S_A, sources: [] }], relationships: [] } };
  const rows = [{ rel: 'amends', celex: S_X, date: null }];
  assert.deepEqual(relatingActsOf({ db, answers: [{ celex: S_A, rows, snapshot_id: 'snap-x' }] }).map((e) => e.celex), [S_X]);
  assert.deepEqual(relatingActsOf({ db, answers: [{ celex: S_A, rows, snapshot_id: 'snap-x' }], retrieved: new Set([S_X]) }), [], 'already retrieved this run');
  const recorded = { instruments: { instruments: [{ id: 'sim-a', celex: S_A, sources: [] }, { id: 'sim-x', celex: S_X, sources: [] }], relationships: [{ id: 'e', from: 'sim-x', to: 'sim-a', kind: 'rel-kind:amends' }] } };
  assert.deepEqual(relatingActsOf({ db: recorded, answers: [{ celex: S_A, rows, snapshot_id: 'snap-x' }] }), [], 'recorded as an edge: not a candidate');
});

/* Track M automation S10 (7 Dec 2026; §8, «Track M automation S10: Q-4, the revert, read against §0a»): a published machine
   edge read against each run. Placeholders only: the edges and their machine records are fixtures; nothing is removed. */
test('S10.4 · Q-4: a machine edge whose relating text moved and no longer names the act is contradicted; one whose row is gone goes to the queue; neither removes anything', async () => {
  const { contradictionsOf, machineEdges } = await import('./contradiction.mjs');
  const { reviewQueue } = await import('../review/review.mjs');
  const dir = tmp('q4-data-');
  const url = (c) => `https://${MOCK_HOST}/resource/celex/${c}`;
  const inst = (id, celex) => ({ id, aliases: [], celex, short_name: id.toUpperCase(), full_name: `Simulated act ${id}: a fixture`, kind: 'kind:regulation', scope_class: 'scope:core', brief_part: null, legislative_status: 'status:in-force', status_as_of: '0000-12-31', status_note: 'A fixture.', milestones: [], transposition: null, dna: null, provisions: [], claims: [], sources: [`src-${id}`], last_verified: '0000-12-31', legal_basis: null });
  const src = (id, celex) => ({ id: `src-${id}`, tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu', publisher_name: 'Simulated publisher', title: `Simulated text ${celex}: a fixture`, url: url(celex), url_status: 'url:live', published: '0000-12-31', accessed: '0000-12-31', language: 'en', note: 'A fixture.' });
  const machine = (from, to) => ({ id: `rel-${from}-${to}-amends`, from, to, kind: 'rel-kind:amends', symmetric: false, summary: 'A placeholder machine edge of the suite.', provisions: [], claims: [], sources: [{ source_id: `src-${from}`, supports: 'supports:direct', locator: 'art-2' }], last_verified: null, requires_verification: true, verification_note: 'A fixture.', machine_record: { class: 'A1', recorded_at: '0000-12-01', change_id: `rchg-placeholder-${from}`, verification_id: null } });
  const acts = [['sim-a', S_A], ['sim-x', S_X], ['sim-y', S_Y], ['sim-z', S_Z]];
  writeFileSync(join(dir, 'instruments.json'), JSON.stringify({ instruments: acts.map(([i, c]) => inst(i, c)), relationships: [machine('sim-x', 'sim-a'), machine('sim-y', 'sim-a'), machine('sim-z', 'sim-a')] }, null, 2));
  for (const [n, b] of Object.entries({ sources: { sources: acts.map(([i, c]) => src(i, c)) }, applicability: { rules: [] }, claims: { claims: [] }, timeline: { events: [] } })) writeFileSync(join(dir, `${n}.json`), JSON.stringify(b, null, 2));
  const corpus = loadCorpus({ dir });
  assert.equal(machineEdges(corpus.db).length, 3);

  /* two runs: X's Article 2 names A, then no longer does; A's answer holds the rows for X and Z, never for Y */
  const root = tmp('q4-store-');
  const store = new SnapshotStore({ root });
  const run = async (seed, xNames) => {
    const w = scriptedWorld();
    w.set(S_A, { xhtml: eliDoc({ articles: [para(1), para(2)] }) });
    w.set(S_X, { xhtml: eliDoc({ articles: [para(1), xNames ? S_NAMES_A : para(9)] }) });
    w.set(S_Y, { xhtml: eliDoc({ articles: [para(1), S_NAMES_A] }) });
    w.set(S_Z, { xhtml: eliDoc({ articles: [para(1), S_NAMES_A] }) });
    w.rows(S_A, 'relations', ['rel,celex,date', `amends,${S_X},`, `amends,${S_Z},`, ''].join('\r\n'));
    await acquire({ tracer: newTracer(seed), transport: new HttpTransport(MOCK_LIMITS, { request: w.responder }), records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb([S_A, S_X, S_Y, S_Z]), all: true, mode: 'mock' });
    return (await assess({ tracer: newTracer(seed + 100), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir: dir, asOf: '0000-12-31', simulated: true })).report;
  };
  const r1 = await run(1, true);
  const first = contradictionsOf({ db: corpus.db, store, report: r1, simulated: true });
  assert.deepEqual([first.checked, first.contradicted.length, first.gone.map((g) => g.edge_id), first.held.map((h) => h.edge_id).sort()], [3, 0, ['rel-sim-y-sim-a-amends'], ['rel-sim-x-sim-a-amends', 'rel-sim-z-sim-a-amends']], 'the first run: Y\'s row gone, X and Z held');
  const before = readFileSync(join(dir, 'instruments.json'));
  const r2 = await run(2, false);
  assert.ok(r2.text_changes.some((t) => t.celex === S_X), 'X\'s text moved in the second run');
  const shadow = shadowRun({ report: r2, store, corpus, policy: UNDECIDED_POLICY, simulated: true });
  const m = shadow.machine_edges;
  assert.deepEqual(m.contradicted.map((c) => c.edge_id), ['rel-sim-x-sim-a-amends'], 'a positive contradiction');
  assert.match(m.contradicted[0].why, /no longer names .* inside an Article/);
  assert.match(m.contradicted[0].why, /mode 2 removes nothing/);
  assert.deepEqual(m.gone.map((g) => g.edge_id), ['rel-sim-y-sim-a-amends'], 'an absence, reported');
  assert.deepEqual(m.held.map((h) => h.edge_id), ['rel-sim-z-sim-a-amends']);
  /* the queue: the contradiction first, then the absence, then the A0-stage cases */
  const q = reviewQueue([shadow], new Map());
  assert.deepEqual(q.slice(0, 2).map((c) => [c.key, c.class]), [['edge|rel-sim-x-sim-a-amends', 'A1-contradicted'], ['edge|rel-sim-y-sim-a-amends', 'A1-gone']]);
  assert.deepEqual(readFileSync(join(dir, 'instruments.json')), before, 'nothing removed: the removal is a person\'s');
  /* no answer for the related act: nothing is known, not «held» */
  const bare = new SnapshotStore({ root: tmp('q4-empty-') });
  assert.equal(contradictionsOf({ db: corpus.db, store: bare, report: { text_changes: [] }, simulated: true }).not_checked.length, 3);
  /* the real data/: no machine edge, nothing to read */
  assert.equal(machineEdges(loadCorpus().db).length, 0);
  const src2 = readFileSync(join(HERE, 'contradiction.mjs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(src2, /writeFileSync|appendFileSync|unlinkSync|fetch\(|child_process|execFile|dispatchers\.mjs/, 'pure: no write, no request, no git');
});

/* Track M automation S9 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9: provisions and the pre-rendered
   pages»): the A0 stage reaches rules only. A provision's page is pre-rendered (instruments/<id>/index.html) outside every
   eligible path, so an alert that reaches a provision is held for a person, as one reaching a claim is. Placeholders only. */
test('S9.3 · A0 reaches rules only: a provision is held for a person, by a relation and by a text', async () => {
  const { A0_REACHABLE } = await import('./shadow.mjs');
  assert.deepEqual([...A0_REACHABLE], ['applicability_rule']);
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-store-'), dataDir);
  const x = report.changes.find((c) => c.celex === S_X);
  const run = (impacts, text_changes) => shadowRun({ report: { ...report, impacts, text_changes }, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true }).entries.filter((e) => e.class === 'A0');
  const reach = (...r) => [{ change_id: x.change_id, assessment_id: 'imp-fixture', reaches: r.map(([node_id, kind]) => ({ node_id, kind })) }];
  const text = (articles) => [{ celex: S_A, snapshot_id: 'snap-fixture', comparison: 'text_changed', impact: { located: true, articles } }];
  const [prov] = run(reach(['prv-fixture', 'provision']), []);
  assert.equal(prov.eligible, false); assert.deepEqual(prov.held_for_person, ['prv-fixture']); assert.equal(prov.would_publish, false);
  assert.match(prov.why, /pre-rendered/);
  const [mixed] = run(reach(['prv-fixture', 'provision'], ['rule-fixture', 'applicability_rule'], ['clm-fixture', 'claim']), []);
  assert.equal(mixed.eligible, true); assert.deepEqual(mixed.held_for_person, ['clm-fixture', 'prv-fixture']);
  const [tp] = run([], text([{ rules: [], claims: [], provisions: ['prv-fixture'] }]));
  assert.equal(tp.eligible, false); assert.deepEqual(tp.held_for_person, ['prv-fixture']); assert.match(tp.why, /pre-rendered/);
  const [tm] = run([], text([{ rules: ['rule-fixture'], claims: ['clm-fixture'], provisions: ['prv-fixture'] }]));
  assert.equal(tm.eligible, true); assert.deepEqual(tm.held_for_person, ['clm-fixture', 'prv-fixture']);
});

/* Track M automation S9b (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9b: what a real shadow run needs, and the
   order», F-S9b-1): the tests above hand the shadow a text change built by hand, with its impact. The real path is assess →
   shadow, and assess used to hand over the planner's text_changes, which carry no impact and no snapshot_id — so an A0 from
   a text (Q-3) never appeared in a real run. Driven here end to end: an act acquired twice, its Article 2 changed between
   the two, a rule citing «Art. 2». Placeholders only; no stored text reaches the assessment. */
test('S9b.1 · F-S9b-1: a text that moved reaches the shadow through the real assess, with its reach and its snapshot — an A0-text entry, and no stored text in the assessment', async () => {
  const dataDir = shadowData();
  const app = JSON.parse(readFileSync(join(dataDir, 'applicability.json'), 'utf8'));
  app.rules = [{ id: 'sim-rule-a-art-2', sources: [{ source_id: 'src-sim-a', locator: 'Art. 2' }], last_verified: '0000-12-31' }];
  writeFileSync(join(dataDir, 'applicability.json'), JSON.stringify(app, null, 2));
  const MOVED = 'Placeholder sentence that moved between the two acquisitions. Not a legal text.';
  const store = new SnapshotStore({ root: tmp('shadow-text-') });
  const once = async (articles, seed) => {
    const w = scriptedWorld();
    w.set(S_A, { xhtml: eliDoc({ articles }) });
    await acquire({ tracer: newTracer(seed), transport: new HttpTransport(MOCK_LIMITS, { request: w.responder }), records: new MemoryRecordStore({ allowSimulated: true }), store, options: MOCK_OPTIONS, db: scenarioDb([S_A]), all: true, mode: 'mock' });
  };
  await once([para(1), para(2)], 11);
  await once([para(1), MOVED], 12);
  const { report } = await assess({ tracer: newTracer(113), records: new MemoryRecordStore({ allowSimulated: true }), store, dataDir, asOf: '0000-12-31', simulated: true });

  const [t] = report.text_changes;
  assert.equal(report.text_changes.length, 1, 'the detector saw the text move');
  assert.equal(t.celex, S_A);
  assert.equal(typeof t.snapshot_id, 'string', 'the snapshot the change was seen in is carried'); assert.ok(t.snapshot_id.length > 0);
  assert.equal(t.impact?.located, true);
  assert.deepEqual(t.impact.articles.map((a) => [a.key, a.rules]), [['art_2', ['sim-rule-a-art-2']]]);
  assert.ok(!JSON.stringify(report).includes('moved between the two acquisitions'), 'no byte of a stored text in the assessment');

  const run = shadowRun({ report, store, corpus: loadCorpus({ dir: dataDir }), policy: UNDECIDED_POLICY, simulated: true });
  const a0 = run.entries.filter((e) => e.class === 'A0');
  assert.equal(a0.length, 1);
  assert.deepEqual(a0[0].flags, ['A0-text']);
  assert.equal(a0[0].key, `A0|text|${S_A}|${t.snapshot_id}`);
  assert.equal(a0[0].eligible, true);
  assert.deepEqual(a0[0].reaches.map((r) => r.node_id), ['sim-rule-a-art-2']);
  assert.equal(a0[0].would_publish, null, 'eligible, and N undecided in this fixture: NOT DETERMINED');
  assert.ok(!JSON.stringify(run).includes('moved between the two acquisitions'), 'no byte of a stored text in the shadow run');
});

/* Track M automation S9b (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9b: the shadow ledger's durable home»):
   the branch shadow/ledger holds shadow-ledger.jsonl and nothing else, append-only, chained, real runs only. The runs here
   are the scenario's, relabelled `simulated: false` ONLY to drive the branch's guard on temporary repositories — a fixture,
   never a real case (promotionOf is not asked about them). */
test('S9b.3 · the shadow ledger\'s branch: one file, appended, chained, real runs only — the guard refuses everything else, and nothing is pushed', async () => {
  const { commitShadowLedger, guardShadowLedger, SHADOW_BRANCH } = await import('./shadow-branch.mjs');
  assert.equal(SHADOW_BRANCH, 'shadow/ledger');
  const dataDir = shadowData();
  const { store, report } = await shadowWorld(tmp('shadow-branch-store-'), dataDir);
  const corpus = loadCorpus({ dir: dataDir });
  const realRun = (assessment_sha256, prevDir, rep = report) => shadowRun({ report: { ...rep, simulated: false }, store, corpus, previous: readLedger(prevDir).runs.at(-1) ?? null, simulated: false, assessment_sha256 });
  const fresh = () => { const r = tmp('shadow-branch-repo-'); git(r, ['init', '-q', '-b', SHADOW_BRANCH]); return r; };

  /* the first commit, then an appended run; shadow.json and shadow.md stay untracked */
  const repo = fresh();
  recordShadow({ dir: repo, run: realRun('a1', repo) });
  const first = await commitShadowLedger({ repo, env: GIT_ENV });
  assert.equal(first.committed, true); assert.equal(first.base, null); assert.equal(first.guard.ok, true, JSON.stringify(first.guard.refused)); assert.equal(first.guard.appended, 1);
  assert.deepEqual(git(repo, ['ls-files']).split('\n'), [LEDGER_FILE], 'only the ledger is committed');
  recordShadow({ dir: repo, run: realRun('a2', repo) });
  const second = await commitShadowLedger({ repo, env: GIT_ENV });
  assert.equal(second.guard.ok, true, JSON.stringify(second.guard.refused)); assert.equal(second.base, first.head); assert.equal(second.guard.appended, 1);
  assert.equal(readLedger(repo).runs.at(-1).stability.previous, true, 'the second run compared with the first, read from the branch');
  /* the same assessment again: not appended, nothing committed */
  recordShadow({ dir: repo, run: realRun('a2', repo) });
  assert.equal((await commitShadowLedger({ repo, env: GIT_ENV })).committed, false);

  /* each refusal, on a commit made by hand over the second head */
  const refusedBy = async (mutate) => {
    const r = tmp('shadow-branch-bad-');
    git(r, ['clone', '-q', '--branch', SHADOW_BRANCH, repo, '.']);
    const base = git(r, ['rev-parse', 'HEAD']);
    mutate(r);
    git(r, ['add', '-A']); git(r, ['commit', '-q', '--allow-empty', '-m', 'planted']);
    const g = await guardShadowLedger({ repo: r, base, head: git(r, ['rev-parse', 'HEAD']) });
    assert.equal(g.ok, false, 'refused');
    return g.refused.map((x) => x.why).join(' | ');
  };
  const L = (r) => join(r, LEDGER_FILE);
  const lines = (r) => readFileSync(L(r), 'utf8').split('\n').filter(Boolean);
  assert.match(await refusedBy((r) => writeFileSync(join(r, 'shadow.json'), '{}\n')), /allowlist of one/, 'another file');
  assert.match(await refusedBy((r) => writeFileSync(L(r), `${lines(r).slice(1).join('\n')}\n`)), /not an append/, 'a line removed');
  assert.match(await refusedBy((r) => { const l = lines(r); l[0] = l[0].replace('"halted":false', '"halted":true'); writeFileSync(L(r), `${l.join('\n')}\n`); }), /not an append/, 'a line rewritten');
  assert.match(await refusedBy((r) => appendFileSync(L(r), '{"schema":"shadow-run-v1"')), /not whole lines|partial/, 'a partial line');
  assert.match(await refusedBy((r) => unlinkSync(L(r))), /status D/, 'the ledger deleted');
  assert.match(await refusedBy((r) => { unlinkSync(L(r)); symlinkSync('/etc/hostname', L(r)); }), /mode 120000|not an append/, 'a link');
  /* a scripted run appended — chained correctly, and still refused */
  assert.match(await refusedBy((r) => recordShadow({ dir: r, run: { ...shadowRun({ report, store, corpus, previous: readLedger(r).runs.at(-1), simulated: true, assessment_sha256: 'scripted' }) } })), /not a real run/, 'a simulated run');
  /* a line appended whose chain does not verify */
  assert.match(await refusedBy((r) => { const last = JSON.parse(lines(r).at(-1)); appendFileSync(L(r), `${JSON.stringify({ ...last, sequence: 99 })}\n`); }), /chain does not verify/, 'a forged line');

  /* nothing pushed: a remote the checkout could reach holds no ref */
  const remote = tmp('shadow-branch-remote-');
  git(remote, ['init', '-q', '--bare']);
  git(repo, ['remote', 'add', 'origin', remote]);
  recordShadow({ dir: repo, run: realRun('a3', repo) });
  assert.equal((await commitShadowLedger({ repo, env: GIT_ENV })).guard.ok, true);
  assert.equal(git(remote, ['for-each-ref']), '', 'commitShadowLedger never pushes');
  const src = readFileSync(join(HERE, 'shadow-branch.mjs'), 'utf8');
  assert.ok(!/['"]push['"]/.test(src), 'the module names no push');
  assert.ok(!/fetch\(|https?\.request|secrets\.|GITHUB_TOKEN/.test(src), 'no request, no token');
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
