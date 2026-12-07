#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/workflow.mjs — the maintenance workflow,
   checked as pages.yml is checked (Track M automation S5, S5.3)

     node agent/maintenance/schedule/workflow.mjs

   Reads .github/workflows/regulatory-maintenance.yml with the SAME
   no-dependency reader the release gate uses
   (agent/release/workflows.mjs parseWorkflow — one reader, not a
   second), and holds it to what the author's rows of 6 Dec 2026 say it
   is (docs/ROADMAP-v2.md §8, the S5 rows):

     M1  it does not publish, and pages.yml is still the only publisher
     M2  triggers: workflow_dispatch, and exactly one schedule,
         `41 4 * * 3`, read as live (S9b, 7 Dec 2026: §8, «Track M
         automation S9b: the schedule, only the schedule» — SA-0's text
         not adopted)
     M3  workflow-level permissions read-only
     M4  exactly five jobs: acquire, assess, shadow, record, propose
         (S9b, 7 Dec 2026: `shadow` added — docs/ROADMAP-v2.md §8,
         «Track M automation S9b: the shadow step …»)
     M5  only `record` and `shadow` hold a write permission, each only
         contents
     M6  `record` is disabled in code (`if: false`) while the reuse
         points are undecided
     M7  the only pushes are record's, to refs/heads/evidence/cellar,
         and shadow's, to refs/heads/shadow/ledger — each job its own
         branch, never forced; nothing names main as a push target; no
         `gh` command opens or merges anything
     M8  `propose` depends on the owner's variable, holds no write
         permission, and its work is conditioned on the switch
     M9  no step reads a secret or a key: no `secrets.`, no Ed25519
         or private-key path; `github.token` only in record's and
         shadow's push, once each
     M10 every checkout keeps no credential (persist-credentials: false)
     M11 the fork guard on `acquire`; one concurrency group, never
         cancelled
     M12 the only network job's command is the snapshot store's
         acquire, whose live host is fixed in code to
         publications.europa.eu
     M13 the shadow job (S9b): after assess; shadow.mjs before
         shadow-branch.mjs's guard before the push; the commit and the
         push each conditioned on `env.MAINT_MODE == 'live'`, so a mock
         run commits nothing

   Each check fails closed: a file it cannot read fails M0.

   WHAT IT CANNOT SEE: whether the workflow is enabled, whether the
   variable is set, whether a ruleset protects evidence/cellar — all
   settings, none in the tree (docs/REGULATORY-MAINTENANCE-WORKFLOW.md).
   ============================================================ */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseWorkflow, auditWorkflows } from '../../release/workflows.mjs';
import { PUBLISHING_WORKFLOW } from '../../release/policy.mjs';
import { CELLAR_HOST } from '../../cellar/resolve.mjs';
import { LIVE_OPTIONS } from '../../cellar/acquire.mjs';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { PROPOSE_VARIABLE } from './propose.mjs';
import { EVIDENCE_BRANCH } from './evidence-guard.mjs';
import { SHADOW_BRANCH } from './shadow-branch.mjs';

export const MAINTENANCE_WORKFLOW = '.github/workflows/regulatory-maintenance.yml';
/* S9b (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9b: the shadow step …»): `shadow` added. */
export const JOBS = Object.freeze(['acquire', 'assess', 'shadow', 'record', 'propose']);
/** The jobs that may write, and the one branch each may push to. */
export const WRITERS = Object.freeze({ record: EVIDENCE_BRANCH, shadow: SHADOW_BRANCH });
export const EXPECTED_HOST = 'publications.europa.eu';
/** The one schedule the author adopted (§8, «Track M automation S9b: the schedule, only the schedule»). */
export const SCHEDULE_CRON = '41 4 * * 3';

const check = (id, ok, why) => ({ id, ok: Boolean(ok), why });
const KEY_PATTERNS = [/secrets\./, /ed25519/i, /private[-_ ]?key/i, /\.pem\b/, /decisions\/[^\s]*key/i, /BEGIN [A-Z ]*PRIVATE/];

