#!/usr/bin/env node
/* ============================================================
   agent/maintenance/schedule/shadow-branch.mjs — the shadow ledger on its
   durable home, the branch `shadow/ledger`: commit one run's line, and
   guard what is committed (Track M automation S9b, S9b.3;
   docs/ROADMAP-v2.md §8, «Track M automation S9b: the shadow ledger's
   durable home», 7 Dec 2026)

     node agent/maintenance/schedule/shadow-branch.mjs --repo DIR

   `--repo` is a checkout of `shadow/ledger` (or an empty repository for
   its first commit) into which agent/maintenance/schedule/shadow.mjs has
   just been run with `--dir DIR`: shadow.mjs appended one line to
   DIR/shadow-ledger.jsonl and wrote shadow.json and shadow.md beside it.
   This commits **the ledger file and nothing else** — shadow.json and
   shadow.md stay untracked, for the run's artifact — then guards
   base..HEAD:

     · one path, shadow-ledger.jsonl, a regular file: an ALLOWLIST of one,
       as evidence-guard.mjs's layout is an allowlist — any other path,
       a link, a deletion, a rename is refused;
     · append-only: the bytes at base are a prefix of the bytes at head,
       and what was appended is whole lines;
     · the chain verifies at head (shadow.mjs readLedger: each line's
       previous_sha256 and its id);
     · every appended line is a REAL run (`simulated: false`): a scripted
       run never enters the branch, since `previous` is the last line and
       a scripted line would decide the next real run's «new» and streak.

   IT NEVER PUSHES and holds no token. The push is a separate step of the
   workflow, after this exits 0 (step 4's row). What it cannot see: a
   force-push or a deletion of the branch by anyone with write access —
   the owner's ruleset, not in the tree.

   The ledger holds metadata only — CELEX numbers, relation names, counts,
   classes, change, snapshot and record ids — which the author's row
   «Track M automation S9b: point 4, for the shadow ledger» lets publish.
   No byte of a stored text and no SPARQL answer line (measured, S9b.1).
   ============================================================ */

import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { LEDGER_FILE, parseLedger } from './shadow.mjs';
import { EMPTY_TREE } from './evidence-guard.mjs';

export const SHADOW_BRANCH = 'shadow/ledger';

export const SHADOW_AUTHOR = Object.freeze({
  GIT_AUTHOR_NAME: 'regulatory-maintenance[bot]', GIT_AUTHOR_EMAIL: 'regulatory-maintenance@users.noreply.github.com',
  GIT_COMMITTER_NAME: 'regulatory-maintenance[bot]', GIT_COMMITTER_EMAIL: 'regulatory-maintenance@users.noreply.github.com',
});

