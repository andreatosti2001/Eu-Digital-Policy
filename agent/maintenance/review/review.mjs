#!/usr/bin/env node
/* ============================================================
   agent/maintenance/review/review.mjs — the review ledger of mode 2's
   A0 stage: a person's verdict on an A0 alert or an A2 corrigendum
   the shadow mode classified (Track M automation S9, S9.2;
   docs/ROADMAP-v2.md §8, «Track M automation S8: the comparison with
   the person, A0 and A2» — the design — and «Track M automation S9:
   where the review ledger lives» — the home)

     node agent/maintenance/review/review.mjs record --key KEY --outcome upheld|refused --by NAME [--note TEXT] [--shadow DIR] [--dir DIR]
     node agent/maintenance/review/review.mjs list   [--dir DIR]
     node agent/maintenance/review/review.mjs queue  [--shadow DIR] [--dir DIR]

   THE FILE. reviews.jsonl in this directory, COMMITTED — unlike the
   shadow ledger (agent/records/shadow/, git-ignored), a person's
   verdict has to outlive the container it was given in. Append-only,
   one line per shadow key, each line chained to the one before by its
   SHA-256, as the shadow ledger is. This directory is on
   NEVER_AUTOMATIC_PATHS (agent/policy/governance.mjs): no grant may
   name it, so no automatic act can write a verdict, nor change this
   module.

   A LINE. { review_id, schema, key, class, outcome, decided_by,
   read_at, shadow_run_id, note, previous_sha256, sequence }.
     key          the shadow entry's key: A0|<change_id>,
                  A0|text|<celex>|<snapshot_id>, A2|<change_id> — the
                  key S8 measured to be stable across runs
     outcome      upheld | refused. «refused» is what the person would
                  not have let mode 2 publish; it counts against the
                  A0 stage's criterion (docs/MODE-2-DESIGN.md §9)
     decided_by   a person's name. An agent of this system, the
                  pipeline, a bot or a SIMULATED: name is refused — at
                  write AND at read, because a check that runs only at
                  write protects only the file this process wrote
                  (the reasoning of agent/implement/ledger.mjs)
     read_at      when the line was written, UTC
     shadow_run_id  the latest recorded shadow run holding the key: what
                  the person was shown

   WHAT IT IS NOT. Not authentication: whoever can write the tree can
   write a line, as with the grant ledger. Not a signature: no key, by
   the design's row. Not an approval: it authorises nothing, and the
   release gate never reads it (agent/implement/decisions/ is the one
   home of an approval). It reads the shadow ledger and writes this
   file; it makes no request, runs no git, and never touches data/.
   ============================================================ */

import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { REPO_ROOT } from '../../implement/baseline.mjs';
import { AGENT_NAMES } from '../../orchestrator/capabilities.mjs';
import { SIMULATED_PREFIX } from '../../implement/attestation.mjs';
import { readLedger, DEFAULT_SHADOW_DIR, STAGE_OF } from '../schedule/shadow.mjs';
export { personOf } from '../schedule/shadow.mjs';

export const REVIEW_FILE = 'reviews.jsonl';
export const REVIEW_DIR = join(REPO_ROOT, 'agent', 'maintenance', 'review');
export const REVIEW_SCHEMA = 'mode2-review-v1';
export const OUTCOMES = Object.freeze(['upheld', 'refused']);
/** The classes a review ledger line may name: the A0 stage's. A1 is compared on its pull request (S10). */
export const REVIEWABLE_CLASSES = Object.freeze(Object.keys(STAGE_OF).filter((c) => STAGE_OF[c] === 'A0'));
/** Names that are never a person: the pipeline's and CI's own, besides every agent of the capability register. */
export const NOT_A_PERSON = Object.freeze(['regulatory-maintenance', 'maintenance-pipeline', 'maintenance-auto', 'mode-2', 'mode2', 'shadow', 'github-actions', 'claude', 'agent', 'bot']);

const sha256 = (s) => createHash('sha256').update(s).digest('hex');
const arr = (x) => (Array.isArray(x) ? x : []);

