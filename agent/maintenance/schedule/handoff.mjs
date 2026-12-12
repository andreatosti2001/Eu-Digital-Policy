#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/handoff.mjs — the Shadow → Propose
   contract: every preview traceable to the Shadow record of the same
   workflow run (Track M, the Shadow/Propose integration, 12 Dec 2026;
   docs/ROADMAP-v2.md §8, «Track M: the Shadow → Propose integration»;
   docs/REGULATORY-MAINTENANCE-WORKFLOW.md §2a)

     node agent/maintenance/schedule/handoff.mjs verify --previews DIR --shadow DIR --assessment FILE
                                                       [--run-id ID --repository OWNER/NAME --sha SHA]

   THE ORDER: acquire → assess → shadow → propose. `shadow` writes, beside
   shadow.json, one file `shadow-handoff.json` (schema shadow-handoff-v1):
   the workflow run that produced it (repository, run id, attempt, commit),
   the Shadow run's id, the SHA-256 of shadow.json and the SHA-256 of the
   assessment.json it classified. It holds no classification of its own:
   shadow.json stays the one home of every class, eligibility, anomaly
   and halt (one home per fact). `propose` and `preview-pr` read the
   three files of THAT run's artifacts and refuse:

     · a handoff, a shadow.json or an assessment.json that is missing;
     · a handoff of another workflow run, repository or commit;
     · a shadow.json whose bytes, or whose id, do not hash as declared;
     · an assessment.json whose bytes are not the ones Shadow classified;
     · a composed operation with no A1 Shadow entry for its change_id,
       or one whose proposal_id or edge differs from the entry's;
     · a second operation with the same proposal_id in one run.

   A refusal is never a fallback: no preview is built, no branch pushed,
   no pull request opened for what cannot be traced.

   TWO ELIGIBILITIES, KEPT APART. Shadow's `eligible` / `would_publish`
   say whether MODE 2 could publish a case WITHOUT a person (§0a), and a
   halt blocks that for the whole run. They are not a condition of a
   preview: a preview is a DRAFT pull request for a person, and it is the
   very surface mode 2's A1 stage is compared with (docs/MODE-2-DESIGN.md
   §7, §14.1 step 2) — a case mode 2 may not publish is often the one a
   person most needs to read. So a traced A1 operation is proposed for
   human review whatever its automatic-publication verdict, and the
   verdict, its reason, its flags (M-1, …) and every anomaly of the run
   are disclosed in the trace and in the pull request, never dropped.
   `authorises_publication` is always false: nothing here authorises one.

   It reads files and writes none, except the CLI's report to stdout. No
   request, no git, no key.
   ============================================================ */

import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SHADOW_SCHEMA } from './shadow.mjs';

export const HANDOFF_FILE = 'shadow-handoff.json';
export const HANDOFF_SCHEMA = 'shadow-handoff-v1';
export const TRACE_SCHEMA = 'shadow-trace-v1';
/** The classes whose composed operation Propose turns into a preview: only A1 composes an edge (A0, A2 compose nothing). */
export const PROPOSABLE_CLASS = 'A1';
export const NOT_AN_APPROVAL = 'This proposal is not an approval: a draft pull request for a person to decide. Nothing here authorises publication, automatic or otherwise.';

const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const arr = (x) => (Array.isArray(x) ? x : []);

/** The workflow run, as GitHub Actions names it in every job's environment. A field it does not set is null. */
export function workflowIdentity(env = process.env) {
  const v = (k) => (env[k] === undefined || env[k] === '' ? null : String(env[k]));
  return { repository: v('GITHUB_REPOSITORY'), run_id: v('GITHUB_RUN_ID'), run_attempt: v('GITHUB_RUN_ATTEMPT'), sha: v('GITHUB_SHA') };
}

/** The handoff for one Shadow run: identity and hashes only. */
export function handoffOf({ shadowBytes, assessmentSha256, identity, appended }) {
  const shadow = JSON.parse(Buffer.from(shadowBytes).toString('utf8'));
  return {
    schema: HANDOFF_SCHEMA,
    shadow_run_id: shadow.shadow_run_id ?? null,
    shadow_sha256: sha256(shadowBytes),
    assessment_sha256: assessmentSha256,
    workflow: { repository: identity?.repository ?? null, run_id: identity?.run_id ?? null, run_attempt: identity?.run_attempt ?? null, sha: identity?.sha ?? null },
    /* false when the ledger already held this assessment's run (shadow.mjs recordShadow): shadow.json is then that run */
    appended: appended === true,
  };
}

/** The id rule of the shadow ledger (shadow.mjs parseLedger), on one record. */
const idHolds = (rec) => { const { shadow_run_id, ...rest } = rec; return shadow_run_id === `shd-${sha256(JSON.stringify(rest)).slice(0, 16)}`; };

