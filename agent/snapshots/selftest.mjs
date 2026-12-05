/* ============================================================
   agent/snapshots/selftest.mjs — the snapshot store's suite

     node --test agent/snapshots/selftest.mjs

   No network. Every retrieval goes through the real HttpTransport and
   the real Cellar agent of S1, with a scripted world in place of the
   socket (./fixtures.mjs) whose documents the test changes between
   runs; every store is a temporary directory. What it holds, in the
   order of docs/prompts/v2-track-m-automation-s2.md «I test»:

     · a re-rendering with the same text per Article is metadata_only
     · a legacy text claims no Article it did not parse
     · a forged object (bytes changed under the same name) fails verify
     · a forged or removed line breaks the chain and fails
     · extractor drift (saved index ≠ regenerated) fails
     · a re-run with the same run_id writes nothing
     · a failed retrieval writes no object and does not move the history
     · previous_sha256 from the history, and null where there is none
     · data/ byte-identical before and after
     · no write call outside the store
     · fixtures on .invalid hosts, placeholder text, no legal text, no date
   and, besides: a change outside the Articles is never metadata_only;
   SPARQL rows; a void; verify run twice with the same outcome.
   ============================================================ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

import { Tracer } from '../observability/tracer.mjs';
import { MemorySink } from '../observability/sink.mjs';
import { deterministicClock, deterministicIds } from '../observability/ids.mjs';
import { validate } from '../schemas/validate.mjs';
import { HttpTransport } from '../scout/transport.mjs';
import { MemoryRecordStore } from '../scout/store.mjs';
import { CellarAgent } from '../cellar/acquire.mjs';
import { MOCK_HOST, MOCK_LIMITS, MOCK_OPTIONS } from '../cellar/fixtures.mjs';

import { SnapshotStore } from './store.mjs';
import { acquire, voidRun, SnapshotHistory } from './record.mjs';
import { verifyStore } from './verify.mjs';
import { diffSnapshots } from './diff.mjs';
import { extractArticles, articleIndex, normalise, EXTRACTOR_VERSION } from './extract.mjs';
import { scriptedWorld, scenarioDb, eliDoc, legacyDoc, unparsedDoc, para } from './fixtures.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const sha = (b) => createHash('sha256').update(b).digest('hex');

const A = '30000R0101';   // ELI XHTML
const B = '30000L0102';   // legacy HTML
const C = '30000L0103';   // HTML no path can read

/** A temporary store and a scripted world. `run(seed)` is one Cellar run that leaves a history; the same seed is the same run_id. */
function bench(celexes = [A, B, C]) {
  const root = mkdtempSync(join(tmpdir(), 'snapshots-selftest-'));
  const store = new SnapshotStore({ root });
  const world = scriptedWorld();
  world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2), para(3)] }) });
  world.set(B, { html: legacyDoc({ articles: [para(1), para(2)] }) });
  world.set(C, { html: unparsedDoc() });
  const run = async (seed, { s = store, records = new MemoryRecordStore({ allowSimulated: true }) } = {}) => {
    const tracer = new Tracer({ sink: new MemorySink({ strict: true }), ids: deterministicIds(seed), clock: deterministicClock('2000-01-01T00:00:00.000Z', 100) });
    const transport = new HttpTransport(MOCK_LIMITS, { request: world.responder });
    return acquire({ tracer, transport, records, store: s, options: MOCK_OPTIONS, db: scenarioDb(celexes), all: true, mode: 'mock' });
  };
  const files = () => {
    const out = [];
    const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else out.push(`${relative(root, p)}:${sha(readFileSync(p))}`); } };
    walk(root);
    return out.sort();
  };
  const done = () => rmSync(root, { recursive: true, force: true });
  return { root, store, world, run, files, done };
}

const diffOf = (r, celex, kind = 'manifestation') => r.diffs.find((d) => d.celex === celex && d.kind === kind);

/* ---------------------------------------------------------- the diff */

