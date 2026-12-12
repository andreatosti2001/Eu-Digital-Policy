#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/preview-pr.mjs — the preview pull request
   (Track M automation S10, S10.2; docs/ROADMAP-v2.md §8, «Track M
   automation S10: the preview pull request, the permission»;
   docs/MODE-2-DESIGN.md §7, link 1)

     node agent/maintenance/schedule/preview-pr.mjs --previews DIR --repo OWNER/NAME --shadow DIR --assessment FILE

   Reads what `propose` wrote in DIR (propose.json and one git bundle per
   preview) and, for each preview:

     1. its branch must be `maintenance/<edge id>` — anything else is
        refused, `main` above all;
     2. if that branch already exists on the remote, nothing is done:
        a proposal is opened ONCE, and a person's closing it is not
        undone by the next weekly run;
     3. otherwise the branch is pushed — `refs/heads/<branch>` to the
        same name, never forced (no `+`, no `--force`);
     4. one DRAFT pull request is opened against `main` through
        api.github.com, the host fixed in code, its body saying what the
        preview is and how a person decides it.

   It writes `published.json` beside the previews. It never merges,
   never approves, never comments, never pushes `main`, and reads no key:
   the token is the workflow's, handed in by the environment (PUSH_TOKEN)
   and sent only to github.com and api.github.com. The preview commit
   declares `Proposal:` and no `Approval:`, so the release gate's C7
   refuses it: merged by mistake, it would not deploy (S4, S5).

   WHAT IT PUBLISHES. The composed edge's metadata — CELEX numbers, the
   relation, ids, snapshot ids and SHA-256 (agent/maintenance/plan.mjs
   composeEdge) — and the pages regenerated from it. No byte of a stored
   text. Point 4 of docs/SNAPSHOT-STORE.md §8 is extended to these
   branches and their pull requests, for that metadata only, by the
   author's row above; points 1, 2, 3 and 5 stay undecided.

   OFF UNLESS THE OWNER SWITCHES `propose` ON (REGULATORY_MAINTENANCE_PROPOSE
   = `on`), and only on a `live` run: the workflow's step says both.

   *(12 Dec 2026, the Shadow → Propose integration; §8, «Track M: the
   Shadow → Propose integration».)* `--shadow DIR --assessment FILE` are
   required: before anything is pushed, the Shadow artifact of this run is
   read again (agent/maintenance/schedule/handoff.mjs) and each bundle's
   trace recomputed from it and compared. A bundle with no trace, or one
   that does not recompute, is refused — no branch, no pull request — and
   so is a second bundle of the same proposal or branch. Each pull request
   carries its trace: a person's section and the same as JSON.
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { loadShadowHandoff, verifyTrace, traceSection, workflowIdentity } from './handoff.mjs';

/** The only branches this module pushes. */
export const PREVIEW_PREFIX = 'maintenance/';
/** The branch a preview pull request is opened against, and which is never pushed. */
export const BASE_BRANCH = 'main';
/** The only hosts it speaks to: git over github.com, the pull request over api.github.com. */
export const GITHUB_HOST = 'github.com';
export const GITHUB_API_HOST = 'api.github.com';
export const PR_HOSTS = Object.freeze([GITHUB_HOST, GITHUB_API_HOST]);
export const PUBLISHED_FILE = 'published.json';

const BRANCH = /^maintenance\/[A-Za-z0-9._-]+$/;
const SLUG = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;

/** Why a branch may not be pushed, or null. */
export function branchProblem(branch) {
  if (typeof branch !== 'string' || !BRANCH.test(branch)) return `«${branch}» is not maintenance/<edge id>: this module pushes nothing else`;
  if (branch === BASE_BRANCH || branch.endsWith(`/${BASE_BRANCH}`)) return `«${branch}» names ${BASE_BRANCH}`;
  return null;
}

/** The pull request a preview opens: a draft, against main, saying what it is, which Shadow record it traces to (b.trace,
 *  handoff.mjs), and how a person decides it. */