/** Why `name` cannot be a person's, or null. */
export function notAPerson(name) {
  const n = String(name ?? '').trim();
  if (!n) return 'a verdict with no decided_by is a record of nobody having read the case';
  if (n.startsWith(SIMULATED_PREFIX)) return `"${n}" is a SIMULATED name: a fixture is not a person`;
  const low = n.toLowerCase();
  if (AGENT_NAMES.includes(low)) return `"${n}" names a role of this system's capability register, not a person: an agent may not record a person's verdict`;
  if (NOT_A_PERSON.includes(low) || /\[bot\]$/.test(low)) return `"${n}" is the pipeline's, CI's or a bot's name, not a person's`;
  return null;
}

/** Why a line's own fields are malformed, or [] — checked at read, whatever wrote the line. */
function lineProblems(r) {
  const out = [];
  if (r.schema !== REVIEW_SCHEMA) out.push(`schema ${r.schema}, not ${REVIEW_SCHEMA}`);
  if (!REVIEWABLE_CLASSES.includes(r.class)) out.push(`class ${r.class} is not one a review ledger records (${REVIEWABLE_CLASSES.join(', ')})`);
  if (typeof r.key !== 'string' || !r.key.startsWith(`${r.class}|`)) out.push(`key ${r.key} does not carry its class`);
  if (!OUTCOMES.includes(r.outcome)) out.push(`outcome ${r.outcome} is not ${OUTCOMES.join(' or ')}`);
  const who = notAPerson(r.decided_by);
  if (who) out.push(who);
  if (typeof r.read_at !== 'string' || Number.isNaN(Date.parse(r.read_at))) out.push('read_at is not a time');
  return out;
}

/**
 * The ledger's lines and whether it holds. `ok` is the chain; a line that chains but names no person, or a
 * second line for a key, is listed in `refused` and NOT honoured — `byKey` holds only honoured verdicts.
 */
export function readReviews(dir = REVIEW_DIR) {
  const path = join(dir, REVIEW_FILE);
  const empty = { ok: true, reviews: [], refused: [], byKey: new Map(), errors: [], last_sha256: null, path };
  if (!existsSync(path)) return empty;
  const text = readFileSync(path, 'utf8');
  const errors = [];
  if (text.length && !text.endsWith('\n')) errors.push('the last line is partial: an append was cut');
  const reviews = [];
  const refused = [];
  const byKey = new Map();
  let prevSha = null;
  text.split('\n').filter(Boolean).forEach((line, i) => {
    let r;
    try { r = JSON.parse(line); } catch { errors.push(`line ${i + 1} is not JSON`); return; }
    if (r.previous_sha256 !== prevSha) errors.push(`line ${i + 1}: previous_sha256 does not chain to line ${i} — a line was rewritten, removed or inserted`);
    const { review_id, ...rest } = r;
    if (review_id !== `rev-${sha256(JSON.stringify(rest)).slice(0, 16)}`) errors.push(`line ${i + 1}: its id does not hash to its content`);
    prevSha = sha256(line);
    reviews.push(r);
    const problems = lineProblems(r);
    if (byKey.has(r.key)) problems.push(`a verdict for ${r.key} already stands (${byKey.get(r.key).review_id}): one line per key`);
    if (problems.length) { refused.push({ line: i + 1, review_id: r.review_id ?? null, why: problems }); return; }
    byKey.set(r.key, r);
  });
  return { ok: errors.length === 0, reviews, refused, byKey, errors, last_sha256: prevSha, path };
}

/** The A0-stage cases of a shadow ledger, by key: the latest entry for each and the run that held it. */
export function shadowCases(runs) {
  const cases = new Map();
  for (const run of arr(runs)) for (const e of arr(run.entries)) {
    if (REVIEWABLE_CLASSES.includes(e.class)) cases.set(e.key, { entry: e, shadow_run_id: run.shadow_run_id ?? null, simulated: run.simulated === true, as_of: run.as_of ?? null });
  }
  return cases;
}

/**
 * Record a person's verdict. Refuses: a name that is not a person's; an outcome not upheld/refused; a key no
 * recorded shadow run holds, or one of a class the A0 stage does not have; a second verdict for a key; a broken
 * review ledger or shadow ledger. Writes `dir`/reviews.jsonl and nothing else.
 */