test('a re-rendering with the same text per Article is metadata_only — on the ELI path and on the legacy one', async () => {
  const b = bench();
  try {
    await b.run(1);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2), para(3)], rendering: 2 }) });
    b.world.set(B, { html: legacyDoc({ articles: [para(1), para(2)], rendering: 2 }) });
    const r = await b.run(2);
    for (const celex of [A, B]) {
      const d = diffOf(r, celex);
      assert.equal(d.bytes_changed, true, `${celex}: the bytes moved`);
      assert.equal(d.comparison, 'metadata_only', `${celex}: a new rendering, not a change in the law`);
      assert.deepEqual(d.article_changes, []);
    }
  } finally { b.done(); }
});

test('a change in one Article is located; a change outside every Article is never metadata_only', async () => {
  const b = bench();
  try {
    await b.run(1);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2, ' amended'), para(3), para(4)] }) });
    b.world.set(B, { html: legacyDoc({ articles: [para(1), para(2)], recital: para('r', ' amended') }) });
    const r = await b.run(2);
    const a = diffOf(r, A);
    assert.equal(a.comparison, 'text_changed');
    assert.deepEqual(a.article_changes.map((c) => [c.article, c.change]), [['art_2', 'text_changed'], ['art_4', 'added']]);
    assert.ok(a.article_changes.every((c) => (c.before_sha256 === null || /^[0-9a-f]{64}$/.test(c.before_sha256)) && (c.after_sha256 === null || /^[0-9a-f]{64}$/.test(c.after_sha256))));
    const l = diffOf(r, B);
    assert.equal(l.comparison, 'text_changed_outside_articles', 'a recital moved: reported, never folded into metadata_only');
    assert.deepEqual(l.article_changes, []);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(3)] }) });
    const r3 = await b.run(3);
    assert.deepEqual(diffOf(r3, A).article_changes.map((c) => [c.article, c.change]), [['art_2', 'text_changed'], ['art_3', 'removed'], ['art_4', 'removed']]);
  } finally { b.done(); }
});

/* ---------------------------------------------------------- the extractors */

test('a legacy text claims no Article it did not parse', () => {
  const unparsed = extractArticles(unparsedDoc(), { format: 'html', language: 'eng' });
  assert.equal(unparsed.structure, 'unparsed');
  assert.deepEqual(unparsed.articles, []);
  const cases = [
    [legacyDoc({ articles: [para(1), para(2), para(3)], numbers: [1, 3, 4] }), /do not run 1, 2, 3/],
    [legacyDoc({ articles: [para(1), para(2)], numbers: [2, 3] }), /do not run 1, 2, 3/],
    [legacyDoc({ articles: [para(1), para(2)], numbers: [1, 1] }), /do not run 1, 2, 3/],
    [legacyDoc({ articles: [para(1), para(2)], numbers: [1, '2a'] }), /not a plain number/],
    [`<html><body><div id="art_1"><p>${para(1)}</p></body></html>`, /never closed/],
    [`<html><body><div id="art_1"><div id="art_2"><p>${para(1)}</p></div></div></body></html>`, /lies inside/],
    [`<html><body><div id="art_1"><p>${para(1)}</p></div><div id="art_1"><p>${para(2)}</p></div></body></html>`, /more than once/],
  ];
  for (const [doc, why] of cases) {
    const x = extractArticles(doc, { format: 'html', language: 'eng' });
    assert.equal(x.structure, 'unparsed', `should be unparsed: ${why}`);
    assert.deepEqual(x.articles, [], 'an unparsed text declares no Article');
    assert.match(x.reason, why);
  }
  const french = extractArticles(legacyDoc({ articles: [para(1)] }), { format: 'html', language: 'fra' });
  assert.equal(french.structure, 'unparsed', 'the legacy path reads English headings only');
  const ok = extractArticles(legacyDoc({ articles: [para(1), para(2)] }), { format: 'html', language: 'eng' });
  assert.equal(ok.structure, 'legacy');
  assert.deepEqual(ok.articles.map((a) => a.article), ['legacy:1', 'legacy:2']);
});

test('the ELI path: art_N blocks only (not art_N.tit_N), the text normalised, entities decoded', () => {
  const x = extractArticles(eliDoc({ articles: [`${para(1)} &amp; &#x41;&#66;&nbsp;x`, para(2)] }), { format: 'xhtml', language: 'eng' });
  assert.equal(x.structure, 'eli');
  assert.deepEqual(x.articles.map((a) => a.article), ['art_1', 'art_2']);
  assert.equal(x.articles[0].text, `Article 1 ${para(1)} & AB x`);
  assert.equal(normalise('<p>a</p>\n\t<p>b&#160;c</p><!-- d --><script>e</script>'), 'a b c');
  assert.equal(x.extractor, EXTRACTOR_VERSION);
});

