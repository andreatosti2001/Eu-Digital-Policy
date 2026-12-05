/* ============================================================
   agent/cellar/selftest.mjs — the Cellar connector's suite

     node --test agent/cellar/selftest.mjs

   No network. Every retrieval goes through the real HttpTransport
   with a scripted responder (agent/cellar/fixtures.mjs) in place of
   the socket, so the redirect, retry, allowlist and truncation logic
   tested here is the logic a live run uses. What it holds, in the
   order of docs/prompts/v2-track-m-automation-s1.md «I test»:

     · a 303 chain, the http:// target fetched over https:// and said so
     · a 300 resolved to DOC_1; a 300 without one is a gap
     · 404 to XHTML → HTML
     · 400 → a gap, and no request goes without Accept-Language
     · truncation → a gap, never a snapshot
     · a redirect off the allowed hosts refused
     · a corrigendum: eng 404 → ita → fra, parentheses encoded
     · CSV with commas inside quotes
     · the watchlist equal to the derivation from the real data/
     · data/ byte-identical before and after a full run
     · no write call in any module here
     · the contract satisfiable, and its refusals firing
     · the existing transport behaviour unchanged without options
   ============================================================ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

import { Tracer } from '../observability/tracer.mjs';
import { MemorySink } from '../observability/sink.mjs';
import { deterministicClock, deterministicIds } from '../observability/ids.mjs';
import { validateRecord as validateTraceRecord } from '../observability/schema.mjs';
import { validate } from '../schemas/validate.mjs';
import { FIXTURES } from '../schemas/fixtures.mjs';
import { celexKey, isCorrigendum } from '../schemas/contracts/document-snapshot.mjs';
import { HttpTransport, DEFAULT_LIMITS } from '../scout/transport.mjs';
import { MemoryRecordStore, RecordStore, readRecords } from '../scout/store.mjs';
import { celexOf } from '../../tools/attestation-audit.mjs';

import { CellarAgent, CELLAR_AGENT, LIVE_LIMITS, LIVE_OPTIONS } from './acquire.mjs';
import { resolveManifestation, encodeCelex, languagesFor, listedManifestations, CELLAR_HOST } from './resolve.mjs';
import { QUERIES, QUERY_IDS, PLACEHOLDER, instantiate, parseCsv, ask } from './sparql.mjs';
import { deriveWatchlist, loadData } from './watchlist.mjs';
import { cellarResponder, flakyScenario, MOCK_HOST, MOCK_LIMITS, MOCK_OPTIONS } from './fixtures.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');

/** A transport whose responder also records every request it was sent. */
function scripted(extra = {}, limits = {}) {
  const sent = [];
  const respond = cellarResponder(extra);
  const transport = new HttpTransport({ ...MOCK_LIMITS, ...limits }, {
    request: async (url, headers) => { sent.push({ url, headers }); return respond(url, headers); },
  });
  return { transport, sent };
}

const resolve = (transport, celex) => resolveManifestation(transport, celex, { ...MOCK_OPTIONS, attempts: 3 });

function agentWith(transport, { store = new MemoryRecordStore({ allowSimulated: true }), db } = {}) {
  const tracer = new Tracer({ sink: new MemorySink({ strict: true }), ids: deterministicIds(7), clock: deterministicClock('2026-09-01T12:00:00.000Z', 100) });
  return { agent: new CellarAgent({ tracer, transport, store, db, options: MOCK_OPTIONS }), tracer, store };
}

/** A watchlist of the scenario CELEX, standing in for data/ where a test needs one. */
const scenarioDb = (celexes) => ({
  instruments: { instruments: celexes.map((c, i) => ({ id: `sim-instrument-${i}`, celex: c, sources: [] })) },
  sources: { sources: [] },
  applicability: { rules: [] },
});

/* ---------------------------------------------------------- the resolver */