export function pullRequestOf(b) {
  const key = b.change_id ? `A1|${b.change_id}` : null;
  const body = [
    '## A preview of the maintenance pipeline — not a decision',
    '',
    'Composed by `agent/maintenance/` from the Publications Office\'s metadata (a SPARQL answer) and the naming check of the relating act\'s stored text. **What the relating act amends or repeals has not been read by anyone**; the edge says so and carries `last_verified: null`.',
    '',
    `- Proposal: \`${b.proposal_id}\``,
    `- Proposal-SHA256: \`${b.proposal_sha256}\``,
    `- Change: \`${b.change_id ?? 'unknown'}\`${key ? ` · shadow key \`${key}\`` : ''}`,
    `- Base: \`${b.base}\` · preview commit \`${b.commit}\``,
    `- Files: ${(b.files ?? []).map((f) => `\`${f}\``).join(', ') || 'none'}`,
    '',
    '**This commit is refused by the release gate (C7: no `Approval:` trailer): merged, it would not deploy.**',
    '',
    ...(b.trace ? [traceSection(b.trace), ''] : []),
    '### How a person decides it',
    '',
    `- **Grant or deny** the proposal in the decision ledger (\`agent/implement/decisions/\`, by \`${b.proposal_id}\`); a granted proposal is applied on a decided branch, as \`agent/maintenance/preview.mjs\` describes.`,
    `- **Closing this pull request unmerged without a decision** is a refusal only once recorded: \`node agent/maintenance/review/review.mjs record --key ${key ?? '<A1 key>'} --outcome refused --by "<your name>"\`.`,
    '- Your decision is what mode 2\'s A1 stage is compared with (`docs/MODE-2-DESIGN.md` §7, §9): a `denied`, or a closure recorded as refused, counts against it; a merge with the edge edited is a correction, counted apart.',
    '',
    '_Opened by the regulatory maintenance workflow\'s `propose` job, which the owner switched on. No key signed it; nothing here is an approval._',
  ].join('\n');
  return { title: `maintenance preview: ${b.branch.slice(PREVIEW_PREFIX.length)}`, head: b.branch, base: BASE_BRANCH, body, draft: true, maintainer_can_modify: false };
}

