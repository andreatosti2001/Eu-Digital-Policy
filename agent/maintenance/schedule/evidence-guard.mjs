#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/evidence-guard.mjs — the guard of the
   evidence branch (Track M automation S5, S5.2; architecture §C.6, §D)

     node agent/maintenance/schedule/evidence-guard.mjs --repo DIR --base <ref|none> --head <ref> [--no-verify]

   Before any write to `evidence/cellar`, this reads the commit range
   base..head of a checkout of that branch and refuses it unless
   EVERY change is one the snapshot store (agent/snapshots/store.mjs,
   docs/SNAPSHOT-STORE.md §3) could have made:

     · a path inside the store's layout — objects/, works/<celex>/<lane>/
       history.jsonl, works/<celex>/<lane>/articles/<sha256>.json,
       runs/<run_id>.json — and nothing else: an ALLOWLIST, as
       agent/scout/schedule/guard.mjs is, so a path nobody imagined is
       refused by default;
     · an object, an index or a run ADDED, never modified, deleted or
       changed in type: each is written once (§3, «content-addressed»,
       «the run record is written once and last»);
     · a history MODIFIED only by appending: the bytes at base are a
       prefix of the bytes at head, and what was appended is whole
       lines (§3, «append-only, hash-chained»);
     · an object whose bytes, gunzipped, hash to its name;
     · a regular file: no link, no submodule.

   With the working tree at head, it then runs the store's own
   verification (agent/snapshots/verify.mjs) over the checkout — the
   chains re-walked, every object re-hashed, every index regenerated —
   unless --no-verify says the caller verifies elsewhere.

   THE GUARD READS AND REFUSES. IT WRITES NOTHING, PUSHES NOTHING AND
   HOLDS NO TOKEN. The push in .github/workflows/regulatory-
   maintenance.yml runs only after this exits 0, and the `record` job
   that would push is disabled in the workflow's code while the five
   reuse points of docs/SNAPSHOT-STORE.md §8 are undecided
   (docs/ROADMAP-v2.md §8, «Track M automation S5: the five reuse
   points …», 6 Dec 2026).

   WHAT IT CANNOT SEE: a force-push or a deletion of the branch made
   by anyone holding write access outside this job. That is a
   repository ruleset, an owner's setting, not in the tree
   (docs/REGULATORY-MAINTENANCE-WORKFLOW.md).
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { SnapshotStore } from '../../snapshots/store.mjs';
import { verifyStore } from '../../snapshots/verify.mjs';

export const EVIDENCE_BRANCH = 'evidence/cellar';
/** git's empty tree: the base of the branch's first commit. */
export const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const LANE = '(?:[a-z]{3}|sparql)';
const CELEX_KEY = '[0-9a-z._-]{1,64}';
/** The store's layout (docs/SNAPSHOT-STORE.md §3), and which kinds may only grow by appending. */
export const LAYOUT = Object.freeze([
  { kind: 'object', re: /^objects\/([0-9a-f]{2})\/([0-9a-f]{64})\.(?:xhtml|html|csv)\.gz$/, append: false },
  { kind: 'history', re: new RegExp(`^works/${CELEX_KEY}/${LANE}/history\\.jsonl$`), append: true },
  { kind: 'index', re: new RegExp(`^works/${CELEX_KEY}/${LANE}/articles/[0-9a-f]{64}\\.json$`), append: false },
  { kind: 'run', re: /^runs\/[0-9a-zA-Z._:-]{1,128}\.json$/, append: false },
]);

export const kindOf = (path) => LAYOUT.find((l) => l.re.test(path)) ?? null;

const git = (repo, args, opts = {}) => execFileSync('git', args, { cwd: repo, maxBuffer: 256 * 1024 * 1024, ...opts });
const gitText = (repo, args) => git(repo, args, { encoding: 'utf8' });
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Every change in base..head, renames split into a deletion and an addition. */
export function changesOf({ repo, base, head }) {
  const out = gitText(repo, ['diff', '--no-renames', '--name-status', '-z', base, head]);
  const parts = out.split('\0').filter((x) => x !== '');
  const changes = [];
  for (let i = 0; i < parts.length; i += 2) changes.push({ status: parts[i], path: parts[i + 1] });
  return changes;
}

/** The mode git records for a path at a ref: 100644, 100755, 120000 (a link), 160000 (a submodule). */
function modeAt(repo, ref, path) {
  const line = gitText(repo, ['ls-tree', ref, '--', path]).trim();
  return line ? line.split(/\s+/)[0] : null;
}

