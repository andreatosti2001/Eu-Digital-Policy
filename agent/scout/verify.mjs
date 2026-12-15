#!/usr/bin/env node
/* ============================================================
   agent/scout/verify.mjs — the verdict on every candidate of a digest
   (Track M — source reliability, automatic, piece 2; docs/ROADMAP-v2.md
   §8, «Source reliability, automatic: piece 2 …»)

     node agent/scout/verify.mjs --digest agent/scout/digests/<id>.json [--json]

   Reads one digest and prints, for each candidate, its verdict (verified, held
   or failed) with its reasons, its ceiling and the SHA-256 the Scout recorded.
   Offline and read-only: no request, no write, no change to the digest.
   Connecting it to the Scout's run and to the digest is piece 3. What a verdict
   is, and is not: agent/scout/verdict.mjs.
   ============================================================ */

import { readFileSync } from 'node:fs';
import { verdictsOfDigest } from './verdict.mjs';

/* a reader that closes the pipe early (| head) is not an error */
process.stdout.on('error', (err) => { if (err.code === 'EPIPE') process.exit(0); throw err; });

const argv = process.argv.slice(2);
const val = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] ?? null : null; };
const file = val('--digest');
if (!file) { process.stderr.write('usage: node agent/scout/verify.mjs --digest <digest.json> [--json]\n'); process.exit(2); }

let digest;
try { digest = JSON.parse(readFileSync(file, 'utf8')); } catch (err) { process.stderr.write(`verify: cannot read ${file}: ${err.message}\n`); process.exit(2); }

const out = verdictsOfDigest(digest);
if (argv.includes('--json')) {
  process.stdout.write(`${JSON.stringify(out, null, 2)}\n`);
} else {
  const c = out.counts;
  process.stdout.write(`${out.digest_id ?? '(no digest id)'}${out.mode ? ` · ${out.mode}` : ''}: verified ${c.verified} · held ${c.held} · failed ${c.failed}\n`);
  process.stdout.write('A verdict is the reliability of a publisher and of a retrieval. It does not say that a source supports a claim: a person reads the document.\n\n');
  for (const r of out.rows) {
    process.stdout.write(`${r.candidate_id ?? '(none)'}  ${r.verdict}  ceiling ${r.ceiling ?? 'none'}  ${r.url ?? ''}\n`);
    for (const why of r.reasons) process.stdout.write(`    · ${why}\n`);
  }
}