/** The default request: POST to api.github.com only, no redirect followed. */
export async function githubRequest(method, path, payload, token) {
  const url = new URL(path, `https://${GITHUB_API_HOST}`);
  if (url.host !== GITHUB_API_HOST || url.protocol !== 'https:') throw new Error(`refused: ${url.href} is not on ${GITHUB_API_HOST}`);
  const res = await fetch(url, {
    method, redirect: 'error',
    headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'x-github-api-version': '2022-11-28', 'content-type': 'application/json', 'user-agent': 'regulatory-maintenance-preview' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${url.pathname}: HTTP ${res.status}${json?.message ? ` — ${json.message}` : ''}`);
  return json;
}

/**
 * Push each preview of `previewsDir` and open its pull request.
 * @param {{previewsDir:string, slug:string, token?:string|null, remote?:string|null, from?:string, request?:Function}} a
 *   `from`: a repository whose HEAD contains each preview's base — the job's checkout, which `propose` cloned from.
 *   `remote`: where to push (https://github.com/<slug> by default; a local path in the suite).
 *   `request`: (method, path, payload, token) → the API's answer (githubRequest by default).
 */
export async function publishPreviews({ previewsDir, slug, token = null, remote = null, from = process.cwd(), request = githubRequest, shadowDir = null, assessmentFile = null, identity = {} }) {
  if (!SLUG.test(String(slug ?? ''))) throw new Error(`refused: «${slug}» is not OWNER/NAME`);
  const manifest = join(previewsDir, 'propose.json');
  if (!existsSync(manifest)) throw new Error(`no propose.json in ${previewsDir}`);
  const proposed = JSON.parse(readFileSync(manifest, 'utf8'));
  const result = { switched_on: proposed.switched_on === true, published: [], skipped: [], refused: [] };
  if (!result.switched_on) { writeFileSync(join(previewsDir, PUBLISHED_FILE), `${JSON.stringify(result, null, 2)}\n`); return result; }
  /* this run's Shadow record, read again: a preview that does not trace to it is never pushed (handoff.mjs) */
  const loaded = loadShadowHandoff({ shadowDir, assessmentFile, expect: identity });
  if (!loaded.ok) {
    result.shadow = { ok: false, errors: loaded.errors };
    for (const b of proposed.bundles ?? []) result.refused.push({ branch: b.branch ?? null, why: `the Shadow artifact does not verify: ${loaded.errors.join('; ')}` });
    writeFileSync(join(previewsDir, PUBLISHED_FILE), `${JSON.stringify(result, null, 2)}\n`);
    return result;
  }
  result.shadow = { ok: true, shadow_run_id: loaded.shadow.shadow_run_id };
  const seenProposals = new Set();
  const seenBranches = new Set();

  const target = remote ?? `https://${GITHUB_HOST}/${slug}`;
  const auth = token ? ['-c', `http.https://${GITHUB_HOST}/.extraheader=AUTHORIZATION: basic ${Buffer.from(`x-access-token:${token}`).toString('base64')}`] : [];
  const work = mkdtempSync(join(tmpdir(), 'preview-pr-'));
  const git = (args) => execFileSync('git', [...auth, ...args], { cwd: work, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  try {
    git(['init', '-q']);
    /* each bundle holds the preview commit only: its base comes from the checkout it was cloned from. A bundle's
       prerequisites must be reachable from a ref, so the base is fetched INTO A REF of this temporary repository — and
       with --update-shallow: the workflow's checkout is shallow (actions/checkout, depth 1), and from a shallow source
       git fetches the objects but REJECTS the ref («shallow roots are not allowed to be updated»), leaving the base
       unconnected and the bundle refused («some prerequisite commits exist in the object store, but are not connected
       to the repository's history») — the scheduled run of 9 Dec 2026. The ref lives and dies with this directory and
       is never pushed: the one push below names the preview branch only. */
    if ((proposed.bundles ?? []).length) git(['fetch', '-q', '--no-tags', '--update-shallow', from, 'HEAD:refs/heads/preview-base']);
    for (const b of proposed.bundles ?? []) {
      const why = branchProblem(b.branch);
      if (why) { result.refused.push({ branch: b.branch ?? null, why }); continue; }
      const traced = verifyTrace({ loaded, trace: b.trace, bundle: b });
      if (!traced.ok) { result.refused.push({ branch: b.branch, proposal_id: b.proposal_id ?? null, why: `not traceable to this run's Shadow record: ${traced.why}` }); continue; }
      if (seenProposals.has(b.proposal_id) || seenBranches.has(b.branch)) { result.refused.push({ branch: b.branch, proposal_id: b.proposal_id, why: 'a second preview of the same proposal or branch in one run: proposed once' }); continue; }
      seenProposals.add(b.proposal_id);
      seenBranches.add(b.branch);
      const exists = git(['ls-remote', '--heads', target, `refs/heads/${b.branch}`]);
      if (exists) { result.skipped.push({ branch: b.branch, proposal_id: b.proposal_id, why: 'the branch already exists: a proposal is opened once' }); continue; }
      try { git(['cat-file', '-e', `${b.base}^{commit}`]); } catch { result.refused.push({ branch: b.branch, why: `the base ${b.base} is not in ${from}: the preview was not built from this checkout` }); continue; }
      git(['fetch', '-q', join(previewsDir, b.bundle), `refs/heads/${b.branch}:refs/heads/${b.branch}`]);
      git(['push', '-q', target, `refs/heads/${b.branch}:refs/heads/${b.branch}`]);
      const pr = await request('POST', `/repos/${slug}/pulls`, pullRequestOf(b), token);
      result.published.push({ branch: b.branch, proposal_id: b.proposal_id, change_id: b.change_id ?? null, commit: b.commit, shadow_run_id: b.trace.shadow_run_id, shadow_key: b.trace.shadow_key, pull_request: pr?.number ?? null, url: pr?.html_url ?? null });
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  writeFileSync(join(previewsDir, PUBLISHED_FILE), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const previewsDir = val('--previews');
  const slug = val('--repo');
  if (!previewsDir || !slug || !val('--shadow') || !val('--assessment')) { process.stderr.write('usage: node agent/maintenance/schedule/preview-pr.mjs --previews DIR --repo OWNER/NAME --shadow DIR --assessment FILE   (token in PUSH_TOKEN)\n'); process.exit(2); }
  try {
    const r = await publishPreviews({ previewsDir, slug, token: process.env.PUSH_TOKEN || null, shadowDir: val('--shadow'), assessmentFile: val('--assessment'), identity: workflowIdentity() });
    if (!r.switched_on) { process.stdout.write('propose was switched off: nothing to push, no pull request opened.\n'); process.exit(0); }
    process.stdout.write(`${r.published.length} preview(s) pushed and opened as draft pull requests; ${r.skipped.length} skipped (branch exists); ${r.refused.length} refused.\n`);
    for (const p of r.published) process.stdout.write(`  ${p.branch} → #${p.pull_request} ${p.url ?? ''}\n`);
    for (const s of r.skipped) process.stdout.write(`  ${s.branch}: ${s.why}\n`);
    for (const x of r.refused) process.stdout.write(`  REFUSED ${x.branch}: ${x.why}\n`);
    if (r.refused.length) process.exit(1);
  } catch (err) {
    process.stderr.write(`preview-pr: failed — ${err.message}\n`);
    process.exit(1);
  }
}