const blob = (repo, ref, path) => git(repo, ['cat-file', 'blob', `${ref}:${path}`]);

/**
 * The refusals for base..head. Empty means every change is one the store could have made.
 * @param {{repo:string, base:string|null, head:string}} a  base null: the branch's first commit.
 */
export function evidenceViolations({ repo, base, head }) {
  const from = base ?? EMPTY_TREE;
  const refused = [];
  const no = (path, why) => refused.push({ path, why });

  for (const { status, path } of changesOf({ repo, base: from, head })) {
    const k = kindOf(path);
    if (!k) { no(path, 'outside the store\'s layout (objects/, works/<celex>/<lane>/history.jsonl or articles/, runs/): the evidence branch holds the store and nothing else'); continue; }
    if (status === 'D') { no(path, `a ${k.kind} deleted: nothing in the store is ever removed — a run found wrong is voided by a later line (docs/SNAPSHOT-STORE.md §3)`); continue; }
    if (status.startsWith('T')) { no(path, `a ${k.kind} changed in type`); continue; }
    if (status !== 'A' && status !== 'M') { no(path, `an unexpected change (${status})`); continue; }

    const mode = modeAt(repo, head, path);
    if (mode !== '100644') { no(path, `not a regular file (mode ${mode}): a link or a submodule could point outside the store`); continue; }

    if (status === 'M' && !k.append) { no(path, `a ${k.kind} rewritten: it is written once and never again (docs/SNAPSHOT-STORE.md §3)`); continue; }
    if (status === 'M') {
      const before = blob(repo, from, path);
      const after = blob(repo, head, path);
      if (after.length <= before.length || !after.subarray(0, before.length).equals(before)) { no(path, 'a history line changed or removed: the history at base is not a prefix of the history at head'); continue; }
      if (after[after.length - 1] !== 0x0a || (before.length && before[before.length - 1] !== 0x0a)) { no(path, 'what was appended is not whole lines'); continue; }
    }
    if (k.kind === 'object') {
      const [, aa, name] = k.re.exec(path);
      if (aa !== name.slice(0, 2)) { no(path, 'an object filed under the wrong prefix'); continue; }
      let got;
      try { got = sha256(gunzipSync(blob(repo, head, path))); } catch (e) { no(path, `an object that is not gzip: ${e.message}`); continue; }
      if (got !== name) no(path, `an object whose bytes hash to ${got}, not to its name`);
    }
  }
  return refused;
}

/** The guard in full: the range, then (unless told not to) the store's own verification of the checkout at head. */
export function guardEvidence({ repo, base, head, verify = true }) {
  const refused = evidenceViolations({ repo, base, head });
  let verification = null;
  if (verify) {
    const at = gitText(repo, ['rev-parse', 'HEAD']).trim();
    const want = gitText(repo, ['rev-parse', head]).trim();
    if (at !== want) refused.push({ path: '(working tree)', why: `the checkout is at ${at.slice(0, 12)}, not at the head examined (${want.slice(0, 12)}): the store's verification would read another tree` });
    else {
      verification = verifyStore(new SnapshotStore({ root: repo }));
      for (const e of verification.errors) refused.push({ path: '(store)', why: e });
    }
  }
  return { ok: refused.length === 0, refused, verification };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const repo = val('--repo');
  const baseArg = val('--base');
  const head = val('--head') ?? 'HEAD';
  if (!repo || !baseArg) {
    process.stderr.write('usage: node agent/maintenance/schedule/evidence-guard.mjs --repo DIR --base <ref|none> --head <ref> [--no-verify]\n');
    process.exit(2);
  }
  const r = guardEvidence({ repo, base: baseArg === 'none' ? null : baseArg, head, verify: !argv.includes('--no-verify') });
  if (r.ok) {
    process.stdout.write(`evidence guard: ok — every change in ${baseArg}..${head} is one the store could have made${r.verification ? `; the store verified (${r.verification.counts.objects} object(s), ${r.verification.counts.lines} line(s))` : ''}\n`);
    process.exit(0);
  }
  process.stderr.write(`evidence guard: REFUSED — ${r.refused.length} change(s) the store could not have made. Nothing may be pushed.\n`);
  for (const x of r.refused) process.stderr.write(`  ✗ ${x.path} — ${x.why}\n`);
  process.exit(1);
}