/**
 * Read and check the Shadow artifact and the assessment it classified.
 * @param {{shadowDir:string, assessmentFile:string, expect?:{repository?:string|null, run_id?:string|null, sha?:string|null}}} a
 *   `expect`: the run the reader belongs to. A field given must equal the handoff's; a field null is not compared — the
 *   workflow gives all three, so on GitHub every one is compared.
 * @returns {{ok:boolean, errors:string[], handoff:object|null, shadow:object|null, assessment:object|null}}
 */
export function loadShadowHandoff({ shadowDir, assessmentFile, expect = {} }) {
  const errors = [];
  const fail = () => ({ ok: false, errors, handoff: null, shadow: null, assessment: null });
  const hPath = join(String(shadowDir ?? ''), HANDOFF_FILE);
  const sPath = join(String(shadowDir ?? ''), 'shadow.json');
  if (!shadowDir || !existsSync(hPath)) { errors.push(`no ${HANDOFF_FILE} in ${shadowDir ?? '(no --shadow given)'}: the Shadow run of this workflow left no handoff — nothing is proposed`); return fail(); }
  if (!existsSync(sPath)) { errors.push(`no shadow.json in ${shadowDir}: the Shadow record is missing — nothing is proposed`); return fail(); }
  if (!assessmentFile || !existsSync(assessmentFile)) { errors.push(`no assessment at ${assessmentFile ?? '(no --assessment given)'}: what Shadow classified cannot be checked — nothing is proposed`); return fail(); }
  let handoff, shadow, assessment;
  const sBytes = readFileSync(sPath);
  const aBytes = readFileSync(assessmentFile);
  try { handoff = JSON.parse(readFileSync(hPath, 'utf8')); } catch { errors.push(`${HANDOFF_FILE} is not JSON`); return fail(); }
  try { shadow = JSON.parse(sBytes.toString('utf8')); } catch { errors.push('shadow.json is not JSON'); return fail(); }
  try { assessment = JSON.parse(aBytes.toString('utf8')); } catch { errors.push('assessment.json is not JSON'); return fail(); }

  if (handoff.schema !== HANDOFF_SCHEMA) errors.push(`${HANDOFF_FILE}: schema ${handoff.schema}, not ${HANDOFF_SCHEMA}`);
  if (shadow.schema !== SHADOW_SCHEMA) errors.push(`shadow.json: schema ${shadow.schema}, not ${SHADOW_SCHEMA}`);
  if (sha256(sBytes) !== handoff.shadow_sha256) errors.push('shadow.json does not hash to the handoff\'s shadow_sha256: it is not the file this Shadow run wrote');
  if (!idHolds(shadow)) errors.push('shadow.json: its shadow_run_id does not hash to its content — the record was altered');
  if (shadow.shadow_run_id !== handoff.shadow_run_id) errors.push(`shadow.json is run ${shadow.shadow_run_id}, the handoff names ${handoff.shadow_run_id}`);
  const aSha = sha256(aBytes);
  if (aSha !== shadow.assessment_sha256) errors.push(`assessment.json hashes to ${aSha.slice(0, 12)}, Shadow classified ${String(shadow.assessment_sha256).slice(0, 12)}: not the same assessment`);
  if (aSha !== handoff.assessment_sha256) errors.push(`assessment.json hashes to ${aSha.slice(0, 12)}, the handoff names ${String(handoff.assessment_sha256).slice(0, 12)}`);
  if ((assessment.simulated === true) !== (shadow.simulated === true)) errors.push(`the assessment is ${assessment.simulated ? '' : 'not '}simulated and the Shadow run ${shadow.simulated ? 'is' : 'is not'}`);
  for (const k of ['repository', 'run_id', 'sha']) {
    if (expect[k] === undefined || expect[k] === null) continue;
    if (String(handoff.workflow?.[k] ?? '') !== String(expect[k])) errors.push(`the Shadow artifact is of ${k} ${handoff.workflow?.[k] ?? 'none'}, this run is ${expect[k]}: outputs of different workflow runs are never mixed`);
  }
  const keys = arr(shadow.entries).map((e) => e.key);
  const dup = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
  if (dup.length) errors.push(`shadow.json holds the key${dup.length > 1 ? 's' : ''} ${dup.join(', ')} more than once: a detection must map to one entry`);
  if (errors.length) return fail();
  return { ok: true, errors, handoff, shadow, assessment };
}