const git = (repo, args, env = {}) => execFileSync('git', args, { cwd: repo, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
const gitBuf = (repo, args) => execFileSync('git', args, { cwd: repo, stdio: ['ignore', 'pipe', 'pipe'] });

/** The ledger's bytes at a commit, or an empty buffer when the commit has none (or there is no commit). */
function ledgerAt(repo, ref) {
  if (!ref) return Buffer.alloc(0);
  try { return gitBuf(repo, ['show', `${ref}:${LEDGER_FILE}`]); } catch { return Buffer.alloc(0); }
}

/**
 * Guard base..head of a checkout of shadow/ledger. Reads and refuses; writes nothing.
 * @returns {Promise<{ok:boolean, refused:{path:string, why:string}[], appended:number}>}
 */
export async function guardShadowLedger({ repo, base, head }) {
  const refused = [];
  const from = base ?? EMPTY_TREE;
  const changes = git(repo, ['diff', '--name-status', '--no-renames', '-z', from, head]).split('\0').filter(Boolean);
  const pairs = [];
  for (let i = 0; i < changes.length; i += 2) pairs.push({ status: changes[i], path: changes[i + 1] });
  for (const { status, path } of pairs) {
    if (path !== LEDGER_FILE) { refused.push({ path, why: `only ${LEDGER_FILE} may be on ${SHADOW_BRANCH} (an allowlist of one)` }); continue; }
    if (!['A', 'M'].includes(status)) refused.push({ path, why: `status ${status}: the ledger is only ever created or appended to` });
    if (status === 'A' && base && ledgerAt(repo, base).length) refused.push({ path, why: 'added while the base already holds it' });
  }
  const mode = git(repo, ['ls-tree', head, '--', LEDGER_FILE]).split(/\s+/)[0] || null;
  if (mode && mode !== '100644') refused.push({ path: LEDGER_FILE, why: `mode ${mode}: a regular file only — no link, no executable, no submodule` });

  const before = ledgerAt(repo, base);
  const after = ledgerAt(repo, head);
  if (!after.subarray(0, before.length).equals(before)) refused.push({ path: LEDGER_FILE, why: 'not an append: the bytes at base are not a prefix of the bytes at head — a line was rewritten, removed or cut' });
  const added = after.subarray(before.length).toString('utf8');
  if (added.length && !added.endsWith('\n')) refused.push({ path: LEDGER_FILE, why: 'what was appended is not whole lines' });

  const chain = parseLedger(after.toString('utf8'));
  for (const e of chain.errors) refused.push({ path: LEDGER_FILE, why: `the chain does not verify at head: ${e}` });
  const appendedLines = added.split('\n').filter(Boolean);
  appendedLines.forEach((line, i) => {
    let r = null;
    try { r = JSON.parse(line); } catch { return; /* reported by the chain */ }
    if (r.simulated !== false) refused.push({ path: LEDGER_FILE, why: `appended line ${i + 1} is not a real run (simulated: ${JSON.stringify(r.simulated)}): a scripted run never enters ${SHADOW_BRANCH}` });
  });
  return { ok: refused.length === 0, refused, appended: appendedLines.length };
}

/**
 * Commit the ledger file of `repo` (and nothing else), then guard base..HEAD.
 * Returns { committed, base, head, guard }; `committed: false` when the ledger did not change.
 */
export async function commitShadowLedger({ repo, message = null, env = SHADOW_AUTHOR }) {
  const path = join(repo, LEDGER_FILE);
  if (!existsSync(path)) throw new Error(`no ${LEDGER_FILE} in ${repo}: shadow.mjs was not run with --dir on this checkout`);
  if (lstatSync(path).isSymbolicLink()) throw new Error(`${LEDGER_FILE} is a link, which is never committed`);
  let base = null;
  try { base = git(repo, ['rev-parse', '--verify', '-q', 'HEAD']).trim() || null; } catch { base = null; }
  git(repo, ['add', '--', LEDGER_FILE]);
  const staged = git(repo, ['diff', '--cached', '--name-only']).trim();
  if (!staged) return { committed: false, base, head: base, guard: { ok: true, refused: [], appended: 0 } };
  git(repo, ['commit', '-q', '-m', message ?? 'shadow: one real run of mode 2\'s shadow mode\n\nAppended by agent/maintenance/schedule/shadow-branch.mjs and checked by its guard before any push.\nNothing was published: the shadow mode records what mode 2 would have done.'], env);
  const head = git(repo, ['rev-parse', 'HEAD']).trim();
  return { committed: true, base, head, guard: await guardShadowLedger({ repo, base, head }) };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const repo = val('--repo');
  if (!repo) {
    process.stderr.write('usage: node agent/maintenance/schedule/shadow-branch.mjs --repo DIR\n');
    process.exit(2);
  }
  try {
    const r = await commitShadowLedger({ repo });
    if (!r.committed) { process.stdout.write(`shadow-branch: nothing new — ${SHADOW_BRANCH} already holds this run\n`); process.exit(0); }
    if (r.guard.ok) { process.stdout.write(`shadow-branch: committed ${r.head.slice(0, 12)} on ${r.base ? r.base.slice(0, 12) : 'an empty branch'}, ${r.guard.appended} line(s); the guard passed. Nothing was pushed.\n`); process.exit(0); }
    process.stderr.write(`shadow-branch: REFUSED by the guard — ${r.guard.refused.length} finding(s). Nothing may be pushed.\n`);
    for (const x of r.guard.refused) process.stderr.write(`  ✗ ${x.path} — ${x.why}\n`);
    process.exit(1);
  } catch (err) {
    process.stderr.write(`shadow-branch: failed — ${err.message}\n`);
    process.exit(1);
  }
}