test('303 chain: the http:// manifestation is fetched over https://, explicitly, and the chain says so', async () => {
  const { transport, sent } = scripted();
  const r = await resolve(transport, '30000R0001');
  assert.equal(r.ok, true);
  assert.equal(r.redirects.length, 1);
  assert.equal(r.redirects[0].status, 303);
  assert.match(r.redirects[0].location, /^http:\/\//, 'the Location is recorded as the origin sent it');
  assert.equal(r.redirects[0].upgraded_to_https, true);
  assert.match(r.manifestation_uri, /^https:\/\/cellar\.example\.invalid\/cellar\/sim-0001\.01\/DOC_1$/);
  assert.equal(sent.length, 2);
  assert.ok(sent.every((s) => s.url.startsWith('https://')), 'nothing is requested over http://');
  assert.equal(r.format, 'xhtml');
  assert.equal(r.language, 'eng');
});

test('300: the list is read and DOC_1 followed; a list without DOC_1 is not chosen from', async () => {
  const { transport } = scripted();
  const r = await resolve(transport, '30000R0002');
  assert.equal(r.ok, true);
  assert.match(r.manifestation_uri, /\/DOC_1$/);
  assert.equal(r.listed.length, 2);
  assert.deepEqual(r.redirects.map((d) => d.status), [300]);
  assert.equal(r.redirects[0].upgraded_to_https, true);

  const none = await resolve(transport, '30000R0010');
  assert.equal(none.ok, false);
  assert.match(none.reason, /none is DOC_1/);
  assert.deepEqual(listedManifestations('<a href="/cellar/x/DOC_1">x</a> https://elsewhere.invalid/DOC_1', `https://${MOCK_HOST}/resource/celex/1`, [MOCK_HOST]),
    [`https://${MOCK_HOST}/cellar/x/DOC_1`], 'only addresses on the allowed hosts are listed');
});

test('404 to XHTML → HTML, and the record says HTML', async () => {
  const { transport, sent } = scripted();
  const r = await resolve(transport, '30000L0003');
  assert.equal(r.ok, true);
  assert.equal(r.format, 'html');
  assert.deepEqual(sent.map((s) => s.headers.Accept), ['application/xhtml+xml', 'text/html']);
});

test('400 is a failure of the request, not an absence: no fallback, and every request carries Accept-Language', async () => {
  const { transport, sent } = scripted();
  const r = await resolve(transport, '30000R0004');
  assert.equal(r.ok, false);
  assert.equal(r.status, 400);
  assert.equal(sent.length, 1, 'a 400 is not retried and is not asked again in HTML');
  const { transport: t2, sent: s2 } = scripted();
  await resolve(t2, '30000R0001');
  await resolve(t2, '30000R0007R(01)');
  assert.ok(s2.filter((s) => s.url.includes('/resource/celex/')).every((s) => s.headers['Accept-Language']), 'Cellar answers 400 without Accept-Language (docs/RULE-MAINTENANCE.md §1)');
  const bare = await t2.get(`https://${MOCK_HOST}/resource/celex/30000R0001`, { accept: 'application/xhtml+xml' });
  assert.equal(bare.status, 400, 'the scripted Cellar answers 400 to a request without it, as the real one does');
});

test('a truncated body is a failure, never a snapshot — and the agent records a gap', async () => {
  const { transport } = scripted();
  const r = await resolve(transport, '30000R0005');
  assert.equal(r.ok, false);
  assert.equal(r.truncated, true);
  const { agent, store } = agentWith(scripted().transport, { db: scenarioDb(['30000R0005']) });
  const out = await agent.run({ celex: ['30000R0005'] });
  assert.equal(out.snapshots.filter((s) => s.kind === 'manifestation').length, 0);
  assert.equal(out.gaps.length, 1);
  assert.match(out.gaps[0].why_open, /cut at the transport's limit/);
  assert.ok(store.written.every((x) => x.contract !== 'DocumentSnapshot' || x.kind === 'sparql'));
});

test('a redirect off the allowed hosts is refused, and the other host is never asked', async () => {
  const { transport, sent } = scripted();
  const r = await resolve(transport, '30000R0006');
  assert.equal(r.ok, false);
  assert.equal(r.blocked_by, 'allowlist');
  assert.ok(sent.every((s) => new URL(s.url).hostname === MOCK_HOST));
  const direct = await transport.get('https://elsewhere.example.invalid/x', { allowed_hosts: [MOCK_HOST] });
  assert.equal(direct.ok, false);
  assert.equal(direct.attempts, 0, 'a host off the list is not requested at all');
  assert.deepEqual(LIVE_OPTIONS.allowed_hosts, [CELLAR_HOST], 'live, only publications.europa.eu');
});

test('a corrigendum without an English expression: eng 404 → ita → fra, the parentheses encoded', async () => {
  assert.equal(encodeCelex('32022L2555R(04)'), '32022L2555R%2804%29');
  assert.deepEqual(languagesFor('30000R0001'), ['eng']);
  assert.deepEqual(languagesFor('30000R0007R(01)'), ['eng', 'ita', 'fra']);

  const { transport, sent } = scripted();
  const fra = await resolve(transport, '30000R0007R(01)');
  assert.equal(fra.ok, true);
  assert.equal(fra.language, 'fra');
  assert.deepEqual(sent.map((s) => `${s.headers['Accept-Language']}/${s.headers.Accept}`), [
    'eng/application/xhtml+xml', 'eng/text/html', 'ita/application/xhtml+xml', 'ita/text/html', 'fra/application/xhtml+xml',
  ]);
  assert.ok(sent.every((s) => s.url.endsWith('30000R0007R%2801%29')));

  const ita = await resolve(scripted().transport, '30000R0007R(02)');
  assert.equal(ita.language, 'ita');

  const none = await resolve(scripted().transport, '30000R0008R(01)');
  assert.equal(none.ok, false, 'one that answers in none of the three stays a gap');
  assert.match(none.reason, /eng, then ita, then fra/);

  const notCorr = await resolve(scripted().transport, '30000R0009');
  assert.equal(notCorr.ok, true, 'an unscripted CELEX answers in English');

  const { agent } = agentWith(scripted().transport, { db: scenarioDb(['30000R0007R(01)']) });
  const out = await agent.run({ celex: ['30000R0007R(01)'] });
  const snap = out.snapshots.find((s) => s.kind === 'manifestation');
  assert.equal(snap.language, 'fra', 'the language obtained is in the record');
  assert.equal(snap.request.accept_language, 'fra');
  assert.ok(snap.epistemic.inference.some((i) => /Italian, then French/.test(i.statement)));
});

test('retries: a 503 twice then a document, with three attempts; a 4xx never retried; the default is one attempt', async () => {
  const { transport, sent } = scripted({ '30000R0009': flakyScenario() });
  const r = await resolve(transport, '30000R0009');
  assert.equal(r.ok, true);
  assert.equal(sent.length, 3);
  const once = scripted({ '30000R0009': flakyScenario() });
  const single = await once.transport.get(`https://${MOCK_HOST}/resource/celex/30000R0009`, { accept: 'application/xhtml+xml', accept_language: 'eng' });
  assert.equal(single.status, 503, 'without attempts, one request, as before');
  const t429 = new HttpTransport(MOCK_LIMITS, { request: (() => { let n = 0; return async (url) => ({ status: ++n === 1 ? 429 : 404, headers: {}, body: Buffer.from(''), truncated: false, final_url: url }); })() });
  const g = await t429.get(`https://${MOCK_HOST}/x`, { attempts: 3 });
  assert.equal(g.status, 404);
  assert.equal(g.attempts, 2, 'a 429 is retried; the 404 that follows is an answer and is not');
  const timeouts = new HttpTransport(MOCK_LIMITS, { request: async () => { const e = new Error('timed out'); e.timeout = true; throw e; } });
  const t = await timeouts.get(`https://${MOCK_HOST}/x`, { attempts: 3 });
  assert.equal(t.ok, false);
  assert.equal(t.attempts, 3);
});

/* ---------------------------------------------------------- SPARQL */

test('the two queries are the recorded texts, byte for byte, and versioned', () => {
  const doc = readFileSync(join(REPO, 'docs', 'RULE-MAINTENANCE.md'), 'utf8');
  const blocks = [...doc.matchAll(/```sparql\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  assert.deepEqual(QUERY_IDS, ['relations-v1', 'corrigenda-eng-v1']);
  for (const q of Object.values(QUERIES)) {
    assert.ok(blocks.includes(q.text.split(PLACEHOLDER).join(q.recorded_celex)), `${q.query_id} differs from the text in ${q.recorded_in}`);
    assert.equal(q.query_sha256, createHash('sha256').update(q.text, 'utf8').digest('hex'));
  }
  assert.throws(() => instantiate('relations-v1', '32016R0679" } DROP'), /not a CELEX/);
  assert.throws(() => instantiate('based-on', '32016R0679'), /unknown query/);
  assert.match(instantiate('relations-v1', '32016R0679'), /"32016R0679"\^\^/);
});

test('CSV: commas and doubled quotes inside quotes, CRLF, an empty field; a ragged or unterminated answer refused', () => {
  const { header, rows } = parseCsv('a,b,c\r\n"x, y","he said ""no""",\r\nplain,2,3\r\n');
  assert.deepEqual(header, ['a', 'b', 'c']);
  assert.deepEqual(rows, [{ a: 'x, y', b: 'he said "no"', c: '' }, { a: 'plain', b: '2', c: '3' }]);
  assert.deepEqual(parseCsv('rel,celex,date\r\n').rows, [], 'a header and no rows is an answer: none');
  assert.deepEqual(parseCsv('a\n"line\nbreak"\n').rows, [{ a: 'line\nbreak' }]);
  assert.throws(() => parseCsv('a,b\r\n1\r\n'), /has 1 field/);
  assert.throws(() => parseCsv('a\r\n"open'), /inside a quoted field/);
  assert.throws(() => parseCsv(''), /empty/);
});

test('a SPARQL answer is a snapshot with its rows, its query id and the template\'s hash', async () => {
  const { transport, sent } = scripted();
  const a = await ask(transport, 'relations-v1', '30000R0001', MOCK_OPTIONS);
  assert.equal(a.ok, true);
  assert.equal(a.rows.length, 2);
  assert.equal(a.rows[1].celex, '30000R0001R(02), simulated');
  assert.equal(sent[0].headers.Accept, 'text/csv');
  assert.equal(new URL(sent[0].url).searchParams.get('query'), instantiate('relations-v1', '30000R0001'));
  const { agent } = agentWith(scripted().transport, { db: scenarioDb(['30000R0001']) });
  const out = await agent.run({ celex: ['30000R0001'] });
  const s = out.snapshots.find((x) => x.kind === 'sparql' && x.request.query_id === 'relations-v1');
  assert.equal(s.request.query_sha256, QUERIES['relations-v1'].query_sha256);
  assert.equal(s.language, null);
  assert.equal(s.rows.length, 2);
  assert.equal(s.snapshot_id, `snap-${s.sha256.slice(0, 12)}-30000r0001-relations-v1-sparql-csv`);
});

/* ---------------------------------------------------------- the watchlist */

test('the watchlist equals an independent derivation from the real data/, and is not saved', () => {
  const db = loadData();
  const { entries } = deriveWatchlist(db);
  const sources = new Map(db.sources.sources.map((s) => [s.id, s]));
  const expected = new Set(db.instruments.instruments.map((i) => i.celex).filter(Boolean));
  for (const r of db.applicability.rules) {
    for (const ref of [...(r.sources ?? []), ...(r.attestation?.read ?? [])]) {
      const s = sources.get(ref.source_id);
      if (s?.tier === 'tier:1' && celexOf(s.url)) expected.add(celexOf(s.url));
    }
  }
  assert.deepEqual(entries.map((e) => e.celex), [...expected].sort((a, b) => a.localeCompare(b)));
  assert.ok(entries.length > 0);
  for (const e of entries) assert.ok(e.from.length > 0, `${e.celex} names no record it came from`);
  assert.deepEqual(deriveWatchlist(db), deriveWatchlist(db), 'the same data, the same watchlist');
  const src = readFileSync(join(HERE, 'watchlist.mjs'), 'utf8');
  assert.ok(!/function celexOf/.test(src), 'no fourth celexOf: the one in tools/attestation-audit.mjs is imported');
});

test('a disagreement is reported, not resolved', () => {
  const db = {
    instruments: { instruments: [
      { id: 'a', celex: '30000R0001', sources: ['s-other'] },
      { id: 'b', celex: null, sources: ['s-other'] },
    ] },
    sources: { sources: [{ id: 's-other', tier: 'tier:1', url: 'https://example.invalid/celex/30000R0002' }, { id: 's-none', tier: 'tier:1', url: 'https://example.invalid/page' }] },
    applicability: { rules: [{ id: 'r1', sources: [{ source_id: 's-other' }, { source_id: 's-none' }] }] },
  };
  const { entries, findings } = deriveWatchlist(db);
  assert.deepEqual(entries.map((e) => e.celex), ['30000R0001', '30000R0002'], 'both are asked about; neither is chosen');
  assert.deepEqual(findings.map((f) => f.kind).sort(), ['instrument_celex_not_in_its_sources', 'instrument_without_celex_cites_celex', 'tier1_source_without_celex']);
  assert.equal(entries.find((e) => e.celex === '30000R0002').from[0].cited_by[0], 'r1');
});

/* ---------------------------------------------------------- the boundary */

test('data/ is byte-identical before and after a full run, and the records go only where the store says', async () => {
  const hashDir = () => readdirSync(join(REPO, 'data')).sort()
    .map((f) => `${f}:${createHash('sha256').update(readFileSync(join(REPO, 'data', f))).digest('hex')}`).join('\n');
  const before = hashDir();
  const dir = mkdtempSync(join(tmpdir(), 'cellar-selftest-'));
  try {
    const store = new RecordStore({ dir, allowSimulated: true });
    const { agent } = agentWith(scripted().transport, { store });
    const out = await agent.run({ all: true });
    assert.equal(out.targets.length, deriveWatchlist(loadData()).entries.length, 'a full run asks about every CELEX on the watchlist');
    assert.equal(out.snapshots.length, out.targets.length * 3);
    assert.equal(readdirSync(dir).length, 1);
    assert.equal(readRecords(out.trace_id, dir).length, store.written.length);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.equal(hashDir(), before);
});

test('no module here calls a write API; writes go through the store it is given', () => {
  const WRITE = /\b(writeFileSync|writeFile|appendFileSync|appendFile|mkdirSync|mkdir|rmSync|rm|unlinkSync|unlink|renameSync|rename|copyFileSync|copyFile|truncateSync|createWriteStream|openSync)\s*\(/;
  for (const f of readdirSync(HERE).filter((x) => x.endsWith('.mjs') && x !== 'selftest.mjs')) {
    const src = readFileSync(join(HERE, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!WRITE.test(src), `${f} calls a write API: ${src.match(WRITE)?.[0]}`);
    assert.ok(!/from 'node:fs\/promises'|require\(/.test(src), `${f} imports a writer`);
  }
});

test('every record satisfies its contract; mock records are simulated and cite only .invalid hosts', async () => {
  const { agent, store, tracer } = agentWith(scripted().transport, { db: scenarioDb(['30000R0001', '30000R0002', '30000L0003', '30000R0004', '30000R0006', '30000R0007R(02)']) });
  const out = await agent.run({ all: true });
  for (const r of store.written) {
    assert.deepEqual(validate(r, { allowSimulated: true }), [], `${r.contract} ${JSON.stringify(r).slice(0, 200)}`);
    assert.equal(r.simulated, true, 'the flag comes from the transport');
    for (const u of JSON.stringify(r).match(/https?:\/\/[^"\\ ,)]+/g) ?? []) {
      assert.ok(new URL(u).hostname.endsWith('.invalid'), `a mock record cites ${u}`);
    }
  }
  assert.equal(out.gaps.length, 2, 'the 400 and the off-host redirect');
  const runRec = store.written.find((r) => r.contract === 'AgentRun');
  assert.equal(runRec.agent, CELLAR_AGENT);
  assert.equal(runRec.produced.length, out.snapshots.length + out.gaps.length);

  const recs = tracer.sink.records;
  for (const r of recs) assert.deepEqual(validateTraceRecord(r), [], JSON.stringify(r));
  const spans = (n) => recs.filter((r) => r.type === 'span.start' && r.name === n).length;
  assert.equal(spans('cellar.watchlist'), 1);
  assert.equal(spans('cellar.retrieve'), 6);
  assert.equal(spans('cellar.sparql'), 12);
  assert.equal(recs.filter((r) => r.type === 'artifact').length, store.written.length, 'every record is registered in the trace');
});

test('the same run mints the same ids: a gap is the same gap on every run', async () => {
  const db = scenarioDb(['30000R0004', '30000R0001']);
  const a = await agentWith(scripted().transport, { db }).agent.run({ all: true });
  const b = await agentWith(scripted().transport, { db }).agent.run({ all: true });
  assert.deepEqual(a.gaps.map((g) => g.gap_id), b.gaps.map((g) => g.gap_id));
  assert.deepEqual(a.snapshots.map((s) => s.snapshot_id), b.snapshots.map((s) => s.snapshot_id));
});

test('a CELEX not on the watchlist is refused: the watchlist is the only source of one', async () => {
  const { agent } = agentWith(scripted().transport, { db: scenarioDb(['30000R0001']) });
  await assert.rejects(agent.run({ celex: ['30000R0002'] }), /not on the watchlist/);
});

/* ---------------------------------------------------------- the contract */

test('DocumentSnapshot is satisfiable, and refuses a cut body, "unchanged" with nothing to compare, and a non-200', () => {
  const ok = FIXTURES.DocumentSnapshot();
  assert.deepEqual(validate(ok, { allowSimulated: true }), []);
  const refuses = (mut, re) => {
    const r = FIXTURES.DocumentSnapshot();
    mut(r);
    const errs = validate(r, { allowSimulated: true });
    assert.ok(errs.some((e) => re.test(e)), `expected ${re}, got ${JSON.stringify(errs)}`);
  };
  refuses((r) => { r.truncated = true; }, /truncated is true/);
  refuses((r) => { r.http_status = 300; }, /only a 200 is a document/);
  refuses((r) => { r.epistemic.inference.push({ field: null, statement: 'The document is unchanged.', from: ['ev-retrieval'], method: 'a hope' }); }, /nothing can be said to be unchanged/);
  refuses((r) => { r.unchanged = true; }, /derived from sha256 and previous_sha256/);
  refuses((r) => { r.last_verified = '2026-09-01'; }, /A person's field/);
  refuses((r) => { r.language = 'ita'; r.request.accept_language = 'ita'; r.snapshot_id = r.snapshot_id.replace('-eng-', '-ita-'); }, /only a corrigendum/);
  refuses((r) => { r.snapshot_id = r.snapshot_id.replace(/^snap-[0-9a-f]{12}/, 'snap-000000000000'); }, /first twelve hex digits/);
  refuses((r) => { r.evidence[0].checksum = '0'.repeat(64); }, /must be the same retrieval/);
  refuses((r) => { r.kind = 'sparql'; }, /a SPARQL answer/);
  refuses((r) => { r.celex = '32016R0679" }'; }, /not a CELEX/);
  assert.equal(celexKey('32022L2555R(04)'), '32022l2555r.04');
  assert.equal(isCorrigendum('32022L2555R(04)'), true);
  assert.equal(isCorrigendum('32022L2555'), false);
});

/* ---------------------------------------------------------- the transport, unchanged */

test('the transport without options behaves as before: the old Accept, no Accept-Language, a cut body ok:true, a 300 unread', async () => {
  const seen = [];
  const t = new HttpTransport({ delay_ms: 0 }, { request: async (url, headers) => {
    seen.push(headers);
    if (url.endsWith('/300')) return { status: 300, headers: {}, body: Buffer.from('list'), truncated: false, final_url: url };
    return { status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from('part'), truncated: true, final_url: url };
  } });
  const r = await t.get('https://example.invalid/doc');
  assert.equal(r.ok, true);
  assert.equal(r.truncated, true, 'G3 is closed only for callers that ask: the default is the author\'s to change');
  assert.equal(seen[0].Accept, 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8');
  assert.equal(seen[0]['Accept-Language'], undefined);
  const m = await t.get('https://example.invalid/300');
  assert.equal(m.ok, false);
  assert.equal(m.choices_body, undefined);
  assert.equal(t.simulated, true, 'a transport with a scripted responder is simulated');
  assert.equal(new HttpTransport().simulated, false);
  assert.equal(DEFAULT_LIMITS.max_bytes, 2 * 1024 * 1024, 'the Scout\'s limit is unchanged');
  assert.ok(LIVE_LIMITS.max_bytes > 1718632, 'the largest manifestation measured so far fits');
  const unchanged = execFileSync('git', ['diff', '--stat', 'HEAD', '--', 'agent/scout/selftest.mjs'], { cwd: REPO, encoding: 'utf8' });
  assert.equal(unchanged, '', 'the Scout\'s transport tests are untouched');
  const src = readFileSync(join(REPO, 'agent', 'scout', 'transport.mjs'), 'utf8');
  assert.ok(!src.includes('rejectUnauthorized'), 'TLS verification is never turned off');
});
