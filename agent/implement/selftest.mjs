/* ============================================================
   agent/implement/selftest.mjs — Agent 9's suite

     node --test agent/implement/selftest.mjs

   SESSION 18 names eight regression tests. They are the eight
   sections below, in its order, each labelled with the requirement
   it discharges. Everything else here supports one of them.

   THE SANDBOX. The tests that actually apply an edit do it in a
   throwaway git repository under the OS temp directory, never in
   this one. That is not squeamishness: `apply.mjs` refuses to open a
   change context on a dirty path, and a suite that wrote to the real
   tree would make its own second run fail. The sandbox is a real git
   repo with a real commit, so `openContext` and `rollback` are
   exercised against real git rather than a mock of it — a rollback
   verified against a fake `git` is a rollback nobody has tested.

   EVERY FIXTURE IS `simulated: true`, and the record store used here
   refuses to treat a simulated record as actionable. No proposal in
   this file asserts anything about EU law.
   ============================================================ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  deriveApproval, recordDecision, readLedger, readAgentRecords, proposalFingerprint,
  SelfApprovalRefused, UnknownProposal, IMPLEMENTABLE, APPROVAL_STATES,
} from './ledger.mjs';
import { preflight, GATES } from './preflight.mjs';
import {
  permittedFiles, enforceScope, NEVER_WRITABLE, LEGAL_RECORD_PATHS,
  requiresBrowserQA, touchesLegalRecord,
} from './scope.mjs';
import {
  boundaryCheck, scanSecrets, controlPlaneExposure, publicSurface,
  isWebsiteAsset, classifyHit, CONTROL_PLANE_DIRS,
} from './boundary.mjs';
import { refusal } from '../../tools/pages-artifact.mjs';
import { readBaseline, compare, VALIDATORS } from './baseline.mjs';
import { verdictFor, blockingFindings, parseValidator, runBrowserCheck, runBoundaryCheck, runValidators, AGENT_SUITES } from './checks.mjs';
import { openContext, applyOperation, applyProposal, rollback, ApplyRefused, countOccurrences } from './apply.mjs';
import { validate } from '../schemas/validate.mjs';
import { REQUIRED_VALIDATORS } from '../schemas/types.mjs';
import { policyRefusalBefore } from './implementer.mjs';
import { evaluate as evaluatePolicy } from '../policy/engine.mjs';
import { DEFAULT_POLICY } from '../policy/categories.mjs';
import { MEASURED_CONDITIONS } from '../autonomy/cycle.mjs';
import { NOT_WAIVABLE_BY_APPROVAL, validatorsPass } from '../policy/conditions.mjs';

/* ---------------------------------------------------------- fixtures */

const NOW = '2026-09-03T12:00:00Z';

/** A minimal, VALID ImplementationProposal. Built rather than
 *  imported so a test can bend one field at a time and see which
 *  gate objects. */
function implementationProposal(over = {}) {
  const base = {
    contract: 'ImplementationProposal',
    contract_version: 1,
    agent: 'test-producer',
    created_at: NOW,
    affected_entities: [{ kind: 'tool', id: null, path: 'tools/example.mjs', field: null, note: null }],
    evidence: [{
      evidence_id: 'ev-1', kind: 'repository_file', source_id: null, url: null,
      locator: 'tools/example.mjs:1', title: null, publisher: null,
      quote: 'const OLD = 1;', retrieved_at: NOW, checksum: null, supports: 'supports:direct',
      /* Matches the record: the contract refuses simulated evidence
         on a record that is not itself marked simulated, so a
         fixture can never read as research. */
      role: 'unresolved', simulated: false,
    }],
    epistemic: {
      fact: [{ field: 'files', statement: 'tools/example.mjs contains "const OLD = 1;"', evidence_refs: ['ev-1'] }],
      inference: [], interpretation: [], unresolved: [],
    },
    trace_ref: null,
    /* NOT simulated, and the reason is a property worth stating.
       `preflight` validates with { allowSimulated: false }, because a
       simulated record is never actionable — the test below asserts
       that directly. So a fixture used to exercise the gates has to
       be a real record. It is safe to make one here because it
       asserts NOTHING about EU law: its subject is a file called
       tools/example.mjs that exists only inside a temp directory. */
    simulated: false,
    proposal_id: 'prop-test-000000000001',
    reason: 'a fixture, so the gates can be exercised against a proposal that is otherwise complete',
    confidence: 0.9,
    risk: 'low',
    autonomy_class: 'review_required',
    proposed_change: {
      summary: 'change OLD from 1 to 2 in tools/example.mjs',
      operations: [{ op: 'modify', target: 'tools/example.mjs', current: 'const OLD = 1;', proposed: 'const OLD = 2;', rationale: 'the fixture edit' }],
      scope_note: 'nothing else',
    },
    validation_requirements: REQUIRED_VALIDATORS.map((v) => ({
      check: v, command: `node ${v}`, expected: 'the recorded baseline in docs/CURRENT-ARCHITECTURE.md §12', why: 'AGENTS.md requires all four',
    })),
    rollback_plan: {
      method: 'restore_from_commit', steps: ['git checkout HEAD -- tools/example.mjs'],
      verification: 'the file hashes back to its pre-change sha256', irreversible_reason: null,
    },
    files: ['tools/example.mjs'], modules: [], new_dependencies: [],
    adds_build_step: false, adds_fetch_call: false, fetch_modules: [],
    tests_added: [],
    validator_impact: { baseline_ref: 'docs/CURRENT-ARCHITECTURE.md §12', expected_new_errors: 0, expected_new_warnings: 0, justification: null },
  };
  return { ...base, ...over };
}

function approvalRequest(proposalId, over = {}) {
  return {
    contract: 'ApprovalRequest', contract_version: 1,
    agent: 'test-producer', created_at: NOW,
    affected_entities: [], evidence: [],
    epistemic: { fact: [], inference: [], interpretation: [], unresolved: [] },
    trace_ref: null, simulated: true,
    approval_id: `appr-test-${proposalId.slice(-6)}`,
    proposal_ids: [proposalId],
    tier: 'amber',
    requested_of: 'the repository author',
    why_human_required: 'a fixture',
    what_to_check: ['that this is a fixture'],
    risk_if_wrong: 'low',
    consequence_if_wrong: 'nothing; it is a fixture',
    expires_at: null,
    state: 'requested',
    decision: null,
    ...over,
  };
}

/** A record set and a ledger, both in memory. `deriveApproval` and
 *  `preflight` both take them, which is what lets every gate be
 *  tested without writing a file. */
function world({ proposals = [], approvals = [], decisions = [] } = {}) {
  const byId = new Map();
  for (const p of proposals) byId.set(p.proposal_id, p);
  for (const a of approvals) byId.set(a.approval_id, a);
  return {
    records: { byId, approvalRequests: approvals, traces: ['test'] },
    ledger: { decisions, malformed: [], path: '(memory)' },
  };
}

function grantFor(proposal, by = 'a named person') {
  return {
    ledger_version: 1,
    approval_id: `appr-test-${proposal.proposal_id.slice(-6)}`,
    proposal_id: proposal.proposal_id,
    proposal_contract: proposal.contract,
    proposal_agent: proposal.agent,
    proposal_sha256: proposalFingerprint(proposal),
    outcome: 'granted',
    decided_at: NOW,
    decided_by: by,
    note: null,
    what_was_asked: ['that this is a fixture'],
    risk_if_wrong: 'low',
  };
}