test('a text whose structure cannot be read, edited: text_changed_not_located, article_changes null — not "none"', async () => {
  const b = bench();
  try {
    await b.run(1);
    b.world.set(C, { html: unparsedDoc(para('u', ' amended')) });
    const r = await b.run(2);
    const d = diffOf(r, C);
    assert.equal(d.comparison, 'text_changed_not_located');
    assert.equal(d.article_changes, null);
    assert.equal(r.snapshots.find((s) => s.celex === C && s.kind === 'manifestation').structure, 'unparsed');
  } finally { b.done(); }
});

/* ---------------------------------------------------------- verify */

test('verify, twice, with the same outcome; a forged object fails it', async () => {
  const b = bench();
  try {
    await b.run(1);
    await b.run(2);
    const v1 = verifyStore(b.store);
    const v2 = verifyStore(b.store);
    assert.equal(v1.ok, true, v1.errors.join('\n'));
    assert.equal(v1.digest, v2.digest, 'the same store verified twice gives the same outcome');
    assert.match(v1.store_digest, /^[0-9a-f]{64}$/);
    /* 3 manifestations; the six SPARQL answers are two distinct bodies, so two objects: content addressing */
    assert.deepEqual(v1.counts, { objects: 5, histories: 6, lines: 18, voids: 0, indexes: 3, runs: 2 });
    const obj = b.store.objects().find((o) => o.endsWith('.xhtml.gz'));
    writeFileSync(join(b.root, obj), gzipSync(Buffer.from(eliDoc({ articles: [para('forged')] }))));
    const v3 = verifyStore(b.store);
    assert.equal(v3.ok, false);
    assert.notEqual(v3.store_digest, v1.store_digest, 'a different store has a different store_digest');
    assert.ok(v3.errors.some((e) => e.startsWith(obj) && /name and the content disagree/.test(e)), v3.errors.join('\n'));
    assert.equal(verifyStore(b.store).digest, v3.digest, 'and a failing store fails the same way twice');
  } finally { b.done(); }
});

test('a forged line breaks the chain; a removed line, in the middle or at the end, fails', async () => {
  for (const tamper of ['edit', 'remove-middle', 'remove-last']) {
    const b = bench([A]);
    try {
      await b.run(1);
      await b.run(2);
      await b.run(3);
      const rel = 'works/30000r0101/sparql/history.jsonl';
      const p = join(b.root, rel);
      const lines = readFileSync(p, 'utf8').split('\n').slice(0, -1);
      assert.equal(lines.length, 6);
      if (tamper === 'edit') lines[2] = lines[2].replace(/"row_count":\d+/, '"row_count":99');
      if (tamper === 'remove-middle') lines.splice(2, 1);
      if (tamper === 'remove-last') lines.pop();
      writeFileSync(p, `${lines.join('\n')}\n`);
      const v = verifyStore(b.store);
      assert.equal(v.ok, false, `${tamper} should fail`);
      assert.ok(v.errors.some((e) => (tamper === 'remove-last' ? /a line was removed/ : /chain is broken/).test(e)), `${tamper}: ${v.errors.join('\n')}`);
    } finally { b.done(); }
  }
});

test('extractor drift fails: a saved index edited, or an extractor that no longer agrees with the one that saved it', async () => {
  const b = bench([A]);
  try {
    await b.run(1);
    assert.equal(verifyStore(b.store).ok, true);
    const drifted = (bytes, meta) => { const i = articleIndex(bytes, meta); i.articles = i.articles.slice(1); return i; };
    const v = verifyStore(b.store, { index: drifted });
    assert.equal(v.ok, false);
    assert.ok(v.errors.some((e) => /extractor drift/.test(e)));
    const idx = b.store.indexes()[0];
    const p = join(b.root, idx);
    writeFileSync(p, readFileSync(p, 'utf8').replace('"structure": "eli"', '"structure": "legacy"'));
    assert.ok(verifyStore(b.store).errors.some((e) => e.startsWith(idx) && /extractor drift/.test(e)));
    assert.throws(() => b.store.putIndex(A, 'eng', articleIndex(b.store.readObject(b.store.objects().find((o) => o.endsWith('.xhtml.gz'))), { object_sha256: idx.match(/([0-9a-f]{64})\.json$/)[1], format: 'xhtml', language: 'eng' })), /extractor drift/);
  } finally { b.done(); }
});