/**
 * The trace of one composed operation, or the refusal. Pure.
 * @param {{loaded:{handoff:object, shadow:object, assessment:object}, op:{change_id:string|null, edge_id:string, proposal_id:string, from?:string, to?:string, kind?:string, at?:string}}} a
 * @returns {{ok:true, trace:object} | {ok:false, code:string, why:string}}
 */
export function traceOf({ loaded, op }) {
  const { handoff, shadow, assessment } = loaded;
  const no = (code, why) => ({ ok: false, code, why });
  if (!op?.change_id) return no('no_change_id', `the operation ${op?.edge_id ?? '?'} carries no change_id: it cannot be matched to a Shadow record`);
  const inAssessment = arr(assessment.composed).filter((c) => c.change_id === op.change_id);
  if (inAssessment.length !== 1) return no('not_in_assessment', `the assessment Shadow classified composed ${inAssessment.length} operation(s) for ${op.change_id}, not one`);
  const a = inAssessment[0];
  if (a.edge_id !== op.edge_id || a.proposal_id !== op.proposal_id) return no('assessment_mismatch', `the assessment composed ${a.edge_id} (${a.proposal_id}) for ${op.change_id}; this operation is ${op.edge_id} (${op.proposal_id})`);
  const key = `${PROPOSABLE_CLASS}|${op.change_id}`;
  const entries = arr(shadow.entries).filter((e) => e.key === key);
  if (entries.length !== 1) return no('no_shadow_record', `Shadow run ${shadow.shadow_run_id} has ${entries.length} entr${entries.length === 1 ? 'y' : 'ies'} for ${key}: no proposal without its Shadow record`);
  const e = entries[0];
  if (e.class !== PROPOSABLE_CLASS || e.change_id !== op.change_id) return no('shadow_mismatch', `the Shadow entry ${key} is class ${e.class}, change ${e.change_id}`);
  if (e.proposal_id !== op.proposal_id) return no('shadow_mismatch', `Shadow recorded proposal ${e.proposal_id ?? 'none'} for ${op.change_id}; this operation is ${op.proposal_id}`);
  const edge = e.edge ?? null;
  for (const f of ['from', 'to', 'kind', 'at']) if (op[f] !== undefined && (edge?.[f] ?? null) !== (op[f] ?? null)) return no('shadow_mismatch', `Shadow recorded ${f} ${edge?.[f] ?? 'none'} for ${op.edge_id}; this operation has ${op[f]}`);
  if ((edge?.id ?? null) !== op.edge_id) return no('shadow_mismatch', `Shadow recorded edge ${edge?.id ?? 'none'} for ${op.change_id}; this operation is ${op.edge_id}`);

  return {
    ok: true,
    trace: {
      schema: TRACE_SCHEMA,
      workflow: { ...handoff.workflow },
      shadow_run_id: shadow.shadow_run_id,
      shadow_sha256: handoff.shadow_sha256,
      assessment_sha256: shadow.assessment_sha256,
      as_of: shadow.as_of,
      simulated: shadow.simulated === true,
      change_id: op.change_id,
      shadow_key: key,
      classification: e.class,
      flags: [...arr(e.flags)],
      proposal_id: op.proposal_id,
      edge_id: op.edge_id,
      /* mode 2's verdict, disclosed as Shadow wrote it — never a condition of this proposal */
      automatic_publication: {
        eligible: e.eligible === true,
        would_publish: e.would_publish ?? null,
        reason: e.why ?? null,
        why_not: e.why_not ?? null,
        run_halted: shadow.halted === true,
      },
      anomalies: arr(shadow.anomalies).map((x) => ({ kind: x.kind, celex: x.celex ?? null, why: x.why })),
      human_review: { proposed: true, basis: 'a composed A1 operation recorded by this Shadow run, matched by change_id, proposal_id and edge; proposed for a person whatever its automatic-publication verdict' },
      authorises_publication: false,
      statement: NOT_AN_APPROVAL,
    },
  };
}

/** The operation a bundle or a published preview names, in the shape traceOf reads. */
const opOf = (trace) => ({ change_id: trace?.change_id ?? null, edge_id: trace?.edge_id, proposal_id: trace?.proposal_id });

/** Recompute a stored trace from the artifacts and compare it field for field. Independent of the code that stored it. */
export function verifyTrace({ loaded, trace, bundle = null }) {
  if (!trace || trace.schema !== TRACE_SCHEMA) return { ok: false, why: `no ${TRACE_SCHEMA} trace: the proposal cannot be traced to its Shadow record` };
  if (bundle && (bundle.proposal_id !== trace.proposal_id || (bundle.change_id ?? null) !== trace.change_id)) return { ok: false, why: `the bundle is ${bundle.proposal_id} (${bundle.change_id ?? 'no change'}), its trace names ${trace.proposal_id} (${trace.change_id})` };
  const again = traceOf({ loaded, op: opOf(trace) });
  if (!again.ok) return { ok: false, why: again.why };
  if (JSON.stringify(again.trace) !== JSON.stringify(trace)) return { ok: false, why: 'the stored trace differs from the one the Shadow artifact gives: altered or of another run' };
  return { ok: true, why: null };
}