/** A throwaway git repository with one committed file. */
function sandbox(files = { 'tools/example.mjs': 'const OLD = 1;\n' }) {
  const dir = mkdtempSync(join(tmpdir(), 'implement-qa-'));
  const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '-q', '-b', 'feature');
  git('config', 'user.email', 'suite@example.invalid');
  git('config', 'user.name', 'suite');
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(dir, p.split('/').slice(0, -1).join('/') || '.'), { recursive: true });
    writeFileSync(join(dir, p), body, 'utf8');
  }
  git('add', '-A');
  git('commit', '-qm', 'fixture');
  return { dir, git, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/* ============================================================
   REQUIREMENT 1 · unapproved proposals cannot be implemented
   ============================================================ */

test('R1 · a proposal with no decision is "pending", and pending is never implementable', () => {
  const p = implementationProposal();
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)] });
  const a = deriveApproval(p.proposal_id, w);
  assert.equal(a.state, 'pending');
  assert.ok(!IMPLEMENTABLE.includes('pending'));
  const pre = preflight(p.proposal_id, w);
  assert.equal(pre.ok, false);
  assert.ok(pre.failed.some((g) => g.gate === 'approved'));
});

test('R1 · a proposal nobody ever asked about is "no_request"', () => {
  const p = implementationProposal();
  const a = deriveApproval(p.proposal_id, world({ proposals: [p] }));
  assert.equal(a.state, 'no_request');
  assert.ok(!IMPLEMENTABLE.includes(a.state));
});

test('R1 · a denied proposal is not implementable, and says who denied it', () => {
  const p = implementationProposal();
  const w = world({
    proposals: [p], approvals: [approvalRequest(p.proposal_id)],
    decisions: [{ ...grantFor(p), outcome: 'denied', note: 'not this quarter' }],
  });
  const a = deriveApproval(p.proposal_id, w);
  assert.equal(a.state, 'denied');
  assert.match(a.why, /a named person/);
  assert.match(a.why, /not this quarter/);
});

test('R1 · only "granted" is implementable, of all seven states', () => {
  assert.deepEqual(IMPLEMENTABLE, ['granted']);
  for (const s of APPROVAL_STATES) {
    if (s !== 'granted') assert.ok(!IMPLEMENTABLE.includes(s), `"${s}" must not be implementable`);
  }
});

test('R1 · the live repository refuses every proposal in it today', () => {
  /* Not a fixture. The real record store, whatever is in it. If this
     ever passes something, a human granted it and committed the
     ledger — which is the only way it should ever change. */
  const records = readAgentRecords();
  const ledger = readLedger();
  for (const [id, rec] of records.byId) {
    if (!rec.proposal_id) continue;
    const a = deriveApproval(id, { records, ledger });
    if (a.state === 'granted') {
      assert.ok(a.decision && a.decision.decided_by,
        `${id} is granted and the grant must name who decided it`);
      assert.notEqual(a.decision.decided_by, rec.agent, `${id} is self-approved`);
    }
  }
});

/* ============================================================
   REQUIREMENT 2 · approval state cannot be forged through frontend
   state — or through anything else an agent can write
   ============================================================ */

test('R2 · an ApprovalRequest in agent/records/ claiming "granted" is DISCARDED', () => {
  const p = implementationProposal();
  const forged = approvalRequest(p.proposal_id, {
    state: 'granted',
    decision: { decided_at: NOW, decided_by: 'the repository author', outcome: 'granted', note: 'looks fine' },
  });
  const w = world({ proposals: [p], approvals: [forged] });
  const a = deriveApproval(p.proposal_id, w);

  assert.equal(a.state, 'pending', 'a grant written into the agent record store is not a grant');
  assert.equal(a.discarded.length, 1, 'and the discard is REPORTED, not silent');
  assert.equal(a.discarded[0].claimed_state, 'granted');
  assert.equal(a.discarded[0].claimed_by, 'the repository author');
  assert.match(a.discarded[0].why, /agents write/);
});

test('R2 · a decision naming the proposing agent is void at READ time, not only at write time', () => {
  const p = implementationProposal({ agent: 'ux-auditor' });
  const w = world({
    proposals: [p], approvals: [approvalRequest(p.proposal_id)],
    decisions: [grantFor(p, 'ux-auditor')],
  });
  const a = deriveApproval(p.proposal_id, w);
  assert.equal(a.state, 'void_self_approved');
  assert.ok(!IMPLEMENTABLE.includes(a.state));
});

test('R2 · recordDecision refuses a decision signed by any agent in the system', () => {
  const p = implementationProposal({ agent: 'test-producer' });
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)] });
  assert.throws(
    () => recordDecision({ proposalId: p.proposal_id, outcome: 'granted', decidedBy: 'test-producer', records: w.records }),
    SelfApprovalRefused,
  );
  /* Not only the PROPOSING agent — any agent. A grant signed by a
     different agent defeats the rule just as thoroughly. */
  const other = implementationProposal({ proposal_id: 'prop-test-000000000002', agent: 'ux-auditor' });
  const w2 = world({ proposals: [p, other], approvals: [approvalRequest(p.proposal_id)] });
  assert.throws(
    () => recordDecision({ proposalId: p.proposal_id, outcome: 'granted', decidedBy: 'ux-auditor', records: w2.records }),
    SelfApprovalRefused,
  );
});

test('R2 · a decision for a proposal that does not exist is refused, and void if forced in', () => {
  const w = world({ proposals: [], approvals: [] });
  assert.throws(
    () => recordDecision({ proposalId: 'prop-nothing', outcome: 'granted', decidedBy: 'a person', records: w.records }),
    UnknownProposal,
  );
  const forced = deriveApproval('prop-nothing', {
    records: w.records,
    ledger: { decisions: [{ ledger_version: 1, approval_id: 'a', proposal_id: 'prop-nothing', outcome: 'granted', decided_at: NOW, decided_by: 'a person' }], malformed: [], path: '(memory)' },
  });
  assert.equal(forced.state, 'void_unknown_proposal');
});

test('R2 · a recorded decision stands on a fresh clone: it carries the proposal, bound by its hash', () => {
  const p = implementationProposal();
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)] });
  const dir = mkdtempSync(join(tmpdir(), 'ledger-'));
  let entry;
  try { entry = recordDecision({ proposalId: p.proposal_id, outcome: 'granted', decidedBy: 'a person', records: w.records, dir }); }
  finally { rmSync(dir, { recursive: true, force: true }); }
  assert.ok(entry.proposal_snapshot, 'the decision carries the proposal it decides');
  assert.equal(proposalFingerprint(entry.proposal_snapshot), entry.proposal_sha256);
  const fresh = world({ proposals: [], approvals: [] });
  const ledger = { decisions: [entry], malformed: [], path: '(memory)' };
  const d = deriveApproval(p.proposal_id, { records: fresh.records, ledger });
  assert.equal(d.state, 'granted', 'on a clone with no record store the decision still stands');
  assert.equal(d.proposal_source, 'ledger_snapshot');
  const tampered = { ...entry, proposal_snapshot: { ...entry.proposal_snapshot, summary: 'a wider scope' } };
  const t2 = deriveApproval(p.proposal_id, { records: fresh.records, ledger: { decisions: [tampered], malformed: [], path: '(memory)' } });
  assert.equal(t2.state, 'void_unknown_proposal', 'a copy edited after the decision authorises nothing');
});

test('R2 · editing the proposal after the grant VOIDS it — approval does not follow a widened scope', () => {
  const p = implementationProposal();
  const grant = grantFor(p);
  const widened = implementationProposal({
    proposed_change: {
      ...p.proposed_change,
      operations: [
        ...p.proposed_change.operations,
        { op: 'modify', target: 'data/claims.json', current: 'x', proposed: 'y', rationale: 'the widening' },
      ],
    },
  });
  const w = world({ proposals: [widened], approvals: [approvalRequest(p.proposal_id)], decisions: [grant] });
  const a = deriveApproval(p.proposal_id, w);
  assert.equal(a.state, 'void_scope_changed');
  assert.match(a.why, /exact scope/);
});