/* ---------------------------------------------------------- idempotency, failure, previous */

test('a re-run with a recorded run_id writes nothing', async () => {
  const b = bench();
  try {
    const first = await b.run(1);
    assert.equal(first.run.written, true);
    const before = b.files();
    const s2 = new SnapshotStore({ root: b.root });
    const again = await b.run(1, { s: s2 });
    assert.equal(again.run_id, first.run_id, 'the same seed is the same run');
    assert.equal(again.run.written, false);
    assert.deepEqual(s2.writes, [], 'not one path written');
    assert.deepEqual(b.files(), before, 'the store is byte-identical');
  } finally { b.done(); }
});

test('a failed or cut retrieval writes no object and does not move the history; the last hash is carried, not current', async () => {
  const b = bench([A]);
  try {
    const r1 = await b.run(1);
    const good = r1.snapshots.find((s) => s.kind === 'manifestation').sha256;
    for (const [i, breakIt] of [[2, () => b.world.fail(A, 503)], [3, () => b.world.cut(A)]]) {
      breakIt();
      const objects = b.store.objects();
      const hist = readFileSync(join(b.root, 'works/30000r0101/eng/history.jsonl'));
      const r = await b.run(i);
      assert.equal(r.snapshots.filter((s) => s.kind === 'manifestation').length, 0);
      assert.equal(r.gaps.length, 1);
      assert.deepEqual(b.store.objects(), objects, 'no object written');
      assert.deepEqual(readFileSync(join(b.root, 'works/30000r0101/eng/history.jsonl')), hist, 'the history did not move');
      const g = r.history.gaps[0];
      assert.equal(g.last_known_sha256, good);
      assert.equal(g.last_known_is_current, false);
      const rec = b.store.readRun(r.run_id);
      assert.equal(rec.gaps[0].last_known_is_current, false);
    }
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2), para(3)] }) });
    const r4 = await b.run(4);
    assert.equal(r4.snapshots.find((s) => s.kind === 'manifestation').previous_sha256, good, 'the previous is the last success, not the failures');
    assert.equal(verifyStore(b.store).ok, true);
  } finally { b.done(); }
});

test('previous_sha256 comes from the history, and is null where there is none; every record satisfies its contract', async () => {
  const b = bench();
  try {
    const r1 = await b.run(1);
    for (const s of r1.snapshots) {
      assert.equal(s.previous_sha256, null);
      assert.deepEqual(validate(s, { allowSimulated: true }), []);
      assert.ok(s.epistemic.unresolved.some((u) => u.field === 'previous_sha256'), 'null is stated as nothing to compare with');
    }
    assert.deepEqual(r1.snapshots.filter((s) => s.kind === 'manifestation').map((s) => [s.celex, s.structure]).sort(), [[B, 'legacy'], [C, 'unparsed'], [A, 'eli']]);
    assert.ok(r1.snapshots.filter((s) => s.kind === 'sparql').every((s) => s.structure === null));
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1), para(2, ' amended'), para(3)] }) });
    const r2 = await b.run(2);
    for (const s of r2.snapshots) {
      const before = r1.snapshots.find((p) => p.celex === s.celex && p.kind === s.kind && p.request.query_id === s.request.query_id);
      assert.equal(s.previous_sha256, before.sha256);
      assert.deepEqual(validate(s, { allowSimulated: true }), []);
      assert.ok(!s.epistemic.unresolved.some((u) => u.field === 'previous_sha256'));
    }
    /* a live history never takes a simulated line as its previous */
    assert.equal(b.store.previous({ celex: A, kind: 'manifestation', language: 'eng', format: 'xhtml', simulated: false }), null);
  } finally { b.done(); }
});