export function recordReview({ key, outcome, decided_by, note = null, dir = REVIEW_DIR, shadowDir = DEFAULT_SHADOW_DIR, now = () => new Date().toISOString() }) {
  const who = notAPerson(decided_by);
  if (who) throw new Error(`refused: ${who}`);
  if (!OUTCOMES.includes(outcome)) throw new Error(`refused: outcome "${outcome}" is not ${OUTCOMES.join(' or ')}`);
  const shadow = readLedger(shadowDir);
  if (!shadow.ok) throw new Error(`refused: the shadow ledger does not verify — ${shadow.errors.join('; ')}`);
  const c = shadowCases(shadow.runs).get(key);
  if (!c) throw new Error(`refused: no recorded shadow run holds an A0 or A2 case with the key "${key}" — a verdict is on a case a person was shown, and there is none`);
  const led = readReviews(dir);
  if (!led.ok) throw new Error(`refused: the review ledger does not verify — nothing appended: ${led.errors.join('; ')}`);
  if (led.byKey.has(key)) throw new Error(`refused: a verdict for ${key} already stands (${led.byKey.get(key).review_id}, ${led.byKey.get(key).outcome} by ${led.byKey.get(key).decided_by}): one line per key`);
  const body = {
    schema: REVIEW_SCHEMA, key, class: c.entry.class, outcome, decided_by: String(decided_by).trim(), read_at: now(),
    shadow_run_id: c.shadow_run_id, note: note === null || note === undefined ? null : String(note),
    previous_sha256: led.last_sha256 ?? null, sequence: led.reviews.length + 1,
  };
  const rec = { review_id: `rev-${sha256(JSON.stringify(body)).slice(0, 16)}`, ...body };
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, REVIEW_FILE), `${JSON.stringify(rec)}\n`);
  return rec;
}

/** The A0-stage cases of a shadow ledger with no verdict: what a person has still to read. */
export function reviewQueue(runs, byKey) {
  return [...shadowCases(runs).entries()].filter(([k]) => !byKey.has(k)).map(([key, c]) => ({ key, class: c.entry.class, would_publish: c.entry.would_publish, why: c.entry.would_publish === true ? c.entry.why : c.entry.why_not, shadow_run_id: c.shadow_run_id, simulated: c.simulated, as_of: c.as_of }));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const cmd = argv[0];
  const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
  const dir = val('--dir') ?? REVIEW_DIR;
  const shadowDir = val('--shadow') ?? DEFAULT_SHADOW_DIR;
  try {
    if (cmd === 'record') {
      const rec = recordReview({ key: val('--key'), outcome: val('--outcome'), decided_by: val('--by'), note: val('--note'), dir, shadowDir });
      process.stdout.write(`recorded ${rec.review_id}: ${rec.key} ${rec.outcome} by ${rec.decided_by} at ${rec.read_at}\n`);
      process.stdout.write(`append-only: commit ${join(dir, REVIEW_FILE)} yourself. Not authentication, not a signature, not an approval.\n`);
    } else if (cmd === 'list') {
      const led = readReviews(dir);
      process.stdout.write(`review ledger ${led.path}: ${led.ok ? 'chain holds' : `DOES NOT VERIFY — ${led.errors.join('; ')}`}\n`);
      process.stdout.write(`${led.byKey.size} verdict(s) honoured, ${led.refused.length} refused\n`);
      for (const r of led.byKey.values()) process.stdout.write(`  ${r.review_id}  ${r.key}  ${r.outcome}  by ${r.decided_by}  ${r.read_at}\n`);
      for (const r of led.refused) process.stdout.write(`  REFUSED line ${r.line}: ${r.why.join('; ')}\n`);
      if (!led.ok) process.exit(1);
    } else if (cmd === 'queue') {
      const shadow = readLedger(shadowDir);
      if (!shadow.ok) throw new Error(`the shadow ledger does not verify: ${shadow.errors.join('; ')}`);
      const q = reviewQueue(shadow.runs, readReviews(dir).byKey);
      process.stdout.write(`${q.length} A0/A2 case(s) in ${shadowDir} with no person's verdict${shadow.runs.length ? '' : ' — no shadow run is recorded here'}\n`);
      for (const c of q) process.stdout.write(`  ${c.key}  ${c.class}${c.simulated ? ' (SIMULATED run)' : ''}  would_publish ${c.would_publish}  — ${c.why}\n`);
    } else {
      process.stderr.write('usage: node agent/maintenance/review/review.mjs record --key KEY --outcome upheld|refused --by NAME [--note TEXT] [--shadow DIR] [--dir DIR] | list [--dir DIR] | queue [--shadow DIR] [--dir DIR]\n');
      process.exit(2);
    }
  } catch (err) {
    process.stderr.write(`review: ${err.message}\n`);
    process.exit(1);
  }
}