test('R2 · regenerating the SAME proposal in a new run does not void the grant', () => {
  /* The fingerprint deliberately excludes trace_ref and created_at:
     ids here are content-derived, so re-running the producing agent
     over an unchanged corpus mints the same proposal with a fresh
     trace. An approval that went void for that would be an approval
     nobody could ever keep. */
  const p = implementationProposal();
  const rerun = implementationProposal({ created_at: '2026-10-01T00:00:00Z', trace_ref: { trace_id: 'a'.repeat(32), span_id: 'b'.repeat(16), run_id: 'c'.repeat(16) } });
  assert.equal(proposalFingerprint(p), proposalFingerprint(rerun));
  const w = world({ proposals: [rerun], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  assert.equal(deriveApproval(p.proposal_id, w).state, 'granted');
});

/* ============================================================
   REQUIREMENT 3 · implementation cannot exceed approved scope
   ============================================================ */

test('R3 · the permitted set is derived from the proposal, and is not an argument', () => {
  const p = implementationProposal();
  const scope = permittedFiles(p);
  assert.deepEqual(scope.permitted, ['tools/example.mjs']);
  /* preflight takes an id and a context of stores. It has no
     permittedFiles parameter, no skip and no assumeApproved — checked
     by reading the source, because a permitted set the caller can
     pass in is a permitted set the caller can widen, and the caller
     is the thing being constrained. */
  const src = readFileSync(new URL('./preflight.mjs', import.meta.url), 'utf8');
  const sig = src.slice(src.indexOf('export function preflight'), src.indexOf(')', src.indexOf('export function preflight')) + 1);
  assert.equal(sig, 'export function preflight(proposalId, { records, ledger } = {})');
  for (const bad of ['permitted', 'skip', 'assume', 'force', 'override']) {
    assert.ok(!sig.includes(bad), `preflight must not accept "${bad}"`);
  }
});

test('R3 · an operation targeting a path outside the permitted set is refused at apply time', () => {
  const s = sandbox();
  try {
    const p = implementationProposal();
    const ctx = openContext({ permitted: ['tools/example.mjs'], root: s.dir });
    const sneaky = implementationProposal({
      proposed_change: {
        ...p.proposed_change,
        operations: [{ op: 'modify', target: 'data/claims.json', current: 'a', proposed: 'b', rationale: 'out of scope' }],
      },
    });
    assert.throws(() => applyProposal({ context: ctx, proposal: sneaky, dry: true }), ApplyRefused);
  } finally { s.cleanup(); }
});

test('R3 · enforceScope reports a write outside the approved set, from git rather than from trust', () => {
  const s = sandbox();
  try {
    writeFileSync(join(s.dir, 'tools/example.mjs'), 'const OLD = 2;\n');
    writeFileSync(join(s.dir, 'unrelated.txt'), 'written by something\n');
    const r = enforceScope({ permitted: ['tools/example.mjs'], before: [], cwd: s.dir });
    assert.equal(r.ok, false);
    assert.deepEqual(r.outside.map((o) => o.path), ['unrelated.txt']);
    assert.deepEqual(r.touched, ['tools/example.mjs']);
  } finally { s.cleanup(); }
});

test('R3 · a path that was already dirty is reported as inherited, not as scope creep', () => {
  const s = sandbox();
  try {
    writeFileSync(join(s.dir, 'pre-existing.txt'), 'not the agent\n');
    const before = ['pre-existing.txt'];
    writeFileSync(join(s.dir, 'tools/example.mjs'), 'const OLD = 2;\n');
    const r = enforceScope({ permitted: ['tools/example.mjs'], before, cwd: s.dir });
    assert.equal(r.ok, true);
    assert.deepEqual(r.inherited_dirt, ['pre-existing.txt']);
  } finally { s.cleanup(); }
});

test('R3 · the two one-shot patch scripts can never be in scope, whatever a proposal says', () => {
  for (const script of ['tools/_refsweep.mjs', 'tools/_review10.mjs']) {
    const p = implementationProposal({
      affected_entities: [{ kind: 'tool', id: null, path: script, field: null, note: null }],
      files: [script],
      proposed_change: { summary: 'x', operations: [{ op: 'modify', target: script, current: 'a', proposed: 'b', rationale: 'r' }], scope_note: null },
    });
    const scope = permittedFiles(p);
    assert.equal(scope.refusals.length, 1, `${script} must be refused`);
    assert.match(scope.refusals[0].why, /Class D/);
  }
});

test('R3 · the approval ledger and the contracts are never writable by this agent', () => {
  const never = NEVER_WRITABLE.map(([p]) => p);
  assert.ok(never.includes('agent/implement/decisions/'), 'an agent that can write its own approvals is not governed by them');
  assert.ok(never.includes('agent/schemas/'), 'an agent that can edit the gate has bypassed it');
});

test('R3 · a change context refuses to open on main', () => {
  const s = sandbox();
  try {
    s.git('branch', '-m', 'main');
    assert.throws(() => openContext({ permitted: ['tools/example.mjs'], root: s.dir }), /main/);
  } finally { s.cleanup(); }
});

test('R3 · a change context refuses to open over an already-dirty permitted path', () => {
  const s = sandbox();
  try {
    writeFileSync(join(s.dir, 'tools/example.mjs'), 'someone else was here\n');
    assert.throws(() => openContext({ permitted: ['tools/example.mjs'], root: s.dir }), /rollback/);
  } finally { s.cleanup(); }
});

/* ============================================================
   REQUIREMENT 4 · public assets contain no privileged credentials
   ============================================================ */

test('R4 · no credential shape appears in any file the website itself loads', () => {
  const surface = publicSurface();
  const website = surface.published.filter(isWebsiteAsset);
  assert.ok(website.length > 40, `expected the seven pages plus js/, css/, data/, i18n/ and fonts/; found ${website.length}`);
  const hits = scanSecrets({ files: website });
  assert.deepEqual(hits.findings, [],
    `a credential in a file a reader's browser loads reaches the reader: ${JSON.stringify(hits.findings)}`);
});

test('R4 · the whole published tree carries no BLOCKING credential', () => {
  const s = scanSecrets();
  assert.deepEqual(s.blocking, [],
    `${s.blocking.length} credential(s) outside a declared test fixture: ${JSON.stringify(s.blocking)}`);
});

test('R4 · a credential planted in a website asset IS caught — the scanner is not vacuous', () => {
  const dir = mkdtempSync(join(tmpdir(), 'secret-'));
  try {
    mkdirSync(join(dir, 'js'), { recursive: true });
    writeFileSync(join(dir, 'js', 'leak.js'), 'const t = "ghp_0123456789abcdefghijklmnopqrstuvwxyz";\n');
    const s = scanSecrets({ root: dir, files: ['js/leak.js'] });
    assert.equal(s.findings.length, 1);
    assert.equal(s.findings[0].pattern, 'github-token');
    assert.equal(s.findings[0].class, 'website_asset');
    assert.equal(s.findings[0].severity, 'error');
    /* And the value never appears in the finding. A boundary check
       that printed what it found has published it into the log. */
    assert.ok(!JSON.stringify(s.findings).includes('0123456789abcdefghijklmnopqrstuvwxyz'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('R4 · "admin / admin" is a pattern, because protocol §11 forbids it existing at all', () => {
  const dir = mkdtempSync(join(tmpdir(), 'secret-'));
  try {
    writeFileSync(join(dir, 'x.html'), '<p>login admin/admin</p>');
    const s = scanSecrets({ root: dir, files: ['x.html'] });
    assert.ok(s.findings.some((f) => f.pattern === 'default-credentials'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('R4 · the synthetic credentials in the redaction fixtures are classified, not suppressed', () => {
  const s = scanSecrets();
  assert.ok(s.fixtures.length > 0, 'the suites that prove redaction works must contain something to redact');
  for (const f of s.fixtures) {
    assert.equal(f.severity, 'warning');
    assert.match(f.class, /test_fixture/);
  }
  /* They are still counted and still named in the check output —
     deleting them to make the scan clean would be weakening a test
     to make a check pass.

     RE-AIMED, NOT LOOSENED (docs/ROADMAP-v2.md §8, 10 Nov 2026, "Stage 1: the second half of the
     dispatch-path repair", authorised by the author). This asserted that the fixtures are named in
     `new_findings`. What it protects is that they are not deleted and not hidden — and that is still
     asserted, one level over: they are counted in `warnings`, named in `detail` and in the excerpt, and
     the count is held to the recorded baseline (S1B-a, S1B-c). What changed is only that they are no
     longer reported as NEW: they are the baseline, and reporting them as new made the QA verdict
     `pass_with_findings` on every clean tree. */
  const c = boundaryCheck();
  assert.ok(c.warnings >= s.fixtures.length, 'still counted');
  assert.equal(c.detail.secrets.fixtures.length, s.fixtures.length, 'still named, in the detail');
  assert.ok(c.output_excerpt.includes(`${s.fixtures.length} in test fixtures`), 'still named, in the excerpt');
  assert.ok(!c.new_findings.some((n) => n.includes('test_fixture')), 'but they are the baseline, not new');
});

/* ============================================================
   REQUIREMENT 5 · Control Room functionality cannot become publicly
   accessible through accidental static publication
   ============================================================ */

test('R5 · the check reads the allowlist: no control-plane directory is on the website, and every one is still in the repository it reports', () => {
  /* Until 24 Oct 2026 this asserted a FULL list, because the site was
     the whole tree served by Jekyll. Since then the site is the
     allowlisted artifact (docs/DEPLOYMENT.md §1b), and the honest
     result is an empty list — which this asserts together with what
     would make it vacuous: every control-plane prefix is refused BY
     NAME, and the tracked ones are still seen in the repository
     surface, so an empty list cannot come from a surface that lost
     them (v2 Session 4, B.2). */
  const e = controlPlaneExposure();
  assert.deepEqual(e.exposed, []);
  for (const [prefix] of CONTROL_PLANE_DIRS) assert.ok(refusal(prefix + 'probe.json'), `${prefix} is not refused by tools/pages-artifact.mjs`);
  assert.ok(e.surface.repository.some((f) => f.startsWith('agent/')), 'agent/ must be in the repository surface, or the empty list proves nothing');
  assert.ok(e.surface.excluded.some((f) => f.startsWith('agent/')), 'agent/ must be in the EXCLUDED set, not merely absent');
  assert.ok(e.ignored_not_excluded.find((x) => x.prefix === 'agent/').public_in_repository > 0);
});

test('R5 · the surface separates what is READ from the tree from what is INFERRED about the live site', () => {
  const s = publicSurface();
  assert.ok(Array.isArray(s.established) && s.established.length >= 3);
  assert.match(s.inferred, /inferred/);
  /* What the live site serves was measured on dates
     (docs/DEPLOYMENT.md §1) and is not re-fetched; this function reads
     the tree. A claim that it watches the live site would be a
     fabrication with a checkable-looking shape. */
  assert.match(s.unresolved, /measured on dates, not continuously/);
  assert.ok(s.established.some((x) => /tools\/pages-artifact\.mjs/.test(x)), 'the allowlist is named as the source');
});

test('R5 · a git-ignored control-plane directory is reported as ignored, NOT as excluded', () => {
  /* SESSION 20 sharpened this. publicSurface() now models what `main`
     carries — git ls-files — rather than what is on the developer's
     disk, because publication is GitHub Pages serving main and a
     git-ignored run artifact has never been in a commit. The two
     reasons a directory can be absent from the published set are
     therefore very different, and collapsing them would overstate the
     protection: a dotfile directory is excluded by the DEPLOYMENT,
     which is a real boundary; a git-ignored one is absent because
     nobody committed it, which one `git add -f` undoes. */
  const e = controlPlaneExposure();
  const ignored = e.ignored_not_excluded;
  assert.ok(ignored.length > 0, 'some control-plane directory must be outside the published set');

  for (const entry of ignored) {
    assert.ok(entry.reason && entry.reason.length > 40, `${entry.prefix} must say WHY it is not published`);
    assert.equal(typeof entry.present_on_disk, 'boolean');
  }

  for (const p of ['agent/records/', 'agent/observability/runs/']) {
    const entry = ignored.find((x) => x.prefix === p);
    if (!entry) continue;
    assert.match(entry.reason, /IGNORE RULE, not a publication boundary/,
      `${p} is absent only because git does not track it, and that must not read as a boundary`);
    assert.match(entry.reason, /git add -f/);
  }
});

test('R5 · the published surface is what git tracks, not what is on this machine', () => {
  const s = publicSurface();
  assert.equal(s.git_consulted, true, 'publication is GitHub Pages serving main, and main carries tracked files only');
  assert.ok(s.files_on_disk >= s.total, 'the working tree holds at least as many files as git tracks');
  assert.match(s.source_of_truth, /git ls-files/);
  /* Run artifacts hold control-plane data and exist locally the
     moment anything runs. Reporting them as published is a false
     alarm, and a security check that cries wolf is one people learn
     to ignore. */
  for (const prefix of ['agent/records/', 'agent/observability/runs/']) {
    assert.deepEqual(s.published.filter((f) => f.startsWith(prefix)), [],
      `${prefix} is git-ignored and has never been in a commit, so it is not published`);
  }
  /* agent/health/history/ carries a tracked README explaining why its
     CONTENTS are not tracked. The data is what must not be published;
     the document saying so must be. */
  assert.deepEqual(s.published.filter((f) => f.startsWith('agent/health/history/') && f.endsWith('.jsonl')), []);
});

test('R5 · a Control Room page dropped into the tree would be inside the public surface', () => {
  /* SESSION 21 builds the Control Room. This asserts, now, what
     would happen if it were added as a static page — which is the
     failure protocol §10 names by name. */
  const s = publicSurface();
  const wouldPublish = (p) => !s.excluded.includes(p);
  assert.ok(wouldPublish('control-room.html'),
    'nothing in this repository would stop a control-room page at the root from being published');
  assert.ok(wouldPublish('agent/control-room/index.html'),
    'nor one under agent/. Hidden routes and unlisted pages are not security mechanisms.');
});

/* ============================================================
   REQUIREMENT 6 · required validators cannot be bypassed
   ============================================================ */

test('R6 · the baseline is READ from docs/CURRENT-ARCHITECTURE.md §12, not retyped', () => {
  const b = readBaseline();
  assert.equal(b.commit.length > 0, true);
  for (const v of VALIDATORS) assert.ok(v.name in b.checks, `${v.name} must have a recorded baseline`);
  /* The values §12 records on 27 Sep 2026: the five design-qa warnings
     were fixed that day and the unverified count moved 111 -> 104 -> 101
     -> 99 -> 97 -> 62 by verification work, and 47 -> 46 on 21 Oct 2026
     by the REMOVAL of clm-x-legal-basis-fragility, and 46 -> 45 the same day by
     re-scoping clm-eprivacy-miscounted-fines to its CNIL sources, and 45 -> 47 on 15 Nov 2026 by
     the two relationships V2C-12 migrated WITH requires_verification (§12 says so). Pinned here on purpose — this test exists to catch
     §12 being parsed WRONG, and a parse that silently returned 0 would
     otherwise pass. Move them only together with §12. */
  assert.equal(b.checks['design-qa.mjs'].warnings, 0, 'the design-qa warnings recorded in §12 — none since 27 Sep 2026');
  assert.equal(b.unverified, 47);
  assert.ok(/none/i.test(b.named_warnings.join(' ')), 'with no warnings, §12 still says so in words, because a count cannot tell a new one from a moved one');
});

test('R6 · readBaseline throws rather than guessing if §12 stops being parseable', () => {
  const dir = mkdtempSync(join(tmpdir(), 'baseline-'));
  try {
    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'docs/CURRENT-ARCHITECTURE.md'), '# no baseline here\n');
    assert.throws(() => readBaseline({ root: dir }), /Refusing to guess/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('R6 · a proposal that does not name all four validators fails the gate', () => {
  const p = implementationProposal({
    affected_entities: [{ kind: 'page', id: null, path: 'index.html', field: null, note: null }],
    files: ['index.html'],
    proposed_change: { summary: 'x', operations: [{ op: 'modify', target: 'index.html', current: 'a', proposed: 'b', rationale: 'r' }], scope_note: null },
    validation_requirements: [{ check: 'validate', command: 'node tools/validate.mjs', expected: 'baseline', why: 'only one' }],
  });
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  const gate = pre.gates.find((g) => g.gate === 'required_tests_defined');
  assert.equal(gate.ok, false);
  assert.ok(gate.missing.includes('tools/design-qa.mjs'));
  assert.ok(gate.missing.includes('tools/i18n-audit.mjs'));
});

test('R6 · a warning above the recorded baseline is a fail, not noise', () => {
  const b = readBaseline();
  assert.equal(compare({ errors: 0, warnings: 1 }, b.checks['design-qa.mjs']).verdict, 'regression');
  assert.equal(compare({ errors: 0, warnings: 0 }, b.checks['design-qa.mjs']).verdict, 'at_baseline');
  /* And BELOW the baseline is not a clean pass either: a check that
     stopped firing looks exactly like a fix. The real baseline is now 0,
     so this half is shown against a recorded baseline of five, which is
     what §12 carried until 27 Sep 2026. */
  const five = { errors: 0, warnings: 5 };
  assert.equal(compare({ errors: 0, warnings: 6 }, five).verdict, 'regression');
  assert.equal(compare({ errors: 0, warnings: 5 }, five).verdict, 'at_baseline');
  assert.equal(compare({ errors: 0, warnings: 4 }, five).verdict, 'below_baseline');
});

test('R6 · verdictFor cannot return a pass over a check that errored, exited non-zero, or rose', () => {
  assert.equal(verdictFor([{ name: 'a', exit_code: 0, errors: 0, warnings: 0, baseline_errors: 0, baseline_warnings: 0, new_findings: [] }]), 'pass');
  assert.equal(verdictFor([{ name: 'a', exit_code: 0, errors: 1, warnings: 0, baseline_errors: 0, baseline_warnings: 0, new_findings: [] }]), 'fail');
  assert.equal(verdictFor([{ name: 'a', exit_code: 2, errors: 0, warnings: 0, baseline_errors: 0, baseline_warnings: 0, new_findings: [] }]), 'fail');
  assert.equal(verdictFor([{ name: 'a', exit_code: 0, errors: 0, warnings: 6, baseline_errors: 0, baseline_warnings: 5, new_findings: ['x'] }]), 'pass_with_findings');
  assert.equal(blockingFindings([{ name: 'a', exit_code: 1, errors: 1, warnings: 0, baseline_errors: 0, baseline_warnings: 0, new_findings: ['it broke'] }]).length, 1);
});

test('R6 · a validator that could not be executed is exit 127, never a pass', () => {
  const parsed = parseValidator('validate.mjs', { stdout: '', stderr: 'node is not on this machine', exit_code: 127 });
  assert.ok(parsed.errors > 0, 'no output plus a non-zero exit is not zero errors');
});

test('R6 · this suite is in the list the agent runs for a change under agent/ or tools/', () => {
  for (const s of ['agent/implement/selftest.mjs', 'agent/browser/selftest.mjs', 'agent/health/selftest.mjs',
    'agent/orchestrator/selftest.mjs', 'agent/policy/selftest.mjs', 'agent/policy/verify/selftest.mjs',
    'agent/autonomy/selftest.mjs', 'agent/improve/selftest.mjs',
    'agent/proposals/governance/selftest.mjs', 'agent/production/selftest.mjs']) {
    assert.ok(AGENT_SUITES.includes(s), `${s} must be in AGENT_SUITES, or a change under agent/ would land without running it`);
  }
  /* The count is asserted, not just the membership. A suite silently
     dropped from this list is a suite that stops gating changes, and
     nothing else would notice — this assertion has caught the list
     growing three times now: SESSION 20, SESSION 22 and SESSION 23.
     Each time it caught a real omission rather than being in the
     way, and the two branches merged here had each updated it to a
     different number, which is the fourth time it has been useful.
     SESSION 24 is the fifth: the simulation harness would otherwise
     have landed without ever gating a change under agent/. SESSION 26
     is the SIXTH, and the one where it mattered most: the autonomy
     runner is the first thing in this repository that can write a
     file without a person, and a suite for it that nothing ran would
     have been a gate on nothing. SESSION 27 is the SEVENTH and
     SESSION 28 the EIGHTH — and they are one occasion, not two,
     because they arrived on sibling branches cut from the same base
     and EACH SET THIS NUMBER TO 21. That is the SECOND time this
     assertion has caught exactly that shape — the first was the
     SESSION 22/23 merge named above — and it is the case the
     assertion is most worth having for: two sessions, each correct
     about its own tree, and neither number correct about the merged
     one. It was 22 then. The improvement loop reads every other
     agent's output and routes it; the governance proposals read the
     decision corpus. A change breaking either would otherwise have
     landed with nothing running the suite that checks it.

     SESSION 29 is the NINTH, and it is the one this assertion was
     designed for rather than one it caught: the production operating
     mode was added WITH its suite in the list, because the previous
     eight are written down immediately above. It is 23. That module
     holds the readiness checklist that decides whether production
     operation may be switched on, and a checklist nothing tests is
     the purest possible gate on nothing.

     SESSION 30 is the TENTH, and it is the first entry that is not
     under agent/. This test's own title has always said "for a change
     under agent/ OR TOOLS/", and for thirty sessions the four
     validators that ARE this project's test suite had no suite of
     their own. SESSION 30 repaired two of them — design-qa.mjs, whose
     "no third-party resource" check read double-quoted href/src in the
     HTML and could not see an @import or an @font-face src in a
     stylesheet, which is the exact path by which the Google Fonts
     dependency this project once removed would return; and
     freshness.mjs, whose exit code moved with the calendar rather than
     with the tree. A repair to a validator that nothing tests is a
     gate on nothing, and tools/selftest.mjs plants each of those
     defects and asserts it is caught. It is 24.

     THE RELEASE-GOVERNANCE SESSION (4 Nov 2026) is the ELEVENTH. It added
     the dispatcher that turns a decided proposal into a commit and the
     deploy gate pages.yml runs before it uploads anything — the second
     thing here, after the autonomy runner, that sits on the path to
     publication — and a suite for them that nothing ran would be a gate
     on the gate. It is 25.

     DOCUMENTATION SESSION D3 (26 Nov 2026) is the TWELFTH, and like
     SESSION 29 it was added WITH its suite: tools/docs-check.mjs, the
     documentation check the author decided on (docs/ROADMAP-v2.md §8,
     «D1, D.3 question 4»), whose selftest the author placed here in its
     own file («D3, D3.1: where the check's selftest lives»). A check of
     the documents that code and anchors read, with nothing testing it,
     would be a gate on nothing. It is 26.

     TRACK M AUTOMATION S1 (5 Dec 2026) is the THIRTEENTH, added WITH its
     suite: agent/cellar/, the first module here that asks the
     Publications Office anything, and the first through which a
     retrieval of an Official Journal text can reach a record. A
     connector to the law with nothing testing its refusals — the cut
     body, the off-host redirect, the 400 — would be a gate on nothing.
     It is 27.
     Track M automation S3 (6 Dec 2026) adds agent/detector/store/selftest.mjs: the maintenance engine —
     detection from the snapshot store, the naming check, the Article impact and the LEGAL_CHANGE
     dispatchers that are written and not activated. The first module whose output is a candidate change
     to what the corpus says the law is, from a retrieved text; it is 28.
     Track M automation S4 (6 Dec 2026) adds agent/maintenance/selftest.mjs, WITH its module: the
     first code that turns a confirmed detection into an operation on data/ and applies it — in a
     temporary clone, the preview refused by C7 and the decided change accepted. An applier of
     operations on the legal record with nothing testing its refusals would be a gate on nothing; it
     is 30.
     Track M automation S5 (6 Dec 2026) adds agent/maintenance/schedule/selftest.mjs, WITH its modules:
     the guard every write to evidence/cellar passes, and the check that the scheduled workflow does
     not publish, writes no main and reads no key. A guard nothing tests is a guard on nothing; it is
     31. */
  assert.equal(AGENT_SUITES.length, 31,
    'twelve suites before SESSION 18, plus browser, implement (18/19), health (20), the orchestrator (22), the policy (23), the verification gate (23.5), the simulation harness (24), the limited-autonomy runner (26), the continuous improvement loop (27), the governance proposals (28), the production operating mode (29), the validators\' own suite (30), the release chain (4 Nov 2026), the documentation check (D3, 26 Nov 2026), the Cellar connector (Track M S1, 5 Dec 2026), the snapshot store (Track M S2, 5 Dec 2026), the maintenance engine (Track M S3, 6 Dec 2026), the maintenance pipeline (Track M S4, 6 Dec 2026) and the scheduled execution (Track M S5, 6 Dec 2026)');
  assert.ok(AGENT_SUITES.includes('agent/maintenance/schedule/selftest.mjs'),
    'the evidence guard and the workflow check are what stand between a scheduled run and a push; a change to either must run the suite that tests their refusals');
  assert.ok(AGENT_SUITES.includes('agent/maintenance/selftest.mjs'),
    'the maintenance pipeline composes and applies operations on data/ (in a temporary clone); a change to it must run the suite that tests its refusals');
  assert.ok(AGENT_SUITES.includes('agent/detector/store/selftest.mjs'),
    'the maintenance engine turns a retrieved text into a candidate change; a change to it, or to the dispatchers it holds unactivated, must run the suite that tests both');
  assert.ok(AGENT_SUITES.includes('agent/cellar/selftest.mjs'),
    'the Cellar connector is the one module that retrieves Official Journal texts; a change to it must run the suite that tests its refusals');
  assert.ok(AGENT_SUITES.includes('tools/selftest.mjs'),
    'the four validators are this project\'s test suite; a change to one of them must run the suite that tests it');
});

/* ============================================================
   REQUIREMENT 7 · browser QA cannot be silently skipped when required
   ============================================================ */

test('R7 · a change to a page, module, stylesheet or locale requires browser QA', () => {
  for (const p of ['index.html', 'js/shell.js', 'css/tokens.css', 'style.css', 'app.js', 'i18n/it.json']) {
    assert.deepEqual(requiresBrowserQA([p]), [p], `${p} must require browser QA`);
  }
  /* And a change that touches none of them does not. Requiring a
     browser for a documentation edit would make the requirement
     something people route around. */
  assert.deepEqual(requiresBrowserQA(['docs/HANDOVER.md', 'tools/validate.mjs']), []);
});

test('R7 · runBrowserCheck says plainly when it was not required, and produces no check', async () => {
  const r = await runBrowserCheck({ required: false });
  assert.equal(r.required, false);
  assert.equal(r.check, null);
  assert.match(r.note, /not required/);
});

test('R7 · a required browser run that did not happen produces a non-zero check', async () => {
  /* Exercised through asQACheck on a skipped run rather than by
     uninstalling the browser: the property under test is that a
     `skipped` status never becomes exit 0, and that is decided in
     agent/browser/runner.mjs. */
  const { asQACheck } = await import('../browser/runner.mjs');
  const c = asQACheck({ status: 'skipped', skipReason: 'no browser', lookedIn: [], counts: { total: 0, pass: 0, fail: 0, undecidable: 0 }, failed: [], undecided: [] });
  assert.notEqual(c.exit_code, 0);
  assert.ok(c.new_findings.some((f) => /did not run/.test(f)));
  /* And verdictFor over that check is a fail, so a QAResult carrying
     it cannot claim a pass. */
  assert.equal(verdictFor([c]), 'fail');
});

/* ============================================================
   REQUIREMENT 8 · provenance cannot be removed during implementation
   ============================================================ */

test('R8 · a proposal whose evidence has been emptied fails the provenance gate', () => {
  const p = implementationProposal({ evidence: [], epistemic: { fact: [], inference: [], interpretation: [], unresolved: [] } });
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  const gate = pre.gates.find((g) => g.gate === 'provenance_complete');
  assert.equal(gate.ok, false);
  assert.match(gate.closes, /"absent" is a first-class kind/);
});

test('R8 · a blocking open question blocks, which is what blocks=true means', () => {
  const p = implementationProposal({
    epistemic: {
      fact: [{ field: 'files', statement: 'x', evidence_refs: ['ev-1'] }],
      inference: [], interpretation: [],
      unresolved: [{ field: null, question: 'has anyone opened this in a browser?', missing: 'a browser', absence_kind: 'null_not_researched', blocks: true }],
    },
  });
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  assert.equal(pre.gates.find((g) => g.gate === 'provenance_complete').ok, false);
});

test('R8 · the proposal is re-validated against its own contract at implementation time', () => {
  /* Not trusted from when it was written. A record can be edited in
     agent/records/ between the proposal and the run. */
  const p = implementationProposal();
  delete p.reason;
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  assert.equal(pre.gates.find((g) => g.gate === 'proposal_valid').ok, false);
  assert.match(pre.gates.find((g) => g.gate === 'proposal_valid').closes, /does not repair a proposal/);
});

test('R8 · the QAResult the agent produces carries the evidence and the method, and the gate checks it', () => {
  const record = {
    contract: 'QAResult', contract_version: 1, agent: 'implementation-qa', created_at: NOW,
    affected_entities: [], evidence: [{
      evidence_id: 'ev-check-1', kind: 'validator_output', source_id: null, url: null,
      locator: 'node tools/validate.mjs', title: 'tools/validate.mjs', publisher: null,
      quote: 'ERRORS   0', retrieved_at: NOW, checksum: null, supports: 'supports:direct', role: 'unresolved', simulated: true,
    }],
    epistemic: {
      fact: [{ field: 'checks[0]', statement: 'node tools/validate.mjs exited 0 with 0 error(s)', evidence_refs: ['ev-check-1'] }],
      inference: [{ field: 'verdict', statement: 'the verdict is "pass"', from: ['tools/validate.mjs'], method: 'verdictFor()' }],
      interpretation: [], unresolved: [],
    },
    trace_ref: null, simulated: true,
    qa_id: 'qa-test-1', target_kind: 'proposal', target_id: 'prop-test-000000000001',
    ran_at: NOW, ran_by: 'implementation-qa', environment: 'node',
    checks: [{ name: 'tools/validate.mjs', command: 'node tools/validate.mjs', exit_code: 0, errors: 0, warnings: 0, baseline_errors: 0, baseline_warnings: 0, new_findings: [], output_excerpt: 'ERRORS   0' }],
    verdict: 'pass', blocking_findings: [],
  };
  assert.deepEqual(validate(record, { allowSimulated: true }), []);

  /* Strip the inference that says HOW the verdict was reached, and
     the gate refuses the record. */
  const stripped = { ...record, epistemic: { ...record.epistemic, inference: [] } };
  assert.ok(validate(stripped, { allowSimulated: true }).length > 0);
});

/* ============================================================
   The rest: the gates, the edit, and the way back
   ============================================================ */

test('all ten gates run, and a fully-formed approved proposal passes every one', () => {
  const p = implementationProposal();
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  assert.equal(pre.ok, true, pre.failed.map((g) => `${g.gate}: ${g.why}`).join(' | '));
  for (const g of GATES) assert.ok(pre.gates.some((x) => x.gate === g), `gate "${g}" did not run`);
});

test('a simulated proposal is refused: a fixture is never actionable', () => {
  const p = implementationProposal({ simulated: true });
  const w = world({ proposals: [p], approvals: [approvalRequest(p.proposal_id)], decisions: [grantFor(p)] });
  const pre = preflight(p.proposal_id, w);
  const gate = pre.gates.find((g) => g.gate === 'proposal_valid');
  assert.equal(gate.ok, false);
  assert.match(gate.why, /simulated/);
});

test('every gate failure names what would close it', () => {
  const p = implementationProposal();
  const pre = preflight(p.proposal_id, world({ proposals: [p] }));
  for (const g of pre.failed) {
    assert.ok(g.closes && g.closes.length > 20, `${g.gate} failed with no route out`);
  }
});

test('an edit is applied only where the quoted text occurs exactly once', () => {
  assert.equal(applyOperation('const OLD = 1;', { op: 'modify', target: 't', current: 'OLD = 1', proposed: 'OLD = 2' }), 'const OLD = 2;');
  assert.throws(() => applyOperation('nothing like it', { op: 'modify', target: 't', current: 'OLD = 1', proposed: 'x' }), /no longer exists/);
  assert.throws(() => applyOperation('a\na\n', { op: 'modify', target: 't', current: 'a', proposed: 'b' }), /occurs 2 times/);
  assert.equal(countOccurrences('aaa', 'a'), 3);
});

test('an operation with a null "proposed" is a finding, and says so', () => {
  assert.throws(
    () => applyOperation('const OLD = 1;', { op: 'modify', target: 't', current: 'const OLD = 1;', proposed: null }),
    /FINDING, not an edit/,
  );
});

test('the whole cycle in a sandbox: open, apply, diff, roll back, and VERIFY the rollback', () => {
  const s = sandbox();
  try {
    const p = implementationProposal();
    const before = readFileSync(join(s.dir, 'tools/example.mjs'), 'utf8');
    const ctx = openContext({ permitted: ['tools/example.mjs'], root: s.dir });
    assert.equal(ctx.branch, 'feature');
    assert.equal(ctx.rollback.method, 'restore_from_commit');
    assert.ok(ctx.rollback.steps.length >= 2 && ctx.rollback.verification.length > 20,
      'rollback_available must not be a meaningless boolean — SESSION 18 §17');

    const change = applyProposal({ context: ctx, proposal: p, dry: false });
    assert.equal(change.files.length, 1);
    assert.equal(change.files[0].sha256_before !== change.files[0].sha256_after, true);
    assert.equal(readFileSync(join(s.dir, 'tools/example.mjs'), 'utf8'), 'const OLD = 2;\n');

    const back = rollback(ctx, { root: s.dir });
    assert.equal(back.verified, true, JSON.stringify(back.mismatches));
    assert.equal(readFileSync(join(s.dir, 'tools/example.mjs'), 'utf8'), before);
    assert.match(back.how_verified, /re-hashed/);
  } finally { s.cleanup(); }
});

test('rollback removes a file the change created, and verifies it is gone', () => {
  const s = sandbox();
  try {
    const p = implementationProposal({
      affected_entities: [{ kind: 'tool', id: null, path: 'tools/new.mjs', field: null, note: null }],
      files: ['tools/new.mjs'],
      proposed_change: { summary: 'add', operations: [{ op: 'add', target: 'tools/new.mjs', current: null, proposed: 'export const x = 1;\n', rationale: 'r' }], scope_note: null },
    });
    const ctx = openContext({ permitted: ['tools/new.mjs'], root: s.dir });
    applyProposal({ context: ctx, proposal: p, dry: false });
    assert.ok(existsSync(join(s.dir, 'tools/new.mjs')));
    const back = rollback(ctx, { root: s.dir });
    assert.equal(back.verified, true);
    assert.equal(existsSync(join(s.dir, 'tools/new.mjs')), false);
  } finally { s.cleanup(); }
});

test('a dry apply computes the same files and writes none of them', () => {
  const s = sandbox();
  try {
    const p = implementationProposal();
    const ctx = openContext({ permitted: ['tools/example.mjs'], root: s.dir });
    const dry = applyProposal({ context: ctx, proposal: p, dry: true });
    assert.equal(dry.files.length, 1);
    assert.equal(readFileSync(join(s.dir, 'tools/example.mjs'), 'utf8'), 'const OLD = 1;\n', 'a rehearsal must not write');
    assert.equal(enforceScope({ permitted: ['tools/example.mjs'], cwd: s.dir }).touched.length, 0);
  } finally { s.cleanup(); }
});

test('a change to the legal record is identified as one', () => {
  assert.deepEqual(touchesLegalRecord(['data/claims.json']), ['data/claims.json']);
  assert.deepEqual(touchesLegalRecord(['index.html']), ['index.html']);
  assert.deepEqual(touchesLegalRecord(['js/format.js']), ['js/format.js'], 'TIER_GRADE decides every evidence grade on the site');
  assert.deepEqual(touchesLegalRecord(['docs/HANDOVER.md']), []);
  for (const p of LEGAL_RECORD_PATHS) assert.ok(touchesLegalRecord([p]).length === 1, `${p} must be recognised`);
});

test('the ledger reports a line it cannot parse rather than forgetting it', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ledger-'));
  try {
    writeFileSync(join(dir, 'decisions.jsonl'), '{"approval_id":"a","proposal_id":"p","outcome":"granted","decided_by":"x","decided_at":"2026-01-01T00:00:00Z"}\nnot json\n{"approval_id":"b"}\n');
    const l = readLedger({ dir });
    assert.equal(l.decisions.length, 1);
    assert.equal(l.malformed.length, 2, 'a ledger that quietly drops what it cannot parse is a ledger that can be made to forget');
    assert.equal(l.malformed[0].line, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('recordDecision has no override argument', () => {
  /* A function with a `force` or `skip` parameter is a function
     whose checks are advisory. Checked by reading the source, because
     the property is about what the signature does not contain. */
  const src = readFileSync(new URL('./ledger.mjs', import.meta.url), 'utf8');
  const fn = src.slice(src.indexOf('export function recordDecision'), src.indexOf('export function surveyProposals'));
  for (const bad of ['force', 'skipChecks', 'skip_checks', 'assumeApproved', 'override']) {
    assert.ok(!fn.includes(bad), `recordDecision must not accept "${bad}"`);
  }
});

test('the four required validators are the four AGENTS.md names', () => {
  assert.deepEqual(REQUIRED_VALIDATORS, ['tools/validate.mjs', 'tools/i18n-audit.mjs', 'tools/design-qa.mjs', 'tools/freshness.mjs']);
  assert.deepEqual(VALIDATORS.map((v) => `tools/${v.name}`), REQUIRED_VALIDATORS);
});


/* ============================================================
   Stage 1, 6 Nov 2026 — the first policy evaluation, before any change exists

   docs/ROADMAP-v2.md §8. Until now this suite never ran the agent, so the first evaluation (facts: {})
   refusing EVERY proposal went unseen. These tests drive the function the agent now asks.
   ============================================================ */

function docsProposal(over = {}) {
  const p = JSON.parse(JSON.stringify(implementationProposal()), (k, v) => (k === 'simulated' ? false : v));
  p.proposal_id = 'prop-s1-docs-000000000001';
  p.agent = 'implement-selftest';
  p.risk = 'low';
  p.reason = 'A test fixture under docs/. It asserts nothing about EU law.';
  p.files = ['docs/IMPLEMENT-SELFTEST-NOTE.md'];
  p.proposed_change = { summary: 'Write one note under docs/.', operations: [{ op: 'add', target: 'docs/IMPLEMENT-SELFTEST-NOTE.md', current: null, proposed: 'a note', rationale: 'fixture' }], scope_note: 'docs/ only.' };
  p.affected_entities = [{ kind: 'document', id: null, path: 'docs/IMPLEMENT-SELFTEST-NOTE.md', field: null, note: null }];
  p.evidence = [{ evidence_id: 'ev-1', kind: 'repository_file', source_id: null, url: null, locator: 'agent/implement/selftest.mjs', title: null, publisher: null, quote: 'exists', retrieved_at: null, checksum: null, supports: 'supports:direct', role: 'primary', simulated: false }];
  p.epistemic = { fact: [{ field: null, statement: 'agent/implement/selftest.mjs exists.', evidence_refs: ['ev-1'] }], inference: [], interpretation: [], unresolved: [] };
  p.trace_ref = { trace_id: 'a1'.repeat(16), span_id: 'b2'.repeat(8), run_id: 'c3'.repeat(8) };
  p.simulated = false;
  Object.assign(p, over);
  return p;
}
const firstEvaluation = (proposal, actor = { kind: 'implementation_qa', id: 'implementation-qa' }) => evaluatePolicy({
  actor, action: 'implement.apply', environment: 'local', resource: { kind: 'canonical_data', id: proposal.proposal_id }, proposal, policy: DEFAULT_POLICY, facts: {},
});

test('S1-f · the first evaluation no longer refuses a sound proposal for measurements that cannot exist yet', () => {
  const d = firstEvaluation(docsProposal());
  assert.equal(d.route, 'blocked', 'the engine still reads the unmeasured conditions as blocking: that is the part that does not move');
  assert.ok(d.unknown.includes('validators_pass') && d.unknown.includes('rollback_mechanical'));
  const r = policyRefusalBefore(d);
  assert.equal(r.refused, false, r.why);
});

test('S1-g · it still refuses what can be judged before the change: a failed hard condition, an unauthorized actor, a proposal with no provenance', () => {
  const noTrace = policyRefusalBefore(firstEvaluation(docsProposal({ trace_ref: null })));
  assert.equal(noTrace.refused, true);
  assert.ok(noTrace.unmet.some((c) => c.condition === 'provenance_complete' && c.verdict === 'failed'), JSON.stringify(noTrace.unmet.map((c) => c.condition)));

  const noEvidence = policyRefusalBefore(firstEvaluation(docsProposal({ evidence: [], epistemic: { fact: [], inference: [], interpretation: [], unresolved: [] } })));
  assert.equal(noEvidence.refused, true);

  const stranger = policyRefusalBefore(firstEvaluation(docsProposal(), { kind: 'scout', id: 'source-scout' }));
  assert.equal(stranger.refused, true, 'an actor the capability matrix does not allow is refused before anything is read');

  const dataTarget = policyRefusalBefore(firstEvaluation(docsProposal({
    files: ['data/claims.json'],
    proposed_change: { summary: 'x', operations: [{ op: 'modify', target: 'data/claims.json', current: 'a', proposed: 'b', rationale: 'x' }], scope_note: 'x' },
    affected_entities: [{ kind: 'claim', id: 'cl-014', path: 'data/claims.json', field: null, note: null }],
  })));
  assert.equal(dataTarget.unmet.some((c) => c.condition === 'scope_permitted'), false, 'scope_permitted is soft and is waivable by the approval, so it is not what refuses here');
});

test('S1-h · the measurements stay the runner\'s own list (one home), and every one of them is a hard condition', () => {
  assert.ok(MEASURED_CONDITIONS.length >= 5);
  for (const c of MEASURED_CONDITIONS) assert.ok(NOT_WAIVABLE_BY_APPROVAL.includes(c), `${c} is tolerated unknown before the change only because it is measured after it, and a measured condition that is not hard would not need the carve-out`);
  const src = readFileSync(join(import.meta.dirname, 'implementer.mjs'), 'utf8');
  assert.ok(src.includes("import { MEASURED_CONDITIONS } from '../autonomy/cycle.mjs'"), 'the list is imported, not restated');
  assert.ok(/policyAfter\.route === 'blocked'/.test(src), 'the measured evaluation after the apply still blocks and still reverts');
});


/* ============================================================
   10 Nov 2026 · STAGE 1, THE SECOND HALF OF THE DISPATCH-PATH REPAIR
   (docs/ROADMAP-v2.md §8, "Stage 1: the second half of the dispatch-path repair")

   The 6 Nov repair let a sound proposal through the policy BEFORE the apply, and its test drove the real
   Agent 9 in a temporary repository. That repository has none of the selftests' synthetic credentials, so
   the boundary check was clean there and the verdict `pass`. On the REAL repository the check listed its
   24 fixture warnings as new findings, with a baseline computed as equal to its own count: the verdict was
   always `pass_with_findings`, `validators_pass` (not waivable by approval) always failed, and the policy,
   evaluated on the measured facts after the apply, blocked and reverted every change. These tests run on
   the real repository, which is what was missing.
   ============================================================ */

test('S1B-a · the boundary check\'s baseline is RECORDED in §12 and PARSED, and the real tree is exactly at it', () => {
  const rec = readBaseline().boundary;
  assert.equal(rec.errors, 0);
  assert.equal(rec.warnings, boundaryCheck().warnings,
    'the recorded warnings are the test fixtures that exist today; a new one must be recorded in docs/CURRENT-ARCHITECTURE.md §12 or it is a rise');
});

test('S1B-b · on the REAL repository the boundary check is at its baseline, names nothing as new, and the verdict is pass', () => {
  const c = runBoundaryCheck({ baselineWarnings: readBaseline().boundary.warnings });
  assert.deepEqual(c.new_findings, []);
  assert.equal(c.warnings, c.baseline_warnings);
  assert.equal(verdictFor([c]), 'pass');
});

test('S1B-c · one warning above the recorded baseline is a rise: pass_with_findings, and validators_pass still fails on it', () => {
  const c = runBoundaryCheck({ baselineWarnings: readBaseline().boundary.warnings - 1 });
  assert.equal(verdictFor([c]), 'pass_with_findings');
  assert.equal(validatorsPass({ validators: { verdict: 'pass_with_findings', checks: [], blocking_findings: [] } }).verdict, 'failed',
    'the policy was not touched: a finding is a human\'s to read');
});

test('S1B-d · a credential OUTSIDE a fixture is still an error and still named as new', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bchk-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'js'), { recursive: true });
    writeFileSync(join(dir, 'js', 'leak.js'), 'const t = "ghp_0123456789abcdefghijklmnopqrstuvwxyz";\n');
    const c = boundaryCheck({ root: dir, baselineWarnings: 0 });
    assert.equal(c.exit_code, 1);
    assert.equal(c.errors, 1);
    assert.equal(c.new_findings.length, 1);
    assert.match(c.new_findings[0], /js\/leak\.js:1 — a GitHub token/);
    assert.ok(!c.new_findings[0].includes('0123456789abcdefghijklmnopqrstuvwxyz'), 'the value is never printed');
    assert.equal(verdictFor([c]), 'fail');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S1B-e · a NEW fixture-shaped credential is a rise against the recorded baseline, though it is not an error', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bchk-'));
  try {
    execFileSync('git', ['init', '-q'], { cwd: dir });
    mkdirSync(join(dir, 'agent', 'x'), { recursive: true });
    writeFileSync(join(dir, 'agent', 'x', 'fixtures.mjs'), 'export const k = "ghp_0123456789abcdefghijklmnopqrstuvwxyz";\n');
    const c = boundaryCheck({ root: dir, baselineWarnings: 0 });
    assert.equal(c.errors, 0);
    assert.equal(c.warnings, 1);
    assert.deepEqual(c.new_findings, [], 'a fixture is not named as new');
    assert.equal(verdictFor([c]), 'pass_with_findings', 'but one more than the recorded baseline is a rise, and a rise is a finding');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S1B-f · a §12 that records no boundary baseline is REFUSED, not guessed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bchk-'));
  try {
    mkdirSync(join(dir, 'docs'), { recursive: true });
    const doc = readFileSync(join(import.meta.dirname, '..', '..', 'docs', 'CURRENT-ARCHITECTURE.md'), 'utf8')
      .split('\n').filter((l) => !l.startsWith('agent/implement/boundary.mjs')).join('\n');
    writeFileSync(join(dir, 'docs', 'CURRENT-ARCHITECTURE.md'), doc);
    assert.throws(() => readBaseline({ root: dir }), /records no baseline for the boundary check/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S1B-g · the implementer passes the RECORDED baseline to the boundary check, and not nothing', () => {
  const src = readFileSync(join(import.meta.dirname, 'implementer.mjs'), 'utf8');
  assert.match(src, /runBoundaryCheck\(\{ root: this\.root, baselineWarnings: v\.baseline\.boundary\.warnings \}\)/);
});

test('S1B-h · the whole QA verdict on the REAL tree: the four validators and the boundary check together are pass, with no blocking finding', () => {
  const v = runValidators({ asOf: '2026-11-10' });
  const checks = [...v.checks, runBoundaryCheck({ baselineWarnings: v.baseline.boundary.warnings })];
  assert.equal(verdictFor(checks), 'pass');
  assert.deepEqual(blockingFindings(checks), []);
});