test('bytes that do not hash to the snapshot are refused before anything is written', () => {
  const b = bench([A]);
  try {
    const h = new SnapshotHistory(b.store, { simulated: true });
    const record = { simulated: true, celex: A, kind: 'manifestation', language: 'eng', format: 'xhtml', sha256: '0'.repeat(64), snapshot_id: `snap-${'0'.repeat(12)}-30000r0101-eng-xhtml`, request: { query_id: null }, trace_ref: { run_id: 'r-sim', trace_id: 't-sim' } };
    assert.throws(() => h.observe(record, Buffer.from(eliDoc({ articles: [para(1)] }))), /nothing written/);
    assert.deepEqual(b.store.writes, []);
    assert.deepEqual(readdirSync(b.root), []);
  } finally { b.done(); }
});

test('the Cellar agent without a history is S1\'s: previous_sha256 and structure null, nothing kept', async () => {
  const b = bench([A]);
  try {
    const tracer = new Tracer({ sink: new MemorySink({ strict: true }), ids: deterministicIds(1), clock: deterministicClock('2000-01-01T00:00:00.000Z', 100) });
    const agent = new CellarAgent({ tracer, transport: new HttpTransport(MOCK_LIMITS, { request: b.world.responder }), store: new MemoryRecordStore({ allowSimulated: true }), db: scenarioDb([A]), options: MOCK_OPTIONS });
    const r = await agent.run({ all: true });
    assert.ok(r.snapshots.every((s) => s.previous_sha256 === null && s.structure === null));
    assert.deepEqual(readdirSync(b.root), []);
  } finally { b.done(); }
});

/* ---------------------------------------------------------- SPARQL, void */

test('SPARQL: a reordered answer is metadata_only; a new row is rows_changed, reported and not read', async () => {
  const b = bench([A]);
  try {
    b.world.rows(A, 'relations', 'rel,celex,date\r\ncorrects,30000R0101R(01),0000-01-01\r\ncorrects,30000R0101R(02),0000-01-02\r\n');
    await b.run(1);
    b.world.rows(A, 'relations', 'rel,celex,date\r\ncorrects,30000R0101R(02),0000-01-02\r\ncorrects,30000R0101R(01),0000-01-01\r\n');
    const r2 = await b.run(2);
    const d2 = r2.diffs.find((d) => d.query_id === 'relations-v1');
    assert.equal(d2.comparison, 'metadata_only');
    b.world.rows(A, 'relations', 'rel,celex,date\r\ncorrects,30000R0101R(02),0000-01-02\r\ncorrects,30000R0101R(01),0000-01-01\r\namends,30000R0199,0000-01-03\r\n');
    const r3 = await b.run(3);
    const d3 = r3.diffs.find((d) => d.query_id === 'relations-v1');
    assert.equal(d3.comparison, 'rows_changed');
    assert.deepEqual(d3.rows_added, [{ celex: '30000R0199', date: '0000-01-03', rel: 'amends' }]);
    assert.deepEqual(d3.rows_removed, []);
    assert.equal(r3.diffs.find((d) => d.query_id === 'corrigenda-eng-v1').comparison, 'identical');
  } finally { b.done(); }
});

test('a run is voided by a later line naming it, never deleted; the lookups skip it, and verify still passes', async () => {
  const b = bench([A]);
  try {
    const r1 = await b.run(1);
    b.world.set(A, { xhtml: eliDoc({ articles: [para('wrong')] }) });
    const r2 = await b.run(2);
    const hist = join(b.root, 'works/30000r0101/eng/history.jsonl');
    const before = readFileSync(hist, 'utf8');
    const v = voidRun(b.store, { run_id: r2.run_id, by_run_id: 'void-sim-1', reason: 'a scripted wrong run, set aside by the suite', at: '2000-01-01T00:00:00.000Z' });
    assert.equal(v.written, true);
    const after = readFileSync(hist, 'utf8');
    assert.ok(after.startsWith(before), 'nothing removed or rewritten: only appended');
    assert.equal(after.split('\n').length, before.split('\n').length + 1);
    const prev = b.store.previous({ celex: A, kind: 'manifestation', language: 'eng', format: 'xhtml', simulated: true });
    assert.equal(prev.run_id, r1.run_id, 'the voided run is skipped');
    assert.equal(verifyStore(b.store).ok, true);
    assert.equal(voidRun(b.store, { run_id: r2.run_id, by_run_id: 'void-sim-1', reason: 'the same void, again, by the suite', at: '2000-01-01T00:00:00.000Z' }).written, false);
    assert.throws(() => voidRun(b.store, { run_id: r2.run_id, by_run_id: 'void-sim-2', reason: 'short', at: 'x' }), /states its reason/);
  } finally { b.done(); }
});

