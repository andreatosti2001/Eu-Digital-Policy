#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/record.mjs — one run's store, committed
   to a checkout of the evidence branch, and guarded
   (Track M automation S5, S5.1 `record`; architecture §C.6, §D)

     node agent/maintenance/schedule/record.mjs --store DIR --repo DIR [--message TEXT]

   `--store` is the store an `acquire` job left (agent/snapshots/,
   docs/SNAPSHOT-STORE.md §3), which began as a copy of the evidence
   branch and only appended to it. `--repo` is a checkout of the
   evidence branch, or an empty repository for its first commit. This
   copies the store's files over the checkout — OVERWRITING, on
   purpose: a file the run rewrote then shows up as a modification and
   the guard refuses it, so the copy decides nothing and the guard
   decides everything — commits, and runs
   agent/maintenance/schedule/evidence-guard.mjs on base..HEAD.

   IT NEVER PUSHES. On a refusal it exits 1 and the commit stays in a
   checkout that the job throws away. The push is a separate step of
   the workflow, after this exits 0 — and the `record` job is DISABLED
   IN THE WORKFLOW'S CODE while the five reuse points of
   docs/SNAPSHOT-STORE.md §8 are undecided (docs/ROADMAP-v2.md §8,
   6 Dec 2026). Until a §8 row decides them, this runs on temporary
   repositories in agent/maintenance/schedule/selftest.mjs and nowhere
   else.
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { guardEvidence, kindOf } from './evidence-guard.mjs';

export const RECORD_AUTHOR = Object.freeze({
  GIT_AUTHOR_NAME: 'regulatory-maintenance[bot]', GIT_AUTHOR_EMAIL: 'regulatory-maintenance@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'regulatory-maintenance[bot]', GIT_COMMITTER_EMAIL: 'regulatory-maintenance@users.noreply.github.com',
});

const git = (repo, args, env = {}) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...process.env, ...env } }).trim();

/** Every regular file under the store, relative to it. A link is not followed and is reported. */
export function storeFiles(storeDir) {
  const files = [];
  const odd = [];
  const walk = (d) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = lstatSync(p);
      if (st.isSymbolicLink()) odd.push(relative(storeDir, p));
      else if (st.isDirectory()) walk(p);
      else files.push(relative(storeDir, p).split('\\').join('/'));
    }
  };
  if (existsSync(storeDir)) walk(storeDir);
  return { files, odd };
}

/**
 * Copy, commit, guard. Returns { committed, base, head, guard }; `committed: false` when the run
 * added nothing the branch did not already hold.
 */
export function recordRun({ storeDir, repo, message = null, env = RECORD_AUTHOR }) {
  const { files, odd } = storeFiles(storeDir);
  if (odd.length) throw new Error(`the store holds link(s), which are never copied: ${odd.join(', ')}`);
  /* Files outside the layout are copied too, so that the guard, and nothing here, refuses them. */
  for (const rel of files) {
    const to = join(repo, ...rel.split('/'));
    mkdirSync(dirname(to), { recursive: true });
    copyFileSync(join(storeDir, ...rel.split('/')), to);
  }
  let base = null;
  try { base = git(repo, ['rev-parse', '--verify', '-q', 'HEAD']); } catch { base = null; }
  git(repo, ['add', '-A']);
  const staged = git(repo, ['diff', '--cached', '--name-only']);
  if (!staged) return { committed: false, base, head: base, files: files.length, guard: { ok: true, refused: [], verification: null } };
  const added = git(repo, ['diff', '--cached', '--name-only', '--diff-filter=A']).split('\n').filter(Boolean);
  const runs = added.filter((f) => kindOf(f)?.kind === 'run').map((f) => f.slice(5, -5));
  git(repo, ['commit', '-q', '-m', message ?? `evidence: ${runs.length} run(s) of the snapshot store${runs.length ? ` (${runs.join(', ')})` : ''}\n\nAppended by agent/maintenance/schedule/record.mjs and checked by evidence-guard.mjs before any push.\nNo text was read for its meaning.`], env);
  const head = git(repo, ['rev-parse', 'HEAD']);
  return { committed: true, base, head, files: files.length, guard: guardEvidence({ repo, base, head }) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const storeDir = val('--store');
  const repo = val('--repo');
  if (!storeDir || !repo) {
    process.stderr.write('usage: node agent/maintenance/schedule/record.mjs --store DIR --repo DIR [--message TEXT]\n');
    process.exit(2);
  }
  try {
    const r = recordRun({ storeDir, repo, message: val('--message') });
    if (!r.committed) { process.stdout.write('record: nothing new — the branch already holds every file of this run\n'); process.exit(0); }
    if (r.guard.ok) { process.stdout.write(`record: committed ${r.head.slice(0, 12)} on ${r.base ? r.base.slice(0, 12) : 'an empty branch'}; the guard passed. Nothing was pushed.\n`); process.exit(0); }
    process.stderr.write(`record: REFUSED by the evidence guard — ${r.guard.refused.length} change(s). Nothing may be pushed.\n`);
    for (const x of r.guard.refused) process.stderr.write(`  ✗ ${x.path} — ${x.why}\n`);
    process.exit(1);
  } catch (err) {
    process.stderr.write(`record: failed — ${err.message}\n`);
    process.exit(1);
  }
}