/** The pull request's traceability section: a person's reading, then the machine's. */
export function traceSection(t) {
  const ap = t.automatic_publication;
  const verdict = ap.would_publish === true ? 'would publish' : ap.would_publish === null ? 'NOT DETERMINED' : 'would not publish';
  const L = [
    '### Shadow traceability',
    '',
    `- Shadow run: \`${t.shadow_run_id}\` · workflow run \`${t.workflow.run_id ?? 'none'}\` (attempt ${t.workflow.run_attempt ?? 'none'}) on \`${t.workflow.sha ?? 'none'}\``,
    `- Assessment SHA-256: \`${t.assessment_sha256}\` · as of ${t.as_of}${t.simulated ? ' (SIMULATED)' : ''}`,
    `- Shadow change: \`${t.change_id}\` · key \`${t.shadow_key}\` · class **${t.classification}**${t.flags.length ? ` · flags **${t.flags.join(', ')}**` : ''}`,
    `- Proposal: \`${t.proposal_id}\` · edge \`${t.edge_id}\``,
    `- Automatic publication (mode 2): ${ap.eligible ? 'eligible' : '**not eligible**'}; ${verdict}${ap.run_halted ? '; **the Shadow run HALTED** (mechanism 5): nothing of this run may be published automatically' : ''}`,
    `  - Shadow's reason: ${ap.reason ?? 'none recorded'}`,
  ];
  if (ap.why_not && ap.why_not !== ap.reason) L.push(`  - Why not published: ${ap.why_not}`);
  if (t.anomalies.length) for (const a of t.anomalies) L.push(`- Anomaly: ${a.kind}${a.celex ? ` (${a.celex})` : ''} — ${a.why}`);
  else L.push('- Anomalies in this Shadow run: none');
  L.push('- Human review: proposed — a restriction on automatic publication does not withhold a draft from a person; it is disclosed above.');
  L.push(`- **${t.statement}**`);
  L.push('');
  L.push('```json');
  L.push(JSON.stringify(t, null, 2));
  L.push('```');
  return L.join('\n');
}

/** Verify every bundle of a propose.json against the Shadow artifact. */
export function verifyPreviews({ previewsDir, shadowDir, assessmentFile, expect = {} }) {
  const manifest = join(previewsDir, 'propose.json');
  if (!existsSync(manifest)) return { ok: false, errors: [`no propose.json in ${previewsDir}`], bundles: [] };
  const proposed = JSON.parse(readFileSync(manifest, 'utf8'));
  if (proposed.switched_on !== true) return { ok: true, errors: [], bundles: [], switched_on: false };
  const loaded = loadShadowHandoff({ shadowDir, assessmentFile, expect });
  if (!loaded.ok) return { ok: false, errors: loaded.errors, bundles: [] };
  const bundles = arr(proposed.bundles).map((b) => ({ proposal_id: b.proposal_id, ...verifyTrace({ loaded, trace: b.trace, bundle: b }) }));
  return { ok: bundles.every((b) => b.ok), errors: bundles.filter((b) => !b.ok).map((b) => `${b.proposal_id}: ${b.why}`), bundles, switched_on: true };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  if (argv[0] !== 'verify' || !val('--previews') || !val('--shadow') || !val('--assessment')) {
    process.stderr.write('usage: node agent/maintenance/schedule/handoff.mjs verify --previews DIR --shadow DIR --assessment FILE [--run-id ID --repository OWNER/NAME --sha SHA]\n');
    process.exit(2);
  }
  const r = verifyPreviews({ previewsDir: val('--previews'), shadowDir: val('--shadow'), assessmentFile: val('--assessment'), expect: { run_id: val('--run-id'), repository: val('--repository'), sha: val('--sha') } });
  if (r.switched_on === false) { process.stdout.write('propose was switched off: no preview to trace.\n'); process.exit(0); }
  for (const b of r.bundles) process.stdout.write(`  ${b.ok ? '✓' : '✗'} ${b.proposal_id}${b.ok ? '' : ` — ${b.why}`}\n`);
  for (const e of r.ok ? [] : r.errors) process.stderr.write(`  ✗ ${e}\n`);
  process.stdout.write(r.ok ? `every preview (${r.bundles.length}) traces to its Shadow record\n` : 'NOT traceable — no such preview may be opened as a pull request\n');
  process.exit(r.ok ? 0 : 1);
}