/** The checks on one workflow text. `publishers`: auditWorkflows' list for the tree it sits in. */
export function auditMaintenance(text, { publishers = null } = {}) {
  const wf = parseWorkflow(text);
  const out = [];
  if (wf.problems.length) return [check('M0-readable', false, `could not place: ${wf.problems.join('; ')}`)];
  out.push(check('M0-readable', true, 'read in full by agent/release/workflows.mjs parseWorkflow'));

  const jobs = wf.jobs;
  const steps = Object.values(jobs).flatMap((j) => j.steps.map((s) => ({ job: j.id, ...s })));
  const allRuns = steps.map((s) => s.run).join('\n');

  if (publishers) out.push(check('M1-does-not-publish', !publishers.includes(MAINTENANCE_WORKFLOW) && publishers.length === 1 && publishers[0] === PUBLISHING_WORKFLOW, `publishers: ${publishers.join(', ') || 'none'}`));

  const trig = Object.keys(wf.triggers);
  const crons = [...String(wf.triggers.schedule?.raw ?? '').matchAll(/cron:\s*'([^']*)'/g)].map((m) => m[1]);
  const scheduleLines = String(wf.triggers.schedule?.raw ?? '').split('\n').filter((l) => l.trim()).length;
  const liveOnSchedule = /^\s*MAINT_MODE:\s*\$\{\{\s*github\.event_name\s*==\s*'schedule'\s*&&\s*'live'\s*\|\|\s*inputs\.mode\s*\|\|\s*'mock'\s*\}\}\s*$/m.test(text);
  const trigOk = trig.length === 2 && trig.includes('workflow_dispatch') && trig.includes('schedule') && crons.length === 1 && crons[0] === SCHEDULE_CRON && scheduleLines === 1 && liveOnSchedule;
  out.push(check('M2-dispatch-and-one-schedule', trigOk, `triggers: ${trig.join(', ')}; schedule: ${crons.join(' · ') || 'none'} (the author's: ${SCHEDULE_CRON}); a scheduled run is live: ${liveOnSchedule}`));

  const top = Object.entries(wf.permissions ?? {});
  out.push(check('M3-read-only-default', wf.permissions && top.every(([, v]) => v === 'read'), wf.permissions ? `workflow-level: ${top.map(([k, v]) => `${k}: ${v}`).join(', ')}` : 'no workflow-level permissions block'));

  const ids = Object.keys(jobs);
  out.push(check('M4-five-jobs', ids.length === JOBS.length && JOBS.every((j) => ids.includes(j)), `jobs: ${ids.join(', ')}`));

  const writers = Object.values(jobs).filter((j) => Object.values(j.permissions).some((v) => /write/.test(v)));
  const writersOk = writers.every((j) => j.id in WRITERS && Object.entries(j.permissions).every(([k, v]) => k === 'contents' || v !== 'write'));
  out.push(check('M5-writers', writersOk && writers.length <= Object.keys(WRITERS).length,
    `write held by: ${writers.map((j) => `${j.id} (${Object.entries(j.permissions).filter(([, v]) => /write/.test(v)).map(([k]) => k).join(', ')})`).join(', ') || 'none'}`));

  const recordIf = (jobs.record?.ifs ?? []).filter((i) => i.where === 'job').map((i) => i.expr.trim());
  out.push(check('M6-record-disabled', recordIf.length === 1 && recordIf[0] === 'false', `record's job condition: ${recordIf.join(' · ') || 'none'} (must be exactly «false» while the reuse points are undecided)`));

  /* A push may sit on a continued line (`git -C … \` then `push …`): a step is a push when it runs git and a `push` word. */
  const pushes = steps.filter((s) => /\bgit\b/.test(s.run) && /(?:^|\s)push(?:\s|$)/m.test(s.run));
  const pushOk = pushes.every((s) => s.job in WRITERS && new RegExp(`HEAD:refs/heads/${WRITERS[s.job].replace('/', '\\/')}\\s*$`, 'm').test(s.run) && !/--force|\s-f\b|\+HEAD|\+refs/.test(s.run))
    && Object.keys(WRITERS).every((j) => pushes.filter((s) => s.job === j).length <= 1);
  const mainTarget = /push[^\n]*\b(?:main|master)\b/.test(allRuns) || /refs\/heads\/main/.test(allRuns);
  const gh = /\bgh\s+(?:pr|api|release|workflow)\b/.test(allRuns);
  out.push(check('M7-push-own-branch', pushOk && !mainTarget && !gh, `${pushes.length} push step(s): ${pushes.map((s) => s.job).join(', ') || 'none'}${mainTarget ? ' · main named as a target' : ''}${gh ? ' · a gh command' : ''}`));

  const p = jobs.propose;
  const pText = p?.text ?? '';
  const pWrites = p ? Object.values(p.permissions).some((v) => /write/.test(v)) : true;
  const switchStep = p?.steps.find((s) => s.run.includes('PROPOSE_SWITCH'));
  const gated = p ? p.steps.filter((s) => s !== switchStep).every((s) => /steps\.switch\.outputs\.on\s*==\s*'true'/.test(s.ifExpr ?? '')) : false;
  out.push(check('M8-propose-owner-switch', p && pText.includes(`vars.${PROPOSE_VARIABLE}`) && switchStep && /"\$PROPOSE_SWITCH"\s*=\s*"on"/.test(switchStep.run) && gated && !pWrites,
    p ? `reads vars.${PROPOSE_VARIABLE}: ${pText.includes(`vars.${PROPOSE_VARIABLE}`)}; every step after the switch conditioned on it: ${gated}; write permission: ${pWrites}` : 'no propose job'));

  const keyHits = KEY_PATTERNS.filter((re) => re.test(text.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n')));
  const tokenLines = text.split('\n').filter((l) => !/^\s*#/.test(l) && /github\.token/.test(l)).length;
  const tokenJobs = Object.values(jobs).filter((j) => /github\.token/.test(j.text)).map((j) => j.id);
  const tokenInWritersOnly = tokenJobs.every((id) => id in WRITERS) && tokenJobs.every((id) => (jobs[id].text.match(/github\.token/g) ?? []).length === 1);
  out.push(check('M9-no-secret-no-key', keyHits.length === 0 && tokenInWritersOnly && tokenLines <= Object.keys(WRITERS).length,
    `${keyHits.length ? `matches ${keyHits.join(', ')}` : 'no secret or key named'}; github.token in: ${tokenJobs.join(', ') || 'nothing'}${tokenInWritersOnly ? '' : ' — a job that may not push, or twice in one job'}`));

  const checkouts = steps.filter((s) => /^actions\/checkout@/.test(s.uses ?? ''));
  const credOk = Object.values(jobs).every((j) => {
    const n = j.steps.filter((s) => /^actions\/checkout@/.test(s.uses ?? '')).length;
    const m = (j.text.match(/persist-credentials:\s*false/g) ?? []).length;
    return n === m;
  });
  out.push(check('M10-no-persisted-credential', checkouts.length > 0 && credOk, `${checkouts.length} checkout(s), each with persist-credentials: false: ${credOk}`));

  const fork = (jobs.acquire?.ifs ?? []).some((i) => i.where === 'job' && /github\.repository\s*==\s*'[^']+'/.test(i.expr) && /schedule/.test(i.expr));
  const conc = /^concurrency:\s*\n\s+group:\s*\S+\s*\n\s+cancel-in-progress:\s*false\s*$/m.test(text);
  out.push(check('M11-fork-guard-concurrency', fork && conc, `fork guard on acquire: ${fork}; one concurrency group, never cancelled: ${conc}`));

  const acq = jobs.acquire?.steps.find((s) => /agent\/snapshots\/cli\.mjs acquire --live/.test(s.run));
  const networkElsewhere = steps.filter((s) => s.job !== 'acquire' && /\b(?:curl|wget)\b|cli\.mjs acquire|agent\/cellar\/cli\.mjs/.test(s.run));
  out.push(check('M12-one-host', acq && CELLAR_HOST === EXPECTED_HOST && LIVE_OPTIONS.allowed_hosts.length === 1 && LIVE_OPTIONS.allowed_hosts[0] === EXPECTED_HOST && networkElsewhere.length === 0,
    `acquire runs the store's acquire: ${Boolean(acq)}; its live hosts: ${LIVE_OPTIONS.allowed_hosts.join(', ')}; a retrieval in another job: ${networkElsewhere.map((s) => s.job).join(', ') || 'none'}`));

  /* M13 (S9b, 7 Dec 2026): the shadow job's order and its live-only write */
  const sh = jobs.shadow;
  const live = (st) => /^env\.MAINT_MODE\s*==\s*'live'$/.test((st?.ifExpr ?? '').trim());
  const at = (re) => (sh ? sh.steps.findIndex((st) => re.test(st.run ?? '')) : -1);
  const iRun = at(/agent\/maintenance\/schedule\/shadow\.mjs\b/);
  const iCommit = at(/agent\/maintenance\/schedule\/shadow-branch\.mjs\b/);
  const iPush = sh ? sh.steps.findIndex((st) => /\bgit\b/.test(st.run ?? '') && /(?:^|\s)push(?:\s|$)/m.test(st.run ?? '')) : -1;
  const afterAssess = Boolean(sh?.needs?.includes('assess'));
  const ordered = iRun >= 0 && iCommit > iRun && iPush > iCommit;
  const liveOnly = ordered && live(sh.steps[iCommit]) && live(sh.steps[iPush]);
  out.push(check('M13-shadow-live-only', sh && afterAssess && ordered && liveOnly,
    sh ? `after assess: ${afterAssess}; shadow.mjs → guard → push in that order: ${ordered}; commit and push on live only: ${liveOnly}` : 'no shadow job'));
  return out;
}

/** The checks on the repository's own tree. */
export function auditMaintenanceWorkflow({ root = REPO_ROOT } = {}) {
  const path = join(root, MAINTENANCE_WORKFLOW);
  if (!existsSync(path)) return { ok: false, checks: [check('M0-readable', false, `${MAINTENANCE_WORKFLOW} is absent`)] };
  const all = auditWorkflows({ root });
  const publishers = all.workflows.filter((w) => w.publishes).map((w) => w.path);
  const checks = auditMaintenance(readFileSync(path, 'utf8'), { publishers });
  return { ok: checks.every((c) => c.ok), checks, release: all };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = auditMaintenanceWorkflow();
  process.stdout.write(`\n  ${MAINTENANCE_WORKFLOW} — checked as pages.yml is checked\n\n`);
  for (const c of r.checks) process.stdout.write(`    ${c.ok ? '✓' : '✗'} ${c.id}\n        ${c.why}\n`);
  process.stdout.write('\n  This reads the file. It cannot read whether the workflow is enabled, whether the owner\'s variable is set,\n  or whether a ruleset protects evidence/cellar: docs/REGULATORY-MAINTENANCE-WORKFLOW.md.\n\n');
  process.exit(r.ok ? 0 : 1);
}