test('an incomplete run — lines without a run record — fails verify until a later line voids it', async () => {
  const b = bench([A]);
  try {
    const r = await b.run(1);
    rmSync(join(b.root, 'runs', `${r.run_id}.json`));
    const v = verifyStore(b.store);
    assert.ok(v.errors.some((e) => /an incomplete run/.test(e)));
    voidRun(b.store, { run_id: r.run_id, by_run_id: 'void-sim-3', reason: 'a run the suite left incomplete', at: '2000-01-01T00:00:00.000Z' });
    assert.equal(verifyStore(b.store).ok, true, verifyStore(b.store).errors.join('\n'));
  } finally { b.done(); }
});

/* ---------------------------------------------------------- boundaries */

test('data/ is byte-identical before and after; the store writes only under its root, and every write is accounted for', async () => {
  const hashDir = () => readdirSync(join(REPO, 'data')).sort()
    .map((f) => `${f}:${sha(readFileSync(join(REPO, 'data', f)))}`).join('\n');
  const before = hashDir();
  const b = bench();
  try {
    await b.run(1);
    b.world.set(A, { xhtml: eliDoc({ articles: [para(1)] }) });
    await b.run(2);
    const written = new Set(b.store.writes);
    const onDisk = b.files().map((f) => f.slice(0, f.lastIndexOf(':')));
    for (const f of onDisk) assert.ok(written.has(f), `${f} is in the store and no write put it there`);
    assert.ok(b.store.writes.every((w) => !w.startsWith('..') && !w.startsWith('/')));
    assert.throws(() => b.store.abs('../escape'), /outside the store/);
  } finally { b.done(); }
  assert.equal(hashDir(), before);
});

test('no module here but the store calls a write API', () => {
  const WRITE = /\b(writeFileSync|writeFile|appendFileSync|appendFile|mkdirSync|mkdir|rmSync|rm|unlinkSync|unlink|renameSync|rename|copyFileSync|copyFile|truncateSync|createWriteStream|openSync)\s*\(/;
  for (const f of readdirSync(HERE).filter((x) => x.endsWith('.mjs') && !['selftest.mjs', 'store.mjs'].includes(x))) {
    const src = readFileSync(join(HERE, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!WRITE.test(src), `${f} calls a write API: ${src.match(WRITE)?.[0]}`);
    assert.ok(!/from 'node:fs'|from 'node:fs\/promises'|require\(/.test(src), `${f} imports the file system`);
  }
});

test('the fixtures: .invalid hosts only, placeholder text, no legal text, no date of anything', async () => {
  const b = bench();
  try {
    b.world.rows(A, 'relations', 'rel,celex,date\r\ncorrects,30000R0101R(01),0000-01-01\r\n');
    await b.run(1);
    assert.ok(b.world.sent.length > 0);
    for (const { url } of b.world.sent) assert.ok(new URL(url).hostname.endsWith('.invalid') && new URL(url).hostname === MOCK_HOST, url);
    for (const o of b.store.objects().filter((x) => !x.endsWith('.csv.gz'))) {
      const text = normalise(b.store.readObject(o).toString('utf8'));
      assert.match(text, /Placeholder paragraph/);
      assert.ok(!/(Regulation|Directive|Decision) \(?(EU|EC|EEC)\)?|Official Journal|European Parliament/.test(text), `${o} reads like a legal text`);
    }
    const src = readFileSync(join(HERE, 'fixtures.mjs'), 'utf8') + readFileSync(join(HERE, 'selftest.mjs'), 'utf8');
    assert.ok(!/\b(19|20)\d\d-\d\d-\d\d\b/.test(src.replace(/2000-01-01T00:00:00\.000Z/g, '')), 'a real-looking date in the fixtures');
    assert.ok(!/\b3(19|20)\d\d[RLD]\d{4}\b/.test(src), 'a real CELEX in the fixtures');
  } finally { b.done(); }
});
