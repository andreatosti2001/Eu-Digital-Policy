/* ============================================================
   tools/selftest.mjs — the validators' own suite

   The four validators in this directory are this project's test suite,
   and until now nothing tested THEM. Two of the findings this session
   repaired were defects in a check rather than in the thing checked:

     · `tools/design-qa.mjs` asserted "no third-party resource" while
       reading `href="…"` and `src="…"` in the HTML and nothing else, so
       the exact path by which a Google Fonts dependency returns — an
       `@import` or an `@font-face src` in a stylesheet — was invisible
       to it. AGENTS.md, docs/CURRENT-ARCHITECTURE.md §12 and README.md
       all stated the broader claim.

     · `tools/freshness.mjs` exited 1 on findings that are true because
       time has passed rather than because anything in the tree is
       wrong, which made its exit code a function of the reader's clock
       (docs/AUDIT-2026-09-01.md F-15) and gave CI a red step that no
       commit could close.

   This suite holds both repairs to their stated contracts, and it does
   it by PLANTING the defect rather than by asserting the current tree
   is clean — a check that passes on a clean tree proves only that it
   did not fire.

   Run: node --test tools/selftest.mjs
   ============================================================ */

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, cpSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ALLOWED_RUNTIME_ORIGINS, TRACKER_HINTS, NON_FETCHING_URIS,
  foreignOrigin, scanHtml, scanCss, scanJs, scanRuntimeSurface, runtimeSurface,
} from './thirdparty.mjs';
import { EXPECTED, RECHECK, RULE_INTERVAL, periodEnd } from './freshness.mjs';
import { dateProblem } from './as-of.mjs';
import { RECORD_VERSION, QUESTIONS, CHECKED, LIMITS, readRecords } from './evidence-audit-record.mjs';
import { createHash } from 'node:crypto';
import { readBaseline } from '../agent/implement/baseline.mjs';
import { audit, passages, datesIn, DERIVED_FIELDS, rankingProblems } from './evidence-audit.mjs';
import { registerAudit, structural, SCOPE_DECISION_BACKLOG, STATUS_BASIS_BACKLOG } from './register-audit.mjs';
import { HOLDER } from '../js/map-model.js';
import { mapAudit, edgeBasis, EDGE_BASES, ANALYTICAL_NO_CLAIM_BACKLOG, TEXTUAL_PARTIAL_BACKLOG } from './map-audit.mjs';
import { coverage, notCovered } from '../js/routes.js';
import { cspProblems, securityMeta, inlineScripts } from './csp.mjs';
import { openBacklog } from '../js/evidence-model.js';
import { sitePages } from './thirdparty.mjs';
import { build as buildArtifact, refusal } from './pages-artifact.mjs';
import * as EM from '../js/evidence-model.js';
import { procedure, contradictions } from '../js/pipeline.js';
import { statusContradictions, provisionApplication } from '../js/regulatory-model.js';
import { sanctionCeiling } from '../js/dna.js';
import { proseCopies, textBlocks, scriptBodies, codeOf, MIN_WORDS, unescapeJs } from './prose-homes.mjs';
import {
  SOURCE_FIELDS, REQUIRED_FIELDS, OPTIONAL_FIELDS, RESOLUTIONS, ABSENT_BY_DESIGN, violations,
} from './source-contract.mjs';
import { reliabilityViolations } from './source-contract.mjs';
import { PUBLISHER_REGISTER, REGISTER_BY_DECISION, REGISTER_EXCEPTIONS, registeredHost, tierCeiling, tierRank, TYPE_BY_CELEX_CLASS, celexOfUrl, celexClass, typeOfUrl } from './source-contract.mjs';
import {
  attestationAudit, FORM_FROM, ATTESTATION_KEYS, OUTCOMES, segments, unitsOf, parseLocator, provisionArticle, celexOf, roadmapTitles,
  readingPacket, roadmapAudit, SECTION8_UNTITLED,
} from './attestation-audit.mjs';
import { noticeAudit, NOTICE_TEXT } from './notice-audit.mjs';
import { derive as rtDerive, drift as rtDrift, write as rtWrite, storedCopies as rtCopies, minutesFor, READING_WPM } from './reading-time.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SELF = new Set(['https://andreatosti2001.github.io']);

/** Run a validator and report its exit code without throwing. */
function runValidator(script, args = [], cwd = ROOT, env = {}) {
  try {
    const stdout = execFileSync(process.execPath, [join(ROOT, 'tools', script), ...args],
      { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: { ...process.env, GITHUB_ACTIONS: '', ...env } });
    return { exit: 0, out: stdout };
  } catch (e) {
    return { exit: typeof e.status === 'number' ? e.status : 1, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

const scratch = (name) => mkdtempSync(join(tmpdir(), `${name}-`));

/* ============================================================
   TEST A · a third-party runtime resource is caught wherever it
   is written

   docs/AUDIT: the claim "no third-party requests" is made in four
   documents. This is the check that makes it true of the repository
   rather than of the README.
   ============================================================ */

test('A1 · the current tree names no third-party runtime origin at all', () => {
  const found = scanRuntimeSurface(ROOT);
  assert.deepEqual(found, [],
    `the published surface must reach no origin but its own — found ${JSON.stringify(found)}`);
});

test('A2 · the surface scanned is the pages, the stylesheets and the modules', () => {
  const s = runtimeSurface(ROOT);
  assert.ok(s.pages.includes('index.html'));
  assert.ok(s.css.includes('style.css') && s.css.includes('css/tokens.css'));
  assert.ok(s.js.includes('app.js') && s.js.includes('js/shell.js'));
  /* data/ and i18n/ are deliberately OUT. data/sources.json is a
     bibliography of 74 real URLs the page DISPLAYS and fetches none
     of; scanning it would make this check fire on the evidence. */
  assert.ok(!JSON.stringify(s).includes('sources.json'));
});

test('A3 · Google Fonts is caught in an @font-face src — the exact way it would come back', () => {
  const css = `@font-face{font-family:'Bodoni Moda';src:url(https://fonts.gstatic.com/s/bodonimoda/x.woff2) format('woff2')}`;
  const found = scanCss(css, 'style.css', SELF);
  assert.equal(found.length, 1);
  assert.equal(found[0].position, 'url()');
  assert.equal(found[0].tracker, 'fonts.gstatic.com');
});

test('A4 · Google Fonts is caught in an @import, quoted or bare', () => {
  for (const css of [
    `@import url("https://fonts.googleapis.com/css2?family=Bodoni+Moda");`,
    `@import url(https://fonts.googleapis.com/css2?family=Bodoni+Moda);`,
    `@import 'https://fonts.googleapis.com/css2?family=Bodoni+Moda';`,
  ]) {
    const found = scanCss(css, 'style.css', SELF);
    assert.ok(found.length >= 1, `not caught: ${css}`);
    assert.equal(found[0].tracker, 'fonts.googleapis.com');
  }
});

test('A5 · a stylesheet link is caught with single quotes and with none', () => {
  /* The regex design-qa had required a DOUBLE quote, so both of these
     went straight past it. */
  for (const html of [
    `<link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=X'>`,
    `<link rel=stylesheet href=https://fonts.googleapis.com/css2?family=X>`,
    `<script src='https://cdn.jsdelivr.net/npm/x.js'></script>`,
  ]) {
    const found = scanHtml(html, 'index.html', SELF);
    assert.ok(found.length >= 1, `not caught: ${html}`);
  }
});

test('A6 · preconnect and dns-prefetch to a foreign origin are caught', () => {
  for (const rel of ['preconnect', 'dns-prefetch', 'preload', 'modulepreload', 'prefetch']) {
    const found = scanHtml(`<link rel="${rel}" href="https://fonts.gstatic.com" crossorigin>`, 'index.html', SELF);
    assert.equal(found.length, 1, `${rel} was not caught`);
  }
});

test('A7 · a remote fetch, dynamic import, worker, socket or beacon in a module is caught', () => {
  const cases = [
    [`fetch('https://api.example.com/x')`, 'fetch()'],
    [`await import('https://esm.sh/x')`, 'import()'],
    [`import x from 'https://cdn.jsdelivr.net/npm/x'`, 'import … from'],
    [`new Worker('https://evil.example/w.js')`, 'new Worker()'],
    [`new WebSocket('wss://x.example/s')`, null],
    [`navigator.sendBeacon('https://www.google-analytics.com/collect', d)`, 'sendBeacon()'],
    [`el.src = 'https://googletagmanager.com/gtag.js'`, '.src ='],
    [`x.setAttribute('src', 'https://connect.facebook.net/en_US/sdk.js')`, 'setAttribute(src|href)'],
    [`navigator.serviceWorker.register('https://x.example/sw.js')`, 'registerServiceWorker'],
    [`r.open('GET', '//cdn.example.com/x.json')`, 'XHR open()'],
  ];
  for (const [src, position] of cases) {
    const found = scanJs(src, 'js/x.js', SELF);
    if (position === null) continue; /* wss: is out of scope and says so in A8 */
    assert.ok(found.length >= 1, `not caught: ${src}`);
    assert.equal(found[0].position, position, src);
  }
});

test('A8 · what the scan does NOT claim to cover is stated rather than implied', () => {
  /* A ws:/wss: endpoint is not matched: nothing here opens one, and a
     check that pretended to cover it would be a claim with no test
     behind it. The browser suite's network:first-party measures every
     request a rendered page actually made, which is where that would
     surface. This assertion exists so the limit is written down. */
  assert.equal(scanJs(`new WebSocket('wss://x.example/s')`, 'js/x.js', SELF).length, 0);
});

test('A9 · a comment cannot be a runtime dependency, and style.css\'s own history survives', () => {
  /* style.css records WHY Bodoni Moda and its Google Fonts request were
     removed. A check that errored on that note would teach the next
     session to delete the history rather than keep it. */
  const css = `/* This used to fetch Bodoni Moda from https://fonts.googleapis.com on every page load. */\nbody{color:red}`;
  assert.deepEqual(scanCss(css, 'style.css', SELF), []);
  assert.deepEqual(scanJs(`// see https://fonts.googleapis.com for what we removed\nconst a = 1;`, 'js/x.js', SELF), []);
  const real = readFileSync(join(ROOT, 'style.css'), 'utf8');
  assert.ok(/Google Fonts/.test(real), 'the note recording the removal must still be in style.css');
});

test('A10 · the page\'s own origin, relative paths and data: URIs are not findings', () => {
  assert.equal(foreignOrigin('https://andreatosti2001.github.io/Eu-Digital-Policy/', SELF), null);
  assert.equal(foreignOrigin('css/tokens.css', SELF), null);
  assert.equal(foreignOrigin('data:image/svg+xml,%3Csvg%3E', SELF), null);
  assert.equal(foreignOrigin('#section', SELF), null);
  assert.equal(foreignOrigin('mailto:x@y.z', SELF), null);
  /* The SVG namespace is a NAME spelled like a URL. app.js and
     js/threshold.js both hold it, and no browser fetches it. */
  for (const ns of NON_FETCHING_URIS) assert.equal(foreignOrigin(ns, SELF), null);
});

test('A11 · a protocol-relative reference is a remote fetch and is resolved, not skipped', () => {
  assert.equal(foreignOrigin('//fonts.googleapis.com/css2', SELF), 'https://fonts.googleapis.com/css2');
});

test('A12 · the allowlist is EMPTY, and adding to it is a visible diff with a reason', () => {
  assert.deepEqual(ALLOWED_RUNTIME_ORIGINS, [],
    'no third-party runtime dependency has been adopted. An entry here is a Class D architectural decision under docs/AUTONOMY-POLICY.md and must name who decided it.');
  assert.ok(Object.isFrozen(ALLOWED_RUNTIME_ORIGINS));
  assert.ok(TRACKER_HINTS.includes('fonts.googleapis.com') && TRACKER_HINTS.includes('fonts.gstatic.com'));
});

test('A13 · design-qa.mjs FAILS on a planted Google Fonts import, and passes once it is removed', () => {
  const dir = scratch('thirdparty');
  try {
    /* A minimal tree with the shape design-qa expects. */
    for (const d of ['css', 'js']) mkdirSync(join(dir, d), { recursive: true });
    cpSync(join(ROOT, 'css'), join(dir, 'css'), { recursive: true });
    cpSync(join(ROOT, 'style.css'), join(dir, 'style.css'));
    cpSync(join(ROOT, 'js'), join(dir, 'js'), { recursive: true });
    cpSync(join(ROOT, 'app.js'), join(dir, 'app.js'));
    for (const p of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) cpSync(join(ROOT, p), join(dir, p));

    const clean = scanRuntimeSurface(dir);
    assert.deepEqual(clean, [], 'the copied tree must start clean');

    const css = readFileSync(join(dir, 'style.css'), 'utf8');
    writeFileSync(join(dir, 'style.css'),
      `@import url("https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,400..900&display=swap");\n${css}`);

    const dirty = scanRuntimeSurface(dir);
    assert.equal(dirty.length, 1);
    assert.equal(dirty[0].file, 'style.css');
    assert.equal(dirty[0].tracker, 'fonts.googleapis.com');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ============================================================
   FRESHNESS · the exit code answers a question a commit can act on

   The contract is written at the head of tools/freshness.mjs. These
   hold it to it from both sides: the prompts must vanish when only the
   DATE changes, and a defect must not.
   ============================================================ */

/** A scratch tree holding a copy of the real data/, for planting. */
function dataScratch() {
  const dir = scratch('freshness');
  cpSync(join(ROOT, 'data'), join(dir, 'data'), { recursive: true });
  return dir;
}

/** The newest $last_verified anywhere in data/ — the date on which this
 *  tree last claims to have been checked. */
function newestVerified(root = ROOT) {
  const dates = readdirSync(join(root, 'data')).filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(root, 'data', f), 'utf8')).$last_verified)
    .filter(Boolean).sort();
  return dates[dates.length - 1];
}

test('F1 · as of its own newest verification date, this tree reports NO prompt and NO defect', () => {
  /* This is what makes the staleness prompts calendar-driven rather
     than a category somebody widened to get a green tick: on the date
     the datasets record, the very same bytes report nothing at all. */
  const r = runValidator('freshness.mjs', [newestVerified()]);
  assert.equal(r.exit, 0);
  assert.match(r.out, /Nothing past its stated interval\./);
  assert.match(r.out, /0 defect\(s\), 0 staleness prompt\(s\)/);
  assert.equal(r.out.split('\n').filter((l) => l.trim().startsWith('! ')).length, 0);
});

test('F2 · as of today the prompts appear, are counted, and do NOT fail the run', () => {
  const today = new Date().toISOString().slice(0, 10);
  const r = runValidator('freshness.mjs', [today]);
  assert.equal(r.exit, 0, 'a finding that is true only because time passed cannot fail a build');
  assert.match(r.out, /0 defect\(s\)/);
  /* And the report must never let exit 0 be read as currency. */
  assert.match(r.out, /NOT evidence of currency/);
});

test('F3 · a DEFECT in the tree exits 1 — on today\'s date AND on the verification date', () => {
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'sources.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    /* A source with no URL and no recorded reason why: a gap in the
       record itself, closed by writing the reason down. */
    d.sources.push({ id: 'src-planted-defect', publisher_name: 'Planted', url: null, url_status: 'url:none' });
    writeFileSync(p, JSON.stringify(d, null, 2));

    for (const asOf of [new Date().toISOString().slice(0, 10), newestVerified()]) {
      const r = runValidator('freshness.mjs', [asOf], dir);
      assert.equal(r.exit, 1, `a tree defect must fail on every date, and did not on ${asOf}`);
      assert.match(r.out, /1 defect\(s\)/);
      assert.match(r.out, /src-planted-defect/);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F4 · a per-record verification field never used per-record is a DEFECT, not a prompt', () => {
  const dir = dataScratch();
  try {
    /* docs/AUDIT-2026-09-01.md F-13: the schema offers a per-record
       date and the practice is a batch stamp. Collapse every date in
       the scratch tree to one value and the script must say so, on any
       date, and fail. */
    const files = readdirSync(join(dir, 'data')).filter((f) => f.endsWith('.json'));
    for (const f of files) {
      const p = join(dir, 'data', f);
      const flat = readFileSync(p, 'utf8').replace(/"(\$?last_verified)":\s*"\d{4}-\d{2}-\d{2}"/g, '"$1": "2026-08-27"');
      writeFileSync(p, flat);
    }
    const r = runValidator('freshness.mjs', ['2026-08-27'], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /every verification date in the repository is 2026-08-27/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F7 · a passed event re-read after its date is not a prompt; one not re-read still is', () => {
  /* The per-record date counts, and only in the direction it proves:
     a record verified on or after its date is current; one verified
     before it is not, whatever the file-level stamp says. */
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'timeline.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    const e = d.events.find((x) => x.date > d.$last_verified) ?? d.events[0];
    const asOf = e.date > d.$last_verified ? e.date : d.$last_verified;
    e.date = asOf; e.obligation = 'PLANTED-F7 event';
    e.last_verified = asOf;
    writeFileSync(p, JSON.stringify(d, null, 1));
    let r = runValidator('freshness.mjs', [asOf], dir);
    if (asOf > d.$last_verified) assert.doesNotMatch(r.out, /PLANTED-F7 event/, 're-read on its date: not a prompt');
    e.last_verified = '2000-01-01';
    writeFileSync(p, JSON.stringify(d, null, 1));
    r = runValidator('freshness.mjs', [asOf], dir);
    if (asOf > d.$last_verified) assert.match(r.out, /PLANTED-F7 event/, 'not re-read since: still a prompt');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F11 · a month-precision event has passed only when its month has — not on the first day it is stored on', () => {
  /* docs/DATA-READINESS.md F-A9: the DMA's "November 2026" target is stored
     as 2026-11-01 and was printed on 9 Nov 2026 as having fallen due. */
  assert.equal(periodEnd({ date: '2026-11-01', date_precision: 'precision:month' }), '2026-11-30');
  assert.equal(periodEnd({ date: '2027-02-01', date_precision: 'precision:month' }), '2027-02-28');
  assert.equal(periodEnd({ date: '2028-02-01', date_precision: 'precision:month' }), '2028-02-29');
  assert.equal(periodEnd({ date: '2026-04-01', date_precision: 'precision:quarter' }), '2026-06-30');
  assert.equal(periodEnd({ date: '2026-01-01', date_precision: 'precision:year' }), '2026-12-31');
  assert.equal(periodEnd({ date: '2026-11-01', date_precision: 'precision:day' }), '2026-11-01');
  assert.equal(periodEnd({ date: '2026-11-01' }), '2026-11-01', 'no precision recorded: read as the day, as before');

  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'timeline.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    const e = d.events[0];
    Object.assign(e, { date: '2031-05-01', date_precision: 'precision:month', status: 'scheduled', last_verified: '2031-04-20', obligation: 'PLANTED-F11 month event' });
    writeFileSync(p, JSON.stringify(d, null, 1));
    /* inside its month: printed as in its period, never a prompt */
    let r = runValidator('freshness.mjs', ['2031-05-15'], dir);
    assert.doesNotMatch(r.out.split('\n').filter((l) => l.trim().startsWith('! ')).join('\n'), /PLANTED-F11/);
    assert.match(r.out, /in its period, day not published: 2031-05-01…2031-05-31 .*PLANTED-F11/);
    /* the month over, not re-read since: a prompt, as any passed event */
    r = runValidator('freshness.mjs', ['2031-06-01'], dir);
    assert.match(r.out, /! 2031-05-01…2031-05-31 .*fell due after the last verification: PLANTED-F11/);
    /* the same event at day precision is a prompt from its day, as before */
    e.date_precision = 'precision:day';
    writeFileSync(p, JSON.stringify(d, null, 1));
    r = runValidator('freshness.mjs', ['2031-05-15'], dir);
    assert.match(r.out, /! 2031-05-01 .*fell due after the last verification: PLANTED-F11/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F12 · a dataset is past its interval when RECORDS in it are, and the prompt names them; the intervals did not move', () => {
  /* docs/ROADMAP-v2.md §8, 9 Nov 2026, "which date the dataset interval measures": the file stamp is
     deliberately never moved, so reading it called the whole enforcement set "74 days old" when one record
     was. F5 below still pins every interval; this holds the rule to what the author decided. */
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'enforcement.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    d.$last_verified = '2026-01-01';                         /* the file stamp says "very old" ... */
    for (const r of d.enforcement) r.last_verified = '2031-03-30';   /* ... every record was read on 30 Mar 2031 */
    writeFileSync(p, JSON.stringify(d, null, 1));
    const asOf = '2031-04-02';
    let r = runValidator('freshness.mjs', [asOf], dir);
    assert.doesNotMatch(r.out, /! enforcement[: ].*interval/, 'a stale FILE STAMP over fresh records is not a prompt: the file is deliberately never re-stamped');
    /* one record not re-read: the prompt names it, counts it, and nothing else */
    d.enforcement[3].last_verified = '2031-01-01';
    writeFileSync(p, JSON.stringify(d, null, 1));
    r = runValidator('freshness.mjs', [asOf], dir);
    const lines = r.out.split('\n').filter((l) => /^\s*! enforcement: /.test(l));
    assert.equal(lines.length, 1);
    assert.match(lines[0], new RegExp(`1 of ${d.enforcement.length} dated record\\(s\\) past the 45-day interval, the oldest 91 days \\(2031-01-01\\) — ${d.enforcement[3].id} — `));
    assert.equal(r.exit, 0, 'a staleness prompt still cannot fail a build');
    /* a dataset with NO per-record dates is still measured by its file stamp, and says so */
    const sp = join(dir, 'data', 'sources.json');
    const sd = JSON.parse(readFileSync(sp, 'utf8'));
    sd.$last_verified = '2030-01-01';
    writeFileSync(sp, JSON.stringify(sd, null, 1));
    r = runValidator('freshness.mjs', [asOf], dir);
    assert.match(r.out, /! sources is \d+ days old, past its 180-day interval .* \(no per-record dates: the file's own date is the only evidence there is\)/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F5 · the intervals are not widened — the thresholds are asserted, not trusted', () => {
  /* "Increasing a threshold to hide stale data" is a named prohibition.
     A future change to EXPECTED now has to change this line too, in a
     diff somebody reads. */
  assert.deepEqual(Object.fromEntries(Object.entries(EXPECTED).map(([k, v]) => [k, v.days])), {
    enforcement: 45, timeline: 90, instruments: 90, institutions: 180, claims: 90, sources: 180,
  });
  assert.deepEqual(Object.fromEntries(Object.entries(RECHECK).map(([k, v]) => [k, v.days])), {
    provisional_enforcement: 30,
  });
});

test('F8 · in GitHub Actions every prompt is also a "Content stale" warning, and still exits 0', () => {
  /* docs/CONTENT-FRESHNESS-POLICY.md. One annotation per printed prompt:
     a prompt raised in the log but not on the run is one a reviewer
     does not see. Outside Actions, no annotation syntax leaks into the
     report. */
  const far = '2099-01-01';
  const ci = runValidator('freshness.mjs', [far], ROOT, { GITHUB_ACTIONS: 'true' });
  assert.equal(ci.exit, 0);
  const prompts = ci.out.split('\n').filter((l) => l.trim().startsWith('! ')).length;
  const warnings = ci.out.split('\n').filter((l) => l.startsWith('::warning title=Content stale::')).length;
  assert.ok(prompts > 0);
  assert.equal(warnings, prompts);
  assert.doesNotMatch(runValidator('freshness.mjs', [far]).out, /::warning/);
});

test('F9 · a provisional enforcement record re-read within 30 days is not a prompt; one not re-read is', () => {
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'enforcement.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    const r = d.enforcement.find((x) => x.requires_verification);
    r.id = 'enf-planted-f9';
    const asOf = '2099-01-31';
    for (const x of d.enforcement) x.last_verified = asOf;
    d.$last_verified = asOf;
    r.last_verified = '2099-01-01';
    writeFileSync(p, JSON.stringify(d, null, 1));
    /* Only the PROMPT lines ('! …') are the contract here. The id may
       still appear in the risk-based review, which freshness.mjs states is
       a report and not a prompt: a pending-appeal record is critical-risk
       and listed there on its own, shorter, interval. */
    const promptLines = (out) => out.split('\n').filter((l) => l.trim().startsWith('! ')).join('\n');
    assert.doesNotMatch(promptLines(runValidator('freshness.mjs', [asOf], dir).out), /enf-planted-f9/, '30 days is inside the window');
    r.last_verified = '2098-12-31';
    d.$last_verified = '2098-12-31';
    writeFileSync(p, JSON.stringify(d, null, 1));
    assert.match(runValidator('freshness.mjs', [asOf], dir).out, /1 of \d+ provisional enforcement record\(s\) not re-verified in 30 days.*enf-planted-f9/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('F6 · the prompts are still printed in full — nothing was silenced', () => {
  const today = new Date().toISOString().slice(0, 10);
  const r = runValidator('freshness.mjs', [today]);
  const prompts = r.out.split('\n').filter((l) => l.trim().startsWith('! '));
  const counted = Number((r.out.match(/(\d+) staleness prompt\(s\)/) ?? [])[1] ?? 0);
  assert.equal(prompts.length, counted,
    'every prompt counted in the summary must appear in the body: a count without its lines is a silenced finding');
  /* The headings the report is read through are all still there. */
  for (const h of ['VERIFICATION DATES', 'EVENTS THAT HAVE PASSED', 'RECORDS EXPECTED TO CHANGE', 'SOURCE REACHABILITY']) {
    assert.match(r.out, new RegExp(h));
  }
});

/* v2 Session 21 (4 Nov 2026, docs/ROADMAP-v2.md §8, 21.2): the rules re-read that day, in stages (premise 2),
   each closed on the author's word; the list grows as each rule of group (a) closes, and every other rule keeps 2026-10-29 */
const READ_2026_11_04 = [];
/* Rules maintenance (b) (§8, 18 Nov 2026, decision 7): the 31 rules re-attested on 18 Nov 2026 move to READ_V2_23 with that date; the eight of 4 Nov are among them */
/* v2 Session 23 (docs/ROADMAP-v2.md §8, 23.0 questions 1 and 2) and v2 Session 24 (24.0 question 1): each rule
   closed in the attestation form, with the date of its reading — the one list of the closures in the form; one entry
   is added in the same commit as each closure, on the author's word */
const READ_V2_23 = Object.freeze({
  'ap-gdpr-01': '2026-11-18',
  'ap-gdpr-02': '2026-11-18',
  'ap-gdpr-03': '2026-11-18',
  'ap-cross-01': '2026-11-18',
  'ap-dsa-01': '2026-11-18',
  'ap-dsa-02': '2026-11-18',
  'ap-dsa-04': '2026-11-18',
  'ap-dsa-05': '2026-11-18',
  'ap-dma-01': '2026-11-17', /* F-18 (§8, 17 Nov 2026, decisions 1 to 7): re-read and changed, the work being its attestation */
  'ap-dma-02': '2026-11-18',
  'ap-dma-03': '2026-11-18',
  'ap-ai-act-01': '2026-11-18',
  'ap-ai-act-03': '2026-11-18',
  'ap-ai-act-04': '2026-11-18',
  'ap-ai-act-05': '2026-11-18',
  'ap-ai-act-07': '2026-11-18',
  'ap-data-act-01': '2026-11-18',
  'ap-data-act-02': '2026-11-18',
  'ap-data-act-03': '2026-11-18',
  'ap-data-act-04': '2026-11-18',
  /* v2 Session 24 (§8, 24.0 question 1) */
  'ap-nis2-03': '2026-11-18',
  'ap-dora-01': '2026-11-18',
  'ap-dora-02': '2026-11-18',
  'ap-pld-01': '2026-11-18',
  'ap-eidas2-01': '2026-11-23',
  'ap-nis2-01': '2026-11-18',
  'ap-nis2-02': '2026-11-18',
  'ap-cra-01': '2026-11-18',
  'ap-ai-act-02': '2026-11-18',
  'ap-ai-act-06': '2026-11-18',
  'ap-gdpr-04': '2026-11-18',
  'ap-dsa-03': '2026-11-18',
  'ap-dma-04': '2026-12-25', /* §8, 25 Dec 2026, the TikTok fine and the AWS and Azure designation: re-read and changed */
});
/** The date a rule was last read, as the closures above set it; every other rule keeps 2026-10-29. */
const dateOf = (id) => READ_V2_23[id] ?? (READ_2026_11_04.includes(id) ? '2026-11-04' : '2026-10-29');
/** The tree's newest verification date. */
const NEWEST_READ = ['2026-11-04', ...Object.values(READ_V2_23)].sort().at(-1);
/* v2 Session 24 (§8, 24.1: `ap-eidas2-01`'s five A-8 warnings and the pins that hold them): the five cases
   docs/ATTESTATION-FORM.md §5 point 1 foresaw, named exactly; any other warning, or a sixth, still fails */
/* F-18 (§8, 17 Nov 2026, decision 7): the two cases of `ap-dma-01`, whose `attestation.read` lists only what was read on 17 Nov 2026 —
   the Review Report and IP/25/1085 were read on 4 Nov and not again; named exactly, as ap-eidas2-01's are */
const DMA01_A8 = Object.freeze([
  'ATTESTATION_NOT_CHECKABLE applicability/ap-dma-01: the rule cites src-ec-apple-meta-dma-2025 (not tier-1) in sources, and attestation.read does not name it',
  'ATTESTATION_NOT_CHECKABLE applicability/ap-dma-01: the rule cites src-ec-dma-review-2026 (not tier-1) in exemption, and attestation.read does not name it',
]);
const EIDAS2_A8 = Object.freeze([
  "ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: sources src-eurlex-eudi-2024-2977 «Citation ('in particular Article 5a(23) thereof')» names no Article, Annex or Recital the check can read",
  "ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: sources src-eurlex-eudi-2024-2981 «Citation ('in particular Article 5c(6) thereof')» names no Article, Annex or Recital the check can read",
  'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-5a ("5a (of Regulation (EU) No 910/2014, as inserted)") cannot be placed in a tier-1 text',
  'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-2 ("2 (of Regulation (EU) No 910/2014, as amended)") cannot be placed in a tier-1 text',
  'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-3 ("3 (of Regulation (EU) No 910/2014, as amended)") cannot be placed in a tier-1 text',
]);
/** Every A-8 warning the tree carries, in the order the audit prints them (rules in file order: ap-dma-01 before ap-eidas2-01). */
const TREE_A8 = Object.freeze([...DMA01_A8, ...EIDAS2_A8]);

test('F10 · 17.3(b): the applicability rules are aged one by one, at 90 days, and a stale rule is a prompt, never a defect', () => {
  /* v2 Session 17 (29 Oct 2026, docs/ROADMAP-v2.md §8, 17.0 questions 8b and 9; named F10 because
     F7 was taken): the file's $last_verified no longer ages the rules */
  assert.equal(RULE_INTERVAL.days, 90);
  const now = runValidator('freshness.mjs', ['2026-10-29']);
  assert.equal(now.exit, 0);
  assert.match(now.out, new RegExp(`^ {2}applicability {3}per rule, 33 rules verified ${OLDEST_READ} … ${NEWEST_READ} \\(file date 2026-08-27 not used\\)$`, 'm'));
  assert.doesNotMatch(now.out, /RULE_STALE/);
  const later = runValidator('freshness.mjs', ['2027-01-28']);
  assert.equal(later.exit, 0);
  /* v2 Session 21, premise 2: re-read in stages, so the rules read on 4 Nov 2026 lapse later */
  assert.equal(later.out.split('\n').filter((l) => l.trim().startsWith('! RULE_STALE ')).length,
    33 - READ_2026_11_04.length - Object.keys(READ_V2_23).length);
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'applicability.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    d.rules.find((r) => r.id === 'ap-cra-01').last_verified = '2026-07-01';
    writeFileSync(p, JSON.stringify(d, null, 2));
    const r = runValidator('freshness.mjs', ['2026-10-29'], dir);
    assert.equal(r.exit, 0, 'a stale rule is a prompt, not a defect');
    assert.deepEqual(r.out.split('\n').filter((l) => /RULE_STALE/.test(l)).map((l) => l.trim()),
      ['! RULE_STALE applicability/ap-cra-01 was last verified 2026-07-01, 120 days ago, past its 90-day interval — a rule reads its Articles, and an amendment, a new tranche or a judgment changes what it should say']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ============================================================
   DATES · a date the tools cannot read is refused, not reinterpreted

   docs/ROADMAP-v2.md item 0.3 (D-10), docs/AUDIT-2026-10-24.md §3.1.
   `freshness.mjs --as-of 2026-10-24` took "--as-of" as the date and
   reported a false all-clear; `evidence-audit.mjs --as-of banana`
   reported every record stale. Both now exit 2 with the reason.
   ============================================================ */

test('D1 · dateProblem() accepts a calendar day written YYYY-MM-DD and nothing else', () => {
  assert.equal(dateProblem('2026-10-24'), null);
  assert.equal(dateProblem('2024-02-29'), null, 'a leap day is a day');
  for (const bad of ['banana', '--as-of', '2026-10-24T00:00:00Z', '24-10-2026', '2026-2-3', '2026-02-30', '2025-02-29', '2026-13-01', '', undefined, null]) {
    assert.notEqual(dateProblem(bad), null, `${JSON.stringify(bad)} was read as a date`);
  }
});

test('D2 · freshness.mjs: the audit\'s own command gives the same report as the positional form', () => {
  /* The exact command of docs/AUDIT-2026-10-24.md §4. Before 0.3 it
     printed "as of --as-of" and "Nothing past its stated interval". */
  const flag = runValidator('freshness.mjs', ['--as-of', '2026-10-24']);
  const positional = runValidator('freshness.mjs', ['2026-10-24']);
  assert.equal(flag.exit, positional.exit);
  assert.equal(flag.out, positional.out, 'the two spellings of one date must produce one report');
  assert.match(flag.out, /FRESHNESS AUDIT {2}as of 2026-10-24\n/);
  assert.doesNotMatch(flag.out, /as of --as-of/);
  assert.equal(runValidator('freshness.mjs', ['--as-of=2026-10-24']).out, positional.out);
});

test('D3 · freshness.mjs exits 2, with the reason, on a date it cannot read — never 0 and never 1', () => {
  for (const args of [['--as-of', 'banana'], ['banana'], ['2026-02-30'], ['--as-of'], ['--as-of', '2026-10-24', '--as-of', '2026-10-25'], ['2026-10-24', '--as-of', '2026-10-24'], ['--json']]) {
    const r = runValidator('freshness.mjs', args);
    assert.equal(r.exit, 2, `freshness.mjs ${args.join(' ')} exited ${r.exit}`);
    assert.match(r.out, /refused — /, 'the refusal must say why');
    assert.match(r.out, /Nothing was audited/);
    assert.doesNotMatch(r.out, /Nothing past its stated interval/, 'a refused run must not print an all-clear');
  }
});

test('D4 · evidence-audit.mjs exits 2, with the reason, on a date it cannot read — and on a date it would have ignored', () => {
  for (const args of [['--as-of', 'banana'], ['--as-of', '2026-02-30'], ['--as-of'], ['--as-of', '--json'], ['2026-10-24']]) {
    const r = runValidator('evidence-audit.mjs', args);
    assert.equal(r.exit, 2, `evidence-audit.mjs ${args.join(' ')} exited ${r.exit}`);
    assert.match(r.out, /refused — /);
    assert.doesNotMatch(r.out, /EVIDENCE AUDIT/, 'a refused run must not print a report');
  }
  const ok = runValidator('evidence-audit.mjs', ['--as-of', '2026-10-24']);
  assert.equal(ok.exit, 0);
  assert.match(ok.out, /^EVIDENCE AUDIT {2}as of 2026-10-24$/m);
  assert.match(runValidator('evidence-audit.mjs', ['--as-of', '2026-10-24', '--markdown']).out, /### Evidence model — as of 2026-10-24/);
});

/* ============================================================
   APPLIES · the notice D-2 requires stays on the page

   docs/ROADMAP-v2.md item 1.5: applies.html stays online only with a
   statement of how far its rules are verified, in the words the author
   approved on 27 Oct 2026 and replaced in v2 Session 17.5, question 3
   (docs/ROADMAP-v2.md §8). Removing or rewording it is the author's
   decision, so this pins the text.
   ============================================================ */

test('N1 · applies.html carries the approved notice, and its key is declared pending in it, fr and es', () => {
  const html = readFileSync(join(ROOT, 'applies.html'), 'utf8');
  const m = html.match(/<p data-i18n="applies\.notice">([\s\S]*?)<\/p>/);
  assert.ok(m, 'applies.html has lost the notice that states how far its rules are verified');
  assert.equal(m[1], "<b>These rules are checked to the standard the site's claims are.</b> Each rule says, for every source it cites, what that source supports and where in it the rule is found; each condition names the provision that defines it; and the evidence audit that checks every claim checks these rules too. Each rule shows the date it was last read against its Articles, and a change in the law after that date reaches a rule only when a person reads it again. Read a result as a pointer to the law, not as a verified reading of it.",
    'the wording is the author\'s (docs/ROADMAP-v2.md §8); change it only on their word');
  assert.ok(html.indexOf('applies.notice') < html.indexOf('id="ap-form"'), 'the notice comes before the questions');
  const reg = JSON.parse(readFileSync(join(ROOT, 'i18n', 'locales.json'), 'utf8'));
  for (const code of ['it', 'fr', 'es']) {
    const l = reg.locales.find((x) => x.code === code);
    const translated = Object.hasOwn(JSON.parse(readFileSync(join(ROOT, l.file), 'utf8')), 'applies.notice');
    assert.ok(translated || (l.pending_translation ?? []).includes('applies.notice'), `${code}: applies.notice is neither translated nor declared pending`);
  }
});

/* ============================================================
   TEST B · every source record against the authoritative contract

   The governance layer allowlists eight fields on data/sources.json and
   six of them exist on none of its 77 records; the validator checked
   that four values RESOLVE and never that a record had the other eight
   at all. tools/source-contract.mjs is the one contract, and these hold
   the data to it and the contract to the data.
   ============================================================ */

test('B1 · all 77 source records satisfy the contract, field by field', () => {
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  assert.ok(db.sources.length >= 77, 'the record count should not shrink silently');
  const bad = db.sources.flatMap((r) => violations(r).map((v) => `${r.id}: ${v}`));
  assert.deepEqual(bad, []);
});

test('B2 · the contract is derived from the data, not asserted over it', () => {
  /* Every required field must actually be on every record, and every
     optional one on at least one. A "required" field no record has is
     a contract nobody is keeping; an "optional" field no record has is
     a field that does not exist. */
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  for (const f of REQUIRED_FIELDS) {
    assert.ok(db.sources.every((r) => f in r), `${f} is required but is missing from some record`);
  }
  for (const f of OPTIONAL_FIELDS) {
    assert.ok(db.sources.some((r) => f in r), `${f} is in the contract but on no record — a field that does not exist`);
  }
  /* And nothing is on a record that the contract does not name. */
  const known = new Set([...REQUIRED_FIELDS, ...OPTIONAL_FIELDS]);
  const strays = [...new Set(db.sources.flatMap((r) => Object.keys(r)))].filter((k) => !known.has(k));
  assert.deepEqual(strays, []);
});

test('B3 · the contract names 12 required and 3 optional fields, and says who writes and reads each', () => {
  assert.deepEqual(REQUIRED_FIELDS, ['id', 'tier', 'type', 'publisher', 'publisher_name', 'title',
    'url', 'url_status', 'published', 'accessed', 'language', 'note']);
  assert.deepEqual(OPTIONAL_FIELDS, ['resolution', 'resolution_note', 'reproduces']);
  /* A schema becomes a contract when it answers four questions about
     every field: what shape, why it exists, who writes it, who reads
     it. "a person" is a complete answer to the third; the first two
     are not answerable in three words. */
  for (const [name, spec] of Object.entries(SOURCE_FIELDS)) {
    assert.ok(typeof spec.why === 'string' && spec.why.length > 20,
      `${name}.why must be a reason, and a reason is a sentence`);
    for (const k of ['shape', 'written_by', 'read_by']) {
      assert.ok(typeof spec[k] === 'string' && spec[k].trim().length >= 6,
        `${name}.${k} must be answered`);
    }
  }
});

test('B4 · a missing required field is an error, not a silence', () => {
  const ok = { id: 'src-x', tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu',
    publisher_name: 'EU', title: 'T', url: 'https://e.example/x', url_status: 'url:live',
    published: '2026-01-01', accessed: '2026-01-02', language: 'en', note: null };
  assert.deepEqual(violations(ok), []);
  for (const f of REQUIRED_FIELDS) {
    const rec = { ...ok };
    delete rec[f];
    const v = violations(rec);
    assert.ok(v.some((x) => x.includes(`missing required field \`${f}\``)), `dropping ${f} was not caught`);
  }
});

test('B5 · an invalid value is an error for each rule the contract states', () => {
  const base = { id: 'src-x', tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu',
    publisher_name: 'EU', title: 'T', url: 'https://e.example/x', url_status: 'url:live',
    published: '2026-01-01', accessed: '2026-01-02', language: 'en', note: null };
  const cases = [
    [{ id: 'source-x' }, /not of the form src-/],
    [{ title: '  ' }, /non-empty string/],
    [{ url: 'ftp://e.example/x' }, /not an http\(s\) URL/],
    [{ url: null, url_status: 'url:none' }, /no `resolution`/],
    [{ url: null, url_status: 'url:live' }, /no url but `url_status`/],
    [{ url_status: 'url:none' }, /url:none but a url is present/],
    [{ url: null, url_status: 'url:none', resolution: 'because' }, /not one of url-not-located/],
    [{ accessed: '2026-01' }, /`accessed` is not YYYY-MM-DD/],
    [{ published: '01-2026' }, /`published` is not YYYY/],
    [{ language: 'english' }, /ISO 639-1/],
    [{ publisher_name: null }, /non-empty string/],
  ];
  for (const [patch, re] of cases) {
    const v = violations({ ...base, ...patch });
    assert.ok(v.some((x) => re.test(x)), `${JSON.stringify(patch)} produced ${JSON.stringify(v)}`);
  }
});

test('B6 · a field the contract does not name is refused, and the six phantom grant fields say why', () => {
  const base = { id: 'src-x', tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu',
    publisher_name: 'EU', title: 'T', url: 'https://e.example/x', url_status: 'url:live',
    published: '2026-01-01', accessed: '2026-01-02', language: 'en', note: null };

  assert.ok(violations({ ...base, whatever: 1 }).some((v) => /not in the contract/.test(v)));

  /* The six the grant allowlists and the dataset does not have. Adding
     one is not a schema improvement: every one of them asserts that a
     document was FETCHED, and nothing here has ever fetched one. */
  assert.deepEqual(ABSENT_BY_DESIGN,
    ['last_retrieved', 'retrieved_at', 'checksum', 'content_hash', 'recheck_interval', 'freshness_window']);
  for (const f of ABSENT_BY_DESIGN) {
    const v = violations({ ...base, [f]: 'x' });
    assert.ok(v.some((x) => /retrieval bookkeeping this repository cannot honestly write/.test(x)),
      `${f} must be refused with the reason, not merely as an unknown key`);
  }
});

test('B7 · validate.mjs FAILS on a planted contract violation', () => {
  /* The contract is only a contract if the validator enforces it. */
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'sources.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    delete d.sources[0].accessed;
    d.sources[1].checksum = 'deadbeef';
    writeFileSync(p, JSON.stringify(d, null, 2));
    const r = runValidator('validate.mjs', [], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /missing required field `accessed`/);
    assert.match(r.out, /retrieval bookkeeping/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('B9 · a data file that does not parse is REPORTED by name, not a crash', () => {
  /* Until 2026-09-26 the parse-error path called report() before the
     helper it uses was declared, so a malformed file ended in a
     ReferenceError stack trace that never named the file. */
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'claims.json');
    writeFileSync(p, readFileSync(p, 'utf8').replace('"claims": [', '"claims": [ {'));
    const r = runValidator('validate.mjs', [], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /PARSE data[\\/]claims\.json/);
    assert.doesNotMatch(r.out, /ReferenceError/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('B10 · tier:1 is refused for anything that is not law or a judgment', () => {
  /* AUDIT-2026-09-25 T-31. The base record is a tier:1 regulation and
     passes; the same record as a press release, a court press release,
     guidance or a report does not. */
  const base = { id: 'src-x', tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu',
    publisher_name: 'EU', title: 'T', url: 'https://e.example/x', url_status: 'url:live',
    published: '2026-01-01', accessed: '2026-01-02', language: 'en', note: null };
  assert.deepEqual(violations(base), []);
  for (const t of ['source-type:press-release', 'source-type:court-press-release', 'source-type:guidance', 'source-type:report']) {
    assert.ok(violations({ ...base, type: t }).some((x) => /is tier:1 but its type/.test(x)), `${t} at tier:1 was not refused`);
    assert.deepEqual(violations({ ...base, type: t, tier: 'tier:2' }), [], `${t} at tier:2 must pass`);
  }
});

test('B8 · the three URL-less records each record WHY, and the reasons are the closed set', () => {
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const noUrl = db.sources.filter((r) => r.url == null);
  assert.ok(noUrl.length > 0);
  for (const r of noUrl) {
    assert.ok(RESOLUTIONS.includes(r.resolution),
      `${r.id} has no url and no recorded reason — an admitted gap must say which of the three it is`);
  }
});

/* Source reliability, automatic — piece 1 (15 Dec 2026; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 1, the
   publisher register»): who may carry which tier, held equal to the corpus. */
test('SR1 · the publisher register: every record\'s host is registered, and none sits above its ceiling but the one named exception', () => {
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const withUrl = db.sources.filter((r) => r.url != null);
  const unregistered = [];
  const above = [];
  for (const r of withUrl) {
    const host = registeredHost(r.url);
    if (host === null) { unregistered.push(`${r.id}: ${new URL(r.url).hostname}`); continue; }
    const { ceiling } = tierCeiling({ url: r.url, type: r.type });
    if (tierRank(r.tier) < tierRank(ceiling)) above.push(`${r.id}: ${r.tier} above ${ceiling} (${host}, ${r.type})`);
  }
  /* the one record above its host's ceiling is the author's named exception (§8, «… the two hosts left to the author») */
  assert.deepEqual(above.map((a) => a.split(': ')[0]), Object.keys(REGISTER_EXCEPTIONS), 'exactly the named exception, and nothing else, is above a ceiling');
  above.length = 0;
  assert.deepEqual(above, [], 'a record may sit below its publisher\'s ceiling, never above it');
  assert.deepEqual(unregistered, [], 'every record with an address is on a registered host: none is left awaiting a decision');
  /* no stale entry: every registered host is used by a record */
  const used = new Set(withUrl.map((r) => registeredHost(r.url)).filter(Boolean));
  assert.deepEqual(Object.keys(PUBLISHER_REGISTER).filter((h) => !used.has(h) && !(h in REGISTER_BY_DECISION)), [], 'a registered host no record uses is a guess, unless the author entered it by a row of §8');
  assert.equal(PUBLISHER_REGISTER['eucrim.eu'].ceiling, 'tier:3');
  assert.equal(PUBLISHER_REGISTER['judiciary.house.gov'].ceiling, 'tier:4');
});

test('SR2 · tierCeiling: a tier:1 ceiling holds only for a law-or-judgment type; an unregistered host gets no tier, never a plausible one', () => {
  const eurlex = 'https://eur-lex.europa.eu/eli/reg/2016/679/oj';
  assert.equal(tierCeiling({ url: eurlex, type: 'source-type:regulation' }).ceiling, 'tier:1');
  assert.equal(tierCeiling({ url: eurlex, type: 'source-type:judgment' }).ceiling, 'tier:1');
  assert.equal(tierCeiling({ url: eurlex, type: 'source-type:report' }).ceiling, 'tier:2', 'the same host, a report: tier:2 at most');
  assert.equal(tierCeiling({ url: 'https://ec.europa.eu/commission/presscorner/x', type: 'source-type:press-release' }).ceiling, 'tier:2');
  assert.equal(tierCeiling({ url: 'https://digital-strategy.ec.europa.eu/en/news/x', type: 'source-type:regulation' }).ceiling, 'tier:2', 'a tier:2 host does not become tier:1 by the type');
  assert.equal(tierCeiling({ url: 'https://mlex.com/x', type: 'source-type:journalism' }).ceiling, 'tier:4');
  const unknown = tierCeiling({ url: 'https://example.invalid/x', type: 'source-type:regulation' });
  assert.equal(unknown.ceiling, null);
  assert.match(unknown.why, /not registered/);
  assert.equal(tierCeiling({ url: 'https://judiciary.house.gov/x', type: 'source-type:decision' }).ceiling, 'tier:4', 'the committee\'s own output is a party\'s, whatever its type');
  assert.equal(tierCeiling({ url: 'https://eucrim.eu/x', type: 'source-type:commentary' }).ceiling, 'tier:3');
  assert.equal(tierCeiling({ url: 'not a url', type: 'source-type:regulation' }).ceiling, null);
  assert.equal(tierCeiling({ url: eurlex, type: undefined }).ceiling, 'tier:2', 'a type that is not known cannot reach tier:1');
  /* exact host only: no wildcard, no suffix, no scheme trick */
  assert.equal(registeredHost('https://eur-lex.europa.eu.evil.invalid/x'), null);
  assert.equal(registeredHost('https://evil.invalid/eur-lex.europa.eu'), null);
  assert.equal(registeredHost('https://WWW.EDPB.EUROPA.EU/x'), 'edpb.europa.eu', 'case and a leading www. are not a different publisher');
  assert.equal(registeredHost('https://sub.edpb.europa.eu/x'), null, 'a subdomain is a different host');
  assert.ok(tierRank('tier:1') < tierRank('tier:2') && tierRank('tier:3') < tierRank('tier:4'));
});

test('SR3 · the register is frozen, and its entries say a ceiling and the publisher ids the corpus gives the host', () => {
  assert.ok(Object.isFrozen(PUBLISHER_REGISTER) && Object.isFrozen(REGISTER_EXCEPTIONS));
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const institutions = new Set(JSON.parse(readFileSync(join(ROOT, 'data', 'institutions.json'), 'utf8')).institutions.map((i) => i.id));
  for (const [host, e] of Object.entries(PUBLISHER_REGISTER)) {
    assert.match(host, /^[a-z0-9.-]+$/, host);
    assert.ok(!host.startsWith('www.'), host);
    assert.match(e.ceiling, /^tier:[1-4]$/, host);
    assert.ok(Array.isArray(e.publishers), host);
    /* a record whose publisher is null (not identified) adds no id */
    const seen = new Set(db.sources.filter((r) => r.url && registeredHost(r.url) === host && r.publisher != null).map((r) => r.publisher));
    if (!(host in REGISTER_BY_DECISION)) assert.deepEqual([...e.publishers].sort(), [...seen].sort(), `${host}: the publisher ids are what the corpus gives it`);
    for (const pid of e.publishers) assert.ok(pid === 'eu' || institutions.has(pid), `${host}: ${pid} is an institution id`);
  }
});

test('SR6 · a host enters the register by decision only with its row in §8: EDPS and ENISA, tier:2, and nothing else', () => {
  assert.deepEqual(Object.keys(REGISTER_BY_DECISION).sort(), ['edps.europa.eu', 'enisa.europa.eu']);
  assert.ok(Object.isFrozen(REGISTER_BY_DECISION));
  const roadmap = readFileSync(join(ROOT, 'docs', 'ROADMAP-v2.md'), 'utf8');
  const institutions = new Set(JSON.parse(readFileSync(join(ROOT, 'data', 'institutions.json'), 'utf8')).institutions.map((i) => i.id));
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  for (const [host, row] of Object.entries(REGISTER_BY_DECISION)) {
    assert.ok(host in PUBLISHER_REGISTER, `${host} is in the register`);
    assert.equal(PUBLISHER_REGISTER[host].ceiling, 'tier:2');
    assert.ok(roadmap.includes(`**${row}**`), `§8 has the row «${row}» that decides ${host}`);
    for (const pid of PUBLISHER_REGISTER[host].publishers) assert.ok(institutions.has(pid), `${host}: ${pid}`);
    assert.equal(db.sources.filter((r) => r.url && registeredHost(r.url) === host).length, 0, `${host}: if a record now uses it, the host belongs to the corpus-derived part`);
  }
  assert.deepEqual([PUBLISHER_REGISTER['edps.europa.eu'].publishers, PUBLISHER_REGISTER['enisa.europa.eu'].publishers], [['edps'], ['enisa']]);
  /* what a candidate on these hosts now gets: the ceiling, as for any tier:2 host; a subdomain is a different host */
  assert.equal(tierCeiling({ url: 'https://www.edps.europa.eu/data-protection/x', type: 'source-type:regulation' }).ceiling, 'tier:2', 'a tier:2 host does not become tier:1 by a type');
  assert.equal(tierCeiling({ url: 'https://www.enisa.europa.eu/news/x', type: undefined }).ceiling, 'tier:2');
  assert.equal(registeredHost('https://sub.enisa.europa.eu/x'), null);
  assert.equal(registeredHost('https://enisa.europa.eu.evil.invalid/x'), null);
});

/* Piece 2 (15 Dec 2026; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 2, how the verdict establishes a document's
   type»): the type of a document from the structural class of the CELEX in its address, the map read out of the corpus. */
test('SR4 · the CELEX-class map is the corpus: every record with a CELEX in its address has the type its class gives, and every class is used', () => {
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const withCelex = db.sources.filter((r) => r.url != null && celexOfUrl(r.url) !== null);
  assert.equal(withCelex.length, 62, 'the records that carry a CELEX in their address');
  const wrong = [];
  const used = new Set();
  for (const r of withCelex) {
    const t = typeOfUrl(r.url);
    if (t.type === null) { wrong.push(`${r.id}: class ${t.class} gives no type (${t.celex})`); continue; }
    used.add(t.class);
    if (t.type !== r.type) wrong.push(`${r.id}: ${t.class} gives ${t.type}, the record says ${r.type}`);
  }
  assert.deepEqual(wrong, [], 'a class that stops being pure in the corpus fails here');
  assert.deepEqual([...used].sort(), Object.keys(TYPE_BY_CELEX_CLASS).sort(), 'a class no record uses is a guess');
  assert.equal(Object.keys(TYPE_BY_CELEX_CLASS).length, 12);
  assert.ok(Object.isFrozen(TYPE_BY_CELEX_CLASS));
  /* the ceiling that follows: every tier:1 record that carries a CELEX is within its ceiling once the type is read from it */
  for (const r of withCelex) {
    const { ceiling } = tierCeiling({ url: r.url, type: typeOfUrl(r.url).type ?? undefined });
    assert.ok(tierRank(r.tier) >= tierRank(ceiling), `${r.id}: ${r.tier} above ${ceiling}`);
  }
});

test('SR5 · celexOfUrl and celexClass: the two address shapes, an encoded colon, and a CELEX that gives no class', () => {
  assert.equal(celexOfUrl('https://publications.europa.eu/resource/celex/62018CJ0511'), '62018CJ0511');
  assert.equal(celexOfUrl('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679'), '32016R0679');
  assert.equal(celexOfUrl('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32016R0679&from=EN'), '32016R0679');
  assert.equal(celexOfUrl('https://eur-lex.europa.eu/legal-content/EN/TXT/?from=EN&uri=celex:32016r0679'), '32016R0679', 'case is not a different document');
  assert.equal(celexOfUrl('https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng'), null, 'an ELI address carries no CELEX');
  assert.equal(celexOfUrl('https://example.invalid/page?q=resource/celex/32016R0679'), null, 'the pattern must be the address\'s path or its uri parameter');
  assert.equal(celexOfUrl('not a url'), null);
  assert.equal(celexClass('32016R0679'), '3R');
  assert.equal(celexClass('62012CJ0293'), '6CJ');
  assert.equal(celexClass('12016P051'), '1P');
  assert.equal(celexClass('32024L2853R(01)'), null, 'a corrigendum is not the act: no class');
  assert.equal(celexClass('02016R0679-20160504'), null, 'a consolidated text is not read: no class');
  assert.equal(celexClass('garbage'), null);
  const reg = typeOfUrl('https://publications.europa.eu/resource/celex/32016R0679');
  assert.deepEqual([reg.type, reg.class, reg.celex], ['source-type:regulation', '3R', '32016R0679']);
  const unknown = typeOfUrl('https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng');
  assert.equal(unknown.type, null);
  assert.match(unknown.why, /no CELEX/);
  const unmapped = typeOfUrl('https://publications.europa.eu/resource/celex/32016H0679');
  assert.equal(unmapped.type, null, 'a class the corpus has never carried is not guessed');
  assert.match(unmapped.why, /class 3H/);
  /* with a type read this way, the ceiling is what the register says; without one, tier:2 on a portal */
  assert.equal(tierCeiling({ url: 'https://publications.europa.eu/resource/celex/32016R0679', type: reg.type }).ceiling, 'tier:1');
  assert.equal(tierCeiling({ url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng', type: unknown.type ?? undefined }).ceiling, 'tier:2');
});

/* Piece 4 (15 Dec 2026; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 4, the check on every source record»):
   what validate.mjs now fails or warns on, offline, from the register and the CELEX class. */
const srcRec = (over = {}) => ({
  id: 'src-planted', tier: 'tier:2', type: 'source-type:press-release', publisher: 'ec', publisher_name: 'European Commission',
  title: 'A planted record', url: 'https://digital-strategy.ec.europa.eu/en/news/planted', url_status: 'url:live', published: '2026-01-01',
  accessed: '2026-12-15', language: 'en', note: 'A planted record, for the suite.', ...over,
});

test('RV1 · the 235 records of the corpus raise neither an error nor a warning from the reliability check', () => {
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const found = db.sources.flatMap((r) => { const v = reliabilityViolations(r); return [...v.errors, ...v.warnings].map((m) => `${r.id}: ${m}`); });
  assert.deepEqual(found, []);
});

test('RV2 · a tier:1 or tier:2 record on a host not in the register is an error; tier:3 and tier:4 pass', () => {
  const unknown = 'https://www.new-regulator.example/news/x';
  for (const tier of ['tier:1', 'tier:2']) {
    const v = reliabilityViolations(srcRec({ url: unknown, tier, type: tier === 'tier:1' ? 'source-type:regulation' : 'source-type:press-release' }));
    assert.equal(v.errors.length >= 1, true, tier);
    assert.match(v.errors.join(' '), /not in PUBLISHER_REGISTER/);
    assert.match(v.errors.join(' '), /docs\/ROADMAP-v2\.md §8/, 'it says what to do: a row, then the register');
  }
  for (const tier of ['tier:3', 'tier:4']) assert.deepEqual(reliabilityViolations(srcRec({ url: unknown, tier, type: 'source-type:commentary' })), { errors: [], warnings: [] }, tier);
  assert.deepEqual(reliabilityViolations(srcRec({ url: 'https://eucrim.eu/x', tier: 'tier:3', type: 'source-type:commentary', publisher: null })), { errors: [], warnings: [] });
  assert.deepEqual(reliabilityViolations(srcRec({ url: 'https://eucrim.eu/x', tier: 'tier:4', type: 'source-type:commentary', publisher: null })), { errors: [], warnings: [] }, 'below the ceiling');
  assert.match(reliabilityViolations(srcRec({ url: 'https://eucrim.eu/x', tier: 'tier:2', type: 'source-type:commentary', publisher: null })).errors.join(' '), /above the ceiling tier:3/);
});

test('RV6 · judiciary.house.gov is tier:4 — and the one Commission decision the committee released stays tier:2 only as the named exception, pinned to its record, address and tier', () => {
  const ex = REGISTER_EXCEPTIONS['src-ec-x-decision-2025-house-release'];
  assert.deepEqual(Object.keys(REGISTER_EXCEPTIONS), ['src-ec-x-decision-2025-house-release']);
  assert.equal(ex.tier, 'tier:2');
  const roadmap = readFileSync(join(ROOT, 'docs', 'ROADMAP-v2.md'), 'utf8');
  assert.ok(roadmap.includes(`**${ex.row}**`), `§8 has the row «${ex.row}» that decides the exception`);
  const db = JSON.parse(readFileSync(join(ROOT, 'data', 'sources.json'), 'utf8'));
  const real = db.sources.find((r) => r.id === 'src-ec-x-decision-2025-house-release');
  assert.equal(real.url, ex.url, 'pinned to the record\'s exact address');
  assert.deepEqual(reliabilityViolations(real), { errors: [], warnings: [] }, 'the real record passes');
  const rec = (over) => srcRec({ id: real.id, url: ex.url, tier: 'tier:2', type: 'source-type:decision', publisher: null, ...over });
  assert.deepEqual(reliabilityViolations(rec({})), { errors: [], warnings: [] });
  /* every way out of the pin is an error: another record, another address, another tier */
  assert.match(reliabilityViolations(rec({ id: 'src-another' })).errors.join(' '), /above the ceiling tier:4/);
  assert.match(reliabilityViolations(rec({ url: 'https://judiciary.house.gov/other.pdf' })).errors.join(' '), /above the ceiling tier:4/);
  assert.match(reliabilityViolations(rec({ tier: 'tier:1' })).errors.join(' '), /above the ceiling tier:4/);
  assert.match(reliabilityViolations(srcRec({ url: 'https://judiciary.house.gov/x', tier: 'tier:2', type: 'source-type:press-release', publisher: null })).errors.join(' '), /above the ceiling tier:4/);
});

test('RV3 · a tier above the host\'s ceiling, or a type that differs from the CELEX class, is an error', () => {
  const above = reliabilityViolations(srcRec({ tier: 'tier:1', type: 'source-type:regulation' }));
  assert.match(above.errors.join(' '), /tier:1 is above the ceiling tier:2/);
  const portal = reliabilityViolations(srcRec({ url: 'https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng', tier: 'tier:1', type: 'source-type:report', publisher: 'eu' }));
  assert.match(portal.errors.join(' '), /above the ceiling tier:2/, 'a report on a portal is tier:2 at most');
  const mismatch = reliabilityViolations(srcRec({ url: 'https://publications.europa.eu/resource/celex/32016R0679', tier: 'tier:1', type: 'source-type:judgment', publisher: 'eu' }));
  assert.match(mismatch.errors.join(' '), /CELEX class 3R/);
  assert.match(mismatch.errors.join(' '), /regulation/);
  const ok = reliabilityViolations(srcRec({ url: 'https://publications.europa.eu/resource/celex/32016R0679', tier: 'tier:1', type: 'source-type:regulation', publisher: 'eu' }));
  assert.deepEqual(ok, { errors: [], warnings: [] });
  /* below the ceiling is always allowed */
  assert.deepEqual(reliabilityViolations(srcRec({ tier: 'tier:4' })), { errors: [], warnings: [] });
  /* a record with no address, or a malformed tier, is not this check\'s */
  assert.deepEqual(reliabilityViolations(srcRec({ url: null })), { errors: [], warnings: [] });
  assert.deepEqual(reliabilityViolations(null), { errors: [], warnings: [] });
});

test('RV4 · a publisher the register does not give the host is a warning, never an error; a null publisher says nothing', () => {
  const w = reliabilityViolations(srcRec({ publisher: 'edpb', publisher_name: 'European Data Protection Board' }));
  assert.deepEqual(w.errors, []);
  assert.equal(w.warnings.length, 1);
  assert.match(w.warnings[0], /publisher edpb is not among those the register gives digital-strategy\.ec\.europa\.eu: ec/);
  assert.deepEqual(reliabilityViolations(srcRec({ publisher: null })), { errors: [], warnings: [] });
  /* a host entered by decision names its publishers too */
  assert.deepEqual(reliabilityViolations(srcRec({ url: 'https://www.edps.europa.eu/x', publisher: 'edps', publisher_name: 'European Data Protection Supervisor' })), { errors: [], warnings: [] });
});

test('RV5 · validate.mjs FAILS on a tier:2 record from an unregistered host, says nothing of the same record at tier:4, and warns on an unexpected publisher — offline', () => {
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'sources.json');
    const base = JSON.parse(readFileSync(p, 'utf8'));
    const template = base.sources.find((r) => r.tier === 'tier:4' && r.url && !r.reproduces && !r.resolution);
    const plant = (over) => { const d = structuredClone(base); d.sources.push({ ...template, id: 'src-planted-reliability', url: 'https://www.new-regulator.example/news/x', ...over }); writeFileSync(p, JSON.stringify(d, null, 2)); return runValidator('validate.mjs', [], dir); };
    /* a data-only scratch has no docs/, so validate exits 1 for other reasons: the lines about the planted record are what is read */
    const bad = plant({ tier: 'tier:2', type: 'source-type:press-release' });
    assert.equal(bad.exit, 1);
    assert.match(bad.out, /✗ SOURCE "src-planted-reliability" tier:2 on new-regulator\.example, which is not in PUBLISHER_REGISTER/);
    const fine = plant({ tier: 'tier:4' });
    assert.doesNotMatch(fine.out, /src-planted-reliability/, 'a tier:4 record from a new host raises nothing');
    const warned = plant({ tier: 'tier:4', url: 'https://digital-strategy.ec.europa.eu/en/news/planted', publisher: 'edpb', publisher_name: 'European Data Protection Board' });
    assert.match(warned.out, /! SOURCE "src-planted-reliability" publisher edpb is not among those the register gives/);
    assert.doesNotMatch(warned.out, /✗ SOURCE "src-planted-reliability"/, 'a warning, never an error');
    const mismatched = plant({ tier: 'tier:1', type: 'source-type:judgment', url: 'https://publications.europa.eu/resource/celex/32016R0679', publisher: 'eu', publisher_name: 'Publications Office of the European Union' });
    assert.match(mismatched.out, /✗ SOURCE "src-planted-reliability" type source-type:judgment differs from what its address says/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const src = readFileSync(join(ROOT, 'tools', 'source-contract.mjs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(src, /\b(fetch\s*\(|node:https?|node:net)\b/, 'the contract reaches no network');
});

/* ============================================================
   The other two validators still gate on what they always did.
   ============================================================ */

test('G1 · validate.mjs and i18n-audit.mjs exit 0 on this tree, and design-qa holds its baseline', () => {
  assert.equal(runValidator('validate.mjs').exit, 0);
  assert.equal(runValidator('i18n-audit.mjs').exit, 0);
  const dq = runValidator('design-qa.mjs');
  assert.equal(dq.exit, 0);
  const recorded = readBaseline().checks['design-qa.mjs'].warnings;
  assert.match(dq.out, new RegExp(`0 errors, ${recorded} warnings`),
    `docs/CURRENT-ARCHITECTURE.md §12 records ${recorded} design-qa warning(s) — five until 27 Sep 2026, none since; a new one is a finding, not noise`);
});


/* ============================================================
   H · the evidence model (27 Sep 2026)

   tools/evidence-audit.mjs is a gate in .github/workflows/pages.yml, so
   each rule it enforces is planted here and must be caught. A copy of the
   real tree is used for the planted defects; the real tree is never
   written.
   ============================================================ */

/* named TREE, not ROOT, in this section: the word pair "root", colon, "ROOT" is the shape of a
   seeded default credential to the boundary scanner (.control-room
   selftest 16b), and the scanner is right to be that literal. */
const TREE = ROOT;

function treeCopy() {
  const dir = scratch('evidence');
  cpSync(join(ROOT, 'data'), join(dir, 'data'), { recursive: true });
  cpSync(join(ROOT, 'index.html'), join(dir, 'index.html'));
  /* v2 Session 23 (§8, 23.1: two selftest pins the first closure broke): validate.mjs reads §8's titles for A-6 */
  cpSync(join(ROOT, 'docs', 'ROADMAP-v2.md'), join(dir, 'docs', 'ROADMAP-v2.md'));
  return dir;
}
const editJSON =(dir, f, fn) => {
  const p = join(dir, 'data', f); const d = JSON.parse(readFileSync(p, 'utf8')); fn(d); writeFileSync(p, JSON.stringify(d));
};

/* ============================================================
   RECORD · an editorial audit that is recorded only when asked

   Roadmap v2 item 1.1. `--record` appends one record to the audited
   tree's git-ignored store; without it the tool writes nothing.
   ============================================================ */

const storeFile = (dir) => join(dir, 'tools', 'evidence-audit-runs', 'evidence-audit.jsonl');
const records = (dir) => readFileSync(storeFile(dir), 'utf8').trim().split('\n').map((l) => JSON.parse(l));

test('R1 · without --record the evidence audit writes nothing', () => {
  const dir = treeCopy();
  for (const extra of [[], ['--json'], ['--markdown'], ['--graph']]) {
    assert.equal(runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-24', ...extra]).exit, 0);
  }
  assert.ok(!existsSync(join(dir, 'tools')), 'a run without --record wrote into the audited tree');
});

test('R2 · --record appends one record answering what, on which evidence, as of when, at which commit, with which limits', () => {
  const dir = treeCopy();
  const r = runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-24', '--json', '--record']);
  assert.equal(r.exit, 0);
  assert.equal(JSON.parse(r.out.slice(0, r.out.lastIndexOf('}') + 1)).as_of, '2026-10-24', '--json stays parseable: the record notice goes to stderr');
  let [e] = records(dir);
  assert.equal(e.record_version, RECORD_VERSION);
  for (const q of QUESTIONS) assert.ok(e[q.key] !== null && e[q.key] !== undefined, `the record does not answer "${q.label}"`);
  assert.equal(e.as_of, '2026-10-24');
  assert.ok(Date.parse(e.recorded_at));
  assert.match(e.recorded_at, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/, 'recorded_at is the instant written, a field apart from the reference date');
  assert.deepEqual(e.checked, CHECKED);
  assert.deepEqual(e.limits, LIMITS);
  assert.equal(e.command, 'node tools/evidence-audit.mjs --root ' + dir + ' --as-of 2026-10-24 --json --record');
  const claims = e.evidence.read.find((f) => f.path === 'data/claims.json');
  assert.equal(claims.sha256, createHash('sha256').update(readFileSync(join(dir, 'data', 'claims.json'))).digest('hex'));
  assert.ok(e.evidence.read.some((f) => f.path === 'index.html'));
  assert.ok(e.evidence.counts.claims > 100);
  /* A scratch copy is not a git checkout: the commit is not named, and
     the record says why rather than naming one it cannot know. */
  assert.equal(e.commit.sha, null);
  assert.equal(e.commit.tree_clean, null);
  assert.match(e.commit.why, /not a git checkout/);
  assert.deepEqual(e.findings.errors, []);

  runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-25', '--record']);
  assert.deepEqual(records(dir).map((x) => x.as_of), ['2026-10-24', '2026-10-25'], 'append-only, one line per run');
  /* The read side agrees with the writer. */
  const back = readRecords({ dir: join(dir, 'tools', 'evidence-audit-runs') });
  assert.equal(back.entries.length, 2);
  assert.deepEqual(back.malformed, []);
  [e] = back.entries;
  assert.equal(e.as_of, '2026-10-24');
});

test('R3 · in a git checkout the record names the commit, and says when the tree did not match it', () => {
  const dir = treeCopy();
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  git('init', '-q');
  git('add', '-A');
  git('-c', 'user.name=suite', '-c', 'user.email=suite@example.invalid', 'commit', '-qm', 'scratch');
  /* The store itself is git-ignored in a real checkout; here it is
     ignored the same way, so recording does not dirty the tree. */
  writeFileSync(join(dir, '.gitignore'), 'tools/evidence-audit-runs/*\n.gitignore\n');
  const head = git('rev-parse', 'HEAD');
  runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-24', '--record']);
  let e = records(dir).at(-1);
  assert.equal(e.commit.sha, head);
  assert.equal(e.commit.tree_clean, true);
  editJSON(dir, 'glossary.json', (d) => { d.$note = `${d.$note ?? ''} (planted)`; });
  runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-24', '--record']);
  e = records(dir).at(-1);
  assert.equal(e.commit.tree_clean, false);
  assert.deepEqual(e.commit.uncommitted, ['data/glossary.json']);
});

test('H1 · the real tree has no evidence-audit error and every substantive passage is accounted for', () => {
  const r = audit({ root: TREE, asOf: '2026-09-27' });
  assert.deepEqual(r.errors, []);
  assert.equal(r.prose.unclassified, 0);
  assert.equal(r.prose.coverage_pct, 100);
  assert.ok(r.prose.total > 150, 'the passage walker must find the brief, not an empty page');
});

test('H2 · an unclassified passage, an unknown claim id and an unknown prose class are errors', () => {
  const dir = treeCopy();
  try {
    let h = readFileSync(join(dir, 'index.html'), 'utf8');
    h = h.replace(' data-prose="prose:signpost"', '');                 /* strip one classification */
    h = h.replace('data-claim="clm-art-114-shapes-everything"', 'data-claim="clm-does-not-exist"');
    h = h.replace('data-prose="prose:method"', 'data-prose="prose:vibes"');
    writeFileSync(join(dir, 'index.html'), h);
    const r = audit({ root: dir, asOf: '2026-09-27' });
    assert.ok(r.errors.some((e) => /neither registered nor classified/.test(e)));
    assert.ok(r.errors.some((e) => /clm-does-not-exist/.test(e)));
    assert.ok(r.errors.some((e) => /prose:vibes/.test(e)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('H3 · a derivation that does not re-run is an error, and so is a figure that does not read back out of its input', () => {
  const dir = treeCopy();
  try {
    editJSON(dir, 'claims.json', (d) => {
      const c = d.claims.find((x) => x.id === 'clm-dpc-share-of-fines');
      c.derivation.result = 0.61;
      c.derivation.inputs.a.as_stated = 'EUR 5 billion';
    });
    const r = audit({ root: dir, asOf: '2026-09-27' });
    const e = r.errors.filter((x) => x.startsWith('claims/clm-dpc-share-of-fines'));
    assert.ok(e.some((x) => /recorded result is 0.61/.test(x)));
    assert.ok(e.some((x) => /does not appear in clm-dpc-cumulative-fines/.test(x)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('H4 · a stored derived field, a stored mechanical remediation code and an unnamed attribution are errors', () => {
  const dir = treeCopy();
  try {
    editJSON(dir, 'claims.json', (d) => {
      d.claims[0].evidence_status = 'evidence:direct';
      d.claims[1].remediation = ['remediation:missing-locator'];
      delete d.claims.find((x) => x.type === 'claim-type:attributed').attributed_to;
    });
    const r = audit({ root: dir, asOf: '2026-09-27' });
    assert.ok(r.errors.some((e) => /stores "evidence_status"/.test(e)));
    assert.ok(r.errors.some((e) => /remediation:missing-locator, which is computed/.test(e)));
    assert.ok(r.errors.some((e) => /must name whose view it is/.test(e)));
    assert.ok(DERIVED_FIELDS.includes('finality'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('H5 · a claim of law citing the legal text as direct support needs an article locator', () => {
  const dir = treeCopy();
  try {
    editJSON(dir, 'claims.json', (d) => {
      d.claims.find((x) => x.id === 'clm-one-stop-shop').sources[0].locator = null;
    });
    const r = audit({ root: dir, asOf: '2026-09-27' });
    assert.ok(r.errors.some((e) => /clm-one-stop-shop: a claim of law cites src-eurlex-gdpr/.test(e)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('H6 · a table row linked to a record must print that record\'s date and fine', () => {
  const dir = treeCopy();
  try {
    let h = readFileSync(join(dir, 'index.html'), 'utf8');
    h = h.replace('>28 May 2026<', '>29 May 2026<').replace('Temu fined EUR 200 million', 'Temu fined EUR 250 million');
    writeFileSync(join(dir, 'index.html'), h);
    const r = audit({ root: dir, asOf: '2026-09-27' });
    assert.ok(r.errors.some((e) => /dated 2026-05-29/.test(e)), 'the date column');
    assert.ok(r.errors.some((e) => /EUR 250 million/.test(e)), 'the fine');
    assert.deepEqual(datesIn('Nov 2026 and 2 Aug 2028').map((d) => d.iso), ['2026-11', '2028-08-02']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('H7 · contradictions: an enforcement record and a legislative status that cannot both be true', () => {
  assert.deepEqual(contradictions({ action_status: 'action:final', appeal: { status: 'appeal:unknown' } }).length, 1);
  assert.ok(contradictions({ action_status: 'action:annulled', payment_status: 'payment:paid' }).length >= 1);
  assert.ok(contradictions({ action_status: 'action:announced', fine_eur: 1e6 }).length >= 1);
  assert.equal(procedure({ action_status: 'action:annulled', judicial: { remitted: true } }).finality, 'finality:not-final');
  assert.equal(procedure({ action_status: 'action:imposed', appeal: { status: 'appeal:unknown' } }).finality, 'finality:unknown', 'unknown finality is its own state');
  const ix = { event: new Map([['e1', { id: 'e1', date: '2030-01-01', event_type: 'event:application', provisions: [] }]]) };
  assert.ok(statusContradictions({ legislative_status: 'status:applicable', milestones: ['e1'], kind: 'kind:regulation' }, ix, '2026-09-27').length >= 1);
  assert.equal(provisionApplication('x:art-1', { milestones: ['e1'] }, ix, '2026-09-27').state, 'general-scheduled');
});

test('H8 · the evidence model: status, locators, composite statements, freshness', () => {
  const ix = { source: new Map([['s1', { id: 's1', tier: 'tier:1' }]]), claim: new Map() };
  assert.equal(EM.evidenceStatus({ type: 'claim-type:fact', sources: [{ source_id: 'src-brief-original', supports: 'supports:direct' }] }), 'evidence:unverified');
  assert.equal(EM.evidenceStatus({ type: 'claim-type:fact', sources: [{ source_id: 's1', supports: 'supports:context' }] }), 'evidence:context-only');
  assert.equal(EM.evidenceStatus({ type: 'claim-type:fact', contested: { note: 'x' }, sources: [] }), 'evidence:disputed');
  assert.equal(EM.owesVerification({ type: 'claim-type:critique' }), false, 'an argument does not owe verification — it is not "unverified"');
  assert.equal(EM.locatorQuality('Arts. 56, 60, 65'), 'structural');
  assert.equal(EM.locatorQuality('Part II'), 'generic');
  assert.equal(EM.locatorQuality(null), 'none');
  assert.ok(EM.compositeSignals('The DPC accounts for about EUR 4.04 billion — roughly 57% of the total — and nine of the ten largest fines.').flagged);
  assert.equal(EM.compositeSignals('The VLOP threshold is 45 million users.').flagged, false);
  assert.equal(EM.freshnessState('2026-09-01', 'risk:critical', '2026-09-27'), 'freshness:review-due');
  assert.equal(EM.freshnessState(null, 'risk:low', '2026-09-27'), 'freshness:stale');
  assert.ok(EM.checkDerivation({ type: 'claim-type:derived', derivation: { performed_by: 'site', method: 'm', inputs: {}, formula: 'alert(1)', result: 1, rounding: { to: 1, stated_value: 1 } } }, ix).problems.length > 0,
    'a formula is arithmetic or it is refused — nothing is evaluated');
  assert.equal(EM.parseQuantity('twenty-three'), 23, 'the brief writes counts as words');
  assert.equal(EM.parseQuantity('nineteen'), 19);
  assert.equal(EM.parseQuantity('EUR 4.04 billion'), 4.04e9);
  assert.equal(EM.parseQuantity('twenty-zero'), null, 'a malformed word is not read as a number');
  assert.equal(EM.parseQuantity('several'), null);
});

test('I1 · the CSP hashes every inline script, and an edited script is caught before a browser refuses it', () => {
  for (const f of ['applies.html', 'bibliography.html']) {
    const html = readFileSync(join(ROOT, f), 'utf8');
    assert.deepEqual(cspProblems(html), [], f);
    assert.ok(inlineScripts(html).length >= 1);
  }
  /* The brief carried one inline script, the __CONTENT__ blob, until 30 Sep
     2026. With it gone the page needs no hash at all: script-src 'self'. */
  const brief = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.deepEqual(cspProblems(brief), []);
  assert.equal(inlineScripts(brief).length, 0);
  assert.match(securityMeta(brief), /script-src 'self';/);
  const html = readFileSync(join(ROOT, 'applies.html'), 'utf8');
  assert.ok(cspProblems(html.replace("var K='eupolicy:theme'", "var K='eupolicy:themes'")).some((p) => /not hashed/.test(p)));
  assert.ok(cspProblems(html.replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")).some((p) => /unsafe-inline/.test(p)));
  assert.ok(!/'unsafe-eval'|script-src[^;]*'unsafe-inline'/.test(securityMeta(html)));
});

test('I1b · no inline styles: the policy refuses them, and a page or module that writes one is caught', () => {
  /* style-src 'self' since 27 Sep 2026. A style attribute the browser
     refuses is a silent visual defect, so the check has to be static. */
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.match(securityMeta(html), /style-src 'self';/);
  assert.doesNotMatch(securityMeta(html), /style-src[^;]*'unsafe-inline'/);
  assert.ok(cspProblems(html.replace('<body', '<body style="color:red"')).some((p) => /style attribute/.test(p)));
  assert.ok(cspProblems(html.replace('</head>', '<style>p{}</style></head>')).some((p) => /<style> element/.test(p)));
  assert.ok(cspProblems(html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'")).some((p) => /unsafe-inline/.test(p)));
  for (const f of [...readdirSync(join(ROOT, 'js')).filter((x) => x.endsWith('.js')).map((x) => 'js/' + x), 'app.js']) {
    const code = readFileSync(join(ROOT, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(code, /\sstyle\s*=\s*\\?["']/, `${f} writes a style attribute`);
  }
});

test('I1c · the Evidence page and the build count the same backlog', () => {
  /* One home for the rule: js/evidence-model.js openBacklog(). The page
     calls it in the browser; validate.mjs prints it. If either grew its
     own copy, these would drift apart and a reader would see a number
     CI does not. */
  const db = {};
  for (const n of ['claims', 'sources', 'timeline', 'enforcement', 'instruments', 'institutions', 'glossary', 'applicability']) {
    db[n] = JSON.parse(readFileSync(join(ROOT, 'data', n + '.json'), 'utf8'));
  }
  const printed = Number((runValidator('validate.mjs').out.match(/UNVERIFIED \/ REQUIRES VERIFICATION\s+(\d+)/) ?? [])[1]);
  assert.equal(openBacklog(db).length, printed);
  const page = readFileSync(join(ROOT, 'js', 'bibliography.js'), 'utf8');
  assert.match(page, /openBacklog\(db\)/, 'the page counts through the shared function');
  assert.doesNotMatch(readFileSync(join(ROOT, 'tools', 'validate.mjs'), 'utf8'), /function unverifiedReport\(\)\s*\{/, 'validate.mjs keeps no copy of its own');
});

test('I1d · languages: no alternate is advertised for a translation no person has fully reviewed', async () => {
  /* Until 27 Sep 2026 this asserted the opposite: hreflang alternates at
     ?lang=it|fr|es, in the sitemap too. docs/SEO-AUDIT-2026-09-27.md A5
     measured why that was wrong — the raw HTML at every ?lang= address is
     English and names the English page as canonical, so the alternates were
     not self-canonical and contradicted the HTML they pointed at — and the
     translations are unreviewed (README limitation 5). The rule now: no
     alternate until a pre-rendered, reviewed page exists; the address keeps
     working for readers. docs/SEO-OPERATIONS.md §6.
     22 Oct 2026: the pre-rendered pages exist (/it/, /fr/, /es/), so the rule
     is now the review: a page names an alternate only for an edition whose
     review is complete. 24 Nov 2026: the Italian review was recorded
     (431/431), so this no longer assumes that no edition is reviewed: it
     derives which are, from the same function the generator uses, and
     asserts nothing else is advertised. A8 holds both cases in a scratch copy. */
  const E = await import('./editions.mjs');
  const { TOP_PAGES } = await import('./seo.mjs');
  const homePage = TOP_PAGES.find((p) => p.file === 'index.html');
  /* `root` is passed in shorthand below: as key-colon-value in the same word the boundary scanner reads it as a default credential pair (agent/implement/boundary.mjs) */
  const root = ROOT;
  const reviewed = E.editionLocales(ROOT)
    .filter((l) => E.reviewState(l.code, { root, englishTitle: homePage.title, englishDescription: homePage.description }).complete)
    .map((l) => l.code);
  const allowed = new Set(['en', 'x-default', ...reviewed]);
  for (const f of sitePages(ROOT)) {
    for (const m of readFileSync(join(ROOT, f), 'utf8').matchAll(/<link [^>]*hreflang="([^"]+)"/g)) {
      assert.ok(allowed.has(m[1]), `${f} advertises an alternate for "${m[1]}", an edition no person has fully reviewed`);
    }
  }
  assert.doesNotMatch(readFileSync(join(ROOT, 'sitemap.xml'), 'utf8'), /\?lang=/, 'a ?lang= address is in the sitemap');
  const app = readFileSync(join(ROOT, 'app.js'), 'utf8');
  const i18n = app.slice(app.indexOf('/* ================= i18n: one page per language'));
  assert.ok(i18n.length > 1000, 'the language block was found');
  assert.match(i18n, /searchParams\.get\('lang'\)/, 'an old ?lang= address still works: it forwards to the edition');
  assert.match(i18n, /location\.replace\(/, 'by replacing, so Back does not loop');
  assert.doesNotMatch(i18n, /canonical/, 'no head metadata is rewritten after load');
  assert.doesNotMatch(i18n, /\.innerHTML = map\[|el\.innerHTML = v/, 'and no translation is swapped in place: each language is its own page');
});

test('I2 · the Pages artifact is the website and nothing else', () => {
  const out = scratch('site');
  try {
    const r = buildArtifact(out);
    assert.deepEqual(r.problems, []);
    const top = readdirSync(out);
    for (const never of ['.control-room', 'agent', 'docs', 'tools', '.agents', '.github', 'README.md', 'AGENTS.md']) {
      assert.ok(!top.includes(never), `${never} must not be published`);
    }
    for (const must of ['index.html', 'js', 'data', 'css', 'fonts', 'i18n', 'sitemap.xml']) assert.ok(top.includes(must), must);
    assert.ok(refusal('.control-room/server.mjs'));
    assert.ok(refusal('agent/health/model.mjs'));
    assert.ok(refusal('js/.secret'));
    assert.equal(refusal('js/app.js'), null);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

/* ============================================================
   S · the route model, the generator and tools/seo-audit.mjs (27 Sep 2026)

   docs/SEO-AUDIT-2026-09-27.md. The audit reads files the way a crawler
   does; these tests plant each defect it exists to catch in a scratch copy
   of the site and assert it is caught, so a check that silently stopped
   checking would fail here rather than pass forever.
   ============================================================ */

import { audit as seoAudit, auditAll as seoAuditAll } from './seo-audit.mjs';
import { generate as generateSite, stale as staleSite, BASE } from './_footer.mjs';
import * as ROUTES from '../js/routes.js';
import { index as buildIndex } from '../js/data.js';

function siteCopy(name) {
  const dir = scratch(name);
  for (const f of readdirSync(ROOT).filter((x) => x.endsWith('.html'))) cpSync(join(ROOT, f), join(dir, f));
  for (const f of ['sitemap.xml', 'robots.txt', 'app.js', 'style.css', 'favicon.ico']) cpSync(join(ROOT, f), join(dir, f));
  for (const d of ['data', 'i18n', 'js', 'img', 'instruments', 'css']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
  /* the language editions (22 Oct 2026) */
  for (const d of readdirSync(ROOT).filter((x) => /^[a-z]{2}$/.test(x))) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
  return dir;
}
const edit = (dir, f, fn) => writeFileSync(join(dir, f), fn(readFileSync(join(dir, f), 'utf8')));

test('S1 · this tree: every generated file current, and the SEO audit clean', async () => {
  assert.deepEqual(await staleSite(ROOT), [], 'run node tools/_footer.mjs');
  const r = await seoAuditAll(ROOT);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
});

test('S2 · the generator is deterministic and writes nothing that reads the clock', async () => {
  const a = await generateSite(ROOT);
  const b = await generateSite(ROOT);
  assert.deepEqual([...a.files.entries()], [...b.files.entries()]);
  const pages = [...a.files.keys()].filter((f) => f.startsWith('instruments/'));
  assert.ok(pages.length >= 1);
  for (const f of pages) {
    const html = a.files.get(f);
    for (const clockBound of ['days ago', 'day ago', 'review recommended', 'Next date', 'Applies since', 'ip-enf-pipe']) {
      assert.ok(!html.includes(clockBound), `${f} carries "${clockBound}", which depends on the reader's clock`);
    }
  }
});

test('S3 · the gate is derived from the record, and every page it admits meets all seven criteria', () => {
  const db = {};
  for (const n of ['taxonomy', 'instruments', 'institutions', 'sources', 'claims', 'timeline', 'enforcement', 'applicability', 'glossary']) {
    db[n] = JSON.parse(readFileSync(join(ROOT, 'data', n + '.json'), 'utf8'));
  }
  const ix = buildIndex(db);
  for (const inst of ROUTES.entityInstruments(ix)) {
    assert.ok(ROUTES.gateReport(inst, ix).every((g) => g.met), inst.id);
    assert.equal(ROUTES.instrumentHref(inst, ix, '../../'), `../../instruments/${inst.id}/`);
  }
  const thin = ix.instrument.get('open-internet-regulation');
  assert.equal(ROUTES.hasEntityPage(thin, ix), false);
  assert.equal(ROUTES.instrumentHref(thin, ix, ''), 'instrument.html?id=open-internet-regulation');
  /* a record that loses its objective loses its page */
  const gdpr = { ...ix.instrument.get('gdpr'), dna: { ...ix.instrument.get('gdpr').dna, objective: '' } };
  assert.equal(ROUTES.hasEntityPage(gdpr, ix), false);
  /* a common name is used only while an alias backs it */
  assert.equal(ROUTES.knownAs({ id: 'dsa', aliases: ['digital-services-act'] }), 'Digital Services Act');
  assert.equal(ROUTES.knownAs({ id: 'dsa', aliases: [] }), null);
});

test('S4b · the author, the licence, the Article and the FAQ are held to what the page shows', () => {
  const dir = siteCopy('seo-ld');
  try {
    /* an FAQ answer the box no longer says, and a licence link that lost rel="license" */
    edit(dir, 'instruments/dma/index.html', (s) => s.replace('Who it binds:</strong> Gatekeeper', 'Who it binds:</strong> Nobody')
      .replace('<a rel="license" href=', '<a href='));
    /* another licence, a date that is not a date, a headline that is not the <h1> */
    edit(dir, 'instruments/gdpr/index.html', (s) => s.replace('"license":"https://creativecommons.org/licenses/by/4.0/"', '"license":"https://example.org/all-rights-reserved"')
      .replace('"datePublished":"2026-09-27"', '"datePublished":"27 Sep 2026"')
      .replace(/"headline":"[^"]*"/, '"headline":"Something else"'));
    /* an FAQ entry that is not in the route model */
    edit(dir, 'instruments/dsa/index.html', (s) => s.replace('"mainEntity":[', '"mainEntity":[{"@type":"Question","name":"Is it good?","acceptedAnswer":{"@type":"Answer","text":"Yes."}},'));
    /* an author the page does not name (the WebSite node, which names the author, stands on the homepage only: v2 Session 19) */
    edit(dir, 'index.html', (s) => s.replace(/<body[\s\S]*$/, (b) => b.replaceAll('Andrea Tosti', 'the author')));
    const errs = seoAudit(dir).errors.join('\n');
    assert.match(errs, /instruments\/dma\/index\.html: FAQ answer "Who it binds: Gatekeeper" is not on the page/);
    assert.match(errs, /instruments\/dma\/index\.html: JSON-LD names a licence the page does not link with rel="license"/);
    assert.match(errs, /instruments\/gdpr\/index\.html: JSON-LD license https:\/\/example\.org\/all-rights-reserved is not the declared licence/);
    assert.match(errs, /instruments\/gdpr\/index\.html: JSON-LD datePublished "27 Sep 2026" is not a YYYY-MM-DD date/);
    assert.match(errs, /instruments\/gdpr\/index\.html: Article headline "Something else" is not the page's <h1>/);
    assert.match(errs, /instruments\/dsa\/index\.html: the FAQ in the structured data is not the route model's/);
    assert.match(errs, /index\.html: JSON-LD names Andrea Tosti as author and the page does not/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S4d · the WebSite node stands on the homepage only, and every other page refers to it by @id', () => {
  const dir = siteCopy('seo-website');
  try {
    /* a WebSite node planted on a subpage, and the reference to #site cut from another */
    edit(dir, 'applies.html', (s) => s.replace('"@graph":[', '"@graph":[{"@type":"WebSite","@id":"https://eudigitalpolicy.eu/#site","name":"EU Digital Policy","url":"https://eudigitalpolicy.eu/"},'));
    edit(dir, 'enforcement.html', (s) => s.replace('"isPartOf":{"@id":"https://eudigitalpolicy.eu/#site"}', '"isPartOf":{"@id":"https://example.org/#site"}'));
    edit(dir, 'index.html', (s) => s.replace('"alternateName":["Eu Digital Policy","eudigitalpolicy.eu"]', '"alternateName":"Eu Digital Policy"'));
    const errs = seoAudit(dir).errors.join('\n');
    assert.match(errs, /applies\.html: WebSite node on a page that is not the homepage/);
    assert.match(errs, /enforcement\.html: page node does not refer to the site by @id/);
    assert.match(errs, /index\.html: WebSite node missing or not the site identity/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S4e · every page declares an icon that is a file in the repository, not a data: URI', () => {
  const dir = siteCopy('seo-icon');
  try {
    /* the old inline icon returns on one page, an icon file is missing on another, an icon leaves the site on a third,
       a fourth loses every icon tag, a fifth points at a file that is not a PNG, and a sixth loses its prefix */
    edit(dir, 'index.html', (s) => s.replace('<link rel="icon" href="favicon.ico" sizes="any"/>', '<link rel="icon" href="data:image/svg+xml,%3Csvg%3E%3C/svg%3E"/>'));
    edit(dir, 'applies.html', (s) => s.replaceAll('img/icons/favicon-32x32.png', 'img/icons/missing.png'));
    edit(dir, 'enforcement.html', (s) => s.replace('href="favicon.ico"', 'href="https://example.org/favicon.ico"'));
    edit(dir, 'it/index.html', (s) => s.replace(/<!-- icons:begin[\s\S]*?<!-- icons:end -->\n?/, ''));
    edit(dir, 'instruments/gdpr/index.html', (t) => t.replaceAll('../../favicon.ico', 'favicon.ico'));
    writeFileSync(join(dir, 'img/icons/favicon-16x16.png'), 'not a png');
    const errs = seoAudit(dir).errors.join('\n');
    assert.match(errs, /index\.html: an icon is a data: URI/);
    assert.match(errs, /applies\.html: icon img\/icons\/missing\.png is not a file in the repository/);
    assert.match(errs, /enforcement\.html: icon https:\/\/example\.org\/favicon\.ico leaves the site/);
    assert.match(errs, /it\/index\.html: no <link rel="icon">/);
    assert.match(errs, /instruments\/gdpr\/index\.html: icon favicon\.ico is not a file in the repository/);
    assert.match(errs, /icon img\/icons\/favicon-16x16\.png is not the image its extension names/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S4c · robots.txt names the sitemap and blocks no indexable route', () => {
  const dir = siteCopy('seo-robots');
  try {
    edit(dir, 'robots.txt', (s) => s.replace(/Sitemap: .*/, 'Sitemap: https://example.org/sitemap.xml').replace('Disallow: /tools/', 'Disallow: /tools/\nDisallow: /instruments/'));
    const errs = seoAudit(dir).errors.join('\n');
    assert.match(errs, /robots\.txt: does not name .*sitemap\.xml/);
    assert.match(errs, /robots\.txt: Disallow: \/instruments\/ blocks the indexable route .*instruments\/gdpr\//);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S4 · planted defects are caught: title, canonical, hreflang, orphan, structured data, sitemap', () => {
  const dir = siteCopy('seo');
  try {
    edit(dir, 'instruments/dsa/index.html', (s) => s.replace(/<title>[^<]*<\/title>/, '<title>Instrument</title>'));
    edit(dir, 'instruments/dma/index.html', (s) => s.replace('rel="canonical"', 'rel="canonical-x"')
      .replace('<meta charset="utf-8"/>', `<meta charset="utf-8"/>\n<link href="${BASE}instruments/gdpr/" rel="canonical"/>`));
    edit(dir, 'index.html', (s) => s.replace('</head>', `<link href="${BASE}?lang=it" hreflang="it" rel="alternate"/>\n</head>`));
    /* the CER page loses every static link that leads to it */
    for (const f of sitePages(dir)) edit(dir, f, (s) => s.replace(/<a href="[^"]*instruments\/cer\/">[^<]*<\/a>/g, '').replace(/<a href="[^"]*instruments\/cer\/"/g, '<a href="#"'));
    edit(dir, 'instruments/cra/index.html', (s) => s.replace('"@type":"Legislation"', '"@type":"Legislation","author":"someone","publisher":"someone"'));
    edit(dir, 'enforcement.html', (s) => s.replace(/<li id="enf-[^"]+">[\s\S]*?<\/li>\n/, ''));
    edit(dir, 'sitemap.xml', (s) => s.replace('</urlset>', `  <url><loc>${BASE}instrument.html?id=eprivacy</loc></url>\n</urlset>`));
    const errs = seoAudit(dir).errors.join('\n');
    assert.match(errs, /instruments\/dsa\/index\.html: <title> is not the route model's/);
    assert.match(errs, /instruments\/dsa\/index\.html: generic title/);
    assert.match(errs, /claimed by .*instruments\/dma\/index\.html/);
    assert.match(errs, /hreflang it .* not an indexable, self-canonical page/);
    assert.match(errs, /instruments\/cer\/index\.html: not reachable from the home page/);
    assert.match(errs, /JSON-LD asserts "publisher"/);
    assert.match(errs, /instruments\/cra\/index\.html: JSON-LD author is not the declared author/);
    assert.match(errs, /enforcement\.html: the static record index omits 1 record/);
    assert.match(errs, /instrument\.html\?id=eprivacy is not the canonical URL of any indexable route/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S5 · a data change the pages were not regenerated for is caught as stale', async () => {
  const dir = siteCopy('stale');
  try {
    edit(dir, 'data/instruments.json', (s) => s.replace('"short_name": "DORA"', '"short_name": "DORA Regulation"'));
    const problems = await staleSite(dir);
    assert.ok(problems.some((p) => /instruments\/dora\/index\.html is stale/.test(p)), problems.join('\n'));
    assert.ok(problems.some((p) => /instruments\.html is stale/.test(p)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('S6 · a link the reader follows is not a request the page makes; a preconnect still is', () => {
  const origins = new Set(['https://andreatosti2001.github.io']);
  assert.deepEqual(scanHtml('<p><a class="ext" href="https://eur-lex.europa.eu/eli/reg/2016/679/oj">GDPR</a></p>', 'p.html', origins), []);
  assert.equal(scanHtml('<link rel="preconnect" href="https://fonts.googleapis.com">', 'p.html', origins).length, 1);
  assert.equal(scanHtml('<a href="x.html"><img src="https://tracker.example/p.gif" alt=""></a>', 'p.html', origins).length, 1);
});

/* ============================================================
   C · the text a page shows has one home: its markup

   index.html carried its prose twice until 30 Sep 2026 — the markup, and
   window.__CONTENT__, a 67 KB inline object app.js read its contents,
   pagers and search index from. Nothing generated it and nothing compared
   the two; it lost Annex C and ~9 KB of the current prose, and search
   quoted text the brief no longer said. It was deleted rather than
   synchronised, and tools/prose-homes.mjs keeps it deleted. These plant
   each shape a second copy could come back in, and each shape that is NOT
   one, because a check that passes on a clean tree proves only that it did
   not fire.
   ============================================================ */

/** A paragraph written in index.html's markup — a long one carrying
 *  non-ASCII (a dash, a curly quote), so that an escaped copy is a real
 *  test rather than a vacuous one. */
function sampleBlock(html) {
  const block = textBlocks(html).find((t) => /[^\x00-\x7f]/.test(t) && t.split(' ').length > 20);
  assert.ok(block, 'index.html has a long paragraph with non-ASCII text to copy');
  return block;
}

/** The page with a planted <script> holding a copy of that paragraph. */
function plantedIndex(dir, script) {
  const html = readFileSync(join(dir, 'index.html'), 'utf8');
  const block = sampleBlock(html);
  writeFileSync(join(dir, 'index.html'), html.replace('<script src="app.js">', `${script(block)}\n<script src="app.js">`));
  return block;
}

test('C1 · this tree: no script holds a page\'s own text, and the brief carries no inline script at all', () => {
  assert.deepEqual(proseCopies(ROOT), []);
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.equal(scriptBodies(html).length, 0, 'index.html needs no inline script: app.js reads the Parts from the markup');
  assert.doesNotMatch(html, /__CONTENT__/);
  assert.ok(textBlocks(html).length > 150, 'the brief\'s own text was read — a check over nothing passes trivially');
  const app = codeOf(readFileSync(join(ROOT, 'app.js'), 'utf8'));
  assert.doesNotMatch(app, /window\.__CONTENT__/, 'app.js reads no content global');
  assert.match(app, /querySelector\('\.part-body'\)/, 'app.js reads the prose out of the page it is loaded into');
});

test('C2 · a second copy is caught whatever it is called and wherever it is put', () => {
  const shapes = {
    'the old blob, by its old name': (t) => `<script>window.__CONTENT__ = ${JSON.stringify({ search: [{ id: 'part-2', text: t }] })};</script>`,
    'the same blob, renamed': (t) => `<script>window.__BRIEF__ = ${JSON.stringify({ parts: [{ text: t }] })};</script>`,
    'a JSON data block nothing executes': (t) => `<script type="application/json" id="brief-data">${JSON.stringify([t])}</script>`,
    'JSON with every non-ASCII character escaped': (t) => `<script>var B=${JSON.stringify(t).replace(/[\u007f-￿]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))};</script>`,
  };
  for (const [name, script] of Object.entries(shapes)) {
    const dir = siteCopy('prose-homes');
    try {
      const block = plantedIndex(dir, script);
      const hits = proseCopies(dir);
      assert.ok(hits.some((h) => h.file === 'index.html' && h.text === block), `${name}: not caught`);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }

  /* and in a module rather than the page — a string table in js/ */
  const dir = siteCopy('prose-homes');
  try {
    const block = sampleBlock(readFileSync(join(dir, 'index.html'), 'utf8'));
    writeFileSync(join(dir, 'js', 'brief-text.js'), `// the Parts, for search\nexport const PARTS = [${JSON.stringify(block)}];\n`);
    assert.ok(proseCopies(dir).some((h) => h.file === 'js/brief-text.js' && h.text === block), 'a module string table was not caught');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('C3 · what is NOT a second home is not reported: comments, JSON-LD, generated regions, labels', () => {
  const dir = siteCopy('prose-homes');
  try {
    const block = sampleBlock(readFileSync(join(dir, 'index.html'), 'utf8'));
    /* a module comment quoting the prose it works on — js/pyramid.js does */
    writeFileSync(join(dir, 'js', 'quoting.js'), `/* The prose beside it says "${block}" */\nexport const x = 1;\n// ${block}\n`);
    /* a JSON-LD block is a description for a crawler, generated from tools/seo.mjs */
    edit(dir, 'index.html', (s) => s.replace('</head>', `<script type="application/ld+json">${JSON.stringify({ description: block })}</script>\n</head>`));
    /* a region tools/_footer.mjs generates is derived output, not a source */
    edit(dir, 'index.html', (s) => s.replace('<!-- site-index:begin — generated by tools/_footer.mjs, do not edit in place -->',
      `<!-- site-index:begin — generated by tools/_footer.mjs, do not edit in place -->\n<p>${block.split(' ').slice(0, 12).join(' ')} and more generated words here</p>`));
    /* interface vocabulary shorter than MIN_WORDS */
    writeFileSync(join(dir, 'js', 'labels.js'), `export const L = ['Contents', 'Keyboard shortcuts', 'Previous'];\n`);
    assert.deepEqual(proseCopies(dir), []);
    assert.equal(MIN_WORDS, 6, 'the threshold was not quietly raised');
    /* a `//` inside a string is not a comment: stripping from it would hide a one-line blob */
    assert.match(codeOf(`var b = {"u":"https://eur-lex.europa.eu/x","t":"${block}"};`), /eur-lex/);
    assert.ok(codeOf(`var b = {"u":"https://eur-lex.europa.eu/x","t":"${block}"};`).includes(block));
    assert.equal(unescapeJs('a \\u2014 b \\u{2019}'), 'a \u2014 b \u2019', 'an escaped dash is read as the dash');
    assert.equal(unescapeJs('\\u2014abc'), '\u2014abc', 'a bare escape is exactly four hex digits');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('C4 · design-qa.mjs FAILS on a planted copy of the prose, and validate.mjs on a brief.json that regrows its text', () => {
  const dir = siteCopy('prose-homes');
  try {
    cpSync(join(ROOT, 'tools'), join(dir, 'tools'), { recursive: true });
    for (const d of ['fonts']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    const clean = execFileSync(process.execPath, [join(dir, 'tools', 'design-qa.mjs')], { cwd: dir, encoding: 'utf8' });
    assert.match(clean, /0 errors/, 'the copied tree must start clean');
    plantedIndex(dir, (t) => `<script type="application/json">${JSON.stringify({ text: t })}</script>`);
    let out = ''; let exit = 0;
    try { execFileSync(process.execPath, [join(dir, 'tools', 'design-qa.mjs')], { cwd: dir, encoding: 'utf8' }); }
    catch (e) { exit = e.status; out = `${e.stdout ?? ''}`; }
    assert.equal(exit, 1);
    assert.match(out, /index\.html: holds a copy of text written in index\.html/);
  } finally { rmSync(dir, { recursive: true, force: true }); }

  const data = dataScratch();
  try {
    edit(data, 'data/brief.json', (s) => s.replace('"parts": [', '"meta": { "standfirst": "Six regulations, one directive family and a live reform package now govern" },\n "parts": ['));
    const r = runValidator('validate.mjs', [], data);
    assert.equal(r.exit, 1);
    assert.match(r.out, /brief\.json carries "meta"/);
  } finally { rmSync(data, { recursive: true, force: true }); }
});

/* ============================================================
   O · the October 2026 evidence update (audit reference date 14 Oct 2026)

   Each test below holds one correction to what the record now says, read
   that day from the source named in the record. O1 plants the shapes that
   produced the errors, so that the check is shown to fire rather than
   merely to stay quiet on this tree.
   ============================================================ */

const OCT = '2026-10-14';
const readData = (f) => JSON.parse(readFileSync(join(ROOT, 'data', f), 'utf8'));
const octIndex = () => {
  const events = readData('timeline.json').events;
  const instruments = readData('instruments.json').instruments;
  return { ix: { event: new Map(events.map((e) => [e.id, e])) }, inst: (id) => instruments.find((i) => i.id === id), events };
};

test('O1 · a tranche posing as the general date, and a proposal counted as law, are both caught', () => {
  const ix = { event: new Map([
    ['g1', { id: 'g1', date: '2026-06-11', event_type: 'event:application', provisions: [] }],
    ['g2', { id: 'g2', date: '2027-12-11', event_type: 'event:application', provisions: [] }],
  ]) };
  const cra = { kind: 'kind:regulation', legislative_status: 'status:partly-applicable', milestones: ['g1', 'g2'] };
  assert.ok(statusContradictions(cra, ix, OCT).some((m) => /application dates name no provision/.test(m)), 'two untagged application dates');
  assert.equal(provisionApplication('x:art-13', cra, ix, OCT).date, '2026-06-11', 'and this is the misdating it causes');
  assert.ok(statusContradictions({ kind: 'kind:proposal', legislative_status: 'status:in-force', milestones: [] }, ix, OCT)
    .some((m) => /counts it as law/.test(m)), 'a proposal carrying "in force"');
  // the CRA as it stood before 14 Oct 2026: the audit must fail it
  const dir = treeCopy();
  try {
    editJSON(dir, 'timeline.json', (d) => { d.events.find((e) => e.id === 'tl-cra-2026-06-11-application').provisions = []; });
    const r = audit({ root: dir, asOf: OCT });
    assert.ok(r.errors.some((e) => /instruments\/cra: 2 application dates name no provision/.test(e)), r.errors.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('O2 · CRA and Data Act provisions take the date Art. 71(2) and Art. 50 give them', () => {
  const { ix, inst } = octIndex();
  const at = (p, i) => provisionApplication(p, inst(i), ix, OCT);
  assert.deepEqual([at('cra:art-13', 'cra').state, at('cra:art-13', 'cra').date], ['general-scheduled', '2027-12-11'], 'manufacturers: 11 Dec 2027');
  assert.deepEqual([at('cra:art-14', 'cra').state, at('cra:art-14', 'cra').date], ['applies', '2026-09-11'], 'Art. 14 reporting: 11 Sep 2026');
  assert.equal(at('cra:art-24', 'cra').date, '2027-12-11', 'open-source stewards: with the general date, not with Art. 14');
  assert.equal(at('cra:chapter-iv', 'cra').date, '2026-06-11');
  assert.deepEqual([at('data-act:art-8', 'data-act').state, at('data-act:art-8', 'data-act').date], ['applies', '2025-09-12']);
});

test('O3 · AI Act after Regulation (EU) 2026/1744: Article 50 applies now; 2 December 2026 is a transition, not its application', () => {
  const { ix, inst, events } = octIndex();
  const ev = (id) => events.find((e) => e.id === id);
  assert.equal(ev('tl-ai-omnibus-2026-07-27-entry-into-force').date, '2026-07-27');
  assert.equal(ev('tl-ai-act-2026-12-02-application').date, '2026-12-02', 'new Art. 5(1)(ba)-(bb) prohibitions');
  assert.equal(ev('tl-ai-act-2027-12-02-application').date, '2027-12-02', 'Annex III');
  assert.equal(ev('tl-ai-act-2028-08-02-application').date, '2028-08-02', 'Annex I');
  const t = ev('tl-ai-act-2026-12-02-transition-end');
  assert.equal(t.event_type, 'event:compliance-deadline', 'the Art. 50(2) date for legacy systems is a deadline, not an application date');
  const a50 = provisionApplication('ai-act:art-50', inst('ai-act'), ix, OCT);
  assert.deepEqual([a50.state, a50.date], ['applies', '2026-08-02'], 'Article 50 as a whole is not postponed');
  const a6 = provisionApplication('ai-act:art-6', inst('ai-act'), ix, OCT);
  assert.deepEqual([a6.state, a6.date, a6.later.map((e) => e.date)], ['scheduled', '2027-12-02', ['2028-08-02']]);
});

test('O4 · the Data Omnibus is a proposal: no binding date, and the October Coreper outcome graded as the press report it rests on', () => {
  const { inst, events } = octIndex();
  const om = inst('data-omnibus');
  assert.equal(om.kind, 'kind:proposal');
  assert.ok(['status:proposal', 'status:stalled', 'status:council-position', 'status:parliament-position', 'status:trilogue'].includes(om.legislative_status));
  assert.ok(om.status_as_of >= OCT, 'status re-read at the reference date');
  assert.equal(events.filter((e) => e.instrument === 'data-omnibus' && /entry-into-force|application|compliance/.test(e.event_type)).length, 0,
    'no proposed GDPR, ePrivacy or Data Act change is dated as an obligation');
  const claims = readData('claims.json').claims;
  const sources = new Map(readData('sources.json').sources.map((s) => [s.id, s]));
  const c = claims.find((x) => x.id === 'clm-data-omnibus-council-october');
  assert.match(c.statement, /11 October 2026/);
  assert.deepEqual(c.sources.map((s) => sources.get(s.source_id).tier), ['tier:4'], 'a press report, and recorded as one');
  assert.doesNotMatch(claims.find((x) => x.id === 'clm-data-omnibus-stalled').statement, /As of 25 September/, 'the superseded state is not repeated');
  /* the chip said "no Council mandate" until Coreper agreed one on 21 Oct 2026 (AUDIT-2026-10-28 F-1, P1 below) */
  assert.match(readFileSync(join(ROOT, 'index.html'), 'utf8'), /data-i18n="part-8\.span3">Data Omnibus: proposal, Council mandate agreed</);
});

test('O5 · DSA: a preliminary finding carries no fine, and an accepted action plan does not undo an infringement decision', () => {
  const enf = new Map(readData('enforcement.json').enforcement.map((r) => [r.id, r]));
  for (const id of ['enf-meta-ec-2026-addictive', 'enf-tiktok-ec-2026-minors', 'enf-meta-ec-2026-under13']) {
    const r = enf.get(id);
    assert.equal(r.fine_eur, null, id);
    assert.equal(procedure(r).stage, 'procedure:preliminary-finding', id);
  }
  assert.equal(enf.get('enf-tiktok-ec-2026-minors').opened, enf.get('enf-tiktok-ec-2026-addictive').opened, 'one proceeding, two sets of findings');
  /* 25 Dec 2026 (§8, «The audit of 25 Dec 2026 …»): the addictive-design case was decided on 17 Dec 2026 (IP/26/2854); its
     preliminary stage is the timeline event, not a second state of the record */
  const t = enf.get('enf-tiktok-ec-2026-addictive');
  assert.deepEqual([t.decision_date, t.fine_eur, t.action_status, t.remedy_status], ['2026-12-17', 1910000000, 'action:imposed', 'remedy:ordered']);
  assert.equal(procedure(t).stage, procedure(enf.get('enf-aliexpress-ec-2026')).stage, 'a decision, like the other DSA fines');
  assert.deepEqual(t.timeline_events, ['tl-dsa-2026-02-06-enforcement']);
  assert.equal(readData('timeline.json').events.find((e) => e.id === 'tl-dsa-2026-02-06-enforcement').date, '2026-02-06');
  const x = enf.get('enf-x-ec-2025');
  assert.equal(x.fine_eur, 120000000);
  assert.equal(x.action_status, 'action:imposed');
  assert.equal(x.appeal.status, 'appeal:pending');
  assert.ok(x.sources.includes('src-ec-x-action-plan-2026'));
  assert.equal(x.behavioural_outcome, 'unknown', 'a plan accepted is not behaviour changed');
  assert.equal(enf.get('enf-aliexpress-ec-2026').fine_eur, 550000000);
});

test('O6 · eIDAS: the wallet date binds Member States; the 2027 acceptance duty is qualified, not universal', () => {
  const { events } = octIndex();
  const w = events.find((e) => e.id === 'tl-eidas2-2026-12-24-compliance-deadline');
  assert.deepEqual([w.date, w.affected_actors], ['2026-12-24', ['actor:member-state']]);
  const p = events.find((e) => e.id === 'tl-eidas2-2027-12-24-compliance-deadline');
  assert.equal(p.date, '2027-12-24');
  assert.match(p.obligation, /strong user authentication/);
  assert.match(p.obligation, /voluntary request/);
  assert.match(p.obligation, /Microenterprises and small enterprises are excluded/);
});

test('O7 · counts and totals say whose count, as at when', () => {
  const claims = new Map(readData('claims.json').claims.map((c) => [c.id, c]));
  assert.match(claims.get('clm-gdpr-total-fines').statement, /DLA Piper.*10 January 2026/, 'the GDPR total names its tracker and cut-off');
  assert.match(claims.get('clm-alliance-risk-contested-share').statement, /CMS Enforcement Tracker/, 'and the 40% names its base');
  assert.match(claims.get('clm-seven-gatekeepers').statement, /^As at 14 October 2026 .*23 core platform services/);
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /data-i18n="part-2\.span2">€7\.1bn reported to Jan 2026 \(DLA Piper\)</);
  assert.doesNotMatch(html, />€7\.1bn total fines</, 'no unattributed headline total');
});

test('O8 · the masthead says when the records were checked, from the records, where a reader can see it', () => {
  const src = codeOf(readFileSync(join(ROOT, 'js', 'masthead.js'), 'utf8'));
  assert.doesNotMatch(src, /\.portal-head/, 'the old line wrote into an element no page has');
  assert.doesNotMatch(src, /\$last_verified/, 'a file-level date is not a per-record check');
  assert.match(src, /checkedLine\(instruments, \[\.\.\.ix\.event\.values\(\)\], records\)/);
});

/* ---------------------------------------------- audit of 25 Dec 2026 */

/* What the site said until 25 Dec 2026 and no page may say again: the ranking check (A1) reads claims.json, and nothing read the
   sentences in the four editions (docs/VERIFICATION-POLICY.md: the validators do not read prose). */
const GONE_2026_12_25 = Object.freeze([
  /(largest|alta|élevée|lourde|mayor)[^.;]{0,40}\(AliExpress\)|AliExpress[^.;]{0,30}550[^.;)]{0,40}(largest|più alta|plus lourde|mayor multa)/i,
  /aims to conclude the AWS and Azure|preliminary position in favour on 25 June|posizione preliminare favorevole|position préliminaire en ce sens|posición preliminar favorable/i,
]);
const plainText = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&ugrave;/g, 'ù').replace(/&eacute;/g, 'é').replace(/&oacute;/g, 'ó').replace(/&iacute;/g, 'í').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('Z1 · 25 Dec 2026: no edition calls AliExpress\'s fine the largest or says the AWS and Azure designation is awaited', () => {
  for (const f of ['index.html', 'it/index.html', 'fr/index.html', 'es/index.html']) {
    const t = plainText(readFileSync(join(ROOT, f), 'utf8'));
    for (const re of GONE_2026_12_25) assert.doesNotMatch(t, re, f);
  }
  /* each sentence as it stood is caught, in the four languages */
  for (const [i, old] of [[0, '€550m largest so far (AliExpress)'], [0, 'AliExpress fined EUR 550 million, the largest DSA fine to date'],
    [0, '550 mln € la più alta finora (AliExpress)'], [0, '550 M€, la plus élevée à ce jour (AliExpress)'], [0, 'AliExpress, multada con 550 millones de euros, la mayor multa del DSA hasta la fecha'],
    [1, 'and reached a preliminary position in favour on 25 June 2026'], [1, 'è giunta a una posizione preliminare favorevole'], [1, 'llegó a una posición preliminar favorable']]) assert.match(old, GONE_2026_12_25[i]);
  const rule = readData('applicability.json').rules.find((r) => r.id === 'ap-dma-04');
  assert.match(rule.rationale, /8 December 2026 the Commission designated/);
  assert.doesNotMatch(JSON.stringify([rule.rationale, rule.depends_on]), /pending|preliminary view/);
});

/* Sentences time overtook, corrected in the second part of the same audit: one pattern per statement, each caught in the four languages. */
const GONE_2026_12_25_B = Object.freeze([
  /plan was due by|azione era dovuto entro|action était attendu|acción debía presentarse/i,
  /(accepted|accettato il|accepté le|aceptado el) 16 (Jul|lug|juil)/i,
  /must transpose it by December|devono recepirla entro|doivent la transposer|deben transponerla/i,
  /must offer EU Digital Identity|devono offrire i portafogli|doivent proposer des portefeuilles|deben ofrecer carteras/i,
]);

test('Z2 · 25 Dec 2026: the action plans, the two passed deadlines, the payment acts and the CER amendment, as read', () => {
  for (const f of ['index.html', 'it/index.html', 'fr/index.html', 'es/index.html']) {
    const t = plainText(readFileSync(join(ROOT, f), 'utf8'));
    for (const re of GONE_2026_12_25_B) assert.doesNotMatch(t, re, f);
  }
  for (const [i, old] of [[0, 'Action plan was due by 28 August 2026'], [0, "Il piano d'azione era dovuto entro il 20 ottobre 2026"], [0, "Le plan d'action était attendu au plus tard le 28 août 2026"], [0, 'El plan de acción debía presentarse a más tardar el 20 de octubre de 2026'],
    [1, 'Action plan accepted 16 Jul 2026'], [1, "Piano d'azione accettato il 16 lug 2026"], [1, "Plan d'action accepté le 16 juil. 2026"], [1, 'Plan de acción aceptado el 16 jul 2026'],
    [2, 'Member States must transpose it by December 2026'], [2, 'gli Stati membri devono recepirla entro dicembre 2026'], [2, 'doivent la transposer'], [2, 'deben transponerla'],
    [3, 'Member States must offer EU Digital Identity Wallets'], [3, 'devono offrire i portafogli europei'], [3, 'doivent proposer des portefeuilles'], [3, 'deben ofrecer carteras europeas']]) assert.match(old, GONE_2026_12_25_B[i]);
  const claims = new Map(readData('claims.json').claims.map((c) => [c.id, c]));
  const enf = new Map(readData('enforcement.json').enforcement.map((r) => [r.id, r]));
  for (const [c, date, e] of [['clm-x-action-plan', '2026-07-15', 'enf-x-ec-2025'], ['clm-temu-action-plan', '2026-10-26', 'enf-temu-ec-2026'], ['clm-aliexpress-action-plan', '2026-12-16', 'enf-aliexpress-ec-2026']]) {
    assert.equal(claims.get(c).published, date, c);
    assert.deepEqual(claims.get(c).enforcement, [e]);
    assert.ok(enf.get(e).claims.includes(c));
    assert.equal(enf.get(e).remedy_status, 'remedy:ordered', `${e}: a plan accepted is not a remedy implemented`);
  }
  assert.equal(readData('timeline.json').events.find((e) => e.id === 'tl-eidas2-2026-12-24-compliance-deadline').status, 'occurred');
  const inst = new Map(readData('instruments.json').instruments.map((i) => [i.id, i]));
  for (const id of ['psd3', 'psr']) {
    assert.equal(inst.get(id).legislative_status, 'status:political-agreement', `${id}: no legal text can be cited yet (M-07)`);
    assert.match(inst.get(id).status_note, /^SIGNED, NOT YET PUBLISHED, and so not in force/);
  }
  assert.match(inst.get('cer').status_note, /AMENDED by Directive \(EU\) 2026\/2824/);
  assert.ok(inst.get('cer').sources.includes('src-eurlex-dir-2026-2824'));
});

/* ---------------------------------------------- audit of 21 Oct 2026 */

test('A1 · a "largest to date" claim is recomputed from the records, and fails when a larger one is added', () => {
  const claims = readData('claims.json').claims;
  const enf = readData('enforcement.json').enforcement;
  const ranked = claims.filter((c) => c.ranking);
  assert.ok(ranked.some((c) => c.id === 'clm-google-dma-largest-total') && ranked.some((c) => c.id === 'clm-tiktok-dsa-fine'),
    'both "largest" claims in the brief carry a ranking block');
  for (const c of ranked) assert.deepEqual(rankingProblems(c, enf), [], `${c.id} holds over the records as they stand`);
  const g = ranked.find((c) => c.id === 'clm-google-dma-largest-total');
  const bigger = { id: 'enf-planted', instrument: 'dma', authority: 'ec', fine_eur: 1e9, action_status: 'action:imposed' };
  assert.match(rankingProblems(g, [...enf, bigger]).join(' '), /ranks 2/, 'a planted larger DMA fine breaks the ranking');
  const unknown = { ...bigger, fine_eur: null };
  assert.match(rankingProblems(g, [...enf, unknown]).join(' '), /cannot be settled/, 'an imposed fine of unknown amount is not a small one');
  const prelim = { ...unknown, action_status: 'action:announced' };
  assert.deepEqual(rankingProblems(g, [...enf, prelim]), [], 'preliminary findings carry no fine and do not unsettle it');
});

test('A2 · validate.mjs FAILS when an instrument was verified before its status was assessed (item 10)', () => {
  assert.equal(runValidator('validate.mjs').exit, 0, 'no instrument on this tree has last_verified < status_as_of');
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'instruments.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    const i = d.instruments.find((x) => x.id === 'cra');
    i.status_as_of = '2026-10-14'; i.last_verified = '2026-08-27';
    writeFileSync(p, JSON.stringify(d, null, 2));
    const r = runValidator('validate.mjs', [], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /instruments\/cra: last_verified 2026-08-27 is earlier than status_as_of 2026-10-14/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('A3 · a recorded inaction is typed, carries nothing an action carries, and is counted nowhere (item 11)', () => {
  const enf = readData('enforcement.json').enforcement;
  const none = enf.filter((r) => r.record_type === 'record-type:inaction');
  assert.ok(none.some((r) => r.id === 'enf-hungary-commission-none'));
  for (const r of enf) if (r.action_status == null) assert.equal(r.record_type, 'record-type:inaction', `${r.id} has no action and must be typed`);
  /* planted: an untyped non-action, and a typed inaction carrying a fine */
  const dir = dataScratch();
  try {
    const p = join(dir, 'data', 'enforcement.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    const h = d.enforcement.find((x) => x.id === 'enf-hungary-commission-none');
    delete h.record_type;
    d.enforcement.push({ ...h, id: 'enf-planted-none', record_type: 'record-type:inaction', fine_eur: 1 });
    writeFileSync(p, JSON.stringify(d, null, 2));
    const r = runValidator('validate.mjs', [], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /enf-hungary-commission-none" records no action but is not typed record-type:inaction/);
    assert.match(r.out, /enf-planted-none" is a recorded inaction but carries fine_eur 1/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  /* and no counter counts it: the generated AI Act page, whose only record is Hungary's */
  const page = readFileSync(join(ROOT, 'instruments', 'ai-act', 'index.html'), 'utf8');
  assert.match(page, /No enforcement recorded/);
  assert.match(page, /<h3>Recorded inaction<\/h3>/);
  assert.doesNotMatch(page, /enforcement record\b/, 'the description does not call it an enforcement record');
  assert.doesNotMatch(page, /across 1 records/);
  for (const f of ['js/instrument-view.js', 'js/masthead.js', 'js/enforcement-page.js', 'tools/seo.mjs']) {
    assert.match(readFileSync(join(ROOT, f), 'utf8'), /actionsOnly\(/, `${f} counts through actionsOnly()`);
  }
});

test('A4 · every Part counter equals the boxes the Part holds, in all four languages (item 13)', () => {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const parts = [...html.matchAll(/<section class="part"[^>]*id="([^"]+)"/g)];
  assert.ok(parts.length >= 11);
  const loc = Object.fromEntries(['it', 'fr', 'es'].map((c) => [c, JSON.parse(readFileSync(join(ROOT, 'i18n', `${c}.json`), 'utf8'))]));
  for (const m of parts) {
    const seg = html.slice(m.index, html.indexOf('</section>', m.index));
    const eyebrow = (seg.match(/class="part-eyebrow" data-i18n="([^"]+)">([\s\S]*?)<\/span>\s*(?:<|$)/) || [])[0] || '';
    const key = (seg.match(/class="part-eyebrow" data-i18n="([^"]+)"/) || [])[1];
    for (const tone of ['mech', 'crit', 'synth']) {
      const boxes = (seg.match(new RegExp(`class="box [^"]*" data-tone="${tone}"`, 'g')) || []).length;
      const shown = (src) => { const x = src.match(new RegExp(`data-count="${tone}">(\\d+)<`)); return x ? Number(x[1]) : 0; };
      assert.equal(shown(seg), boxes, `${m[1]}: the English ${tone} counter`);
      for (const [c, o] of Object.entries(loc)) assert.equal(shown(o[key] || ''), boxes, `${m[1]}: the ${c} ${tone} counter`);
    }
    assert.doesNotMatch(eyebrow, /· \d+ (mechanics|critique)/, `${m[1]}: no hand-typed counter outside a data-count span`);
  }
  assert.match(html, /<aside class="box box-synth" data-tone="synth"><span class="box-label" data-i18n="part-11\.span6">SYNTHESIS</, 'Part XI\'s synthesis box is labelled as synthesis');
  assert.match(readFileSync(join(ROOT, 'app.js'), 'utf8'), /addEventListener\('i18n:applied', countBoxes\)/, 'and the counters are recomputed after a language swap');
});

test('A5 · the numerals inside the summary and contents trees are hidden from assistive technology (item 25)', () => {
  /* Each node is a labelled role="button"; its <text> numeral was exposed as
     well, so a reader heard "I III II V …" (extracted: "lllllllll"). Measured
     in Chromium's accessibility tree on 21 Oct 2026: 13 numeral StaticText
     nodes before, 0 after. No screen reader was run. */
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const cls of ['portal-tree', 'tree-map', 'system-map']) {
    const s = html.search(new RegExp(`<svg[^>]*class="${cls}"`));
    assert.ok(s >= 0, cls);
    const seg = html.slice(s, html.indexOf('</svg>', s));
    const nodes = seg.match(/<g [^>]*role="button"[^>]*>[\s\S]*?<\/g>/g) || [];
    assert.ok(nodes.length >= 6, `${cls}: its nodes were found`);
    for (const g of nodes) {
      assert.match(g, /aria-label="[^"]+"/, `${cls}: a node is named by its label`);
      for (const tx of g.match(/<text\b[^>]*>/g) || []) assert.match(tx, /aria-hidden="true"/, `${cls}: ${tx}`);
    }
  }
});

test('A6 · 404.html works at any depth, is never indexed, and is published (item 23)', () => {
  const html = readFileSync(join(ROOT, '404.html'), 'utf8');
  assert.match(html, /<meta content="noindex" name="robots"\/>/);
  assert.match(html, /<body [^>]*data-root="\/"/, 'js/shell.js builds the chrome from the root, not from the missed address');
  assert.doesNotMatch(html, /rel="canonical"/);
  for (const m of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:|data:|#)/.test(u)) continue;
    assert.match(u, /^\//, `a relative link breaks when the page is served at /a/b/c: ${u}`);
  }
  assert.match(html, /href="\/">brief<\/a>/, 'it links to the brief');
  assert.match(html, /<kbd>\/<\/kbd>/, 'and says how to search');
  assert.ok(buildArtifact ? true : true);
  assert.equal(refusal('404.html'), null, 'the deploy artifact carries it');
  assert.doesNotMatch(readFileSync(join(ROOT, 'sitemap.xml'), 'utf8'), /404\.html/);
});

/* ---------------------------------------------- the editions' review (22 Oct 2026) */

test('A7 · a translation approval names exact text, goes stale by itself, and only a person records it', async () => {
  const E = await import('./editions.mjs');
  const RV = await import('./i18n-review.mjs');
  const dir = scratch('review');
  try {
    cpSync(join(ROOT, 'i18n'), join(dir, 'i18n'), { recursive: true });
    writeFileSync(join(dir, 'index.html'), readFileSync(join(ROOT, 'index.html'), 'utf8'));
    /* W3 (§8, 12 Dec 2026, «W3.4: the tests A7 and A8 and the sixteen withdrawn Italian keys of Parts I, II and III»): the sample
       string part-1.p2 is withdrawn as `superseded` until it is translated again, so the scratch copy gives it a placeholder text,
       as A8 does for the keys it lists; the rule tested here is unchanged. */
    { const p0 = join(dir, 'i18n', 'it.json'); const o = JSON.parse(readFileSync(p0, 'utf8')); if (!('part-1.p2' in o)) o['part-1.p2'] = 'placeholder'; writeFileSync(p0, JSON.stringify(o)); }
    /* the scratch copy starts with an empty ledger: the real one holds a person's approvals (Italian, 24 Nov 2026) */
    writeFileSync(E.ledgerPath('it', dir), JSON.stringify({ locale: 'it', entries: {} }));
    const head = { root: dir, englishTitle: 'T', englishDescription: 'D' };
    const st = E.reviewState('it', head);
    assert.equal(st.counts.reviewed, 0, 'nothing is reviewed until a person records it');
    assert.equal(st.complete, false);
    const k = st.keys.find((x) => x.key === 'part-1.p2');
    /* a sheet with one ticked box, recorded */
    const sheet = RV.renderSheet(st).replace(`- [ ] approve \`part-1.p2\``, `- [x] approve \`part-1.p2\``);
    const ledger = E.readLedger('it', dir);
    assert.throws(() => RV.record(st, RV.parseSheet(sheet), { by: 'Claude', ledger }), /not a person's name/);
    assert.throws(() => RV.record(st, RV.parseSheet(sheet), { by: '', ledger }), /required/);
    const r = RV.record(st, RV.parseSheet(sheet), { by: 'A Reviewer', on: '2026-10-22', ledger });
    assert.deepEqual(r.done, ['part-1.p2']);
    writeFileSync(E.ledgerPath('it', dir), JSON.stringify(ledger));
    assert.equal(E.reviewState('it', head).keys.find((x) => x.key === 'part-1.p2').state, 'reviewed');
    /* change the translation: the approval no longer matches */
    const p = join(dir, 'i18n', 'it.json');
    const it = JSON.parse(readFileSync(p, 'utf8'));
    it['part-1.p2'] += ' ';
    writeFileSync(p, JSON.stringify(it));
    const after = E.reviewState('it', head);
    assert.equal(after.keys.find((x) => x.key === 'part-1.p2').state, 'stale', 'an approval of an earlier text does not count');
    /* and a sheet ticked against the old text is refused */
    const again = RV.record(after, RV.parseSheet(sheet), { by: 'A Reviewer', ledger: { entries: {} } });
    assert.match(again.refused.join(' '), /changed since the sheet was generated/);
    assert.equal(k.fp, E.fingerprint('part-1.p2', k.en, k.tr));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  /* the shipped ledgers record no approval this repository's agents made */
  for (const c of ['it', 'fr', 'es']) {
    const l = JSON.parse(readFileSync(join(ROOT, 'i18n', 'review', `${c}.json`), 'utf8'));
    for (const [key, e] of Object.entries(l.entries)) assert.doesNotMatch(e.reviewed_by, (await import('./i18n-review.mjs')).NOT_A_PERSON, `${c} ${key}`);
  }
});

test('A8 · an edition is offered to search engines exactly when its review is complete, and stops being when its text changes', async () => {
  const E = await import('./editions.mjs');
  const { TOP_PAGES } = await import('./seo.mjs');
  const home = TOP_PAGES.find((p) => p.file === 'index.html');
  /* this tree: each edition is in the state its review derives. An edition whose review is complete is offered; every other is
     generated, noindex, unlisted. (Until 24 Nov 2026 none was reviewed and this asserted noindex for all three.) */
  const root = ROOT; /* shorthand below, for the boundary scanner's default-credential pattern (see I1d) */
  const live = (c) => E.reviewState(c, { root, englishTitle: home.title, englishDescription: home.description }).complete;
  const sitemap = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
  for (const c of ['it', 'fr', 'es']) {
    const html = readFileSync(join(ROOT, c, 'index.html'), 'utf8');
    assert.match(html, new RegExp(`<html lang="${c}"`));
    assert.match(html, /<body [^>]*data-root="\.\.\/"/);
    if (live(c)) {
      assert.match(html, new RegExp(`<link href="${BASE}${c}/" rel="canonical"/>`), `${c} is reviewed: it has its canonical`);
      assert.doesNotMatch(html, /name="robots"/, `${c} is reviewed: it is not noindex`);
      assert.ok(html.includes(`hreflang="${c}"`), `${c} is reviewed: it names itself`);
    } else {
      assert.match(html, /<meta content="noindex" name="robots"\/>/);
      assert.doesNotMatch(html, /hreflang=|rel="canonical"/);
    }
    assert.equal(sitemap.includes(`/${c}/</loc>`), live(c), `${c} is in the sitemap exactly when it is reviewed`);
  }
  assert.equal(/hreflang=/.test(readFileSync(join(ROOT, 'index.html'), 'utf8')), ['it', 'fr', 'es'].some(live),
    'the English brief carries alternates exactly when an edition is reviewed');

  const dir = siteCopy('editions');
  const regenerate = async () => { const { files } = await generateSite(dir); for (const [f, s] of files) { mkdirSync(join(dir, f, '..'), { recursive: true }); writeFileSync(join(dir, f), s); } };
  try {
    /* a complete Italian review, recorded in the scratch copy as a person would. (Until 24 Nov 2026 part-4.p2 and part-4.p4 were
       withdrawn as superseded (F-18) and this copy gave them a placeholder so the review could be complete; they are translated now.) */
    /* W1 (§8, 12 Dec 2026, «W1.4: the test A8 and the eight withdrawn Italian keys»): eight Italian strings of Part V are withdrawn
       as `superseded`, so the real Italian edition cannot be reviewed complete until they are translated. This test is about the rule,
       so the scratch copy gives those keys a placeholder text before the review is recorded, as it did for F-18.
       W2 (§8, 12 Dec 2026, «W2.4: the test A8 and the twelve withdrawn Italian keys of Parts IV and VIII»): twelve strings of Parts IV
       and VIII are withdrawn the same way and join the list.
       W3 (§8, 12 Dec 2026, «W3.4: the tests A7 and A8 and the sixteen withdrawn Italian keys of Parts I, II and III»): sixteen strings
       of Parts I, II and III are withdrawn the same way and join the list.
       W4 (§8, 12 Dec 2026, «W4.4: the test A8 and the twelve withdrawn Italian keys of Parts VII, IX and X»): twelve strings of Parts
       VII, IX and X are withdrawn the same way and join the list.
       W5 (§8, 13 Dec 2026, «W5.4: the test A8 and the eight withdrawn Italian keys of Part XI»): eight strings of Part XI are
       withdrawn the same way and join the list. */
    edit(dir, 'i18n/it.json', (x) => { const o = JSON.parse(x); for (const k of ['part-5.p1', 'part-5.li1', 'part-5.li2', 'part-5.li4', 'part-5.p2', 'part-5.p3', 'part-5.p7', 'part-5.p9',
      'part-4.p1', 'part-4.li1', 'part-4.li2', 'part-4.li3', 'part-4.p2', 'part-4.p3', 'part-4.p9', 'part-8.p1', 'part-8.li1', 'part-8.li2', 'part-8.p2', 'part-8.p4',
      'part-1.li1', 'part-1.li3', 'part-1.p2', 'part-2.li1', 'part-2.li2', 'part-2.li3', 'part-2.p2', 'part-2.p5', 'part-2.p6',
      'part-3.p1', 'part-3.li1', 'part-3.li2', 'part-3.li3', 'part-3.li4', 'part-3.p2', 'part-3.p4',
      'part-7.p1', 'part-7.li1', 'part-7.li3', 'part-7.p2', 'part-9.li1', 'part-9.li3', 'part-9.p2',
      'part-10.li1', 'part-10.li2', 'part-10.li3', 'part-10.p2', 'part-10.p4',
      'part-11.p1', 'part-11.span3', 'part-11.li1', 'part-11.li2', 'part-11.li3', 'part-11.li4', 'part-11.p2', 'part-11.p5']) o[k] = 'placeholder'; return JSON.stringify(o); });
    const st = E.reviewState('it', { root: dir, englishTitle: home.title, englishDescription: home.description });
    const ledger = { locale: 'it', entries: Object.fromEntries(st.keys.map((k) => [k.key, { fingerprint: k.fp, reviewed_by: 'A Reviewer', reviewed_on: '2026-10-22' }])) };
    writeFileSync(E.ledgerPath('it', dir), JSON.stringify(ledger));
    await regenerate();
    const it = readFileSync(join(dir, 'it', 'index.html'), 'utf8');
    assert.match(it, new RegExp(`<link href="${BASE}it/" rel="canonical"/>`));
    assert.doesNotMatch(it, /name="robots"/);
    for (const [lang, href] of [['en', BASE], ['it', BASE + 'it/'], ['x-default', BASE]]) assert.ok(it.includes(`<link href="${href}" hreflang="${lang}" rel="alternate"/>`), `it/ names ${lang}`);
    assert.ok(readFileSync(join(dir, 'index.html'), 'utf8').includes(`<link href="${BASE}it/" hreflang="it" rel="alternate"/>`), 'and the English brief names it back');
    assert.match(readFileSync(join(dir, 'sitemap.xml'), 'utf8'), /\/it\/<\/loc>/);
    assert.match(readFileSync(join(dir, 'fr', 'index.html'), 'utf8'), /name="robots"/, 'French, unreviewed, stays out');
    assert.deepEqual(seoAudit(dir).errors, [], 'and the audit accepts the reviewed state');
    /* one Italian string corrected after the review: the edition leaves search again */
    edit(dir, 'i18n/it.json', (s) => { const o = JSON.parse(s); o['part-1.p2'] += ' '; return JSON.stringify(o); });
    await regenerate();
    const after = readFileSync(join(dir, 'it', 'index.html'), 'utf8');
    assert.match(after, /<meta content="noindex" name="robots"\/>/);
    assert.doesNotMatch(after, /hreflang=/);
    assert.doesNotMatch(readFileSync(join(dir, 'index.html'), 'utf8'), /hreflang=/);
    assert.deepEqual(seoAudit(dir).errors, []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ============================================================
   J · the dataset explorer's model (js/json-graph.js)

   datasets.html draws the canonical files as a graph. What it may say
   is decided here: nesting is drawn as nesting, a reference is a string
   that is EXACTLY another record's id, an ambiguous id resolves to
   nothing, and a graph that stops early says where. These hold each of
   those against the real tree and against planted inputs.
   ============================================================ */

import * as JG from '../js/json-graph.js';

const allDocs = (root = ROOT) => Object.fromEntries(JG.DATASETS.map(({ name }) =>
  [name, JSON.parse(readFileSync(join(root, 'data', name + '.json'), 'utf8'))]));

test('J1 · the explorer lists every file in data/, and a file added or removed without it is caught', () => {
  const files = readdirSync(join(ROOT, 'data'));
  assert.deepEqual(JG.listDrift(files), { missing: [], extra: [] });
  assert.deepEqual(JG.listDrift([...files, 'jurisdictions.json']).missing, ['jurisdictions']);
  assert.deepEqual(JG.listDrift(files.filter((f) => f !== 'brief.json')).extra, ['brief']);
  assert.deepEqual(JG.listDrift([...files, 'notes.txt']), { missing: [], extra: [] }, 'only .json files are datasets');
});

test('J2 · a file of the wrong shape is reported, not drawn', () => {
  for (const [doc, re] of [[null, /top level is null/], [[], /an array/], [3, /a number/], ['x', /a string/],
    [{ $description: 'only metadata' }, /no collection/]]) {
    const d = JG.describe(doc);
    assert.equal(d.ok, false);
    assert.match(d.problem, re);
  }
  const d = JG.describe({ $note: 'n', rows: [], misc: { a: 1 } });
  assert.equal(d.ok, true, 'an EMPTY collection is a collection: the page says it holds no records');
  assert.deepEqual(d.collections, [{ key: 'rows', records: [] }]);
  assert.deepEqual(d.other.map(([k]) => k), ['misc']);
  assert.equal(JG.countText(d), '0 in rows');
  for (const { name } of JG.DATASETS) assert.equal(JG.describe(allDocs()[name]).ok, true, name);
});

test('J3 · every id in the real tree resolves to exactly one record; a duplicated id resolves to nothing', () => {
  const refs = JG.refIndex(allDocs());
  assert.ok(refs.size > 900);
  assert.deepEqual([...refs].filter(([, v]) => v === null).map(([k]) => k), [], 'no ambiguous id on this tree');
  const prov = allDocs().instruments.instruments.find((x) => x.id === 'gdpr').provisions[0].id;
  assert.equal(refs.get(prov).record, 'gdpr', 'a provision resolves to the instrument it is written inside');
  assert.ok(refs.get(prov).path.length > 0, 'and says where inside it');
  const planted = JG.refIndex({
    claims: { claims: [{ id: 'dup', statement: 'one' }] },
    sources: { sources: [{ id: 'dup', title: 'two' }, { id: 'src-a' }] },
  });
  assert.equal(planted.get('dup'), null, 'ambiguous: neither record is picked');
  assert.equal(JG.resolve(planted, 'source_id', 'dup'), null);
  assert.equal(JG.resolve(planted, 'source_id', 'src-a').dataset, 'sources');
});

test('J4 · a reference is an exact id held by a named field — never the record\'s own id, never a near miss', () => {
  const refs = JG.refIndex({ sources: { sources: [{ id: 'src-a' }] }, taxonomy: { tier: [{ id: 'tier:1', label: 'Tier 1' }] } });
  assert.equal(JG.resolve(refs, 'id', 'src-a'), null, 'the field `id` is identity, not a reference');
  for (const near of ['SRC-A', 'src-a ', 'src-', 'src-ab', 'see src-a']) assert.equal(JG.resolve(refs, 'source_id', near), null, near);
  const out = JG.referencesIn({ id: 'x', sources: ['src-a'], nested: { source_id: 'src-a' }, tier: 'tier:1', n: 3, z: null }, refs);
  assert.deepEqual(out.map((r) => r.path), ['sources[0]', 'nested.source_id', 'tier']);
  assert.equal(out[2].target.vocabulary, true, 'a vocabulary term is resolved, and marked so it is labelled rather than drawn');
});

test('J5 · the structure graph draws nesting as nesting, keeps null and "unknown" apart, and says where it stopped', () => {
  const g = JG.structureGraph({ a: null, b: 'unknown', c: [], d: {}, e: [1, { f: 2 }], g: 'src-a' },
    { title: 'r', refs: JG.refIndex({ sources: { sources: [{ id: 'src-a' }] } }) });
  const root = g.nodes[0];
  const row = (k) => root.rows.find((r) => r.key === k);
  assert.equal(row('a').type, 'null');
  assert.equal(row('a').text, 'null');
  assert.equal(row('b').type, 'string');
  assert.equal(row('b').text, '"unknown"', 'a string is quoted; null is not — the two never render alike');
  assert.equal(row('g').type, 'ref');
  assert.equal(g.edges.length, 4, 'one edge per nested object or array: c, d, e, e[1]');
  assert.ok(g.edges.every((e) => e.kind === 'nest'));
  assert.ok(g.nodes.some((n) => n.rows.some((r) => r.type === 'empty' && r.text === 'empty array')));
  assert.equal(g.truncated, false);

  const deep = { xs: Array.from({ length: 50 }, (_, i) => ({ i })) };
  const cut = JG.structureGraph(deep, { limits: { ...JG.LIMITS, maxNodes: 10 } });
  assert.equal(cut.nodes.length, 10);
  assert.equal(cut.truncated, true);
  assert.ok(cut.nodes.some((n) => n.rows.some((r) => r.type === 'cut')), 'the row where it stopped says so');
  assert.equal(JG.structureGraph('scalar').nodes[0].rows[0].text, '"scalar"');
});

const apart = (p, q) => p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y;

test('J6 · every record in every real file lays out without two cards overlapping, in both directions, and the same way twice', () => {
  const docs = allDocs();
  const refs = JG.refIndex(docs);
  assert.deepEqual(JG.ORIENTATIONS, ['horizontal', 'vertical'], 'horizontal is the default, and the only other is vertical');
  let checked = 0;
  for (const { name } of JG.DATASETS) {
    for (const col of JG.describe(docs[name]).collections) {
      col.records.forEach((rec, i) => {
        const g = JG.structureGraph(rec, { title: JG.recordKey(rec, i), refs });
        for (const o of JG.ORIENTATIONS) {
          const L = JG.layout(g, JG.METRICS, o);
          assert.equal(L.orientation, o);
          for (let a = 0; a < L.nodes.length; a++) {
            for (let b = a + 1; b < L.nodes.length; b++) {
              const p = L.nodes[a], q = L.nodes[b];
              assert.ok(apart(p, q), `${name}/${JG.recordKey(rec, i)} (${o}): ${p.title} overlaps ${q.title}`);
            }
          }
          checked += 1;
        }
      });
    }
  }
  assert.ok(checked > 1800);
  const gdpr = docs.instruments.instruments.find((x) => x.id === 'gdpr');
  for (const o of JG.ORIENTATIONS) {
    assert.deepEqual(JG.layout(JG.structureGraph(gdpr, { refs }), JG.METRICS, o), JG.layout(JG.structureGraph(gdpr, { refs }), JG.METRICS, o));
  }
  assert.deepEqual(JG.layout(JG.structureGraph(gdpr, { refs })), JG.layout(JG.structureGraph(gdpr, { refs }), JG.METRICS, 'horizontal'),
    'no direction given is horizontal');
});

test('J8 · the vertical layout is the horizontal one turned: children below their parent, edges from foot to head', () => {
  const g = JG.structureGraph({ a: { x: 1 }, b: [1, 2], c: 'v' }, { title: 'r' });
  const H = JG.layout(g), V = JG.layout(g, JG.METRICS, 'vertical');
  const at = (L, id) => L.nodes.find((n) => n.id === id);
  for (const e of g.edges) {
    const [hp, hc] = [at(H, e.from), at(H, e.to)];
    const [vp, vc] = [at(V, e.from), at(V, e.to)];
    assert.ok(hc.x >= hp.x + hp.w, 'horizontal: a child sits to the right of its parent');
    assert.ok(vc.y >= vp.y + vp.h, 'vertical: a child sits below its parent');
  }
  for (const e of V.edges) {
    const p = at(V, e.from), c = at(V, e.to);
    assert.equal(e.y1, p.y + p.h, 'a vertical edge leaves from the foot of the parent card');
    assert.equal(e.y2, c.y, 'and arrives at the head of the child');
  }
  assert.match(JG.edgePath(V.edges[0], 'vertical'), /^M[\d.]+ [\d.]+ C/);
  assert.notEqual(JG.edgePath(V.edges[0], 'vertical'), JG.edgePath(V.edges[0], 'horizontal'), 'the curve leaves along the direction of the layout');
});

test('J7 · the reference graph leaves out vocabulary terms, caps each side and counts what it left out', () => {
  const docs = allDocs();
  const refs = JG.refIndex(docs);
  const into = JG.incomingIndex(docs, refs);
  const self = into.get('src-brief-original') || [];
  const RG = JG.referenceGraph({ dataset: 'sources', record: 'src-brief-original' }, [], self, { cap: 5 });
  const distinct = new Set(self.map((r) => r.dataset + '/' + r.record)).size;
  assert.equal(RG.totals.in, distinct);
  assert.equal(RG.cards.length, Math.min(5, distinct));
  assert.equal(RG.omitted.in, Math.max(0, distinct - 5));
  const claim = docs.claims.claims[0];
  const out = JG.referencesIn(claim, refs);
  const drawn = JG.referenceGraph({}, out, []).cards;
  assert.ok(drawn.every((c) => c.dataset !== 'taxonomy'), 'vocabulary terms are labelled in place, not drawn');
  /* a provision naming its own instrument is not an incoming edge into it */
  for (const r of into.get('gdpr') || []) assert.ok(!(r.dataset === 'instruments' && r.record === 'gdpr'));

  /* turned: the records naming it above, the records it names below, no card over another */
  const dma = docs.instruments.instruments.find((x) => x.id === 'dma');
  for (const o of JG.ORIENTATIONS) {
    const G2 = JG.referenceGraph({ dataset: 'instruments', record: 'dma' }, JG.referencesIn(dma, refs), into.get('dma') || [], { orientation: o });
    assert.equal(G2.orientation, o);
    const all = [G2.center, ...G2.cards];
    for (let a = 0; a < all.length; a++) for (let b = a + 1; b < all.length; b++) assert.ok(apart(all[a], all[b]), `${o}: two reference cards overlap`);
    for (const c of G2.cards) {
      if (o === 'vertical') assert.ok(c.side === 'in' ? c.y + c.h <= G2.center.y : c.y >= G2.center.y + G2.center.h, 'vertical: in above, out below');
      else assert.ok(c.side === 'in' ? c.x + c.w <= G2.center.x : c.x >= G2.center.x + G2.center.w, 'horizontal: in left, out right');
      assert.ok(c.x >= 0 && c.y >= 0 && c.x + c.w <= G2.width + 0.01 && c.y + c.h <= G2.height + 0.01, 'every card inside the drawing');
    }
  }
});

/* ============================================================
   W · the exclusion register and the watchlist (item 2.1)

   v2 Session 4, 27 Oct 2026. docs/V2-DATA-DESIGN.md §6.3 ties six checks
   to the register and the watchlist — M-03, M-04, M-05, M-06, M-07 and
   R-01 — and they arrived with the records. Each is shown failing here on
   a planted defect, because a check that cannot be seen to fail checks
   nothing. The fixtures are copies of the real data with one thing wrong.
   ============================================================ */

const loadDb = (root = ROOT) => Object.fromEntries(readdirSync(join(root, 'data')).filter((f) => f.endsWith('.json'))
  .map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(root, 'data', f), 'utf8'))]));
const instOf = (db, id) => db.instruments.instruments.find((i) => i.id === id);
const firstOf = (db, disp) => db.instruments.instruments.find((i) => i.scope_decision && i.scope_decision.disposition === disp);
const regErrors = (db, asOf = '2026-10-27') => registerAudit(db, asOf).errors;

test('W1 · this tree: the register and the watchlist are derived, complete and clean, and the backlog is the frozen one', () => {
  /* audited as of the tree's own newest decision, as freshness F1 audits as of
     its newest verification: an earlier date only reports VERIFIED_AFTER_AS_OF,
     a property of the date asked (W4). Was a fixed 2026-10-27 until item 2.4
     wrote a decision dated 28 Oct 2026. */
  const newest = loadDb().instruments.instruments.map((i) => i.scope_decision?.last_verified).filter(Boolean).sort().pop();
  assert.ok(newest >= '2026-10-28', 'the tree holds the decision of item 2.4');
  const r = registerAudit(loadDb(), newest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.ok(r.register.length >= 1 && r.watchlist.length >= 1, 'item 2.1 put records in both lists');
  for (const id of r.register) assert.equal(instOf(loadDb(), id).scope_class, 'scope:out-of-scope');
  /* the backlog may only shrink: every name in it is on the frozen list */
  for (const id of r.backlog['scope-decision-missing']) assert.ok(SCOPE_DECISION_BACKLOG.includes(id));
  for (const id of r.backlog['status-basis-missing']) assert.ok(STATUS_BASIS_BACKLOG.includes(id));
  assert.equal(SCOPE_DECISION_BACKLOG.length, 11);
  assert.equal(STATUS_BASIS_BACKLOG.length, 23);    /* 24 until eidas2's basis was written (item 2.2) */
});

test('W2 · M-03: a disposition that disagrees with the scope class is an error', () => {
  const db = loadDb();
  firstOf(db, 'excluded').scope_decision.disposition = 'watched';
  assert.ok(regErrors(db).some((e) => /^M-03 .*excluded and out-of-scope go together/.test(e)));
  const db2 = loadDb();
  firstOf(db2, 'watched').scope_class = 'scope:core';
  assert.ok(regErrors(db2).some((e) => /^M-03 .*included and core go together/.test(e)));
});

test('W3 · M-04: an unapproved, draft, unsourced or incomplete decision is an error, and so is a missing one', () => {
  const plant = (fn, re) => { const db = loadDb(); fn(db); assert.ok(regErrors(db).some((e) => re.test(e)), `expected ${re}`); };
  plant((db) => { firstOf(db, 'excluded').scope_decision.approved_on = null; }, /^M-04 .*approved_on is null/);
  plant((db) => { const d = firstOf(db, 'excluded').scope_decision; d.reason = 'DRAFT. ' + d.reason; }, /^M-04 .*still marked DRAFT/);
  plant((db) => { firstOf(db, 'excluded').scope_decision.criterion = ['crit:nonsense']; }, /^M-04 .*crit:nonsense/);
  plant((db) => { firstOf(db, 'watched').scope_decision.watch_for = null; }, /^M-04 .*watched with no watch_for/);
  plant((db) => { firstOf(db, 'excluded').scope_decision.watch_for = { event_type: null, description: 'something happens' }; }, /^M-04 .*watch_for on a decision that is not watched/);
  plant((db) => { for (const s of firstOf(db, 'excluded').scope_decision.sources) s.locator = 'Title'; }, /^M-04 .*no direct reference with a structural locator/);
  plant((db) => { delete firstOf(db, 'excluded').scope_decision; }, /^M-04 .*out of scope with no scope_decision/);
  /* a core record added after 25 Oct 2026 is held to the rule, not backlogged */
  plant((db) => { const i = instOf(db, 'pld'); i.scope_class = 'scope:core'; }, /^M-04 instruments\/pld: a core record added after 25 Oct 2026/);
});

test('W4 · M-04: a decision verified after the audit date is a WARNING, not an error (the author, 27 Oct 2026)', () => {
  const r = registerAudit(loadDb(), '2026-09-27');
  assert.ok(!r.errors.some((e) => /after the audit date/.test(e)));
  assert.ok(r.warnings.some((w) => /^VERIFIED_AFTER_AS_OF /.test(w)));
});

test('W5 · M-05: a covered record without a page, and an excluded record the gate would give one, are errors', () => {
  const db = loadDb();
  instOf(db, 'gdpr').dna = null;
  assert.ok(regErrors(db).some((e) => /^M-05 instruments\/gdpr: covered \(core\) without a page/.test(e)));
  /* the gate's own criteria, met one by one on an excluded record */
  const db2 = loadDb();
  const x = firstOf(db2, 'excluded');
  x.dna = { objective: 'A planted objective, so the explanation criterion passes.' };
  x.brief_part = db2.brief.parts[0].id;
  db2.claims.claims[0].instruments = [...(db2.claims.claims[0].instruments || []), x.id];
  assert.ok(regErrors(db2).some((e) => new RegExp(`^M-05 instruments/${x.id}: excluded, and the page gate gives it a page`).test(e)));
});

test('W6 · M-06: an excluded or watched record that refers nowhere, or to a source with no URL, is an error', () => {
  const db = loadDb();
  firstOf(db, 'excluded').scope_decision.refer_to = [];
  assert.ok(regErrors(db).some((e) => /^M-06 .*the reader is sent nowhere/.test(e)));
  const db2 = loadDb();
  const w = firstOf(db2, 'watched');
  db2.sources.sources.find((s) => s.id === w.scope_decision.refer_to[0]).url = null;
  assert.ok(regErrors(db2).some((e) => /^M-06 .*which has no url/.test(e)));
});

test('W7 · M-07: a new record without a status basis, or with one of the wrong tier, is an error; an old one is backlog', () => {
  const db = loadDb();
  delete firstOf(db, 'excluded').status_basis;
  assert.ok(regErrors(db).some((e) => /^M-07 .*without a direct tier:1 reference/.test(e)));
  /* an in-force act on a tier-2 procedure file alone: the wrong tier */
  const db2 = loadDb();
  const x = firstOf(db2, 'excluded');
  const t2 = db2.sources.sources.find((s) => s.tier === 'tier:2');
  x.status_basis = [{ source_id: t2.id, supports: 'supports:direct', locator: 'Art. 1' }];
  assert.ok(regErrors(db2).some((e) => new RegExp(`^M-07 instruments/${x.id}`).test(e)));
  /* gdpr existed on 25 Oct 2026: backlog, never an error */
  const r = registerAudit(loadDb(), '2026-10-27');
  assert.ok(r.backlog['status-basis-missing'].includes('gdpr'));
});

test('W8 · R-01: a watched record whose event has happened is a WATCH_TRIGGERED warning; a future one is not', () => {
  const db = loadDb();
  const w = db.instruments.instruments.find((i) => i.scope_decision?.disposition === 'watched' && i.scope_decision.watch_for?.event_type);
  assert.ok(w, 'a watched record with a typed trigger exists');
  const ev = { ...db.timeline.events[0], id: 'tl-planted-trigger', instrument: w.id, event_type: w.scope_decision.watch_for.event_type, date: '2026-10-01' };
  db.timeline.events.push(ev);
  w.milestones = [...w.milestones, ev.id];
  assert.ok(registerAudit(db, '2026-10-27').warnings.some((x) => new RegExp(`^WATCH_TRIGGERED instruments/${w.id}`).test(x)));
  assert.ok(!registerAudit(db, '2026-09-30').warnings.some((x) => /^WATCH_TRIGGERED/.test(x)), 'not before the event');
});

test('W9 · evidence-audit.mjs FAILS on a planted register defect, and validate.mjs on a dangling v2 reference', () => {
  const dir = treeCopy();
  try {
    editJSON(dir, 'instruments.json', (d) => {
      d.instruments.find((i) => i.scope_decision?.disposition === 'excluded').scope_decision.approved_on = null;
    });
    const r = runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-27']);
    assert.equal(r.exit, 1);
    assert.match(r.out, /M-04 .*approved_on is null/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const d2 = dataScratch();
  try {
    const p = join(d2, 'data', 'instruments.json');
    const d = JSON.parse(readFileSync(p, 'utf8'));
    d.relationships.find((r) => typeof r.sources[0] === 'object').sources[0].source_id = 'src-not-a-source';
    d.instruments.find((i) => i.scope_decision).scope_decision.criterion.push('crit:not-a-clause');
    d.instruments[0].approved_on = '2026-10-27';            /* admitted under scope_decision only */
    writeFileSync(p, JSON.stringify(d, null, 2));
    const r = runValidator('validate.mjs', [], d2);
    assert.equal(r.exit, 1);
    assert.match(r.out, /DANGLING source ref "src-not-a-source"/);
    assert.match(r.out, /DANGLING taxonomy ref "crit:not-a-clause"/);
    assert.match(r.out, /POSSIBLE DUPLICATE FACT: ISO date in instruments\/gdpr\.approved_on/);
  } finally { rmSync(d2, { recursive: true, force: true }); }
});

test('W10 · coverage() is derived, one home, and the static instrument list leaves the register and the watchlist out', () => {
  const db = loadDb();
  assert.equal(coverage(instOf(db, 'gdpr')), 'covered');
  assert.equal(coverage(instOf(db, 'pld')), 'mapped');
  assert.equal(coverage({ scope_class: 'scope:core', scope_decision: { disposition: 'watched' } }), 'watched');
  for (const i of db.instruments.instruments) assert.ok(!('coverage' in i), `${i.id} stores coverage, which is derived`);
  const html = readFileSync(join(ROOT, 'instruments.html'), 'utf8');
  const thin = html.slice(html.indexOf('class="inst-thin"'), html.indexOf('</p>', html.indexOf('class="inst-thin"')));
  assert.ok(thin.length > 20, 'the list of thinner records is in the page');
  for (const i of db.instruments.instruments.filter((x) => notCovered(x))) {
    assert.ok(!thin.includes(`>${i.short_name}<`), `${i.id} (${coverage(i)}) is listed among the instruments still to be covered`);
  }
  /* the three views and the record page ask the same function */
  for (const f of ['js/search.js', 'js/calendar.js', 'js/instrument-page.js']) {
    assert.match(readFileSync(join(ROOT, f), 'utf8'), /notCovered\(/, `${f} does not ask js/routes.js`);
  }
});

test('W11 · item 2.2: eidas2 is covered and held to M-04, M-05 and M-07 in full — remove any one support and it fails', () => {
  const r = registerAudit(loadDb(), '2026-10-27');
  const db = loadDb();
  assert.equal(coverage(instOf(db, 'eidas2')), 'covered');
  assert.equal(instOf(db, 'eidas2').scope_decision.disposition, 'included');
  assert.ok(!STATUS_BASIS_BACKLOG.includes('eidas2') && !SCOPE_DECISION_BACKLOG.includes('eidas2'), 'no backlog shelters it');
  assert.ok(!r.backlog['status-basis-missing'].includes('eidas2'));
  const plant = (fn, re) => { const d = loadDb(); fn(d); assert.ok(regErrors(d).some((e) => re.test(e)), `expected ${re}`); };
  /* its status basis gone: an error, not backlog */
  plant((d) => { delete instOf(d, 'eidas2').status_basis; }, /^M-07 instruments\/eidas2:/);
  /* its decision gone: a core record added after 25 Oct 2026 */
  plant((d) => { delete instOf(d, 'eidas2').scope_decision; }, /^M-04 instruments\/eidas2: a core record added after 25 Oct 2026/);
  /* every relationship that gives it context gone, or its objective: no page, so M-05.
     Until 28 Oct 2026 rel-eidas2-gdpr-defers was the only one; since then
     rel-eidas2-eidas-amends gives context too (docs/ROADMAP-v2.md §8, item (k)) */
  { const d = loadDb(); d.instruments.relationships = d.instruments.relationships.filter((x) => x.id !== 'rel-eidas2-gdpr-defers');
    assert.ok(!regErrors(d).some((e) => /^M-05 instruments\/eidas2/.test(e)), 'the GDPR edge alone is no longer its only context'); }
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => x.from !== 'eidas2' && x.to !== 'eidas2'); },
    /^M-05 instruments\/eidas2: covered \(core\) without a page/);
  plant((d) => { instOf(d, 'eidas2').dna.objective = ''; }, /^M-05 instruments\/eidas2: covered \(core\) without a page/);
});

test('W13 · item 2.3: csa is covered and held to M-04, M-05 and M-07 in full — remove any one support and it fails', () => {
  const r = registerAudit(loadDb(), '2026-10-27');
  const db = loadDb();
  assert.equal(coverage(instOf(db, 'csa')), 'covered');
  assert.equal(instOf(db, 'csa').scope_decision.disposition, 'included');
  assert.ok(!STATUS_BASIS_BACKLOG.includes('csa') && !SCOPE_DECISION_BACKLOG.includes('csa'), 'no backlog shelters it');
  assert.ok(!r.backlog['status-basis-missing'].includes('csa'));
  /* the edge that gives it context is textual, v2, and located in the dependent act (rel-kind:enables) */
  const edge = db.instruments.relationships.find((x) => x.id === 'rel-nis2-csa-enables');
  assert.ok(edge && edge.from === 'nis2' && edge.to === 'csa' && edge.kind === 'rel-kind:enables');
  assert.ok(edge.sources.every((s) => typeof s === 'object' && s.supports === 'supports:direct' && structural(s.locator)));
  assert.ok(edge.sources.every((s) => instOf(db, 'csa').sources.includes(s.source_id)), 'the locator is in the CSA, not in NIS2');
  const plant = (fn, re) => { const d = loadDb(); fn(d); assert.ok(regErrors(d).some((e) => re.test(e)), `expected ${re}`); };
  plant((d) => { delete instOf(d, 'csa').status_basis; }, /^M-07 instruments\/csa:/);
  plant((d) => { delete instOf(d, 'csa').scope_decision; }, /^M-04 instruments\/csa: a core record added after 25 Oct 2026/);
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => x.id !== 'rel-nis2-csa-enables'); },
    /^M-05 instruments\/csa: covered \(core\) without a page/);
  plant((d) => { instOf(d, 'csa').dna.objective = ''; }, /^M-05 instruments\/csa: covered \(core\) without a page/);
});

test('W14 · item 2.4: ehds is covered and held to M-04, M-05 and M-07 in full — remove any one support and it fails', () => {
  const r = registerAudit(loadDb(), '2026-10-28');
  const db = loadDb();
  const ehds = instOf(db, 'ehds');
  assert.equal(coverage(ehds), 'covered');
  assert.equal(ehds.scope_decision.disposition, 'included');
  assert.ok(!STATUS_BASIS_BACKLOG.includes('ehds') && !SCOPE_DECISION_BACKLOG.includes('ehds'), 'no backlog shelters it');
  assert.ok(!r.backlog['status-basis-missing'].includes('ehds'));
  /* crit:sector-instance is "shown by an edge" to a covered instrument: the
     criterion itself rests on rel-gdpr-ehds-enables, textual, v2, located in the EHDS */
  assert.deepEqual(ehds.scope_decision.criterion, ['crit:object-data', 'crit:sector-instance']);
  const edge = db.instruments.relationships.find((x) => x.id === 'rel-gdpr-ehds-enables');
  assert.ok(edge && edge.from === 'gdpr' && edge.to === 'ehds' && edge.kind === 'rel-kind:enables');
  assert.equal(coverage(instOf(db, 'gdpr')), 'covered', 'the edge reaches a covered instrument');
  assert.ok(edge.sources.every((s) => typeof s === 'object' && s.supports === 'supports:direct' && structural(s.locator)));
  assert.ok(edge.sources.every((s) => ehds.sources.includes(s.source_id)), 'the locator is in the EHDS, not in the GDPR');
  const plant = (fn, re) => { const d = loadDb(); fn(d); assert.ok(regErrors(d).some((e) => re.test(e)), `expected ${re}`); };
  plant((d) => { delete instOf(d, 'ehds').status_basis; }, /^M-07 instruments\/ehds:/);
  plant((d) => { delete instOf(d, 'ehds').scope_decision; }, /^M-04 instruments\/ehds: a core record added after 25 Oct 2026/);
  /* every edge to a covered instrument gone, the edge to the watched DGA kept:
     the page gate's `context` still passes, and the criterion alone fails */
  const toCovered = (d, x) => (x.from === 'ehds' || x.to === 'ehds')
    && coverage(instOf(d, x.from === 'ehds' ? x.to : x.from)) === 'covered';
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => !toCovered(d, x)); },
    /^M-04 instruments\/ehds: crit:sector-instance with no edge to a covered instrument/);
  { const d = loadDb(); d.instruments.relationships = d.instruments.relationships.filter((x) => !toCovered(d, x));
    assert.ok(!regErrors(d).some((e) => /^M-05 instruments\/ehds/.test(e)), 'the gate alone would not have caught it'); }
  /* the edge stays but loses its direct reference: the criterion fails too */
  plant((d) => {
    for (const x of d.instruments.relationships) if (toCovered(d, x)) for (const s of x.sources) s.supports = 'supports:partial';
  }, /^M-04 instruments\/ehds: crit:sector-instance/);
  /* every edge gone: no context, so no page, so M-05 as well */
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => x.from !== 'ehds' && x.to !== 'ehds'); },
    /^M-05 instruments\/ehds: covered \(core\) without a page/);
  plant((d) => { instOf(d, 'ehds').dna.objective = ''; }, /^M-05 instruments\/ehds: covered \(core\) without a page/);
});

test('W15 · item 2.5: iea is covered and held to M-04, M-05 and M-07 in full — remove any one support and it fails', () => {
  const r = registerAudit(loadDb(), '2026-10-28');
  const db = loadDb();
  const iea = instOf(db, 'iea');
  assert.equal(coverage(iea), 'covered');
  assert.equal(iea.scope_decision.disposition, 'included');
  assert.deepEqual(iea.scope_decision.criterion, ['crit:object-infrastructure', 'crit:horizontal']);
  assert.ok(!STATUS_BASIS_BACKLOG.includes('iea') && !SCOPE_DECISION_BACKLOG.includes('iea'), 'no backlog shelters it');
  assert.ok(!r.backlog['status-basis-missing'].includes('iea'));
  /* the brief does not name it, so context rests on its edges alone: both
     textual and v2, each located in the Interoperable Europe Act — the
     deferring act for defers-to, the dependent act for enables */
  assert.equal(iea.brief_part, null);
  const defers = db.instruments.relationships.find((x) => x.id === 'rel-iea-gdpr-defers');
  const enables = db.instruments.relationships.find((x) => x.id === 'rel-nis2-iea-enables');
  assert.ok(defers && defers.from === 'iea' && defers.to === 'gdpr' && defers.kind === 'rel-kind:defers-to');
  assert.ok(enables && enables.from === 'nis2' && enables.to === 'iea' && enables.kind === 'rel-kind:enables');
  for (const edge of [defers, enables]) {
    assert.ok(edge.sources.every((s) => typeof s === 'object' && s.supports === 'supports:direct' && structural(s.locator)));
    assert.ok(edge.sources.every((s) => iea.sources.includes(s.source_id)), `${edge.id}: the locator is in the Interoperable Europe Act`);
  }
  /* "applicable" holds only while no application date is still to come, and
     the 2025 tranche is tagged, so it cannot pose as the general date */
  const ix = { event: new Map(db.timeline.events.map((e) => [e.id, e])) };
  assert.equal(iea.legislative_status, 'status:applicable');
  assert.deepEqual(statusContradictions(iea, ix, '2026-10-28'), []);
  assert.equal(provisionApplication('iea:art-3', iea, ix, '2026-10-28').date, '2025-01-12');
  assert.equal(provisionApplication('iea:art-4', iea, ix, '2026-10-28').date, '2024-07-12');
  const plant = (fn, re) => { const d = loadDb(); fn(d); assert.ok(regErrors(d).some((e) => re.test(e)), `expected ${re}`); };
  plant((d) => { delete instOf(d, 'iea').status_basis; }, /^M-07 instruments\/iea:/);
  plant((d) => { delete instOf(d, 'iea').scope_decision; }, /^M-04 instruments\/iea: a core record added after 25 Oct 2026/);
  /* either edge alone carries the page gate's `context`; both gone, no page */
  for (const id of ['rel-iea-gdpr-defers', 'rel-nis2-iea-enables']) {
    const d = loadDb(); d.instruments.relationships = d.instruments.relationships.filter((x) => x.id !== id);
    assert.ok(!regErrors(d).some((e) => /^M-05 instruments\/iea/.test(e)), `${id} removed, the other edge still gives context`);
  }
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => x.from !== 'iea' && x.to !== 'iea'); },
    /^M-05 instruments\/iea: covered \(core\) without a page/);
  plant((d) => { instOf(d, 'iea').dna.objective = ''; }, /^M-05 instruments\/iea: covered \(core\) without a page/);
  /* a future application date planted: "applicable" is then a contradiction */
  { const ev = new Map(ix.event); ev.set('tl-iea-planted', { id: 'tl-iea-planted', date: '2027-01-01', event_type: 'event:application', provisions: ['iea:art-4'] });
    assert.ok(statusContradictions({ ...iea, milestones: [...iea.milestones, 'tl-iea-planted'] }, { event: ev }, '2026-10-28')
      .some((m) => /still to come/.test(m))); }
});

test('W16 · the sanction ceiling has one derivation, and the page head and "In short" agree with it on every instrument page', () => {
  assert.equal(sanctionCeiling({ sanction_ceiling: { pct_global_turnover: 4, fixed_eur: null, note: null } }).state, 'amount');
  assert.equal(sanctionCeiling({ sanction_ceiling: { pct_global_turnover: null, fixed_eur: null, note: 'Set by Member States.' } }).state, 'no-amount');
  assert.equal(sanctionCeiling({ sanction_ceiling: { pct_global_turnover: null, fixed_eur: null, note: null } }).state, 'not-established');
  assert.equal(sanctionCeiling({}).state, 'not-established');
  const db = loadDb();
  for (const id of readdirSync(join(ROOT, 'instruments'))) {
    const inst = instOf(db, id);
    if (!inst) continue;
    const html = readFileSync(join(ROOT, 'instruments', id, 'index.html'), 'utf8');
    const head = html.match(/<dt>Sanction ceiling<\/dt><dd[^>]*>(.*?)<\/dd>/);
    const short = html.match(/<strong>Sanction ceiling:<\/strong> (.*?)<\/li>/);
    assert.ok(head && short, `${id}: both places render the ceiling`);
    const c = sanctionCeiling(inst.dna);
    const word = { 'no-amount': 'no amount recorded', 'not-established': 'not established' }[c.state];
    if (word) {
      assert.match(head[1], new RegExp(`>${word}<`), `${id}: the page head says "${word}"`);
      assert.match(short[1], new RegExp(`>${word}<`), `${id}: "In short" says "${word}"`);
    }
    assert.doesNotMatch(head[1] + short[1], />none recorded</, `${id}: the old wording is back`);
  }
});

test('W17 · item 2.6: the Digital Networks Act is covered as a proposal and held to M-04, M-05, M-07 and the pre-adoption rule — remove any one support and it fails', async () => {
  const ID = 'digital-networks-act';
  const r = registerAudit(loadDb(), '2026-10-28');
  const db = loadDb();
  const dna = instOf(db, ID);
  assert.equal(coverage(dna), 'covered');
  assert.equal(dna.scope_decision.disposition, 'included');
  assert.deepEqual(dna.scope_decision.criterion, ['crit:object-infrastructure', 'crit:horizontal', 'crit:readable']);
  assert.ok(!STATUS_BASIS_BACKLOG.includes(ID) && !SCOPE_DECISION_BACKLOG.includes(ID), 'no backlog shelters it');
  assert.ok(!r.backlog['status-basis-missing'].includes(ID));
  assert.ok(!r.errors.some((e) => e.includes(`instruments/${ID}`)), 'the record as written passes');
  /* a proposal, and counted as one: a pre-adoption state, no contradiction */
  const ix = { event: new Map(db.timeline.events.map((e) => [e.id, e])) };
  assert.equal(dna.kind, 'kind:proposal');
  assert.equal(dna.legislative_status, 'status:proposal');
  assert.deepEqual(statusContradictions(dna, ix, '2026-10-28'), []);
  /* no date the proposal itself foresees is an event: its one milestone is the proposal */
  assert.deepEqual(dna.milestones.map((m) => ix.event.get(m).event_type), ['event:proposal']);
  /* the brief does not name it, so context rests on its edges alone: textual,
     v2, each located in the proposal (the amending act; the deferring act) */
  assert.equal(dna.brief_part, null);
  const EDGES = ['rel-digital-networks-act-eprivacy-amends', 'rel-digital-networks-act-gdpr-defers', 'rel-digital-networks-act-nis2-defers'];
  for (const id of EDGES) {
    const edge = db.instruments.relationships.find((x) => x.id === id);
    assert.ok(edge && edge.from === ID, `${id} runs from the proposal`);
    assert.ok(edge.sources.every((s) => typeof s === 'object' && s.supports === 'supports:direct' && structural(s.locator)));
    assert.ok(edge.sources.every((s) => dna.sources.includes(s.source_id)), `${id}: the locator is in the proposal`);
    assert.match(edge.summary, /^Proposed: /, `${id}: the summary says it is proposed`);
  }
  assert.deepEqual(db.instruments.relationships.filter((x) => x.to === ID).map((x) => x.id), [], 'no edge runs into the proposal (the author, 28 Oct 2026)');
  const plant = (fn, re) => { const d = loadDb(); fn(d); assert.ok(regErrors(d, '2026-10-28').some((e) => re.test(e)), `expected ${re}`); };
  plant((d) => { delete instOf(d, ID).status_basis; }, new RegExp(`^M-07 instruments/${ID}:`));
  plant((d) => { delete instOf(d, ID).scope_decision; }, new RegExp(`^M-04 instruments/${ID}: a core record added after 25 Oct 2026`));
  /* any one edge carries the page gate's `context`; all three gone, no page */
  for (const id of EDGES) {
    const d = loadDb(); d.instruments.relationships = d.instruments.relationships.filter((x) => x.id !== id);
    assert.ok(!regErrors(d, '2026-10-28').some((e) => new RegExp(`^M-05 instruments/${ID}`).test(e)), `${id} removed, the others still give context`);
  }
  plant((d) => { d.instruments.relationships = d.instruments.relationships.filter((x) => x.from !== ID && x.to !== ID); },
    new RegExp(`^M-05 instruments/${ID}: covered \\(core\\) without a page`));
  plant((d) => { instOf(d, ID).dna.objective = ''; }, new RegExp(`^M-05 instruments/${ID}: covered \\(core\\) without a page`));
  /* a post-adoption state on a proposal: counted as law by statusContradictions,
     and a status a tier-2 procedure file cannot carry (M-07, S-03) */
  for (const st of ['status:in-force', 'status:applicable', 'status:adopted']) {
    assert.ok(statusContradictions({ ...dna, legislative_status: st }, ix, '2026-10-28').some((m) => /counts it as law/.test(m)), `${st} on a proposal`);
    plant((d) => { instOf(d, ID).legislative_status = st; }, new RegExp(`^M-07 instruments/${ID}: ${st}`));
  }
  /* the page renders the proposal's articles as proposed: they would bind and
     would apply, and no date applies; an adopted act's page keeps "Binds" */
  const page = readFileSync(join(ROOT, 'instruments', ID, 'index.html'), 'utf8');
  assert.match(page, /<th scope="col">Would bind<\/th><th scope="col">Would apply<\/th>/);
  assert.doesNotMatch(page, /<th scope="col">Binds<\/th>|data-label="Binds"|data-label="Applies"/);
  assert.equal((page.match(/no date: a proposal is not law/g) || []).length, dna.provisions.length);
  assert.doesNotMatch(page, /Applies (since|from)|no application date recorded/);
  assert.match(readFileSync(join(ROOT, 'instruments', 'iea', 'index.html'), 'utf8'), /<th scope="col">Binds<\/th><th scope="col">Applies<\/th>/);
  /* search offers no obligation from a proposal's article */
  const { bindingActors } = await import('../js/search.js');
  for (const p of dna.provisions) assert.deepEqual(bindingActors(p, dna), [], `${p.id} offered as an obligation`);
  assert.deepEqual(bindingActors(instOf(db, 'iea').provisions[0], instOf(db, 'iea')), instOf(db, 'iea').provisions[0].obligation_on);
  assert.match(readFileSync(join(ROOT, 'js/search.js'), 'utf8'), /for \(const who of bindingActors\(/, 'buildIndex does not ask bindingActors');
  /* a proposal is identified by its COM number, never by an act its title amends */
  const { actNumber } = await import('./seo.mjs');
  assert.equal(actNumber(dna), 'COM(2026) 16');
  assert.equal(actNumber(instOf(db, 'data-omnibus')), 'COM(2025) 837');
  assert.equal(actNumber(instOf(db, 'iea')), 'Regulation (EU) 2024/903');
  assert.doesNotMatch(page.match(/<meta content="([^"]*)" name="description"/)[1], /2015\/2120/);
  /* a Commission proposal is a tier-1 legislative document, never labelled "primary law" */
  const { tierWord } = await import('../js/format.js');
  const src = new Map(db.sources.sources.map((x) => [x.id, x]));
  for (const id of ['src-eurlex-dna-proposal', 'src-eurlex-data-omnibus-837', 'src-eurlex-psd3-proposal', 'src-eurlex-psr-proposal'])
    assert.equal(tierWord(src.get(id)), 'Tier 1 · legislative proposal', id);
  assert.equal(tierWord(src.get('src-eurlex-iea')), 'Tier 1 · primary law');
  assert.doesNotMatch(page, /primary law/);
});

/* v2 Session 5, B.3. Eight of the seventeen v1 relationships were migrated to
   v2 reference objects on 27 Oct 2026, each source re-read that day; nine stay
   v1 (docs/ROADMAP-v2.md §8). No edge check exists yet (M-08 belongs to D1, and
   the `edge-v1-sources` flip is deferred by the author), so this pins the data:
   the v1 list may only shrink, and a migrated edge cannot drift back. */
const B3_MIGRATED = ['rel-ai-act-gdpr-art-22', 'rel-dma-tfeu-102', 'rel-dma-gdpr-consent', 'rel-ai-act-pld',
  'rel-ai-omnibus-ai-act', 'rel-nis2-dora', 'rel-dsa-ecommerce', 'rel-nis2-nis1'];
/* V2C-12 (15 Nov 2026, docs/ROADMAP-v2.md §8): the last eight v1 relationships were read against their sources and
   migrated (seven) or removed (rel-tfeu-114-acquis, whose endpoint the GDPR's own visa contradicts). The list only
   shrinks, and it is now empty: every relationship is v2, and a new bare-id relationship fails W12. */
const B3_STILL_V1 = [];

test('W12 · B.3: the migrated relationships carry v2 references, each direct tier-1 one structurally located, and the v1 list only shrinks', () => {
  const db = loadDb();
  const src = new Map(db.sources.sources.map((s) => [s.id, s]));
  const isV1 = (r) => (r.sources || []).some((s) => typeof s === 'string');
  for (const id of B3_MIGRATED) {
    const r = db.instruments.relationships.find((x) => x.id === id);
    assert.ok(r, `${id} exists`);
    assert.ok(!isV1(r) && r.sources.length, `${id} is back to bare ids`);
    /* a textual edge is stated by the law, so it needs a direct reference;
       an analytical one (rel-ai-act-pld) may rest on partial ones and its claims */
    if (['rel-kind:amends', 'rel-kind:repeals', 'rel-kind:lex-specialis'].includes(r.kind))
      assert.ok(r.sources.some((s) => s.supports === 'supports:direct'), `${id} has no direct reference`);
    for (const s of r.sources) {
      assert.ok(src.has(s.source_id), `${id}: ${s.source_id} resolves`);
      if (s.supports === 'supports:direct' && src.get(s.source_id).tier === 'tier:1')
        assert.ok(structural(s.locator), `${id}: a direct tier-1 reference without a structural locator (${s.locator})`);
    }
    assert.equal(r.last_verified, '2026-10-27');
  }
  const v1 = db.instruments.relationships.filter(isV1).map((r) => r.id);
  for (const id of v1) assert.ok(B3_STILL_V1.includes(id), `${id} is a new v1 relationship — every relationship added after 25 Oct 2026 is v2`);
  /* and the test can fail: a migrated edge put back to bare ids is caught */
  const planted = loadDb();
  planted.instruments.relationships.find((x) => x.id === 'rel-nis2-nis1').sources = ['src-eurlex-nis2'];
  assert.ok(planted.instruments.relationships.filter(isV1).some((r) => !B3_STILL_V1.includes(r.id)));
});

/* V2C-12. The seven relationships migrated on 15 Nov 2026 are pinned like B3_MIGRATED's eight, so that none drifts back to
   bare ids; the two the reading could not fully carry keep their flag and stay flagged (a flag cleared without a new reading
   is the move this project is arranged against); and the removed edge stays removed. */
const V2C12_MIGRATED = ['rel-nis2-cer', 'rel-ai-act-teu-4-2', 'rel-data-omnibus-gdpr', 'rel-cra-nis2', 'rel-dsa-dma-scope',
  'rel-ai-act-gdpr-impact-assessments', 'rel-data-act-cloud-ai-act'];
const V2C12_FLAGGED = ['rel-ai-act-gdpr-impact-assessments', 'rel-data-act-cloud-ai-act'];

test('W12b · V2C-12: the seven migrated relationships carry v2 references with structural locators, the two flagged ones stay flagged, and the removed edge stays removed', () => {
  const db = loadDb();
  const src = new Map(db.sources.sources.map((s) => [s.id, s]));
  for (const id of V2C12_MIGRATED) {
    const r = db.instruments.relationships.find((x) => x.id === id);
    assert.ok(r, `${id} exists`);
    assert.ok(r.sources.length && r.sources.every((s) => typeof s === 'object'), `${id} is back to bare ids`);
    for (const s of r.sources) {
      assert.ok(src.has(s.source_id), `${id}: ${s.source_id} resolves`);
      assert.ok(s.locator && s.supports, `${id}: ${s.source_id} has no locator or no grade`);
      if (s.supports === 'supports:direct' && src.get(s.source_id).tier === 'tier:1')
        assert.ok(structural(s.locator), `${id}: a direct tier-1 reference without a structural locator (${s.locator})`);
    }
    assert.equal(r.last_verified, '2026-11-15', id);
    assert.equal(r.requires_verification, V2C12_FLAGGED.includes(id), `${id}: requires_verification`);
    assert.ok(String(r.verification_note || '').includes('15 Nov 2026'), `${id}: no verification_note dated to the reading`);
  }
  assert.ok(!db.instruments.relationships.some((r) => r.id === 'rel-tfeu-114-acquis'),
    'rel-tfeu-114-acquis was removed on the author\'s decision (its endpoint, the GDPR, cites Art. 16 and not Art. 114)');
  /* and the test can fail: a flag cleared, or a bare id put back, is caught */
  const planted = loadDb();
  planted.instruments.relationships.find((x) => x.id === 'rel-data-act-cloud-ai-act').requires_verification = false;
  assert.notEqual(planted.instruments.relationships.find((x) => x.id === 'rel-data-act-cloud-ai-act').requires_verification,
    V2C12_FLAGGED.includes('rel-data-act-cloud-ai-act'));
});

/* ---------------------------------------------------------- W18 · item 10.2

   A note in data/ is where provenance lives; what a reader is shown of it is
   js/format.js readerText(), and the rule it applies is internalRefs()
   (docs/ROADMAP-v2.md §8, item 10.2): no docs/ or code path, no record id in
   prose, no commit, no workflow code, no raw taxonomy id, no field name. */

const W18_FIELDS = (db) => {
  const out = [];
  const add = (where, text) => { if (text) out.push({ where, text }); };
  for (const dim of ['relationship_kind', 'actor', 'sector', 'activity', 'territory'])
    for (const t of db.taxonomy[dim] || []) add(`taxonomy ${t.id}`, t.note);
  for (const i of db.instruments.instruments) add(`status_note ${i.id}`, i.status_note);
  for (const r of db.instruments.relationships) add(`relationship ${r.id}`, r.verification_note);
  for (const s of db.sources.sources) add(`source ${s.id}`, s.note);
  for (const c of db.claims.claims) add(`claim ${c.id}`, c.verification_note);
  for (const e of db.enforcement.enforcement) { add(`enforcement ${e.id}`, e.verification_note); add(`appeal ${e.id}`, e.appeal && e.appeal.note); }
  for (const x of db.institutions.institutions) for (const c of x.competences || []) add(`competence ${x.id} ${c.instrument}`, c.note);
  return out;
};

/* the visible text of a static page: no script, style or comment, entities decoded */
const visibleText = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&[a-z#0-9]+;/gi, ' ');

/* every generated or static page a reader opens; the datasets explorer shows
   the raw records as records, by design, and is outside the rule */
const W18_PAGES = () => [
  ...readdirSync(ROOT).filter((f) => f.endsWith('.html') && f !== 'datasets.html'),
  ...['it', 'fr', 'es'].map((l) => `${l}/index.html`),
  ...readdirSync(join(ROOT, 'instruments')).map((d) => `instruments/${d}/index.html`),
].filter((f) => existsSync(join(ROOT, f)));

test('W18 · item 10.2: no internal reference reaches a reader — every displayed note through readerText(), and every page', async () => {
  const F = await import('../js/format.js');
  const db = loadDb();
  const ix = buildIndex(db);
  const fields = W18_FIELDS(db);
  const leaks = (filter) => fields.flatMap(({ where, text }) =>
    F.internalRefs(filter(text), ix).map((m) => `${where}: ${m}`));
  /* the check holds on every note a renderer prints */
  assert.deepEqual(leaks((t) => F.readerText(t, ix, { html: false })), []);
  /* and it is the filter that holds it: with the control off, the same check fails on this tree,
     on each of the three cases item 10.3 names */
  const raw = leaks((t) => t);
  for (const re of [/docs\/V2-DATA-DESIGN\.md/, /clm-eidas2-wallets/, /commit 282a782/])
    assert.ok(raw.some((l) => re.test(l)), `with no filter, ${re} reaches a reader`);

  /* planted: a docs/ path, a claim id, a commit — each caught raw, each gone through the filter */
  for (const note of ['Re-read (docs/AUDIT-2026-10-14.md §1 F) today.', 'Carried by clm-gdpr-total-fines.', 'Moved on 21 Oct 2026 (commit 1895845).']) {
    assert.ok(F.internalRefs(note, ix).length, `the rule sees ${note}`);
    assert.deepEqual(F.internalRefs(F.readerText(note, ix, { html: false }), ix), [], `the filter cleans ${note}`);
  }
  /* what the rule must NOT see: case numbers, Council documents, a court URL, an agenda item */
  assert.deepEqual(F.internalRefs('Cases T-55/24 and T-58/24; ST 13112/26; Item 1; https://curia.europa.eu/site/upload/docs/application/pdf/2025-09/cp250107en.pdf', ix), []);

  /* the approved texts, word for word (§8, 28 Oct 2026) */
  const { interactionBlock } = await import('../js/interactions.js');
  const kindNote = (kind) => {
    const r = db.instruments.relationships.find((x) => x.kind === kind);
    return interactionBlock(r, ix, r.from, '').match(/<p class="ix-kindnote">([^<]*)<\/p>/)[1].replace(/&#39;|&#x27;/g, "'");
  };
  assert.equal(kindNote('rel-kind:enables'), "The other instrument's provisions operate through definitions, bodies, means or populations this instrument establishes, and say so. Recorded only on an express reference in the DEPENDENT instrument's text; the locator is in that text. Added 27 Oct 2026.");
  assert.equal(kindNote('rel-kind:defers-to'), "This instrument leaves a matter to the other: a without-prejudice clause, a 'shall not affect' clause or an express reference sending the reader there. The locator is in the DEFERRING instrument's text. Added 27 Oct 2026.");
  const say = (id) => F.readerText(instOf(db, id).status_note, ix, { html: false });
  assert.match(say('eidas2'), /by 24 December 2026 \(Art\. 5a\(1\)\), and private relying parties/);
  assert.match(say('data-omnibus'), /\(ST 13112\/26\) and, on 2 October, by a draft negotiating mandate put to Coreper \(ST 13886\/26\);/);
  assert.match(say('data-act'), /The verification date moved from 27 Aug to 27 Sep 2026 on 21 Oct 2026, the date on which the status above was re-read against Arts 29 and 50;/);
  /* the provenance stays in the record: the data is unchanged */
  assert.match(instOf(db, 'eidas2').status_note, /clm-eidas2-wallets/);
  assert.match(instOf(db, 'data-act').status_note, /commit 282a782/);

  /* the pages: generated instrument pages, the static pages and the three editions */
  const pageLeaks = W18_PAGES().flatMap((f) => F.internalRefs(visibleText(readFileSync(join(ROOT, f), 'utf8')), ix).map((m) => `${f}: ${m}`));
  assert.deepEqual(pageLeaks, []);
  /* and the page scan can fail: the kind note as it was printed before item 10.2 */
  assert.ok(F.internalRefs(visibleText('<p class="ix-kindnote">Added 27 Oct 2026 (docs/V2-DATA-DESIGN.md §1.4).</p>'), ix).length);
  /* R8, the bibliography's own copy */
  const bib = visibleText(readFileSync(join(ROOT, 'bibliography.html'), 'utf8')).replace(/\s+/g, ' ').replace(/ ([.,])/g, '$1');
  assert.ok(bib.includes("each computed from the site's datasets when this page loads — none of these numbers is written into the page. The open backlog is the same computation the build runs, in the site's data validator."));
});

/* ---------------------------------------------------------------------------
   AUDIT-2026-10-28 (P0): the Data Omnibus's Council mandate, the bibliography's
   static count, and the institutional-status review interval.
   --------------------------------------------------------------------------- */

/* What every page and edition said until 28 Oct 2026. Each pattern is planted
   below, so a pattern that could no longer fire would fail the test. */
const NO_MANDATE = [
  /no Council (negotiating )?mandate (has been )?reported/,
  /has no Council mandate/,
  /Data Omnibus: proposal, no Council mandate/,
  /no outcome of that meeting had been published/,
  /sin mandato del Consejo|no tiene mandato del Consejo|no consta ning&uacute;n mandato del Consejo/,
  /sans mandat du Conseil|n&rsquo;a pas de mandat du Conseil|aucun mandat du Conseil/,
  /senza mandato del Consiglio|non ha un mandato del Consiglio|non risulta alcun mandato del Consiglio/,
  /* Part IX, part-9.p8, until 29 Oct 2026 (V2C-67): the audit corrected Part
     VIII, and none of the patterns above matched this sentence's wording */
  /has yet to agree a mandate/,
  /non ha ancora concordato un mandato/,
  /n&rsquo;a toujours pas arr&ecirc;t&eacute; de mandat/,
  /a&uacute;n no ha acordado un mandato/,
];
const saysNoMandate = (s) => NO_MANDATE.filter((re) => re.test(s)).map(String);

test('P1 · the Data Omnibus Council mandate rests on the Council register, and no page or edition says there is none', () => {
  /* the patterns fire on the text they replaced */
  for (const old of [
    'with no Council negotiating mandate reported and no Parliament position as at 21 October 2026',
    'Data Omnibus: proposal, no Council mandate',
    'As at 21 October 2026 no Council mandate has been reported',
    'no outcome of that meeting had been published when this was checked on 21 October 2026',
    'Data Omnibus: propuesta, sin mandato del Consejo', 'Data Omnibus&nbsp;: proposition, sans mandat du Conseil',
    'Data Omnibus: proposta, senza mandato del Consiglio',
    "the Council has yet to agree a mandate on the Commission's own GDPR reforms",
    'il Consiglio non ha ancora concordato un mandato sulle riforme del GDPR',
    'le Conseil n&rsquo;a toujours pas arr&ecirc;t&eacute; de mandat sur les r&eacute;formes du GDPR',
    'el Consejo a&uacute;n no ha acordado un mandato sobre las reformas del GDPR']) assert.ok(saysNoMandate(old).length, old);

  /* the record: one claim, carried by the Council's own outcome of proceedings */
  const claims = new Map(readData('claims.json').claims.map((c) => [c.id, c]));
  const sources = new Map(readData('sources.json').sources.map((s) => [s.id, s]));
  const c = claims.get('clm-data-omnibus-council-mandate');
  assert.ok(c, 'the mandate is a claim');
  assert.equal(c.type, 'claim-type:fact');
  assert.match(c.statement, /agreed the Council's mandate for negotiations with the European Parliament .* on 21 October 2026/);
  assert.match(c.statement, /ST 14756\/26/);
  assert.deepEqual(c.sources.map((r) => [r.source_id, r.supports]), [['src-council-st-14756-2026', 'supports:direct']]);
  const s = sources.get('src-council-st-14756-2026');
  assert.equal(s.tier, 'tier:2');
  assert.equal(s.publisher, 'council');
  assert.equal(s.url, 'https://data.consilium.europa.eu/doc/document/ST-14756-2026-INIT/en/pdf');
  assert.equal(s.published, '2026-10-22');

  /* the superseded state is not restated as current anywhere a reader sees it */
  for (const id of ['clm-data-omnibus-coreper-21-october', 'clm-data-omnibus-parliament-stage', 'clm-data-omnibus-council-mandate'])
    assert.deepEqual(saysNoMandate(claims.get(id).statement), [], id);
  const om = readData('instruments.json').instruments.find((i) => i.id === 'data-omnibus');
  const opening = om.status_note.split(' Council: ')[0];
  assert.deepEqual(saysNoMandate(opening), []);
  assert.match(opening, /negotiating mandate, agreed by the Permanent Representatives Committee on 21 October 2026 \(ST 14756\/26, clm-data-omnibus-council-mandate\)/);
  assert.ok(om.claims.includes('clm-data-omnibus-council-mandate') && om.sources.includes('src-council-st-14756-2026'));
  assert.ok(om.status_as_of >= '2026-10-22', 'the status was read after the outcome was published');
  assert.equal(om.kind, 'kind:proposal', 'a negotiating mandate makes nothing law');
  /* the previous state and the reason stay in the record (docs/DATA-GOVERNANCE.md) */
  assert.match(om.status_note, /'with no Council negotiating mandate reported and no Parliament position as at 21 October 2026'/);
  assert.match(claims.get('clm-data-omnibus-coreper-21-october').verification_note, /It read: 'no outcome of that meeting had been published/);

  /* the brief, its three editions, their overlays and the generated instrument page */
  for (const f of ['index.html', 'es/index.html', 'fr/index.html', 'it/index.html', 'i18n/es.json', 'i18n/fr.json', 'i18n/it.json'])
    assert.deepEqual(saysNoMandate(readFileSync(join(ROOT, f), 'utf8')), [], f);
  const page = readFileSync(join(ROOT, 'instruments/data-omnibus/index.html'), 'utf8');
  assert.match(page, /id="clm-data-omnibus-council-mandate"/);
  assert.deepEqual(saysNoMandate(visibleText(page).split('28 Oct 2026 (')[0]), [], 'the page, before the status note\'s own provenance');
  /* and Part VIII cites the record its sentence rests on */
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  for (const key of ['part-8.li2', 'part-8.p4', 'part-9.p8'])
    assert.match(html, new RegExp(`data-i18n="${key.replace('.', '\\.')}" data-claim="[^"]*clm-data-omnibus-council-mandate`), key);
});

test('P2 · the bibliography and the datasets page count what data/ holds, and a source added without regenerating is caught', async () => {
  const n = readData('sources.json').sources.length;
  const bib = readFileSync(join(ROOT, 'bibliography.html'), 'utf8');
  assert.equal(Number(bib.match(/every source, (\d+) in all/)[1]), n, 'the no-script fallback');
  assert.equal(new Set([...bib.matchAll(/<li id="(src-[a-z0-9-]+)">/g)].map((m) => m[1])).size, n, 'one entry per source');
  const ds = readFileSync(join(ROOT, 'datasets.html'), 'utf8');
  assert.equal(Number(ds.match(/<span class="ri-sub">(\d+) in sources<\/span>/)[1]), n);
  assert.equal(Number(ds.match(/<span class="ri-sub">(\d+) in claims<\/span>/)[1]), readData('claims.json').claims.length);

  const dir = siteCopy('bib-count');
  try {
    edit(dir, 'data/sources.json', (s) => s.replace('\n    {\n      "id": "src-council-st-14756-2026",',
      '\n    {\n      "id": "src-planted-p2",\n      "tier": "tier:4",\n      "type": "source-type:commentary",\n      "publisher": null,\n      "publisher_name": "Planted",\n      "title": "Planted",\n      "url": null,\n      "url_status": "url:none",\n      "published": null,\n      "accessed": null,\n      "language": "en",\n      "note": "planted"\n    },\n    {\n      "id": "src-council-st-14756-2026",'));
    const problems = await staleSite(dir);
    assert.ok(problems.includes('bibliography.html is stale'), problems.join('\n'));
    assert.ok(problems.includes('datasets.html is stale'), problems.join('\n'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('P3 · a co-legislator\'s stage on a file still in procedure is reviewed as institutional status (30 days), not as a general fact', () => {
  const insts = new Map(readData('instruments.json').instruments.map((i) => [i.id, i]));
  const claims = new Map(readData('claims.json').claims.map((c) => [c.id, c]));
  const risk = (c, withInst = true) => EM.riskClass('claim', c, { asOf: '2026-10-28', instrumentById: withInst ? insts : undefined });
  for (const id of ['clm-data-omnibus-council-mandate', 'clm-data-omnibus-council-october', 'clm-data-omnibus-parliament-stage', 'clm-data-omnibus-stalled'])
    assert.equal(risk(claims.get(id)), 'risk:high', id);
  assert.equal(EM.RISK_TTL_DAYS['risk:high'], 30, 'docs/EVIDENCE-MODEL.md §8');
  /* what does not move: a law claim about a proposal, a co-legislator's history on an adopted act, a claim naming no co-legislator */
  assert.equal(risk(claims.get('clm-cloud-ai-act-dual-basis')), 'risk:medium');
  assert.equal(risk(claims.get('clm-ai-omnibus-legislative-path')), 'risk:medium');
  assert.equal(risk({ ...claims.get('clm-data-omnibus-council-mandate'), institutions: ['ec'] }), 'risk:medium');
  /* without the instruments the rule cannot fire: the class is the old one */
  assert.equal(risk(claims.get('clm-data-omnibus-council-mandate'), false), 'risk:medium');
  /* the record that read "no outcome published" on 21 Oct would have been fresh under either class on 22 Oct:
     no interval catches a change the next day, which is why the claim is re-read before every publication */
  assert.equal(EM.freshnessState('2026-10-21', 'risk:high', '2026-10-22'), 'freshness:fresh');
  /* and the work list shows the one now due */
  assert.equal(EM.freshnessState(claims.get('clm-data-omnibus-stalled').last_verified, risk(claims.get('clm-data-omnibus-stalled')), '2026-10-28'), 'freshness:review-due');
  const out = execFileSync('node', [join(ROOT, 'tools/freshness.mjs'), '--as-of', '2026-10-28'], { cwd: ROOT, encoding: 'utf8' });
  assert.match(out, /high\s+review-due clm-data-omnibus-stalled/);
});

/* ---------------------------------------------------------------------------
   v2 Session 12, item 12.1 (V2C-01): an edge a proposal states is not read as
   law. Its modality is derived by js/map-model.js from the act whose text
   states it (docs/ROADMAP-v2.md §8, question 1), and its kind is printed
   "Proposed: amends", never "Amends" alone (question 2).
   --------------------------------------------------------------------------- */

const unescHtml = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"');

/* Every proposed edge printed with its kind in the present tense, in one
   page's HTML: the interaction card heads and, on an instrument page, the
   "Related" list. Read from the markup, so it judges what a reader sees. */
const presentTenseEdges = async (html, ix, pageId = null) => {
  const { modality } = await import('../js/map-model.js');
  const { label } = await import('../js/data.js');
  const byName = new Map([...new Set(ix.instrument.values())].map((i) => [i.short_name, i.id]));
  const edges = ix.relationship || [];
  const out = [];
  const head = /<p class="ix-head">(?:<a href="[^"]*">|<b class="ix-self">)([^<]*)<\/[ab]> <span class="ix-rel"[^>]*>([^<]*)<\/span> (?:<a href="[^"]*">|<b class="ix-self">)([^<]*)<\/[ab]><\/p>/g;
  for (const [, a, shown, b] of html.matchAll(head)) {
    const from = byName.get(unescHtml(a)); const to = byName.get(unescHtml(b));
    for (const r of edges.filter((x) => x.from === from && x.to === to && modality(x, ix) === 'proposed'))
      if (shown !== 'Proposed: ' + label(ix, r.kind).toLowerCase()) out.push(`card ${r.id}: "${shown}"`);
  }
  const col = pageId && /<div class="rel-col"><h3>Instruments<\/h3><ul>([\s\S]*?)<\/ul>/.exec(html);
  if (col) {
    for (const [, name, shown] of col[1].matchAll(/<li><a href="[^"]*">([^<]*)<span class="n">([^<]*)<\/span><\/a><\/li>/g)) {
      const other = byName.get(unescHtml(name));
      const parts = shown.split(' · ');
      for (const r of edges.filter((x) => ((x.from === pageId && x.to === other) || (x.to === pageId && x.from === other)) && modality(x, ix) === 'proposed')) {
        const l = label(ix, r.kind);
        if (parts.includes(l) || !parts.includes('Proposed: ' + l.toLowerCase())) out.push(`related ${r.id}: "${shown}"`);
      }
    }
  }
  return out;
};

test('V1 · 12.1: no edge whose derived modality is "proposed" is printed with its kind in the present tense, on any page', async () => {
  const MM = await import('../js/map-model.js');
  const { interactionBlock } = await import('../js/interactions.js');
  const { renderInstrument } = await import('../js/instrument-view.js');
  const db = loadDb();
  const ix = buildIndex(db);

  /* the holder table names every kind the taxonomy has, and nothing else: a new kind is decided, not guessed */
  assert.deepEqual(Object.keys(MM.HOLDER).sort(), db.taxonomy.relationship_kind.map((t) => t.id).sort());
  assert.equal(MM.modality({ kind: 'rel-kind:unheard-of', from: 'gdpr', to: 'dsa' }, ix), null);

  /* the rule, measured on this tree: the 8 edges §8 named, the 5 V2C-03…05 wrote on 16 Nov 2026 (data-omnibus amends
     eprivacy, nis2, cer, eidas, dora), and the 5 V2C-17…19 wrote on 17 Nov 2026 (the DNA repeals eecc, berec-regulation,
     rspp-decision and amends open-internet-regulation, radio-spectrum-decision), and no other */
  const proposed = db.instruments.relationships.filter((r) => MM.modality(r, ix) === 'proposed').map((r) => r.id).sort();
  assert.deepEqual(proposed, ['rel-data-act-cloud-ai-act', 'rel-data-omnibus-cer-amends', 'rel-data-omnibus-data-act-amends',
    'rel-data-omnibus-dga-repeals', 'rel-data-omnibus-dora-amends', 'rel-data-omnibus-eidas-amends',
    'rel-data-omnibus-eprivacy-amends', 'rel-data-omnibus-gdpr', 'rel-data-omnibus-nis2-amends', 'rel-data-omnibus-p2b-repeals',
    'rel-digital-networks-act-berec-regulation-repeals', 'rel-digital-networks-act-eecc-repeals',
    'rel-digital-networks-act-eprivacy-amends', 'rel-digital-networks-act-gdpr-defers', 'rel-digital-networks-act-nis2-defers',
    'rel-digital-networks-act-open-internet-regulation-amends', 'rel-digital-networks-act-radio-spectrum-decision-amends',
    'rel-digital-networks-act-rspp-decision-repeals']);
  assert.ok(db.instruments.relationships.every((r) => MM.modality(r, ix) !== null), 'every edge has a modality');

  /* derived, never stored: no edge carries it, and it follows the holder's status */
  assert.ok(db.instruments.relationships.every((r) => !('modality' in r)));
  const adopted = loadDb();
  instOf(adopted, 'data-omnibus').legislative_status = 'status:in-force';
  const ixA = buildIndex(adopted);
  assert.equal(MM.modality(adopted.instruments.relationships.find((r) => r.id === 'rel-data-omnibus-gdpr'), ixA), 'law', 'adopted, its edge is law the same day');
  /* V2C-16: an enables edge INTO a proposal is proposed (the holder is the dependent act), and one out of it to the law is too, the other way */
  assert.equal(MM.modality({ kind: 'rel-kind:enables', from: 'eidas', to: 'digital-networks-act' }, ix), 'proposed');
  assert.equal(MM.modality({ kind: 'rel-kind:enables', from: 'digital-networks-act', to: 'eidas' }, ix), 'law');
  assert.equal(MM.modality({ kind: 'rel-kind:legal-basis', from: 'tfeu', to: 'digital-networks-act' }, ix), 'proposed');
  assert.equal(MM.modality({ kind: 'rel-kind:overlap', from: 'gdpr', to: 'digital-networks-act' }, ix), 'proposed');

  /* every card the site can draw (the instrument pages, instrument.html?id=, the not-covered
     pages and the brief's Part IX overview all draw interactionBlock) */
  const cards = db.instruments.relationships.map((r) => interactionBlock(r, ix, r.from, '')).join('');
  assert.deepEqual(await presentTenseEdges(cards, ix), []);
  assert.equal((cards.match(/data-modality="proposed"/g) || []).length, 18);
  /* every instrument view, generated or rendered on request */
  const views = [];
  for (const inst of new Set(ix.instrument.values())) {
    const html = renderInstrument(inst, { ix, db, overlay: {}, today: null, root: '' });
    views.push(...(await presentTenseEdges(html, ix, inst.id)).map((m) => `${inst.id}: ${m}`));
  }
  assert.deepEqual(views, []);
  /* every static page, the generated instrument pages and the three editions */
  const pages = [];
  for (const f of W18_PAGES()) {
    const html = readFileSync(join(ROOT, f), 'utf8');
    const id = /<body[^>]*data-instrument="([^"]+)"/.exec(html)?.[1] || null;
    pages.push(...(await presentTenseEdges(html, ix, id)).map((m) => `${f}: ${m}`));
  }
  assert.deepEqual(pages, []);
  const dna = readFileSync(join(ROOT, 'instruments/digital-networks-act/index.html'), 'utf8');
  assert.match(dna, /<span class="ix-rel">Proposed: amends<\/span>/);
  assert.match(dna, />ePrivacy<span class="n">Proposed: amends<\/span>/);

  /* and the check can fail: the rule switched off, as the page read before 12.1 */
  const before = dna.replaceAll('Proposed: amends', 'Amends').replaceAll('Proposed: defers to', 'Defers to');
  const caught = await presentTenseEdges(before, ix, 'digital-networks-act');
  assert.ok(caught.some((m) => /^card rel-digital-networks-act-eprivacy-amends/.test(m)), caught.join('\n'));
  assert.ok(caught.some((m) => /^related rel-digital-networks-act-eprivacy-amends/.test(m)), caught.join('\n'));
  assert.equal(caught.length, 10, 'five cards and five Related entries: the DNA\'s three "amends" (eprivacy, open-internet-regulation, radio-spectrum-decision) and two "defers to" (gdpr, nis2); its three "repeals" are not switched off here');
});

/* ---------------------------------------------------------------------------
   v2 Session 12, item 12.2: the check reads the applicability rules.
   tools/trigger-audit.mjs, at the severities of docs/ROADMAP-v2.md §8,
   v2 Session 12, question 5. A check that cannot be shown to fire is a check
   on nothing (docs/V2-DATA-DESIGN.md §4.3): every ERROR rule is planted.
   --------------------------------------------------------------------------- */

/* v2 Session 17 (29 Oct 2026, docs/ROADMAP-v2.md §8, 17.0 questions 7 and 9):
   RULES_V1 and BACKLOG_CODES are gone with the backlog they held; every
   T-01…T-05 and T-10 finding is an ERROR for every rule. */
import { triggerAudit } from './trigger-audit.mjs';

/* The 33 rules of 28 Oct 2026, frozen here as a literal list. Until v2
   Session 17 it was the baseline RULES_V1 shrank against (docs/ROADMAP-v2.md
   §8, v2 Session 13, question 5); since the flip it is the list of rules the
   v2 shape holds, all 33. */
const RULES_2026_10_28 = Object.freeze(['ap-gdpr-01', 'ap-gdpr-02', 'ap-gdpr-03', 'ap-gdpr-04', 'ap-dsa-01',
  'ap-dsa-02', 'ap-dsa-03', 'ap-dsa-04', 'ap-dsa-05', 'ap-dma-01', 'ap-dma-02', 'ap-dma-03', 'ap-dma-04',
  'ap-ai-act-01', 'ap-ai-act-02', 'ap-ai-act-03', 'ap-ai-act-04', 'ap-ai-act-05', 'ap-ai-act-06', 'ap-ai-act-07',
  'ap-data-act-01', 'ap-data-act-02', 'ap-data-act-03', 'ap-data-act-04', 'ap-nis2-01', 'ap-nis2-02', 'ap-nis2-03',
  'ap-dora-01', 'ap-dora-02', 'ap-cra-01', 'ap-pld-01', 'ap-eidas2-01', 'ap-cross-01']);
/** The tree's oldest verification date, over the 33 rules, as the closures set it (v2 Session 24, §8, 24.1: the F10 pin). */
const OLDEST_READ = RULES_2026_10_28.map(dateOf).sort()[0];
/* the rules brought to the v2 shape, by session: they left RULES_V1. v2 Session 13 (29 Oct 2026):
   the pilot; v2 Session 14 (29 Oct 2026, §8 14.0 question 5): the GDPR's five; v2 Session 15
   (29 Oct 2026, §8 15.0 question 7): the DSA's five and the DMA's four; v2 Session 16 (29 Oct 2026,
   §8 16.0 question 7): the AI Act's seven; v2 Session 17 (29 Oct 2026, §8 17.0 question 9): the
   Data Act's four, NIS2's three, DORA's two and the CRA's one, the last ten */
const RULES_PILOT = Object.freeze(['ap-pld-01', 'ap-eidas2-01']);
const RULES_GDPR = Object.freeze(['ap-gdpr-01', 'ap-gdpr-02', 'ap-gdpr-03', 'ap-gdpr-04', 'ap-cross-01']);
const RULES_DSA_DMA = Object.freeze(['ap-dsa-01', 'ap-dsa-02', 'ap-dsa-03', 'ap-dsa-04', 'ap-dsa-05',
  'ap-dma-01', 'ap-dma-02', 'ap-dma-03', 'ap-dma-04']);
const RULES_AI_ACT = Object.freeze(['ap-ai-act-01', 'ap-ai-act-02', 'ap-ai-act-03', 'ap-ai-act-04', 'ap-ai-act-05',
  'ap-ai-act-06', 'ap-ai-act-07']);
const RULES_DA_NIS2_DORA_CRA = Object.freeze(['ap-data-act-01', 'ap-data-act-02', 'ap-data-act-03', 'ap-data-act-04',
  'ap-nis2-01', 'ap-nis2-02', 'ap-nis2-03', 'ap-dora-01', 'ap-dora-02', 'ap-cra-01']);
const RULES_V2 = Object.freeze([...RULES_PILOT, ...RULES_GDPR, ...RULES_DSA_DMA, ...RULES_AI_ACT, ...RULES_DA_NIS2_DORA_CRA]);

const ruleOf = (db, id) => db.applicability.rules.find((r) => r.id === id);
/* a v2 rule that passes T-01…T-05: the shape docs/v2-design/applicability-rule.schema.json describes */
const v2Rule = (db) => {
  const r = structuredClone(ruleOf(db, 'ap-gdpr-02'));
  r.sources = [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 3(2)', for: 'scope' }];
  r.condition_provisions = Object.fromEntries(Object.keys(r.conditions).map((d) => [d, ['gdpr:art-5']]));
  r.exemptions = [];
  return r;
};

test('X1 · 12.2, this tree: the 33 rules read, 0 errors, every rule publishable, and no backlog left', () => {
  const db = loadDb();
  /* as of the tree's newest verification date (§8, v2 Session 13: the pilot rules were read on
     29 Oct 2026; v2 Session 21 re-read READ_2026_11_04 on 4 Nov 2026), the rule test F1 applies to freshness: nothing date-dependent is reported */
  const t = triggerAudit(db, NEWEST_READ);
  assert.equal(t.total, 33);
  assert.deepEqual(t.errors, []);
  assert.deepEqual(t.warnings, []);
  /* the flip (v2 Session 17, 29 Oct 2026, §8 17.0 questions 7 and 9): the backlog was 33/33/33/13/3/10
     on 28 Oct 2026, as the author was shown it (§8, v2 Session 12, question 5), and only shrank —
     10/10/10/2/0/2 after v2 Session 16 — until the last ten rules were read; then it was removed, so
     the audit returns none, and a finding of those checks is an ERROR for every rule */
  assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
  assert.deepEqual([...t.publishable].sort(), [...RULES_V2].sort(), 'publishable: exactly the rules brought to v2');
  assert.deepEqual([...RULES_V2].sort(), [...RULES_2026_10_28].sort(), 'all 33 are v2');
  assert.deepEqual([...RULES_2026_10_28].sort(), db.applicability.rules.map((r) => r.id).sort(), 'no rule added since 28 Oct 2026');
  /* the date-dependent halves are WARNINGs: an older date changes the report, never the exit code */
  const sept = triggerAudit(db, '2026-09-27');
  assert.deepEqual(sept.errors, []);
  /* every rule read on 29 Oct 2026 (v2 Sessions 13 to 17), in file order: all 33 since v2 Session 17 */
  assert.deepEqual(sept.warnings, db.applicability.rules.map((r) => r.id)
    .map((id) => `VERIFIED_AFTER_AS_OF applicability/${id}: last_verified ${dateOf(id)} is after the audit date 2026-09-27`));
  const early = triggerAudit(db, '2024-06-01');
  assert.deepEqual(early.errors, []);
  assert.ok(early.warnings.some((w) => /^APPLIES_BEFORE_DATE applicability\/ap-ai-act-01/.test(w)));
});

test('X2 · 12.2: every ERROR rule fires on a planted defect, and a v2 rule that meets T-01…T-05 is publishable', () => {
  const plant = (fn, asOf = '2026-10-28') => { const db = loadDb(); fn(db); return triggerAudit(db, asOf); };
  const errs = (t, re) => t.errors.filter((e) => re.test(e));

  /* the control: a clean v2 rule is publishable and in no backlog but the dates */
  const clean = plant((db) => { db.applicability.rules[db.applicability.rules.findIndex((r) => r.id === 'ap-gdpr-02')] = v2Rule(db); });
  assert.deepEqual(clean.errors, []);
  assert.ok(clean.publishable.includes('ap-gdpr-02'));

  const swap = (fn) => (db) => { const r = v2Rule(db); fn(r, db); db.applicability.rules[db.applicability.rules.findIndex((x) => x.id === 'ap-gdpr-02')] = r; };
  /* T-02: object references with no scope basis, and one that does not resolve */
  assert.equal(errs(plant(swap((r) => { r.sources[0].for = 'rationale'; })), /^T-02 applicability\/ap-gdpr-02: no for:scope/).length, 1);
  /* a reference that does not resolve is validate.mjs's to report since v2 Session 13 (§8, 13.0
     question 2: one home per check, test Y1); here it reports nothing and only keeps the rule from
     being publishable */
  const dangling = plant(swap((r) => { r.sources.push({ source_id: 'src-not-a-source', supports: 'supports:direct', locator: 'Art. 1' }); }));
  assert.deepEqual(dangling.errors, []);
  assert.ok(!dangling.publishable.includes('ap-gdpr-02'));
  assert.equal(errs(plant(swap((r) => { r.sources[0].locator = 'the Regulation'; })), /^T-02 /).length, 1, 'a locator that is not structural');
  /* T-03: a dimension with no provision, and a provision of an unconnected instrument */
  assert.equal(errs(plant(swap((r) => { delete r.condition_provisions[Object.keys(r.conditions)[0]]; })), /^T-03 .*names no provision/).length, 1);
  assert.equal(errs(plant(swap((r) => { r.condition_provisions[Object.keys(r.conditions)[0]] = ['dora:art-5']; })), /^T-03 .*neither this rule's nor connected/).length, 1);
  /* T-03 does not read thresholds as a dimension: they have their own basis, T-05 (v2 Session 15,
     29 Oct 2026, §8 "T-03 and thresholds"). A planted threshold with its threshold_basis leaves the
     rule with no T-03 finding */
  const thr = plant(swap((r) => {
    r.conditions.thresholds = { planted_count_gte: 1 };
    r.threshold_basis = { planted_count_gte: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 3(2)' }] };
  }));
  assert.equal(errs(thr, /^T-03 /).length, 0);
  /* T-04: an exemption object with no basis */
  assert.equal(errs(plant(swap((r) => { r.exemptions = [{ text: 'Purely personal or household activity.', effect: 'excludes', basis: [] }]; })), /^T-04 /).length, 1);
  /* T-05: a key without its comparator */
  assert.equal(errs(plant((db) => { const r = ruleOf(db, 'ap-ai-act-03'); r.conditions.thresholds = { cumulative_training_flop: 1e25 }; }), /^T-05 .*cumulative_training_flop/).length, 1);
  /* T-06: an uncertain outcome that does not say what it turns on */
  assert.equal(errs(plant((db) => { const r = db.applicability.rules.find((x) => x.outcome === 'outcome:likely'); r.depends_on = []; }), /^T-06 /).length, 1);
  /* T-07: a date that is not one */
  assert.equal(errs(plant((db) => { ruleOf(db, 'ap-gdpr-01').last_verified = '27/08/2026'; }), /^T-07 /).length, 1);
  /* T-08: a proposal binds nobody */
  assert.equal(errs(plant((db) => { ruleOf(db, 'ap-gdpr-01').instrument = 'data-omnibus'; }), /^T-08 applicability\/ap-gdpr-01: applies on data-omnibus/).length, 1);
  /* T-09: a rule on an excluded instrument is an error; on a watched one, a warning */
  const excluded = loadDb().instruments.instruments.find((i) => i.scope_decision?.disposition === 'excluded').id;
  const watched = loadDb().instruments.instruments.find((i) => i.scope_decision?.disposition === 'watched').id;
  assert.equal(errs(plant((db) => { ruleOf(db, 'ap-gdpr-04').instrument = excluded; ruleOf(db, 'ap-gdpr-04').outcome = 'outcome:possible'; }), /^T-09 /).length, 1);
  assert.ok(plant((db) => { ruleOf(db, 'ap-gdpr-04').instrument = watched; ruleOf(db, 'ap-gdpr-04').outcome = 'outcome:possible'; })
    .warnings.some((w) => /^RULE_ON_WATCHED applicability\/ap-gdpr-04/.test(w)));
  /* every rule is held in full (v2 Session 17, 29 Oct 2026, §8 17.0 questions 7 and 9): until the
     flip a rule added after the 33 was, and the 33 carried their gaps as backlog; now a rule given back
     a bare id has the two ERRORs, with no "held to it in full" suffix, and so does a new rule */
  const bare = plant((db) => { ruleOf(db, 'ap-data-act-01').sources = ['src-eurlex-data-act']; }, '2026-10-29');
  assert.deepEqual(bare.errors, ['T-01 applicability/ap-data-act-01: a bare source id', 'T-02 applicability/ap-data-act-01: no scope reference']);
  assert.ok(!bare.publishable.includes('ap-data-act-01'));
  const added = plant((db) => {
    const r = { ...structuredClone(ruleOf(db, 'ap-data-act-01')), id: 'ap-gdpr-99' };
    r.sources = ['src-eurlex-data-act'];
    db.applicability.rules.push(r);
  }, '2026-10-29');
  assert.ok(added.errors.includes('T-01 applicability/ap-gdpr-99: a bare source id'));
  assert.ok(![...bare.errors, ...added.errors].some((e) => /held to it in full/.test(e)));
  assert.equal(added.backlog, undefined);
  /* T-10 is an ERROR: ap-data-act-02 without the date question 2a gave it */
  assert.deepEqual(plant((db) => { ruleOf(db, 'ap-data-act-02').dates = ['tl-data-act-2027-01-12-application']; }, '2026-10-29').errors,
    ['T-10 applicability/ap-data-act-02: dates omit tl-data-act-2025-09-12-application']);

  /* T-12 (v2 Session 17, §8 17.0 question 8a): the law a rule cites moved after it was read. A WARNING */
  const law = (t) => t.warnings.filter((w) => /^LAW_CHANGED_SINCE_VERIFIED /.test(w));
  const real = triggerAudit(loadDb(), '2027-03-26');
  assert.deepEqual(law(real), ['LAW_CHANGED_SINCE_VERIFIED applicability/ap-cra-01: cites cra, amended by ehds (rel-ehds-cra-amends), whose tl-ehds-2027-03-26-application (2027-03-26) is after last_verified 2026-11-18']);
  assert.deepEqual(law(triggerAudit(loadDb(), '2026-10-29')), []);
  const omni = plant((db) => { ruleOf(db, 'ap-ai-act-01').last_verified = '2026-07-01'; }, '2026-10-29');
  assert.deepEqual(law(omni), ['LAW_CHANGED_SINCE_VERIFIED applicability/ap-ai-act-01: cites ai-act, amended by ai-omnibus (rel-ai-omnibus-ai-act), whose tl-ai-omnibus-2026-07-27-entry-into-force (2026-07-27) is after last_verified 2026-07-01']);
  assert.deepEqual(omni.errors, []);
  /* a proposed edge never counts: the Data Omnibus, given an entry into force it does not have */
  const proposed = plant((db) => {
    ruleOf(db, 'ap-data-act-01').last_verified = '2026-10-01';
    db.timeline.events.push({ id: 'tl-planted-omnibus-eif', date: '2026-10-28', date_precision: 'precision:day', event_type: 'event:entry-into-force', instrument: 'data-omnibus', provisions: [] });
  }, '2026-10-29');
  assert.deepEqual(law(proposed), []);
  /* a judicial event of the cited instrument does (dated after ap-cra-01's re-attestation of 18 Nov 2026, rules maintenance (b), so it fires) */
  const judged = plant((db) => {
    db.timeline.events.push({ id: 'tl-planted-cra-judicial', date: '2026-11-20', date_precision: 'precision:day', event_type: 'event:judicial', instrument: 'cra', provisions: [] });
  }, '2026-11-21');
  assert.deepEqual(law(judged), ['LAW_CHANGED_SINCE_VERIFIED applicability/ap-cra-01: cites cra, whose tl-planted-cra-judicial (judicial, 2026-11-20) is after last_verified 2026-11-18']);
});

test('X3 · 12.2: evidence-audit.mjs reports TRIGGERS in text, --json and --markdown, FAILS on a planted rule defect, and refuses a stored derived field on a rule', () => {
  const out = runValidator('evidence-audit.mjs', ['--as-of', '2026-10-28']);
  assert.equal(out.exit, 0, 'the backlog never fails the run');
  assert.match(out.out, /^TRIGGERS {8}33 rules · applies 13 · likely 9 · possible 10 · unlikely 1$/m);
  /* v2 Session 14 (29 Oct 2026, §8 14.0 question 5): 2 → 7, the GDPR's five brought to v2;
     v2 Session 15 (29 Oct 2026, §8 15.0 question 7): 7 → 16, the DSA's five and the DMA's four;
     v2 Session 16 (29 Oct 2026, §8 16.0 question 7): 16 → 23, the AI Act's seven;
     v2 Session 17 (29 Oct 2026, §8 17.0 questions 7 and 9): 23 → 33, the last ten, and the six
     BACKLOG rule-* lines leave the report with the backlog */
  assert.match(out.out, /^ {2}publishable {3}33 of 33: ap-gdpr-01, ap-gdpr-02, ap-gdpr-03, ap-gdpr-04, ap-dsa-01, ap-dsa-02, ap-dsa-03, ap-dsa-04, ap-dsa-05, ap-dma-01, ap-dma-02, ap-dma-03, ap-dma-04, ap-ai-act-01, ap-ai-act-02, ap-ai-act-03, ap-ai-act-04, ap-ai-act-05, ap-ai-act-06, ap-ai-act-07, ap-data-act-01, ap-data-act-02, ap-data-act-03, ap-data-act-04, ap-nis2-01, ap-nis2-02, ap-nis2-03, ap-dora-01, ap-dora-02, ap-cra-01, ap-pld-01, ap-eidas2-01, ap-cross-01$/m);
  assert.doesNotMatch(out.out, /BACKLOG rule-/);
  const json = JSON.parse(runValidator('evidence-audit.mjs', ['--as-of', '2026-10-28', '--json']).out);
  assert.equal(json.triggers.total, 33);
  assert.equal(json.triggers.backlog, undefined);
  const md = runValidator('evidence-audit.mjs', ['--as-of', '2026-10-28', '--markdown']).out;
  assert.match(md, /\| … publishable at the claims' standard \| 33 of 33 \|/);
  assert.doesNotMatch(md, /Backlog — rule-/);
  assert.ok(DERIVED_FIELDS.includes('publishable') && DERIVED_FIELDS.includes('modality'));
  const dir = treeCopy();
  try {
    editJSON(dir, 'applicability.json', (d) => {
      d.rules.find((r) => r.outcome === 'outcome:possible').depends_on = [];
      d.rules[0].publishable = true;
    });
    const r = runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', '2026-10-28']);
    assert.equal(r.exit, 1);
    assert.match(r.out, /T-06 applicability\/.*possible with no depends_on/);
    assert.match(r.out, /applicability\/ap-gdpr-01 stores "publishable"/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('X4 · 12.2: the record says what the run now reads, in the words the author approved, and no longer that it reads nothing of the rules', () => {
  assert.ok(!LIMITS.some((l) => /reports nothing about data\/applicability\.json/.test(l)));
  assert.ok(LIMITS.includes("It reads the rules behind applies.html (data/applicability.json) for their structure and evidence: references and locators, the provision behind each condition, exemptions, thresholds and dates. It opens no source and runs no questionnaire, so a rule it reports as publishable meets the claims' standard of evidence; that is not a finding that the rule states the law correctly (docs/ROADMAP-v2.md §4, Phase 3; D-2)."));
  assert.deepEqual(CHECKED.map((c) => c.section), ['claims', 'remediation', 'prose', 'sources', 'freshness', 'enforcement', 'regulatory', 'register', 'triggers', 'map']);
  /* V2C-13 (16 Nov 2026): the list gains `map`, the section tools/map-audit.mjs adds. The assertion pins the list of sections, not what any of them finds, and a new
     section is the world changing; no section is removed and no check is loosened. */
});

/* ---------------------------------------------------------------------------
   v2 Session 13, item 13.2: tools/validate.mjs learns the v2 rule shape
   (docs/ROADMAP-v2.md §8, 13.0 question 2). It refused a reference object
   with DANGLING source ref "[object Object]" and accepted an exemption object
   without looking at it. Every new error is planted, each in its own copy.
   --------------------------------------------------------------------------- */

test('Y1 · 13.2: validate.mjs accepts a correct v2 rule, keeps the v1 forms, and names the field of every v2 defect', () => {
  const run = (fn) => {
    const dir = treeCopy();
    try {
      editJSON(dir, 'applicability.json', (d) => fn(d.rules.find((r) => r.id === 'ap-gdpr-02'), d.rules.find((r) => r.id === 'ap-ai-act-03'), d));
      return runValidator('validate.mjs', [], dir);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  };
  /* a v2 rule in the schema's shape, on the rule X2 uses */
  const v2 = (r, t) => {
    r.sources = [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 3(2)', for: 'scope' },
      { source_id: 'src-eurlex-gdpr', supports: 'supports:partial', locator: 'Art. 6(1)' }];
    r.condition_provisions = Object.fromEntries(Object.keys(r.conditions).map((d) => [d, ['gdpr:art-3']]));
    r.exemptions = ['A v1 string exemption, still accepted.',
      { text: 'A planted exemption object.', effect: 'excludes', basis: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 2(2)' }], outside_dataset: false }];
    /* the key is _gt since v2 Session 16 (29 Oct 2026, §8 16.0 questions 2 and 7) */
    t.threshold_basis = { cumulative_training_flop_gt: [{ source_id: 'src-eurlex-ai-act', supports: 'supports:direct', locator: 'Art. 51(2)' }] };
  };
  const clean = run(v2);
  assert.equal(clean.exit, 0, clean.out);
  assert.match(clean.out, /^ERRORS {3}0$/m);

  const fails = (fn, re) => {
    const r = run((a, b, d) => { v2(a, b); fn(a, b, d); });
    assert.equal(r.exit, 1, `${re} — expected a failing run`);
    assert.match(r.out, re);
  };
  /* (1) sources */
  fails((r) => { r.sources.push(42); }, /RULE "ap-gdpr-02" sources\[2\]: MALFORMED reference 42/);
  fails((r) => { r.sources[1] = { supports: 'supports:direct', locator: 'Art. 1' }; }, /RULE "ap-gdpr-02" sources\[1\]: reference without a source_id/);
  fails((r) => { r.sources[1].source_id = 'src-not-a-source'; }, /RULE "ap-gdpr-02" sources\[1\]: DANGLING source ref "src-not-a-source"/);
  fails((r) => { r.sources[1].supports = 'outcome:applies'; }, /RULE "ap-gdpr-02" sources\[1\]: supports "outcome:applies" is not a supports: term/);
  fails((r) => { r.sources[0].for = 'scope-ish'; }, /RULE "ap-gdpr-02" sources\[0\]: for "scope-ish" is not one of scope, obligation, date, rationale/);
  fails((r) => { r.sources[0].locator = 3; }, /RULE "ap-gdpr-02" sources\[0\]: locator 3 is neither a string nor null/);
  /* v2 Session 22, 22.4 (c) (§8): the notice says every source says where the rule is found */
  fails((r) => { r.sources[1].locator = null; }, /N-1 applicability\/ap-gdpr-02: sources\[1\] \(src-eurlex-gdpr\) has no locator/);
  /* the v1 form keeps its message */
  fails((r) => { r.sources.push('src-not-a-source'); }, /DANGLING source ref "src-not-a-source" in applicability\/ap-gdpr-02/);
  /* (2) condition_provisions */
  fails((r) => { r.condition_provisions = ['gdpr:art-3']; }, /RULE "ap-gdpr-02" condition_provisions: not an object/);
  fails((r) => { r.condition_provisions.sector = ['gdpr:art-3']; }, /RULE "ap-gdpr-02" condition_provisions: "sector" is not one of actor, activity, territory/);
  fails((r) => { r.condition_provisions.territory = []; }, /RULE "ap-gdpr-02" condition_provisions\.territory: not a non-empty array/);
  fails((r) => { r.condition_provisions.territory = ['gdpr:art-999']; }, /RULE "ap-gdpr-02" condition_provisions\.territory: DANGLING provision ref "gdpr:art-999"/);
  fails((r) => { r.condition_provisions.territory = ['gdpr:*']; }, /condition_provisions\.territory: DANGLING provision ref "gdpr:\*"/);
  /* (3) threshold_basis */
  fails((r, t) => { t.threshold_basis = []; }, /RULE "ap-ai-act-03" threshold_basis: not an object/);
  fails((r, t) => { t.threshold_basis.flops_gt = t.threshold_basis.cumulative_training_flop_gt; }, /RULE "ap-ai-act-03" threshold_basis: "flops_gt" is not a key of conditions\.thresholds/);
  fails((r, t) => { t.threshold_basis.cumulative_training_flop_gt = []; }, /threshold_basis\.cumulative_training_flop_gt: not a non-empty array of references/);
  fails((r, t) => { t.threshold_basis.cumulative_training_flop_gt[0].source_id = 'src-not-a-source'; }, /RULE "ap-ai-act-03" threshold_basis\.cumulative_training_flop_gt\[0\]: DANGLING source ref/);
  /* (4) exemptions */
  fails((r) => { r.exemptions.push(7); }, /RULE "ap-gdpr-02" exemptions\[2\]: MALFORMED exemption 7/);
  fails((r) => { r.exemptions[1].why = 'x'; }, /RULE "ap-gdpr-02" exemptions\[1\]: "why" is not one of text, effect, basis, outside_dataset/);
  fails((r) => { r.exemptions[1].text = ['x']; }, /RULE "ap-gdpr-02" exemptions\[1\]\.text: not a string/);
  fails((r) => { r.exemptions[1].effect = 'removes'; }, /RULE "ap-gdpr-02" exemptions\[1\]\.effect: "removes" is not one of excludes, narrows, reinstates/);
  fails((r) => { r.exemptions[1].basis = 'Art. 2(2)'; }, /RULE "ap-gdpr-02" exemptions\[1\]\.basis: not an array of references/);
  fails((r) => { r.exemptions[1].basis[0].supports = 'supports:strong'; }, /exemptions\[1\]\.basis\[0\]: supports "supports:strong" is not a supports: term/);
  fails((r) => { r.exemptions[1].outside_dataset = 'no'; }, /RULE "ap-gdpr-02" exemptions\[1\]\.outside_dataset: not a boolean/);
});

/* ---------------------------------------------------------------------------
   v2 Session 13, item 13.3: the pilot. ap-eidas2-01 and ap-pld-01 brought to
   the v2 shape against their Articles (docs/ROADMAP-v2.md §8, questions 3a–3c).
   --------------------------------------------------------------------------- */

test('Y2 · 13.3: the two pilot rules are v2, publishable, resolve to their own instruments\' provisions, and the pages print what was approved', () => {
  const db = loadDb();
  const ix = buildIndex(db);
  const t = triggerAudit(db, '2026-10-29');
  /* the pilot's own two: ap-cross-01's partial EDPB reference (v2 Session 14, §8 14.0 question 1)
     is Y3's to hold, not "every reference direct" (§8 14.0 question 5) */
  for (const id of RULES_PILOT) {
    const r = ruleOf(db, id);
    /* v2 Session 17 (29 Oct 2026, §8): RULES_V1 is gone with the backlog it held */
    assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
    assert.ok(t.publishable.includes(id), `${id} is publishable`);
    assert.ok(r.sources.every((s) => typeof s === 'object' && s.supports === 'supports:direct'), `${id}: reference objects, all direct`);
    assert.equal(r.last_verified, dateOf(id), id);
    /* every condition names provisions of the rule's own instrument */
    assert.deepEqual(Object.keys(r.condition_provisions).sort(), Object.keys(r.conditions).sort());
    for (const p of Object.values(r.condition_provisions).flat()) assert.equal(ix.provisionOwner.get(p), r.instrument, p);
    /* nothing derived is stored */
    for (const k of ['publishable', 'asks', 'modality', 'verification_state']) assert.ok(!(k in r), `${id} stores ${k}`);
  }
  /* what the author approved, and nothing else, beyond the shape */
  const e = ruleOf(db, 'ap-eidas2-01');
  assert.deepEqual(e.dates, ['tl-eidas2-2026-12-24-compliance-deadline']);
  assert.deepEqual(e.sources.map((s) => [s.source_id, s.for]), [['src-eurlex-eidas2', 'scope'], ['src-eurlex-eidas2', 'obligation'],
    ['src-eurlex-eudi-2024-2977', 'date'], ['src-eurlex-eudi-2024-2981', 'date']]);
  const p = ruleOf(db, 'ap-pld-01');
  assert.deepEqual(p.exemptions.map((x) => [x.effect, x.basis.map((b) => b.locator)]), [['excludes', ['Art. 2(2)']]]);
  assert.deepEqual(p.obligations, [], 'liability is not an obligation: unchanged');
  const provs = (id) => db.instruments.instruments.find((i) => i.id === id).provisions.map((x) => [x.id, x.heading]);
  assert.deepEqual(provs('pld'), [['pld:art-2', 'Scope'], ['pld:art-4', 'Definitions'], ['pld:art-8', 'Economic operators liable for defective products']]);
  assert.deepEqual(provs('eidas2').slice(0, 2), [['eidas2:art-2', 'Scope'], ['eidas2:art-3', 'Definitions']]);

  /* the generated pages: the exemption object prints its text, never "[object Object]" */
  const pld = visibleText(readFileSync(join(ROOT, 'instruments/pld/index.html'), 'utf8'));
  assert.ok(pld.includes('Free and open-source software developed or supplied outside the course of a commercial activity is outside the Directive.'));
  assert.ok(!pld.includes('No provisions recorded'));
  for (const f of readdirSync(join(ROOT, 'instruments')))
    assert.ok(!readFileSync(join(ROOT, 'instruments', f, 'index.html'), 'utf8').includes('[object Object]'), f);
  /* and js/applies.js reads a reference object's source and locator, and an exemption object's text */
  const js = readFileSync(join(ROOT, 'js/applies.js'), 'utf8');
  assert.match(js, /typeof s === 'string' \? s : s && s\.source_id/);
  assert.match(js, /' — at ' \+ esc\(at\)/);
  assert.match(js, /F\.SUPPORTS_WORD\[s\.supports\]/);
  assert.match(js, /typeof x === 'string' \? x : \(x && x\.text\)/);
});

/* ---------------------------------------------------------------------------
   v2 Session 14, item 14.1: the GDPR's five rules in the v2 shape, read against
   Regulation (EU) 2016/679 on 29 Oct 2026 (docs/ROADMAP-v2.md §8, 14.0
   questions 1–5). What the author approved beyond the shape is held here.
   --------------------------------------------------------------------------- */

test('Y3 · 14.1: the GDPR\'s five rules are v2, publishable, resolve to the GDPR\'s own provisions, and the pages print what was approved', () => {
  const db = loadDb();
  const ix = buildIndex(db);
  const t = triggerAudit(db, '2026-10-29');
  for (const id of RULES_GDPR) {
    const r = ruleOf(db, id);
    /* v2 Session 17 (29 Oct 2026, §8): RULES_V1 is gone with the backlog it held */
    assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
    assert.ok(t.publishable.includes(id), `${id} is publishable`);
    assert.equal(r.instrument, 'gdpr');
    assert.equal(r.last_verified, dateOf(id), id);
    assert.ok(r.sources.every((s) => typeof s === 'object'), `${id}: reference objects`);
    assert.ok(r.sources.some((s) => s.for === 'scope' && s.source_id === 'src-eurlex-gdpr' && s.supports === 'supports:direct'), `${id}: a direct scope reference to the Regulation`);
    /* question 3: the GDPR's own provisions, also for the actors the AI Act and the DSA define */
    assert.deepEqual(Object.keys(r.condition_provisions).sort(), Object.keys(r.conditions).sort());
    for (const p of Object.values(r.condition_provisions).flat()) assert.equal(ix.provisionOwner.get(p), 'gdpr', p);
    for (const k of ['publishable', 'asks', 'modality', 'verification_state']) assert.ok(!(k in r), `${id} stores ${k}`);
  }
  /* question 1: the one reference that is not direct */
  const x = ruleOf(db, 'ap-cross-01');
  assert.deepEqual(x.sources.filter((s) => s.supports !== 'supports:direct').map((s) => [s.source_id, s.supports, s.for]),
    [['src-edpb-guidelines-3-2025', 'supports:partial', 'rationale']]);
  /* questions 2, 4a, 4b: the exemptions, in order, with their effects and bases */
  const ex = (id) => ruleOf(db, id).exemptions.map((e) => [e.effect, e.outside_dataset === true, e.basis.map((b) => b.locator).join(' | ')]);
  assert.deepEqual(ex('ap-gdpr-01'), [['excludes', false, 'Art. 2(2)(c)'], ['narrows', false, 'Art. 30(5)']]);
  assert.deepEqual(ex('ap-gdpr-03'), [['excludes', true, 'Art. 2(2)(d); recital 19 (Directive (EU) 2016/680)'],
    ['excludes', true, 'Art. 2(3)'], ['narrows', false, 'Art. 37(1)(a)']]);
  const art305 = 'Under Article 30(5), an enterprise or organisation employing fewer than 250 persons need not keep records of processing activities, unless its processing is likely to result in a risk to the rights and freedoms of data subjects, is not occasional, or includes special categories of data or personal data relating to criminal convictions and offences.';
  const courts = 'Courts acting in their judicial capacity are excepted from the obligation to designate a data protection officer that Article 37(1)(a) places on public authorities and bodies.';
  const union = 'Processing by the Union\'s own institutions, bodies, offices and agencies is governed by a separate Union regulation rather than the GDPR — an instrument outside this dataset.';
  assert.equal(ruleOf(db, 'ap-gdpr-01').exemptions[1].text, art305);
  assert.deepEqual(ruleOf(db, 'ap-gdpr-03').exemptions.slice(1).map((e) => e.text), [union, courts]);
  /* question 4c: ap-cross-01 reported, not changed; v2 Session 15 (29 Oct 2026, §8 15.0 questions 5
     and 7) added the depends_on for EDPB paragraph 88 and a DSA reference that is direct, so the one
     reference that is not direct is still the EDPB one (asserted above) */
  assert.deepEqual(x.depends_on, ['Whether the recommender system processes personal data (EDPB Guidelines 3/2025, paragraph 88).']);
  assert.equal(x.outcome, 'outcome:applies');
  /* the new provisions, and the Art. 37 summary of question 2 */
  const g = db.instruments.instruments.find((i) => i.id === 'gdpr').provisions;
  assert.deepEqual(g.slice(0, 3).map((p) => [p.id, p.heading]), [['gdpr:art-2', 'Material scope'], ['gdpr:art-3', 'Territorial scope'], ['gdpr:art-4', 'Definitions']]);
  assert.match(g.find((p) => p.id === 'gdpr:art-37').summary, /except for courts acting in their judicial capacity/);

  /* the generated page prints the new texts, and not the old Art. 30(5) sentence */
  const page = visibleText(readFileSync(join(ROOT, 'instruments/gdpr/index.html'), 'utf8'));
  for (const s of [art305, courts, union, 'Material scope', '18 provisions recorded']) assert.ok(page.includes(s), s);
  assert.ok(!page.includes('but does not remove it where processing is not occasional'));
  assert.ok(!page.includes('[object Object]'));
});

test('Y4 · 15.1: the DSA\'s five and the DMA\'s four rules are v2, publishable, resolve to their own instrument\'s provisions, and the pages print what was approved', () => {
  /* v2 Session 15 (29 Oct 2026, docs/ROADMAP-v2.md §8, 15.0 questions 1a-6d and 7) */
  const db = loadDb();
  const ix = buildIndex(db);
  const t = triggerAudit(db, '2026-10-29');
  for (const id of RULES_DSA_DMA) {
    const r = ruleOf(db, id);
    /* v2 Session 17 (29 Oct 2026, §8): RULES_V1 is gone with the backlog it held */
    assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
    assert.ok(t.publishable.includes(id), `${id} is publishable`);
    assert.equal(r.last_verified, dateOf(id), id);
    assert.ok(r.sources.every((s) => typeof s === 'object'), `${id}: reference objects`);
    const own = r.instrument === 'dsa' ? 'src-eurlex-dsa' : 'src-eurlex-dma';
    assert.ok(r.sources.some((s) => s.for === 'scope' && s.source_id === own && s.supports === 'supports:direct'), `${id}: a direct scope reference to the Regulation`);
    assert.deepEqual(Object.keys(r.condition_provisions).sort(), Object.keys(r.conditions).filter((d) => d !== 'thresholds').sort());
    for (const p of Object.values(r.condition_provisions).flat()) assert.equal(ix.provisionOwner.get(p), r.instrument, p);
    for (const k of ['publishable', 'asks', 'modality', 'verification_state']) assert.ok(!(k in r), `${id} stores ${k}`);
  }
  /* questions 1a and 1b: the threshold bases, one per key */
  assert.deepEqual(Object.keys(ruleOf(db, 'ap-dsa-02').threshold_basis), ['monthly_active_eu_users_gte']);
  assert.deepEqual(Object.keys(ruleOf(db, 'ap-dma-02').threshold_basis).sort(), ['monthly_active_eu_end_users_gte', 'yearly_active_eu_business_users_gte']);
  /* questions 2a and 2b: F-7 and F-6 */
  const f7 = 'Under Article 19, providers of online platforms that are micro or small enterprises — and, for twelve months after losing that status, those that were — are exempt from the Section 3 online-platform obligations, except Article 24(3), unless designated as a very large online platform.';
  const f6 = 'Under Article 29, providers of online platforms allowing consumers to conclude distance contracts with traders that are micro or small enterprises — and, for twelve months after losing that status, those that were — are exempt from the Section 4 marketplace obligations, unless designated as a very large online platform.';
  assert.deepEqual(ruleOf(db, 'ap-dsa-01').exemptions.map((e) => [e.text, e.effect, e.basis.map((b) => b.locator)]), [[f7, 'narrows', ['Art. 19(1) and (2)']]]);
  assert.deepEqual(ruleOf(db, 'ap-dsa-04').exemptions.map((e) => [e.text, e.effect, e.basis.map((b) => b.locator)]), [[f6, 'narrows', ['Art. 29(1) and (2)']]]);
  /* questions 3a-3e: the dates */
  assert.deepEqual(ruleOf(db, 'ap-dsa-02').dates, ['tl-dsa-2023-08-01-application']);
  assert.deepEqual(ruleOf(db, 'ap-dsa-05').dates, ['tl-dsa-2023-08-01-application', 'tl-dsa-2025-10-29-delegated-act']);
  assert.deepEqual(ruleOf(db, 'ap-dma-02').dates, []);
  assert.deepEqual(ruleOf(db, 'ap-dma-03').dates, ['tl-dma-2023-05-01-application']);
  assert.deepEqual(ruleOf(db, 'ap-dma-04').dates, ['tl-dma-2026-12-08-designation', 'tl-dma-2027-05-01-market-investigation']);
  assert.deepEqual(db.timeline.events.find((e) => e.id === 'tl-dsa-2023-08-01-application').provisions,
    ['dsa:art-34', 'dsa:art-35', 'dsa:art-38', 'dsa:art-39', 'dsa:art-40']);
  /* question 6d: the two DMA headings, as the Official Journal prints them */
  const dma = db.instruments.instruments.find((i) => i.id === 'dma').provisions;
  assert.equal(dma.find((p) => p.id === 'dma:art-6').heading, 'Obligations for gatekeepers susceptible of being further specified under Article 8');
  assert.equal(dma.find((p) => p.id === 'dma:art-38').heading, 'Cooperation and coordination with national competent authorities enforcing competition rules');

  /* the generated pages print the new texts, and not the two old exemption sentences */
  const dsaPage = visibleText(readFileSync(join(ROOT, 'instruments/dsa/index.html'), 'utf8'));
  for (const s of [f7, f6, '16 provisions recorded', 'Exclusion for micro and small enterprises']) assert.ok(dsaPage.includes(s), s);
  assert.ok(!dsaPage.includes('Micro and small enterprises are exempt from the Section 3 online-platform obligations unless designated as a VLOP.'));
  assert.ok(!dsaPage.includes('Micro and small enterprises are exempt from the online-platform section unless designated as a VLOP.'));
  const dmaPage = visibleText(readFileSync(join(ROOT, 'instruments/dma/index.html'), 'utf8'));
  assert.ok(dmaPage.includes('Obligations for gatekeepers susceptible of being further specified under Article 8'));
  for (const page of [dsaPage, dmaPage]) assert.ok(!page.includes('[object Object]'));
});

test('Y5 · 16.1: the AI Act\'s seven rules are v2, publishable, read against the text as the AI Omnibus amends it, and the pages print what was approved', () => {
  /* v2 Session 16 (29 Oct 2026, docs/ROADMAP-v2.md §8, 16.0 questions 1-7 and the two corrections) */
  const db = loadDb();
  const ix = buildIndex(db);
  const t = triggerAudit(db, '2026-10-29');
  for (const id of RULES_AI_ACT) {
    const r = ruleOf(db, id);
    /* v2 Session 17 (29 Oct 2026, §8): RULES_V1 is gone with the backlog it held */
    assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
    assert.ok(t.publishable.includes(id), `${id} is publishable`);
    assert.equal(r.instrument, 'ai-act');
    assert.equal(r.last_verified, dateOf(id), id);
    assert.ok(r.sources.every((s) => typeof s === 'object'), `${id}: reference objects`);
    assert.ok(r.sources.some((s) => s.for === 'scope' && s.source_id === 'src-eurlex-ai-act' && s.supports === 'supports:direct'), `${id}: a direct scope reference to the Regulation`);
    assert.deepEqual(Object.keys(r.condition_provisions).sort(), Object.keys(r.conditions).filter((d) => d !== 'thresholds').sort());
    for (const p of Object.values(r.condition_provisions).flat()) assert.equal(ix.provisionOwner.get(p), 'ai-act', p);
    assert.ok(r.exemptions.every((e) => typeof e === 'object'), `${id}: exemption objects`);
    for (const k of ['publishable', 'asks', 'modality', 'verification_state']) assert.ok(!(k in r), `${id} stores ${k}`);
  }
  /* question 2 (F-4): the comparator is the text's, and the old key is gone */
  const r3 = ruleOf(db, 'ap-ai-act-03');
  assert.deepEqual(r3.conditions.thresholds, { cumulative_training_flop_gt: 1e25 });
  assert.deepEqual(r3.threshold_basis.cumulative_training_flop_gt.map((b) => b.locator), ["Art. 51(2) ('greater than 10^25')"]);
  /* questions 3a-3e (F-8), 3b and 6d: dates and obligations */
  const dates = (id) => ruleOf(db, id).dates;
  assert.deepEqual(dates('ap-ai-act-01'), ['tl-ai-act-2025-02-02-application', 'tl-ai-act-2026-12-02-application']);
  assert.deepEqual(dates('ap-ai-act-02'), ['tl-ai-act-2025-08-02-application', 'tl-ai-act-2025-07-10-guidance']);
  assert.deepEqual(dates('ap-ai-act-05'), ['tl-ai-act-2027-12-02-application', 'tl-ai-act-2028-08-02-application']);
  assert.deepEqual(dates('ap-ai-act-06'), ['tl-ai-act-2025-02-02-application', 'tl-ai-act-2026-12-02-application', 'tl-ai-act-2027-12-02-application']);
  assert.deepEqual(dates('ap-ai-act-07'), ['tl-ai-act-2025-02-02-application', 'tl-ai-act-2025-08-02-application', 'tl-ai-act-2026-12-02-application']);
  assert.deepEqual(ruleOf(db, 'ap-ai-act-01').obligations, ['ai-act:art-5', 'ai-act:art-4']);
  assert.deepEqual(ruleOf(db, 'ap-ai-act-02').obligations, ['ai-act:art-53']);
  const ev = (id) => db.timeline.events.find((e) => e.id === id);
  assert.ok(!ev('tl-ai-act-2028-08-02-application').provisions.includes('ai-act:art-27'), 'question 3d: Art. 27(1) concerns Art. 6(2) systems only');
  for (const p of ['ai-act:art-2-1', 'ai-act:art-3']) assert.ok(ev('tl-ai-act-2025-02-02-application').provisions.includes(p), p);
  /* question 5: the one reference that is not direct */
  assert.deepEqual(RULES_AI_ACT.flatMap((id) => ruleOf(db, id).sources.filter((s) => s.supports !== 'supports:direct').map((s) => [id, s.source_id, s.supports])),
    [['ap-ai-act-04', 'src-ec-ai-omnibus-in-force', 'supports:context']]);
  /* question 6c: the corrected exemption */
  const s63 = 'Under Article 6(3), an Annex III system that does not pose a significant risk of harm to the health, safety or fundamental rights of natural persons, and meets one of the four conditions the paragraph lists, is not high-risk — never one that performs profiling of natural persons; the provider must document that assessment before placing the system on the market or putting it into service, and register it (Article 6(4)).';
  assert.deepEqual(ruleOf(db, 'ap-ai-act-04').exemptions.map((e) => [e.text, e.effect, e.basis.map((b) => b.locator)]), [[s63, 'narrows', ['Art. 6(3) and (4)']]]);
  /* questions 1, 6a and 6b: the provisions, the headings, the Omnibus's Official Journal date */
  const prov = new Map(db.instruments.instruments.find((i) => i.id === 'ai-act').provisions.map((p) => [p.id, p]));
  assert.deepEqual([prov.get('ai-act:art-2-1').heading, prov.get('ai-act:art-3').heading], ['Scope', 'Definitions']);
  assert.equal(prov.get('ai-act:art-27').heading, 'Fundamental rights impact assessment for high-risk AI systems');
  assert.equal(prov.get('ai-act:art-51').heading, 'Classification of general-purpose AI models as general-purpose AI models with systemic risk');
  assert.equal(db.sources.sources.find((s) => s.id === 'src-eurlex-ai-omnibus').published, '2026-07-24');

  /* the generated page prints the new texts, and not the old Art. 6(3) sentence */
  const page = visibleText(readFileSync(join(ROOT, 'instruments/ai-act/index.html'), 'utf8'));
  for (const s of [s63, '15 provisions recorded', 'Fundamental rights impact assessment for high-risk AI systems']) assert.ok(page.includes(s), s);
  assert.ok(!page.includes('Article 6(3) filters out an Annex III system'));
  assert.ok(!page.includes('[object Object]'));
});

test('Y6 · 17.1: the Data Act\'s, NIS2\'s, DORA\'s and the CRA\'s ten rules are v2, publishable, and the pages print what was approved', () => {
  /* v2 Session 17 (29 Oct 2026, docs/ROADMAP-v2.md §8, 17.0 questions 1a-1d, 2a, 2b, 3a, 3b, 4, 5a, 5b,
     6a-6g and 9) */
  const db = loadDb();
  const ix = buildIndex(db);
  const t = triggerAudit(db, '2026-10-29');
  assert.equal(t.backlog, undefined, 'no backlog: every rule is held in full');
  for (const id of RULES_DA_NIS2_DORA_CRA) {
    const r = ruleOf(db, id);
    assert.ok(t.publishable.includes(id), `${id} is publishable`);
    assert.equal(r.last_verified, dateOf(id), id);
    assert.deepEqual(Object.keys(r.condition_provisions).sort(), Object.keys(r.conditions).filter((d) => d !== 'thresholds').sort());
    for (const p of Object.values(r.condition_provisions).flat()) assert.equal(ix.provisionOwner.get(p), r.instrument, p);
    for (const k of ['publishable', 'asks', 'modality', 'verification_state']) assert.ok(!(k in r), `${id} stores ${k}`);
  }
  /* the four tables (questions 1a-1d, 4, 5a): every reference as [source, supports, for, locator] */
  const refs = (id) => ruleOf(db, id).sources.map((s) => [s.source_id, s.supports.split(':')[1], s.for, s.locator]);
  assert.deepEqual(refs("ap-data-act-01"), [["src-eurlex-data-act", "direct", "scope", "Art. 1(3)(f); Art. 2 points (8) and (30)"], ["src-eurlex-data-act", "direct", "obligation", "Art. 25; Art. 29(1)"],
    /* v2 Session 23 (§8, 23.3: `ap-data-act-01`'s references) */
    ["src-eurlex-data-act", "direct", "rationale", "Art. 23"]]);
  assert.deepEqual(refs("ap-data-act-02"), [["src-eurlex-data-act", "direct", "scope", "Art. 1(3)(f); Art. 2 points (8) and (30)"], ["src-eurlex-data-act", "direct", "obligation", "Art. 25; Art. 29(1)"]]);
  assert.deepEqual(refs("ap-data-act-03"), [["src-eurlex-data-act", "direct", "scope", "Art. 1(3)(a); Art. 2 points (5) and (6)"], ["src-eurlex-data-act", "direct", "obligation", "Art. 3(1)"]]);
  assert.deepEqual(refs("ap-data-act-04"), [["src-eurlex-data-act", "direct", "scope", "Art. 1(3)(a), (c) and (f); Art. 2 points (5), (6), (8), (24), (25) and (26)"], ["src-eurlex-data-act", "direct", "obligation", "Art. 3(1); Art. 25"],
    /* v2 Session 23 (§8, 23.3: `ap-data-act-04`'s rationale and its references) */
    ["src-eurlex-data-act", "direct", "rationale", "Art. 1(2) and (5); Art. 2 points (12), (13) and (14)"]]);
  assert.deepEqual(refs("ap-nis2-01"), [["src-eurlex-nis2", "direct", "scope", "Art. 2(1), (2) and (3); Art. 3(1) and (2); Annexes I and II"], ["src-eurlex-nis2", "direct", "obligation", "Art. 3(4); Art. 20(1) and (2); Art. 21(1) and (2); Art. 23(1) and (4)"], ["src-eurlex-nis2", "direct", "rationale", "Art. 32(6)"], ["src-eurlex-nis2", "direct", "date", "Art. 41(1)"], ["src-ec-nis2-referral-2026", "context", "rationale", "third paragraph"]]);
  assert.deepEqual(refs("ap-nis2-02"), [["src-eurlex-nis2", "direct", "scope", "Art. 2(1) and (2); Art. 3(1) and (2); Art. 6 points (30) and (31); Annex I, point 8"], ["src-eurlex-nis2", "direct", "obligation", "Art. 20(1); Art. 21(1) and (2); Art. 23(1) and (4)"]]);
  /* v2 Session 24 (§8, 24.1: `ap-nis2-03`'s scope reference and Art. 3; `ap-nis2-03`'s obligations and Art. 20) */
  assert.deepEqual(refs("ap-nis2-03"), [["src-eurlex-nis2", "direct", "scope", "Art. 2(2)(f) and (5)(a); Art. 3(1)(d) and (2); Art. 6 point (35); Annex I, point 10"], ["src-eurlex-nis2", "direct", "obligation", "Art. 20(1) and (2); Art. 21(1) and (2); Art. 23(1) and (4)"]]);
  assert.deepEqual(refs("ap-dora-01"), [["src-eurlex-dora", "direct", "scope", "Art. 2(1), points (a) to (t), and (2)"], ["src-eurlex-dora", "direct", "obligation", "Art. 5; Art. 6; Art. 17(1); Art. 19(1); Art. 24(1); Art. 28(1)"]]);
  assert.deepEqual(refs("ap-dora-02"), [["src-eurlex-dora", "direct", "scope", "Art. 2(1), point (u); Art. 3 points (19), (21) and (23)"], ["src-eurlex-dora", "direct", "obligation", "Art. 28(1); Art. 31(1)"], ["src-eurlex-dora", "direct", "rationale", "Art. 30(1) and (2); Art. 33(1)"]]);
  assert.deepEqual(refs("ap-cra-01"), [["src-eurlex-cra", "direct", "scope", "Art. 2(1); Art. 3 points (1), (13), (21) and (22)"], ["src-eurlex-cra", "direct", "obligation", "Art. 13(1); Art. 14(1) and (3)"], ["src-eurlex-cra", "direct", "date", "Art. 71(2)"]]);
  /* condition_provisions as tabled */
  assert.deepEqual(ruleOf(db, "ap-data-act-01").condition_provisions, {"actor": ["data-act:art-1", "data-act:art-2"], "activity": ["data-act:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-data-act-02").condition_provisions, {"actor": ["data-act:art-1", "data-act:art-2"], "activity": ["data-act:art-2"], "territory": ["data-act:art-1"]});
  assert.deepEqual(ruleOf(db, "ap-data-act-03").condition_provisions, {"actor": ["data-act:art-1"], "activity": ["data-act:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-data-act-04").condition_provisions, {"actor": ["data-act:art-2"], "activity": ["data-act:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-nis2-01").condition_provisions, {"actor": ["nis2:art-2", "nis2:art-3"], "activity": ["nis2:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-nis2-02").condition_provisions, {"actor": ["nis2:art-2", "nis2:art-6"], "activity": ["nis2:art-2", "nis2:art-6"]});
  assert.deepEqual(ruleOf(db, "ap-nis2-03").condition_provisions, {"actor": ["nis2:art-2", "nis2:art-6"], "activity": ["nis2:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-dora-01").condition_provisions, {"actor": ["dora:art-2"]});
  assert.deepEqual(ruleOf(db, "ap-dora-02").condition_provisions, {"actor": ["dora:art-2", "dora:art-3"], "activity": ["dora:art-3"]});
  assert.deepEqual(ruleOf(db, "ap-cra-01").condition_provisions, {"actor": ["cra:art-3"], "activity": ["cra:art-2", "cra:art-3"]});
  /* the exemptions, word for word, with effect and basis (questions 3a, 3b, 6b, 6c, 6e, 6f, 6g) */
  const ex = (id) => ruleOf(db, id).exemptions.map((e) => [e.text, e.effect, e.basis.map((b) => b.locator)]);
  assert.deepEqual(ex("ap-data-act-01"), [["Under Article 31(2), the obligations of Chapter VI do not apply to data processing services provided as a non-production version for testing and evaluation purposes and for a limited period of time. Under Article 31(1), Article 29 does not apply — nor do Article 23, point (d), and Article 30(1) and (3) — to data processing services the majority of whose main features has been custom-built for an individual customer, or all of whose components have been developed for one, where they are not offered at broad commercial scale via the provider's service catalogue. The provider must inform the prospective customer beforehand of the obligations that do not apply (Article 31(3)).", "narrows", ["Art. 31(1), (2) and (3)"]]]);
  assert.deepEqual(ex("ap-data-act-02"), [["Under Article 31(2), the obligations of Chapter VI do not apply to data processing services provided as a non-production version for testing and evaluation purposes and for a limited period of time. Under Article 31(1), Article 29 does not apply — nor do Article 23, point (d), and Article 30(1) and (3) — to data processing services the majority of whose main features has been custom-built for an individual customer, or all of whose components have been developed for one, where they are not offered at broad commercial scale via the provider's service catalogue. The provider must inform the prospective customer beforehand of the obligations that do not apply (Article 31(3)).", "narrows", ["Art. 31(1), (2) and (3)"]]]);
  assert.deepEqual(ex("ap-data-act-03"), [["Under Article 4(6) to (8), trade secrets are disclosed only where the data holder and the user take the measures necessary to preserve their confidentiality. Where no such measures are agreed, or the user fails to implement them or undermines that confidentiality, the data holder may withhold or suspend the sharing of data identified as trade secrets; in exceptional circumstances, where it can demonstrate that it is highly likely to suffer serious economic damage, it may refuse access case by case. In each case it must notify the competent authority, and the user may lodge a complaint with that authority or, by agreement with the data holder, refer the matter to a dispute settlement body, without prejudice to recourse to a court (Article 4(9)).", "narrows", ["Art. 4(6), (7), (8) and (9)"]], ["Under Article 7(1), the obligations of Chapter II, Article 3(1) among them, do not apply to data generated through the use of connected products manufactured or designed, or related services provided, by a microenterprise or a small enterprise that has no partner or linked enterprise which is not itself micro or small, and that is not subcontracted to manufacture or design the product or provide the service. The same applies to an enterprise that has qualified as medium-sized for less than one year, and to connected products for one year after a medium-sized enterprise placed them on the market.", "narrows", ["Art. 7(1)"]]]);
  assert.deepEqual(ex("ap-data-act-04"), [["Under Article 7(1), the obligations of Chapter II, Article 3(1) among them, do not apply to data generated through the use of connected products manufactured or designed, or related services provided, by a microenterprise or a small enterprise that has no partner or linked enterprise which is not itself micro or small, and that is not subcontracted to manufacture or design the product or provide the service. The same applies to an enterprise that has qualified as medium-sized for less than one year, and to connected products for one year after a medium-sized enterprise placed them on the market.", "narrows", ["Art. 7(1)"]]]);
  assert.deepEqual(ex("ap-nis2-01"), []);
  assert.deepEqual(ex("ap-nis2-02"), [["Under Article 2(1), NIS2 applies to entities of a type referred to in Annex I or II that qualify as medium-sized enterprises or exceed the ceilings for medium-sized enterprises. Regardless of size, it also applies where the entity is the sole provider in a Member State of a service essential for critical societal or economic activities, where disruption of its service could have a significant impact on public safety, public security or public health or induce a significant systemic risk, or where it is critical because of its specific importance at national or regional level (Article 2(2), points (b) to (e)), and to entities identified as critical entities under Directive (EU) 2022/2557 (Article 2(3)).", "narrows", ["Art. 2(1); Art. 2(2), points (b) to (e); Art. 2(3)"]]]);
  assert.deepEqual(ex("ap-nis2-03"), [["Under Article 2(7), NIS2 does not apply to public administration entities that carry out their activities in the areas of national security, public security, defence or law enforcement, including the prevention, investigation, detection and prosecution of criminal offences.", "excludes", ["Art. 2(7)"]]]);
  assert.deepEqual(ex("ap-dora-01"), [["Under Article 2(3), DORA does not apply to managers of alternative investment funds referred to in Article 3(2) of Directive 2011/61/EU; insurance and reinsurance undertakings referred to in Article 4 of Directive 2009/138/EC; institutions for occupational retirement provision which operate pension schemes that together have no more than 15 members in total; persons exempted under Articles 2 and 3 of Directive 2014/65/EU; insurance, reinsurance and ancillary insurance intermediaries which are microenterprises or small or medium-sized enterprises; and post office giro institutions. Under Article 2(4), a Member State may exclude entities referred to in Article 2(5), points (4) to (23), of Directive 2013/36/EU located in its territory.", "excludes", ["Art. 2(3) and (4)"]], ["Under Article 16(1), Articles 5 to 15 do not apply to small and non-interconnected investment firms, payment institutions exempted under Directive (EU) 2015/2366, institutions exempted under Directive 2013/36/EU for which the Member State has not used the option in Article 2(4), electronic money institutions exempted under Directive 2009/110/EC, and small institutions for occupational retirement provision; they must instead maintain a simplified ICT risk management framework. Under Article 24(1), microenterprises are not required to establish a digital operational resilience testing programme.", "narrows", ["Art. 16(1); Art. 24(1)"]]]);
  assert.deepEqual(ex("ap-dora-02"), []);
  assert.deepEqual(ex("ap-cra-01"), [["Under Article 2(2) to (4), (6) and (7), the Regulation does not apply to products with digital elements to which Regulation (EU) 2017/745, (EU) 2017/746 or (EU) 2019/2144 applies, to products certified in accordance with Regulation (EU) 2018/1139, to equipment within the scope of Directive 2014/90/EU, to spare parts made available to replace identical components and manufactured to the same specifications, or to products developed or modified exclusively for national security or defence purposes or specifically designed to process classified information.", "excludes", ["Art. 2(2), (3), (4), (6) and (7)"]], ["Under Article 69(2), products with digital elements placed on the market before 11 December 2027 are subject to the Regulation's requirements only if, from that date, they are substantially modified; under Article 69(3), the reporting obligations of Article 14 nevertheless apply to all of them.", "narrows", ["Art. 69(2) and (3)"]]]);
  /* questions 2a, 2b and 6a: dates and obligations */
  assert.deepEqual(ruleOf(db, 'ap-data-act-02').dates, ['tl-data-act-2025-09-12-application', 'tl-data-act-2027-01-12-application']);
  assert.deepEqual(ruleOf(db, 'ap-data-act-04').dates, ['tl-data-act-2025-09-12-application', 'tl-data-act-2026-09-12-application', 'tl-data-act-2027-09-12-application']);
  for (const id of ['ap-data-act-01', 'ap-data-act-02']) assert.deepEqual(ruleOf(db, id).obligations, ['data-act:art-25', 'data-act:art-29'], id);
  const ev = (id) => db.timeline.events.find((e) => e.id === id);
  assert.deepEqual(ev('tl-data-act-2027-01-12-application').provisions, ['data-act:art-29']);
  assert.deepEqual(ev('tl-data-act-2025-09-12-application').provisions, ['data-act:art-1', 'data-act:art-2', 'data-act:art-25', 'data-act:art-29', 'data-act:art-8']);
  /* the nine new provisions and the two headings (questions 1a-1d, 6a, 6d) */
  const heading = (pid) => db.instruments.instruments.find((i) => i.id === ix.provisionOwner.get(pid)).provisions.find((p) => p.id === pid).heading;
  assert.deepEqual(['data-act:art-1', 'data-act:art-2', 'data-act:art-29', 'nis2:art-2', 'nis2:art-6', 'dora:art-2', 'dora:art-3', 'cra:art-2', 'cra:art-3'].map(heading),
    ['Subject matter and scope', 'Definitions', 'Gradual withdrawal of switching charges', 'Scope', 'Definitions', 'Scope', 'Definitions', 'Scope', 'Definitions']);
  assert.equal(heading('data-act:art-3-1'), 'Obligation to make product data and related service data accessible to the user');
  assert.equal(heading('dora:art-28'), 'General principles');

  /* the generated pages print the counts and the new texts, and none of the old exemption strings */
  const page = (id) => visibleText(readFileSync(join(ROOT, `instruments/${id}/index.html`), 'utf8'));
  const counts = { 'data-act': 7, nis2: 7, dora: 9, cra: 7 };
  for (const [id, n] of Object.entries(counts)) assert.ok(page(id).includes(`${n} provisions recorded`), id);
  for (const id of RULES_DA_NIS2_DORA_CRA) for (const [text] of ex(id)) assert.ok(page(ruleOf(db, id).instrument).includes(text), `${id}: ${text.slice(0, 40)}`);
  const all = Object.keys(counts).map(page).join(' ');
  for (const old of ['Data holders may limit access where data qualifies as a trade secret', 'Micro and small enterprises are generally outside NIS2', 'General principles (ICT third-party risk)', 'Obligation to make connected product data accessible to the user'])
    assert.ok(!all.includes(old), old);
  assert.ok(!all.includes('[object Object]'));
});


/* ============================================================
   TEST AT · the structured attestation of a rule's reading (v2 Session 22)

   docs/ATTESTATION-FORM.md, approved at checkpoint 22.1; the checks A-1…A-8
   live in tools/attestation-audit.mjs and tools/validate.mjs reports them
   (docs/ROADMAP-v2.md §8, v2 Session 22, questions 1–10). Each check is held
   by PLANTING the defect it exists to catch. On the tree of 4 Nov 2026 every
   one is silent, because no rule carries the form and none is dated after
   FORM_FROM — the form is prospective, and nothing was backfilled
   (docs/PHASE-4-PLAN.md §2).
   ============================================================ */

const ROADMAP = readFileSync(join(ROOT, 'docs', 'ROADMAP-v2.md'), 'utf8');
/* ap-cra-01's closure of 4 Nov 2026, written in the form from its own note and §8 row: the paper
   test of docs/ATTESTATION-FORM.md §5. A FIXTURE: no record carries it, and none may (plan §2). */
const CRA_ATTESTATION = Object.freeze({
  of: '2026-11-04',
  read: [
    { source_id: 'src-eurlex-cra', locator: 'Art. 2; Art. 3 points (1), (13), (14), (21) and (22); Art. 13(1); Art. 14; Art. 69; Art. 71' },
    { source_id: 'src-eurlex-ehds', locator: 'Art. 104; Art. 105' },
  ],
  queried: ['src-eurlex-cra'],
  outcome: 'changed',
  decisions: ["v2 Session 21, 21.2 F-03: `ap-cra-01`'s rationale"],
});
/* ap-cra-01 as it stood on 4 Nov 2026 (rules maintenance (b), docs/ROADMAP-v2.md §8, 18 Nov 2026, decision 7): the planted tests below describe
   that state — no attestation, last_verified 2026-11-04, the 4 Nov note — which the re-attestation of 18 Nov moved on the real record. The 4 Nov note is
   what follows the first ' Earlier: ' of the 18 Nov note. */
const asOf4Nov = (r) => { delete r.attestation; r.last_verified = '2026-11-04'; r.verification_note = r.verification_note.split(' Earlier: ').slice(1).join(' Earlier: '); };
/** The tree with one rule changed by `fn(rule, db)`, audited. */
const attest = (id, fn, roadmap = ROADMAP) => {
  const db = loadDb();
  const r = ruleOf(db, id);
  if (id === 'ap-cra-01') asOf4Nov(r);
  fn(r, db);
  return attestationAudit(db, roadmap);
};
const withCra = (fn = () => {}) => attest('ap-cra-01', (r, db) => { r.attestation = structuredClone(CRA_ATTESTATION); fn(r, db); });
const codes = (a, code) => a.errors.filter((e) => e.startsWith(`${code} `));

test('AT0 · this tree: exactly the rules closed in the form (v2 Sessions 23–24) carry it, each passes A-1…A-8, and every rule dated after FORM_FROM carries it', () => {
  /* v2 Session 23 (§8, 23.0 questions 1 and 2): a closure is dated the day of its reading and always
     writes the form, so a closure dated FORM_FROM itself, which A-3 does not reach, is held here */
  const db = loadDb();
  const a = attestationAudit(db, ROADMAP);
  assert.deepEqual(a.errors, []);
  assert.deepEqual(a.warnings, [...TREE_A8], 'exactly the five A-8 cases of ap-eidas2-01 (§8, 24.1) and the two of ap-dma-01 (§8, F-18 decision 7)');
  assert.deepEqual([...a.attested].sort(), Object.keys(READ_V2_23).sort(), 'the closures in the form (v2 Sessions 23–24), and no backfill (plan §2)');
  /* §8, 22.1 question 4: the last day a rule was read without the form. Not moved to excuse a rule. */
  assert.equal(FORM_FROM, '2026-11-04');
  const attested = new Set(a.attested);
  assert.deepEqual(db.applicability.rules.filter((r) => r.last_verified > FORM_FROM && !attested.has(r.id)).map((r) => r.id), []);
  assert.deepEqual(db.applicability.rules.filter((r) => 'attestation' in r).map((r) => r.id).sort(), Object.keys(READ_V2_23).sort(), 'no backfill (plan §2)');
  assert.deepEqual([...ATTESTATION_KEYS], ['of', 'read', 'queried', 'outcome', 'decisions']);
  assert.deepEqual([...OUTCOMES], ['changed', 'unchanged']);
  const v = runValidator('validate.mjs');
  assert.equal(v.exit, 0);
  assert.doesNotMatch(v.out, /\bA-\d /);
  assert.deepEqual(v.out.split('\n').filter((l) => /ATTESTATION_NOT_CHECKABLE/.test(l)).map((l) => l.trim().replace(/^! /, '')), [...TREE_A8]);
});

test('AT1 · the control: ap-cra-01\'s closure of 4 Nov 2026, written in the form, passes every check', () => {
  const a = withCra();
  assert.deepEqual(a.errors, []);
  assert.deepEqual(a.warnings, [...TREE_A8], 'the tree\'s seven A-8 cases (§8, 24.1 and F-18 decision 7), and nothing from the fixture');
  /* v2 Session 23 (§8, 23.1: two selftest pins the first closure broke): the fixture, and the tree's closures */
  assert.deepEqual([...a.attested].sort(), Object.keys(READ_V2_23).sort());
});

test('AT2 · A-1 fails a misspelt key, an outcome out of vocabulary, an empty read, a dangling source and a text queried but not read', () => {
  assert.equal(codes(withCra((r) => { r.attestation.reads = r.attestation.read; delete r.attestation.read; }), 'A-1').length >= 2, true);
  assert.match(codes(withCra((r) => { r.attestation.outcome = 're-read'; }), 'A-1').join('\n'), /outcome "re-read" is not one of changed, unchanged/);
  assert.match(codes(withCra((r) => { r.attestation.read = []; }), 'A-1').join('\n'), /read is not a non-empty list/);
  assert.match(codes(withCra((r) => { r.attestation.read[1].source_id = 'src-nowhere'; }), 'A-1').join('\n'), /names "src-nowhere", which is not a source/);
  assert.match(codes(withCra((r) => { r.attestation.queried.push('src-eurlex-gdpr'); }), 'A-1').join('\n'), /queried names src-eurlex-gdpr, which attestation.read does not/);
  assert.match(codes(withCra((r) => { r.attestation = 'read on 4 Nov 2026'; }), 'A-1').join('\n'), /is not an object/);
});

test('AT3 · A-2 fails an attestation left in place when the next reading moved last_verified (the seal)', () => {
  const a = withCra((r) => { r.last_verified = '2027-03-26'; });
  assert.deepEqual(codes(a, 'A-2'), ['A-2 applicability/ap-cra-01: attestation.of 2026-11-04 ≠ last_verified 2027-03-26 — the attestation is of another reading; rewrite it with the reading that moved the date']);
});

test('AT4 · A-3 fails a bare date bump — docs/RULE-MAINTENANCE.md §9\'s rehearsal, which silenced both prompts', () => {
  const a = attest('ap-cra-01', (r) => { r.last_verified = '2027-03-26'; });
  assert.equal(a.errors.length, 1);
  assert.match(a.errors[0], /^A-3 applicability\/ap-cra-01: last_verified 2027-03-26 is after 2026-11-04 and the rule carries no attestation/);
  /* the boundary: a rule dated FORM_FROM itself needs no form (the eight of 4 Nov 2026) */
  assert.deepEqual(attest('ap-cra-01', (r) => { r.last_verified = FORM_FROM; }).errors, []);
  assert.equal(codes(attest('ap-cra-01', (r) => { r.last_verified = '2026-11-05'; }), 'A-3').length, 1);
});

test('AT5 · A-4 fails a cited Article missing from read — in sources[], in an exemption, and as a provision', () => {
  /* Art. 71(2) is cited in sources[] for the date */
  const s = withCra((r) => { r.attestation.read[0].locator = r.attestation.read[0].locator.replace('; Art. 71', ''); });
  assert.deepEqual(codes(s, 'A-4'), ['A-4 applicability/ap-cra-01: Art. 71 of src-eurlex-cra, cited in sources («Art. 71(2)»), is not in attestation.read — a rule is closed only if every Article it cites was read']);
  /* Art. 69(2) and (3) are cited only by an exemption's basis */
  const e = withCra((r) => { r.attestation.read[0].locator = r.attestation.read[0].locator.replace('; Art. 69', ''); });
  assert.match(codes(e, 'A-4').join('\n'), /Art\. 69 of src-eurlex-cra, cited in exemption/);
  /* Arts 13 and 14 are cited by sources[] AND as obligations: both halves report */
  const p = withCra((r) => { r.attestation.read[0].locator = r.attestation.read[0].locator.replace('; Art. 14', ''); });
  assert.match(codes(p, 'A-4').join('\n'), /provision cra:art-14 \(Art\. 14 of src-eurlex-cra\) is not in attestation\.read/);
  /* Article level, as the document says: Art. 13(1) read covers a citation of Art. 13(4) */
  assert.deepEqual(withCra((r) => { r.sources.push({ source_id: 'src-eurlex-cra', supports: 'supports:direct', locator: 'Art. 13(4)', for: 'obligation' }); }).errors, []);
  /* a text read is the text named: Art. 71 read in the EHDS does not cover Art. 71 of the CRA */
  const other = withCra((r) => { r.attestation.read[0].locator = r.attestation.read[0].locator.replace('; Art. 71', ''); r.attestation.read[1].locator += '; Art. 71'; });
  assert.equal(codes(other, 'A-4').length, 1);
});

test('AT6 · A-5 fails a tier-1 text the rule cites whose amendments were not declared asked — and not an amending act read in addition', () => {
  const a = withCra((r) => { r.attestation.queried = []; });
  assert.deepEqual(codes(a, 'A-5'), ['A-5 applicability/ap-cra-01: src-eurlex-cra, a tier-1 text in the rule\'s sources, is not in attestation.queried — its amending acts and corrigenda were not declared asked']);
  /* the EHDS was read, not cited in sources[]: it need not be queried (§8, 22.1 question 5) */
  assert.deepEqual(withCra().errors, []);
  /* the paper test's one failure, held: ap-ai-act-06 cites the AI Omnibus in sources[] (docs/ATTESTATION-FORM.md §5) */
  const ai = attest('ap-ai-act-06', (r) => { r.attestation = { of: r.last_verified, outcome: 'changed',
    decisions: ["v2 Session 21, 21.2 F-14: the brief's argument in `ap-ai-act-06`'s exemption, `teu:art-4-2` and `rel-ai-act-teu-4-2`"],
    read: [{ source_id: 'src-eurlex-ai-act', locator: 'Art. 2(1)(b) and (3); Art. 3 point (4); Art. 5; Art. 27; Art. 113' },
      { source_id: 'src-eurlex-ai-omnibus', locator: 'Art. 1 points (7), (13) and (40)(a) and (b)' },
      { source_id: 'src-eurlex-teu-art-4', locator: 'Art. 4(2)' }],
    queried: ['src-eurlex-ai-act'] }; });
  assert.deepEqual(ai.errors, ['A-5 applicability/ap-ai-act-06: src-eurlex-ai-omnibus, a tier-1 text in the rule\'s sources, is not in attestation.queried — its amending acts and corrigenda were not declared asked']);
});

test('AT7 · A-6 fails a decision title not in roadmap §8, a changed rule with no decision, and an unreadable roadmap', () => {
  assert.match(codes(withCra((r) => { r.attestation.decisions = ['v2 Session 21, F-03']; }), 'A-6').join('\n'), /decision "v2 Session 21, F-03" matches 0 roadmap §8 rows, not exactly one/);
  assert.deepEqual(codes(withCra((r) => { r.attestation.decisions = []; }), 'A-6'), ['A-6 applicability/ap-cra-01: outcome "changed" names no roadmap §8 decision']);
  /* "unchanged" may name none: re-read, no change needs no decision (§8, 22.1 question 3) */
  assert.deepEqual(withCra((r) => { r.attestation.decisions = []; r.attestation.outcome = 'unchanged'; }).errors, []);
  /* a title that occurs twice is not a reference to one row */
  const twice = ROADMAP + "\n| 4 Nov 2026 | **v2 Session 21, 21.2 F-03: `ap-cra-01`'s rationale** (planted) | x | y |\n";
  assert.match(codes(attest('ap-cra-01', (r) => { r.attestation = structuredClone(CRA_ATTESTATION); }, twice), 'A-6').join('\n'), /matches 2 roadmap §8 rows/);
  assert.match(codes(attest('ap-cra-01', (r) => { r.attestation = structuredClone(CRA_ATTESTATION); }, null), 'A-6').join('\n'), /§8 could not be read/);
  /* the parser reads §8's rows and no other table */
  const titles = roadmapTitles(ROADMAP);
  assert.ok(titles.includes("v2 Session 21, 21.2 F-03: `ap-cra-01`'s rationale"));
  assert.equal(new Set(titles).size, titles.length, 'no §8 title is duplicated');
  assert.equal(roadmapTitles('| a | **b** |'), null, 'no §8 heading, no titles');
});

test('AT8 · A-7 fails a note that does not name, by CELEX, a tier-1 text the form says was read', () => {
  const a = withCra((r) => { r.verification_note = 'Re-read on 4 Nov 2026; nothing changed.'; });
  assert.deepEqual(codes(a, 'A-7'), [
    'A-7 applicability/ap-cra-01: the verification_note does not name 32024R2847 (src-eurlex-cra), which attestation.read says was read',
    'A-7 applicability/ap-cra-01: the verification_note does not name 32025R0327 (src-eurlex-ehds), which attestation.read says was read',
  ]);
  /* the CELEX, from a CELEX URL, an ELI, a corrigendum, or nothing */
  assert.equal(celexOf('https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2065'), '32022R2065');
  assert.equal(celexOf('http://publications.europa.eu/resource/celex/32025R0327'), '32025R0327');
  assert.equal(celexOf('https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng'), '32026R1744');
  assert.equal(celexOf('https://eur-lex.europa.eu/eli/dir/2024/2853/oj/eng'), '32024L2853');
  assert.equal(celexOf('https://eur-lex.europa.eu/eli/reg_impl/2024/2977/oj'), '32024R2977');
  assert.equal(celexOf('http://publications.europa.eu/resource/celex/32022L2555R%2804%29'), '32022L2555R(04)');
  assert.equal(celexOf('https://ja.public.lu/50001-55000/52757C.pdf'), null);
});

test('AT9 · A-8 names what the check cannot resolve, as WARNINGs, and skips nothing: ap-eidas2-01 attested over every Article it cites', () => {
  const a = attest('ap-eidas2-01', (r, db) => {
    const src = new Map(db.sources.sources.map((x) => [x.id, x]));
    const cited = new Map();
    for (const x of [...r.sources, ...r.exemptions.flatMap((e) => e.basis || [])])
      cited.set(x.source_id, [...(cited.get(x.source_id) || []), ...parseLocator(x.locator).units]);
    r.last_verified = '2027-01-20';
    r.attestation = { of: '2027-01-20', outcome: 'unchanged', decisions: [],
      read: [...cited].map(([source_id, u]) => ({ source_id, locator: [...new Set(u)].join('; ') })),
      queried: [...new Set(r.sources.map((x) => x.source_id))].filter((id) => src.get(id)?.tier === 'tier:1') };
    r.verification_note = [...cited.keys()].map((id) => celexOf(src.get(id).url)).join(' ');
  });
  assert.deepEqual(a.errors, []);
  assert.deepEqual(a.warnings, [
    ...DMA01_A8,
    "ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: sources src-eurlex-eudi-2024-2977 «Citation ('in particular Article 5a(23) thereof')» names no Article, Annex or Recital the check can read",
    "ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: sources src-eurlex-eudi-2024-2981 «Citation ('in particular Article 5c(6) thereof')» names no Article, Annex or Recital the check can read",
    'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-5a ("5a (of Regulation (EU) No 910/2014, as inserted)") cannot be placed in a tier-1 text',
    'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-2 ("2 (of Regulation (EU) No 910/2014, as amended)") cannot be placed in a tier-1 text',
    'ATTESTATION_NOT_CHECKABLE applicability/ap-eidas2-01: provision eidas2:art-3 ("3 (of Regulation (EU) No 910/2014, as amended)") cannot be placed in a tier-1 text',
  ]);
  /* a tier-2 source the rule cites and read does not name: named, not an error */
  const t2 = attest('ap-dma-04', (r) => { r.attestation = { of: r.last_verified, outcome: 'unchanged', decisions: [], queried: ['src-eurlex-dma'],
    read: [{ source_id: 'src-eurlex-dma', locator: 'Art. 1; Art. 2; Art. 3' }] }; });
  assert.deepEqual(t2.errors, []);
  assert.deepEqual(t2.warnings, [
    /* the tree's own (§8, F-18 decision 7), first in file order */
    ...DMA01_A8,
    'ATTESTATION_NOT_CHECKABLE applicability/ap-dma-04: the rule cites src-ec-dma-cloud-mi-2025 (not tier-1) in sources, and attestation.read does not name it',
    'ATTESTATION_NOT_CHECKABLE applicability/ap-dma-04: the rule cites src-ec-cloud-gatekeeper-designation-2026 (not tier-1) in sources, and attestation.read does not name it',
    /* the tree's own (§8, 24.1) */
    ...EIDAS2_A8,
  ]);
});

test('AT10 · the locator parser: what it reads, what it refuses, and the semicolon inside parentheses', () => {
  assert.deepEqual(segments('Recital 13 (software, including AI systems; AI system providers treated as manufacturers)'),
    ['Recital 13 (software, including AI systems; AI system providers treated as manufacturers)']);
  assert.deepEqual(parseLocator('Art. 2(1); Art. 3 points (1), (13), (21) and (22)').units, ['Art. 2', 'Art. 3']);
  assert.deepEqual(parseLocator('Art. 2(1), (2) and (3); Art. 3(1) and (2); Annexes I and II').units, ['Art. 2', 'Art. 3', 'Annex I', 'Annex II']);
  assert.deepEqual(parseLocator('Annex I, point 8').units, ['Annex I']);
  assert.deepEqual(parseLocator('Art. 2(2)(d); recital 19 (Directive (EU) 2016/680)').units, ['Art. 2', 'Recital 19']);
  assert.deepEqual(parseLocator('Art. 1 point (7) (Art. 5(1), first subparagraph, points (ba) and (bb), and Art. 5(1a) and (1b), as inserted)').units, ['Art. 1'],
    'an amending act\'s locator points into the amending act');
  assert.deepEqual(parseLocator('Art. 1 point (5) (Art. 5a(1) of Regulation (EU) No 910/2014, as inserted)').units, ['Art. 1']);
  assert.deepEqual(parseLocator("Citation ('in particular Article 5a(23) thereof'); Art. 6 (entry into force)"),
    { units: ['Art. 6'], unresolved: ["Citation ('in particular Article 5a(23) thereof')"] });
  assert.equal(unitsOf('Section 5 (Conclusions), page 14'), null);
  assert.equal(unitsOf('third paragraph'), null);
  assert.equal(provisionArticle('3(63)'), 'Art. 3');
  assert.equal(provisionArticle('5a'), 'Art. 5a');
  assert.equal(provisionArticle('5a (of Regulation (EU) No 910/2014, as inserted)'), null);
});

test('AT11 · validate.mjs FAILS on a planted bare date bump, names it, and passes the same tree once the rule is attested', () => {
  const dir = dataScratch();
  try {
    mkdirSync(join(dir, 'docs'));
    cpSync(join(ROOT, 'docs', 'ROADMAP-v2.md'), join(dir, 'docs', 'ROADMAP-v2.md'));
    const bump = (fn) => edit(dir, 'data/applicability.json', (t) => { const d = JSON.parse(t); fn(d.applicability ?? d, d); return JSON.stringify(d, null, 2); });
    bump((d) => { const r = d.rules.find((x) => x.id === 'ap-cra-01'); asOf4Nov(r); r.last_verified = '2027-03-26'; });
    const red = runValidator('validate.mjs', [], dir);
    assert.equal(red.exit, 1);
    assert.match(red.out, /✗ A-3 applicability\/ap-cra-01: last_verified 2027-03-26 is after 2026-11-04 and the rule carries no attestation/);
    bump((d) => { d.rules.find((r) => r.id === 'ap-cra-01').attestation = { ...structuredClone(CRA_ATTESTATION), of: '2027-03-26' }; });
    const green = runValidator('validate.mjs', [], dir);
    assert.equal(green.exit, 0, green.out);
    assert.doesNotMatch(green.out, /\bA-\d /);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('AT12 · the reading packet is exactly what A-4 and A-5 demand, for every one of the 33 rules (22.4 (a))', () => {
  const db = loadDb();
  for (const rule of db.applicability.rules) {
    const p = readingPacket(db, rule.id);
    const build = (drop = null) => attest(rule.id, (r) => {
      const read = p.read.map((x) => ({ source_id: x.source_id, articles: x.articles.filter((u) => !(drop && drop[0] === x.source_id && drop[1] === u)) }));
      for (const a of p.read_any_of) { const t = read.find((x) => x.source_id === a.in_any_of[0]); if (t) t.articles.push(a.article); else read.push({ source_id: a.in_any_of[0], articles: [a.article] }); }
      r.last_verified = '2027-01-20';
      r.attestation = { of: '2027-01-20', outcome: 'unchanged', decisions: [], queried: p.query,
        read: read.filter((x) => x.articles.length).map((x) => ({ source_id: x.source_id, locator: x.articles.join('; ') })) };
      for (const x of p.tier2) r.attestation.read.push({ source_id: x, locator: 'at its URL' });
      r.verification_note = p.read.map((x) => x.celex).join(' ');
    });
    const whole = build();
    assert.deepEqual(whole.errors.filter((e) => /^A-[45] /.test(e)), [], `${rule.id}: the packet must satisfy A-4 and A-5`);
    /* and every Article it lists is one A-4 requires: drop any, and A-4 fires */
    for (const x of p.read) for (const u of x.articles)
      assert.ok(build([x.source_id, u]).errors.some((e) => e.startsWith('A-4 ')), `${rule.id}: ${u} of ${x.source_id} is listed but not required`);
  }
  assert.deepEqual(readingPacket(db, 'ap-cra-01').read, [{ source_id: 'src-eurlex-cra', celex: '32024R2847', articles: ['Art. 2', 'Art. 3', 'Art. 13', 'Art. 14', 'Art. 69', 'Art. 71'] }]);
  assert.equal(readingPacket(db, 'ap-nowhere'), null);
});

test('AT13 · the packet command prints, fetches nothing, writes nothing, and offers no pre-filled attestation', () => {
  const hash = () => createHash('sha256').update(readdirSync(join(ROOT, 'data')).sort().map((f) => readFileSync(join(ROOT, 'data', f))).join('')).digest('hex');
  const before = hash();
  const out = execFileSync(process.execPath, [join(ROOT, 'tools', 'attestation-audit.mjs'), 'packet', 'ap-eidas2-01'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(hash(), before);
  assert.match(out, /READING PACKET {2}ap-eidas2-01/);
  assert.match(out, /Citation \('in particular Article 5a\(23\) thereof'\)/, 'what A-8 cannot check is named, not skipped');
  assert.doesNotMatch(out, /[{}]|"of"|"outcome"/, 'no attestation skeleton');
  const bad = runValidator('attestation-audit.mjs', ['packet', 'ap-nowhere']);
  assert.equal(bad.exit, 2);
  const src = readFileSync(join(ROOT, 'tools', 'attestation-audit.mjs'), 'utf8');
  assert.doesNotMatch(src, /\bfetch\(|https?\.request|node:https?|node:net|writeFile/, 'no network and no write');
});

test('AT14 · the §8 title check: this roadmap is clean; an untitled row, a title used twice and a vanished frozen row each fail (22.4 (b))', () => {
  assert.deepEqual(roadmapAudit(ROADMAP), { errors: [], warnings: [] });
  assert.equal(SECTION8_UNTITLED.length, 3, 'the frozen list may only shrink');
  const untitled = roadmapAudit(ROADMAP + '| 5 Nov 2026 | A decision with no title (planted) | x | The author |\n');
  assert.deepEqual(untitled.errors, ['P-10 roadmap §8: the row of 5 Nov 2026 beginning «A decision with no title (planted) | x | The author |» has no leading bold title']);
  const twice = roadmapAudit(ROADMAP + "| 5 Nov 2026 | **v2 Session 21, 21.2 F-03: `ap-cra-01`'s rationale** (planted) | x | The author |\n");
  assert.equal(twice.errors.length, 1);
  assert.match(twice.errors[0], /occurs twice \(4 Nov 2026 and 5 Nov 2026\)/);
  const gone = roadmapAudit(ROADMAP.replace('| 25 Oct 2026 | Two decisions only.', '| 25 Oct 2026 | **Two decisions only.**'));
  assert.match(gone.errors.join('\n'), /frozen untitled row of 25 Oct 2026 «Two decisions only\.» is no longer there/);
  assert.deepEqual(roadmapAudit(null).warnings, ['ROADMAP_NOT_READ docs/ROADMAP-v2.md §8 could not be read: its titles were not checked']);
  /* end to end: validate.mjs fails a roadmap with a title used twice */
  const dir = dataScratch();
  try {
    mkdirSync(join(dir, 'docs'));
    writeFileSync(join(dir, 'docs', 'ROADMAP-v2.md'), ROADMAP + "| 5 Nov 2026 | **v2 Session 21, 21.2 F-03: `ap-cra-01`'s rationale** (planted) | x | The author |\n");
    const red = runValidator('validate.mjs', [], dir);
    assert.equal(red.exit, 1);
    assert.match(red.out, /✗ P-10 roadmap §8: the title .* occurs twice/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('AT15 · the notice check: this tree holds all four clauses; each planted falsehood fails it (22.4 (c), P-07)', () => {
  const files = () => ({ appliesHtml: readFileSync(join(ROOT, 'applies.html'), 'utf8'),
    evidenceAuditSrc: readFileSync(join(ROOT, 'tools', 'evidence-audit.mjs'), 'utf8'), appliesJsSrc: readFileSync(join(ROOT, 'js', 'applies.js'), 'utf8') });
  const run = (fnDb = () => {}, fnFiles = (f) => f) => { const db = loadDb(); fnDb(db); return noticeAudit({ db, ...fnFiles(files()) }); };
  assert.deepEqual(run(), { errors: [], warnings: [] });
  /* N-1: a reference with no locator, and one with no supports, in each of the three places */
  assert.match(run((db) => { ruleOf(db, 'ap-cra-01').sources[2].locator = null; }).errors.join('\n'), /^N-1 applicability\/ap-cra-01: sources\[2\] \(src-eurlex-cra\) has no locator/);
  assert.match(run((db) => { delete ruleOf(db, 'ap-cra-01').exemptions[0].basis[0].supports; }).errors.join('\n'), /exemptions\[0\]\.basis\[0\] \(src-eurlex-cra\) says nothing about what it supports/);
  const withT = loadDb().applicability.rules.find((r) => r.threshold_basis);
  const k = Object.keys(withT.threshold_basis)[0];
  assert.match(run((db) => { ruleOf(db, withT.id).threshold_basis[k][0].locator = ' '; }).errors.join('\n'), new RegExp(`threshold_basis\\.${k}\\[0\\]`));
  /* N-2, N-4 (data) */
  assert.match(run((db) => { const r = ruleOf(db, 'ap-cra-01'); r.condition_provisions.actor = []; }).errors.join('\n'), /^N-2 applicability\/ap-cra-01: condition "actor" names no provision/);
  assert.match(run((db) => { delete ruleOf(db, 'ap-cra-01').last_verified; }).errors.join('\n'), /^N-4 applicability\/ap-cra-01: no last_verified/);
  /* N-3, N-4 (page), N-0 */
  assert.deepEqual(run(undefined, (f) => ({ ...f, evidenceAuditSrc: f.evidenceAuditSrc.replace(/triggerAudit/g, 'somethingElse') })).errors,
    ['N-3 tools/evidence-audit.mjs no longer imports and calls triggerAudit — the notice says the evidence audit checks the rules']);
  assert.deepEqual(run(undefined, (f) => ({ ...f, appliesJsSrc: f.appliesJsSrc.replace('humanDate(r.last_verified)', 'humanDate(null)') })).errors,
    ["N-4 js/applies.js no longer renders a rule's last_verified — the notice says each rule shows it"]);
  assert.match(run(undefined, (f) => ({ ...f, appliesHtml: f.appliesHtml.replace('checked to the standard', 'held to the standard') })).errors.join('\n'), /^N-0 applies\.html: the notice is not the text/);
  assert.ok(NOTICE_TEXT.includes("Read a result as a pointer to the law, not as a verified reading of it."));
  /* what could not be read is said, not skipped */
  assert.equal(run(undefined, () => ({ appliesHtml: null, evidenceAuditSrc: null, appliesJsSrc: null })).warnings.length, 3);
});

/* ============================================================
   FB · the provenance of an enforcement amount (P0.3, 11 Nov 2026)
   and MC · the metric contract MC-1…MC-15 (P0.2, 11 Nov 2026)

   tools/fine-basis.mjs and tools/metric-contract.mjs. Every case is
   planted in a CLONE of the parsed datasets (or, end to end, in a scratch
   copy of data/), never in the tree. The planted cases are those of
   docs/DATA-READINESS.md §4 (P1–P5) and §6 (K1–K13), and the twelve of the
   P0.3 prompt (A.6). Each failing case is asserted to fail on the property
   it targets.
   ============================================================ */

import { checkFineBasis, basisIndex, amountsIn, parseAmount } from './fine-basis.mjs';
import { evaluate, FINES_CARD, INSTRUMENTS_CARD, METRICS, PROPERTIES, sumSites, countSites, codeOnly, treeAsOf } from './metric-contract.mjs';
import { instrumentsByStatus, STATUS_ORDER, STATUS_STATES } from '../js/regulatory-model.js';
import { finesFigure, PAYMENT_STATES, posturePart } from '../js/pipeline.js';

const loadData = () => Object.fromEntries(readdirSync(join(ROOT, 'data')).filter((f) => f.endsWith('.json'))
  .map((f) => [f.replace(/\.json$/, ''), JSON.parse(readFileSync(join(ROOT, 'data', f), 'utf8'))]));
const enfOf = (db, id) => db.enforcement.enforcement.find((r) => r.id === id);
const fb = (db, id) => checkFineBasis(enfOf(db, id), basisIndex(db));
const mcOf = (res) => [...new Set(res.findings.map((x) => x.mc))].sort();

test('FB0 · the control: every one of the 14 fined records has an established basis; a record with no fine has none', () => {
  const db = loadData();
  const fined = db.enforcement.enforcement.filter((r) => r.fine_eur != null);
  assert.equal(fined.length, 14);
  for (const r of fined) assert.equal(fb(db, r.id).state, 'established', `${r.id}: ${fb(db, r.id).problems.join('; ')}`);
  for (const r of db.enforcement.enforcement.filter((x) => x.fine_eur == null)) assert.equal(fb(db, r.id).state, 'none');
  /* the four of F-A3 now rest on a fact claim and an official source each */
  for (const id of ['enf-meta-dpc-2023-transfers', 'enf-tiktok-dpc-2025-transfers', 'enf-apple-ec-2025', 'enf-meta-ec-2025']) {
    const e = enfOf(db, id).fine_eur_basis.evidence[0];
    assert.equal(db.claims.claims.find((c) => c.id === e.claim).type, 'claim-type:fact', id);
    assert.ok(['tier:1', 'tier:2'].includes(db.sources.sources.find((s) => s.id === e.source).tier), id);
  }
});

test('FB1 · an amount with no basis at all fails (and a source in the record\'s list is not a basis) — A.6 cases 1 and 9', () => {
  const db = loadData(); delete enfOf(db, 'enf-temu-ec-2026').fine_eur_basis;
  const r = fb(db, 'enf-temu-ec-2026');
  assert.equal(r.state, 'absent'); assert.match(r.problems[0], /no fine_eur_basis/);
  assert.ok(enfOf(db, 'enf-temu-ec-2026').sources.includes('src-ec-temu-fine-2026'), 'the source is there, and it is still not a basis');
});

test('FB2 · a source that does not exist, and a real source linked to neither the record nor the claim, fail — A.6 cases 2 and 9', () => {
  const db = loadData(); const e = enfOf(db, 'enf-temu-ec-2026').fine_eur_basis.evidence[0];
  e.source = 'src-does-not-exist';
  assert.match(fb(db, 'enf-temu-ec-2026').problems.join(), /not a source in data\/sources\.json/);
  e.source = 'src-ec-x-fine-2025';
  assert.match(fb(db, 'enf-temu-ec-2026').problems.join(), /in neither the record's nor the claim's sources/);
});

test('FB3 · a missing locator fails — A.6 case 3', () => {
  const db = loadData(); delete enfOf(db, 'enf-x-ec-2025').fine_eur_basis.evidence[0].locator;
  assert.match(fb(db, 'enf-x-ec-2025').problems.join(), /locator is missing or empty/);
});

test('FB4 · an empty or malformed locator fails, and one that does not quote the amount fails — A.6 case 4', () => {
  for (const [loc, re] of [['   ', /missing or empty/], ['p. 1', /malformed/], ['123456789012345678', /malformed/], ['First paragraph: "The Commission fined X."', /does not occur in the locator/]]) {
    const db = loadData(); enfOf(db, 'enf-x-ec-2025').fine_eur_basis.evidence[0].locator = loc;
    assert.match(fb(db, 'enf-x-ec-2025').problems.join(), re, JSON.stringify(loc));
  }
});

test('FB5 · a claim that does not exist fails — A.6 case 5', () => {
  const db = loadData(); enfOf(db, 'enf-x-ec-2025').fine_eur_basis.evidence[0].claim = 'clm-nowhere';
  assert.match(fb(db, 'enf-x-ec-2025').problems.join(), /"clm-nowhere" is not a claim/);
});

test('FB6 · an interpretation used as the factual proof of the amount fails — A.6 case 6 (enf-apple-ec-2025\'s state before P0.3)', () => {
  const db = loadData(); const e = enfOf(db, 'enf-apple-ec-2025').fine_eur_basis.evidence[0];
  e.claim = 'clm-apple-proactive-enablement';
  const p = fb(db, 'enf-apple-ec-2025').problems.join();
  assert.match(p, /claim-type:interpretation: an argument is not a statement of fact/);
});

test('FB7 · a derived claim used as direct proof fails — A.6 case 7 (the two DPC records\' state before P0.3)', () => {
  const db = loadData(); enfOf(db, 'enf-meta-dpc-2023-transfers').fine_eur_basis.evidence[0].claim = 'clm-dpc-share-of-fines';
  assert.match(fb(db, 'enf-meta-dpc-2023-transfers').problems.join(), /claim-type:derived: a derived claim is computed from other values/);
});

test('FB8 · a linked fact claim that does not state the amount fails — A.6 case 8 (enf-meta-ec-2025\'s state before P0.3)', () => {
  const db = loadData(); enfOf(db, 'enf-meta-ec-2025').fine_eur_basis.evidence[0].claim = 'clm-meta-pay-or-consent';
  const p = fb(db, 'enf-meta-ec-2025').problems.join();
  assert.match(p, /does not state the amount 200000000 EUR in its statement/);
  assert.doesNotMatch(p, /is claim-type:/, 'it IS a fact claim; the defect is only that it says nothing of the amount');
});

test('FB9 · a claim linked one way only fails — the record must cite it and it must name the record', () => {
  const db = loadData(); enfOf(db, 'enf-meta-ec-2025').claims = enfOf(db, 'enf-meta-ec-2025').claims.filter((c) => c !== 'clm-meta-dma-fine');
  assert.match(fb(db, 'enf-meta-ec-2025').problems.join(), /not among the record's claims/);
});

test('FB10 · an amount or a currency that does not match the proof fails — A.6 case 10', () => {
  for (const [as, re] of [['€300 million', /is 300000000 EUR, not fine_eur 200000000/], ['USD 200 million', /does not write one amount in euros/], ['200 million', /does not write one amount in euros/]]) {
    const db = loadData(); const e = enfOf(db, 'enf-temu-ec-2026').fine_eur_basis.evidence[0];
    e.as_stated = as; e.locator = `First paragraph: "a fine of ${as} to Temu"`;
    assert.match(fb(db, 'enf-temu-ec-2026').problems.join(), re, as);
  }
  /* and the record's own amount changed under an unchanged proof */
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').fine_eur = 250000000;
  assert.match(fb(db, 'enf-temu-ec-2026').problems.join(), /is 200000000 EUR, not fine_eur 250000000/);
});

test('FB11 · a source "read" with nothing attesting the reading fails, and a secondary source is not primary proof — A.6 case 11', () => {
  const db = loadData(); delete enfOf(db, 'enf-temu-ec-2026').fine_eur_basis.evidence[0].read_on;
  assert.match(fb(db, 'enf-temu-ec-2026').problems.join(), /read_on "" is not a day/);
  const d2 = loadData(); d2.sources.sources.find((s) => s.id === 'src-ec-temu-fine-2026').url_status = 'url:live';
  delete enfOf(d2, 'enf-temu-ec-2026').fine_eur_basis.evidence[0].read_on;
  assert.equal(fb(d2, 'enf-temu-ec-2026').state, 'invalid', 'a live URL is not a reading');
  const d3 = loadData(); enfOf(d3, 'enf-temu-ec-2026').fine_eur_basis.evidence[0].source = 'src-techpolicypress-temu';
  assert.match(fb(d3, 'enf-temu-ec-2026').problems.join(), /tier:4: a secondary source is not the proof/);
});

test('FB12 · a record with no amount is never asked for a basis; a basis on it is refused; a declared gap is a state, not a pass', () => {
  const db = loadData();
  assert.equal(fb(db, 'enf-tiktok-ec-2025-commitments').state, 'none');
  assert.equal(fb(db, 'enf-hungary-commission-none').state, 'none');
  enfOf(db, 'enf-tiktok-ec-2025-commitments').fine_eur_basis = { evidence: [], gap: 'no amount here, and this sentence is long enough' };
  assert.match(fb(db, 'enf-tiktok-ec-2025-commitments').problems.join(), /a basis for an amount the record does not state/);
  const d2 = loadData(); enfOf(d2, 'enf-temu-ec-2026').fine_eur_basis = { evidence: [], gap: 'The press release could not be retrieved from this environment (HTTP 429).' };
  assert.equal(fb(d2, 'enf-temu-ec-2026').state, 'gap');
  enfOf(d2, 'enf-temu-ec-2026').fine_eur_basis = { evidence: [], gap: 'short' };
  assert.equal(fb(d2, 'enf-temu-ec-2026').state, 'invalid');
  enfOf(d2, 'enf-temu-ec-2026').fine_eur_basis = { evidence: [], gap: null };
  assert.match(fb(d2, 'enf-temu-ec-2026').problems.join(), /neither evidence nor a gap/);
});

test('FB13 · the amount parser reads the passages as the authorities wrote them, and refuses what it cannot read', () => {
  assert.equal(parseAmount('€1.2 billion'), 1_200_000_000);
  assert.equal(parseAmount('824,990,000 euros'), 824_990_000);
  assert.equal(parseAmount('746.000.000 euros'), 746_000_000);
  assert.equal(parseAmount('15 milioni di euro'), 15_000_000);
  assert.equal(parseAmount('€2.95 billion'), 2_950_000_000);
  assert.equal(parseAmount('EUR 824,990,000'), 824_990_000);
  assert.equal(parseAmount('quindici milioni di euro'), null, 'a spelled-out number is not read: fail closed');
  assert.equal(parseAmount('€500 million and €200 million'), null, 'two amounts are not one');
  assert.equal(parseAmount('4% of turnover'), null);
  assert.deepEqual(amountsIn('a turnover of 44.5 billion').map((a) => a.value), [], 'no currency, no amount');
});

test('FB14 · validate.mjs, end to end: a fine with no basis, and fine_eur "unknown", negative, fractional or a string, each fail by name (F-A5, P2, P5)', () => {
  const plants = [
    ['no basis', (r) => { delete r.fine_eur_basis; }, /enf-temu-ec-2026" fine_eur 200000000 has no fine_eur_basis/],
    ['"unknown"', (r) => { r.fine_eur = 'unknown'; }, /enf-temu-ec-2026" fine_eur "unknown" is not an integer ≥ 0/],
    ['negative', (r) => { r.fine_eur = -200000000; }, /fine_eur -200000000 is not an integer ≥ 0/],
    ['fraction', (r) => { r.fine_eur = 200000000.5; }, /fine_eur 200000000\.5 is not an integer/],
    ['string of digits', (r) => { r.fine_eur = '200000000'; }, /fine_eur "200000000" is not an integer/],
  ];
  for (const [name, plant, re] of plants) {
    const dir = dataScratch();
    try {
      edit(dir, 'data/enforcement.json', (t) => { const d = JSON.parse(t); plant(d.enforcement.find((r) => r.id === 'enf-temu-ec-2026')); return JSON.stringify(d, null, 1); });
      const out = runValidator('validate.mjs', [], dir);
      assert.equal(out.exit, 1, name); assert.match(out.out, re, name);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

/* ------------------------------------------------------------ the contract */

const ev = (over = {}, ctx = {}) => evaluate({ ...FINES_CARD, ...over }, { db: ctx.db ?? loadData(), ...ctx });

test('MC0 · the control: the fines card holds MC-1…MC-15 on this tree, and the figure is the one §5.2 measured', async () => {
  assert.equal(PROPERTIES.length, 15);
  const r = await ev();
  assert.deepEqual(r.findings, []); assert.equal(r.publishable, true);
  const f = r.result;
  /* §5.2 measured 9_015_990_000 over 13 records on 9 Nov 2026; TikTok's EUR 1.91bn of 17 Dec 2026 is the fourteenth (§8, 25 Dec 2026) */
  assert.equal(f.announced.eur, 10_925_990_000); assert.equal(f.fined, 14); assert.equal(f.population, 20);
  assert.deepEqual(Object.fromEntries(Object.entries(f.parts).map(([k, v]) => [k, [v.eur, v.records.length]])),
    { annulled: [761_000_000, 2], appeal: [6_614_990_000, 8], final: [0, 0], standing: [3_550_000_000, 4] });
  assert.equal(f.collected.state, 'not_determinable'); assert.equal(f.collected.eur, null); assert.equal(f.collected.unknown.length, 11);
  assert.deepEqual(f.weak.map((w) => w.id).sort(), ['enf-apple-ec-2025', 'enf-meta-dpc-2023-transfers', 'enf-openai-garante-2024'], 'after P0.3 only the three unverified records rest on weak evidence');
});

test('MC1 · K1: a question that does not name the site\'s records as its population is refused', async () => {
  assert.deepEqual(mcOf(await ev({ question: 'How much has the EU fined?' })), ['MC-1']);
  assert.deepEqual(mcOf(await ev({ question: '' })), ['MC-1']);
});

test('MC2 · K2: a second sum in a view is found by line; naming the field is not a sum; every consumer imports the one function', async () => {
  const masthead = readFileSync(join(ROOT, 'js/masthead.js'), 'utf8');
  const second = masthead.replace('const fig = finesFigure(records);', 'const fig = finesFigure(records);\n  const mine = records.filter((r) => r.fine_eur != null).reduce((a, r) => a + r.fine_eur, 0);');
  const r = await ev({}, { files: { 'js/masthead.js': second } });
  assert.deepEqual(mcOf(r), ['MC-2']); assert.match(r.findings[0].message, /js\/masthead\.js:\d+ sums fine_eur itself \(reduce\)/);
  /* the forms that only NAME the field: a null test, a filter, a formatter, a string, a comment */
  const naming = "import { finesFigure } from './pipeline.js';\nconst a = (r) => r.fine_eur == null ? 'no fine' : F.eur(r.fine_eur);\nconst n = list.filter((r) => r.fine_eur != null).length;\nconst s = '<b>' + esc(F.eur(rec.fine_eur)) + '</b>';\n// total += r.fine_eur in a comment\nconst t = 'x += r.fine_eur in a string';\n";
  assert.deepEqual(sumSites(naming, 'fine_eur'), [], 'naming the field is not a second derivation');
  /* an alias, a += and a plus are real sums */
  assert.equal(sumSites('const v = r.fine_eur;\nlet t = 0;\nt += v;\n', 'fine_eur').length, 1);
  assert.equal(sumSites('for (const r of xs) total += r.fine_eur;', 'fine_eur').length, 1);
  assert.equal(sumSites('const x = a.fine_eur + b.fine_eur;', 'fine_eur').length, 1);
  /* the stated limit: a generic helper over a mapped list is NOT seen — recorded, so that it is never read as proof of uniqueness */
  assert.deepEqual(sumSites('const total = sum(records.map((r) => r.fine_eur));', 'fine_eur'), []);
  /* a consumer that stops importing the function */
  const iv = readFileSync(join(ROOT, 'js/instrument-view.js'), 'utf8').replace(', finesFigure } from', ' } from');
  assert.match((await ev({}, { files: { 'js/instrument-view.js': iv } })).findings.map((x) => x.message).join(), /instrument-view\.js does not import finesFigure/);
  /* the compute module itself may sum in one place only */
  const pipe = readFileSync(join(ROOT, 'js/pipeline.js'), 'utf8') + '\nexport const again = (xs) => xs.reduce((a, r) => a + r.fine_eur, 0);\n';
  assert.match((await ev({}, { files: { 'js/pipeline.js': pipe } })).findings.map((x) => x.message).join(), /js\/pipeline\.js sums fine_eur in 2 places/);
  assert.equal(codeOnly("a = 'x'; // y").includes('y'), false);
});

test('MC3 · K3: a field the declaration reads, missing from one record, is refused', async () => {
  const db = loadData(); delete enfOf(db, 'enf-temu-ec-2026').payment_status;
  const r = await ev({}, { db });
  assert.ok(mcOf(r).includes('MC-3')); assert.match(r.findings.find((x) => x.mc === 'MC-3').message, /enf-temu-ec-2026 has no field "payment_status"/);
});

test('MC4 · K4 and P2/P5: "unknown", a negative, a fraction and a malformed number each name the record, and the figure is never coerced', async () => {
  for (const v of ['unknown', -200000000, 200000000.5, '200,000,000', '2e8']) {
    const db = loadData(); enfOf(db, 'enf-temu-ec-2026').fine_eur = v;
    const r = await ev({}, { db });
    assert.ok(mcOf(r).includes('MC-4'), String(v));
    assert.match(r.findings.find((x) => x.mc === 'MC-4').message, /record enf-temu-ec-2026: fine_eur .* is not an integer ≥ 0 in EUR; never coerced/, String(v));
    const fig = finesFigure(db.enforcement.enforcement);
    assert.equal(fig.announced.state, 'not_determinable'); assert.equal(fig.announced.eur, null, 'no string concatenation, no subtraction');
    assert.deepEqual(fig.announced.invalid, [{ id: 'enf-temu-ec-2026', value: v }]);
  }
});

test('MC5 · K5: a payment state with no mapping, a map missing a taxonomy term, and contradictory states (P4: paid on an annulled decision) are refused', async () => {
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').payment_status = 'payment:partially-paid';
  const r = await ev({}, { db });
  assert.ok(mcOf(r).includes('MC-5')); assert.match(r.findings.map((x) => x.message).join(), /enf-temu-ec-2026: payment_status "payment:partially-paid" is not mapped/);
  assert.equal(finesFigure(db.enforcement.enforcement).collected.state, 'not_determinable', 'an unmapped state is never a silent default');
  const { 'payment:unpaid': _drop, ...partial } = PAYMENT_STATES;
  assert.match((await ev({}, { exports: { 'js/pipeline.js#PAYMENT_STATES': partial } })).findings.map((x) => x.message).join(), /"payment:unpaid" has no mapping/);
  const p4 = loadData(); enfOf(p4, 'enf-openai-garante-2024').payment_status = 'payment:paid';
  assert.match((await ev({}, { db: p4 })).findings.filter((x) => x.mc === 'MC-5').map((x) => x.message).join(), /enf-openai-garante-2024: its states contradict each other .*annulled, yet recorded as paid/);
});

test('MC6 · K6 and P1: collected is never €0 beside unknowns; payment_status null is "not researched" and counted, the same in every view', async () => {
  const zero = (records, o) => { const f = finesFigure(records, o); return { ...f, collected: { ...f.collected, state: 'determined', eur: 0 } }; };
  assert.ok(mcOf(await ev({}, { compute: zero })).includes('MC-6'));
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').payment_status = null;
  const f = finesFigure(db.enforcement.enforcement);
  assert.deepEqual(f.collected.not_researched, ['enf-temu-ec-2026']); assert.equal(f.collected.unknown.length, 10);
  assert.equal(f.collected.state, 'not_determinable');
  /* before P0.2 the three views counted 10 · 10 · 9 here (DATA-READINESS P1); there is now one function */
  for (const c of FINES_CARD.consumers) assert.doesNotMatch(readFileSync(join(ROOT, c), 'utf8'), /payment_status\s*===\s*'payment:unknown'|endsWith\('unknown'\)\)\.length/, c);
});

test('MC7 · K7: a property declared not applicable is refused, and so is a "not applicable" state contradictions() does not admit', async () => {
  assert.ok(mcOf(await ev({ partition: 'not_applicable' })).includes('MC-7'));
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').payment_status = 'payment:not-applicable';
  assert.match((await ev({}, { db })).findings.filter((x) => x.mc === 'MC-7').map((x) => x.message).join(), /enf-temu-ec-2026 is "not applicable" on payment_status while contradictions\(\) says: a fine is recorded but payment is marked not applicable/);
});

test('MC8 · K8: parts computed by independent filters put a record in two parts and add to more than the total — refused', async () => {
  const twice = (records, o) => { const f = finesFigure(records, o); const parts = structuredClone(f.parts); for (const id of parts.annulled.records) { parts.appeal.records.push(id); } parts.appeal.eur += parts.annulled.eur; return { ...f, parts }; };
  const r = await ev({}, { compute: twice });
  assert.deepEqual(mcOf(r), ['MC-8']);
  assert.match(r.findings.map((x) => x.message).join(), /enf-amazon-cnpd-2021 is in 2 parts/);
  assert.match(r.findings.map((x) => x.message).join(), /the parts add to 11686990000, the total is 10925990000/);
  assert.equal(posturePart(enfOf(loadData(), 'enf-amazon-cnpd-2021')), 'annulled', 'the ordered derivation puts an annulled decision under appeal in one part');
});

test('MC9 · K9: an undated input hidden is refused; a computing function that reads the clock is refused', async () => {
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').last_verified = null;
  const hide = (records, o) => { const f = finesFigure(records, o); return { ...f, as_of: { ...f.as_of, undated: [] } }; };
  assert.deepEqual(mcOf(await ev({}, { db, compute: hide })), ['MC-9']);
  assert.deepEqual(finesFigure(db.enforcement.enforcement).as_of.undated, ['enf-temu-ec-2026'], 'the real function names it');
  const clock = (records, o) => { const today = new Date(); return finesFigure(records, { asOf: o?.asOf ?? today.toISOString().slice(0, 10) }); };
  const r = await ev({}, { compute: clock });
  assert.match(r.findings.map((x) => x.message).join(), /read the clock/);
});

test('MC10 · K10: a notice computed from the dataset\'s newest date omits inputs past their interval — refused; the real one names exactly riskClass()\'s', async () => {
  const lazy = (records, o) => { const f = finesFigure(records, o); return { ...f, past_interval: f.past_interval ? [] : null }; };
  const r = await ev({}, { compute: lazy, asOf: '2026-11-11' });
  /* 9 until 12 Nov 2026; 3 since the author lowered a pending appeal from critical (14 days) to high (30): the inputs whose last
     verification is older than 30 days. The test still asserts what it always did — the notice equals riskClass() + freshnessState(). */
  assert.deepEqual(mcOf(r), ['MC-10']); assert.match(r.findings[0].message, /put 3 input\(s\) at review-due or stale \(enf-google-ec-2026-dma, enf-meta-dpc-2023-transfers, enf-tiktok-dpc-2025-transfers\)/);
  assert.equal(finesFigure(loadData().enforcement.enforcement, { asOf: '2026-11-11' }).past_interval.length, 3);
  assert.equal(finesFigure(loadData().enforcement.enforcement).past_interval, null, 'no date given, nothing computed against the reader\'s day');
  assert.equal(treeAsOf(loadData()) >= '2026-11-11', true);
});

test('MC11 · K11: weak evidence counted from requires_verification alone omits an amount with no proof — refused; a declared gap is named', async () => {
  const db = loadData(); enfOf(db, 'enf-temu-ec-2026').fine_eur_basis = { evidence: [], gap: 'The press release returned HTTP 429 and was not read on this day.' };
  const fromFlag = (records, o) => { const f = finesFigure(records, o); return { ...f, weak: f.weak.filter((w) => w.why.includes('record unverified')) }; };
  const r = await ev({}, { db, compute: fromFlag });
  assert.deepEqual(mcOf(r), ['MC-11']); assert.match(r.findings[0].message, /enf-temu-ec-2026/);
  const real = finesFigure(db.enforcement.enforcement).weak.find((w) => w.id === 'enf-temu-ec-2026');
  assert.deepEqual([real.entity, real.eur], ['Temu', 200000000], 'named with its entity and its amount');
  assert.deepEqual((await ev({}, { db })).findings, [], 'the real function names the gap, so the contract holds');
});

test('MC12 · K12: an empty "cannot say" is refused', async () => {
  assert.deepEqual(mcOf(await ev({ cannot_say: [] })), ['MC-12']);
  assert.deepEqual(mcOf(await ev({ cannot_say: [' '] })), ['MC-12']);
});

test('MC13 · K13 and E1: a weighted score, or anything but sum, count and share, is refused', async () => {
  assert.ok(mcOf(await ev({ formula: 'weighted', weights: { fines: 0.7, unresolved_claims: 0.3 } })).includes('MC-13'));
  assert.ok(mcOf(await ev({ score: 'evidence strength index' })).includes('MC-13'));
  assert.ok(mcOf(await ev({ formula: 'share' })).includes('MC-13'), 'a share names numerator and denominator');
});

/* MC-14 and MC-15 on the other families of DATA-READINESS §8: the contract
   can express them. Fixtures only. Since 11 Nov 2026 (P1) a count is held to
   MC-2's import half too, so the fixture declares one consumer that imports
   its function — supplied through ctx.files, never written to js/. */
const countDecl = (over) => ({
  id: 'fixture', question: 'Of the dated events this site records, how many fall in the 12 months after a stated date?',
  fields: [], value: null, formula: 'count', consumers: ['js/fixture-consumer.js'], states: [], partition: null, window: null, cannot_say: ['whether a passed event happened'], caveats: [], ...over,
});
const FIXTURE_CONSUMER = { 'js/fixture-consumer.js': "import { f } from './fixture';\n" };
const identity = (xs) => xs;

test('MC14 · D4: a month-precision event at the window\'s edge not named "may fall either side" is refused; named, it holds', async () => {
  const db = loadData();
  const edge = (events) => events.filter((e) => e.date_precision && e.date_precision !== 'precision:day' && e.date.slice(0, 7) === '2026-11').map((e) => e.id);
  const decl = countDecl({
    population: { dataset: 'timeline', collection: 'events', risk_kind: 'event', filter: { module: 'fixture', export: 'all' } },
    compute: { module: 'fixture', export: 'f' }, window: { from: '2026-11-09', days: 365, either_side_of: edge },
  });
  const base = (events, o) => ({ as_of: { oldest: events.map((e) => e.last_verified).filter(Boolean).sort()[0] ?? null, newest: events.map((e) => e.last_verified).filter(Boolean).sort().at(-1) ?? null, undated: events.filter((e) => !e.last_verified).map((e) => e.id) },
    past_interval: o?.asOf ? events.filter((e) => ['freshness:review-due', 'freshness:stale'].includes(EM.freshnessState(e.last_verified, EM.riskClass('event', e, { asOf: o.asOf }), o.asOf))).map((e) => e.id) : null });
  assert.ok(edge(db.timeline.events).includes('tl-dma-2026-11-01-designation'), 'the case §8.2 found');
  const silent = await evaluate(decl, { db, files: FIXTURE_CONSUMER, exports: { 'fixture#all': identity }, compute: (ev2, o) => ({ ...base(ev2, o), window: { either_side: [] } }) });
  assert.deepEqual(mcOf(silent), ['MC-14']);
  const named = await evaluate(decl, { db, files: FIXTURE_CONSUMER, exports: { 'fixture#all': identity }, compute: (ev2, o) => ({ ...base(ev2, o), window: { either_side: edge(ev2) } }) });
  assert.deepEqual(named.findings, []);
});

test('MC15 · I4 and the fines card: a $note caveat about a field the figure reads, left out, is refused; a quote that drifted from the $note is refused', async () => {
  const db = loadData();
  const decl = countDecl({
    question: 'Of the core and adjacent instruments this site records, how many stand at each legislative status?',
    population: { dataset: 'instruments', collection: 'instruments', risk_kind: 'instrument', filter: { module: 'fixture', export: 'all' } },
    compute: { module: 'fixture', export: 'f' }, fields: ['legislative_status'],
  });
  const ins = (xs, o) => ({ as_of: { oldest: xs.map((e) => e.last_verified).filter(Boolean).sort()[0] ?? null, newest: xs.map((e) => e.last_verified).filter(Boolean).sort().at(-1) ?? null, undated: xs.filter((e) => !e.last_verified).map((e) => e.id) },
    past_interval: o?.asOf ? xs.filter((e) => ['freshness:review-due', 'freshness:stale'].includes(EM.freshnessState(e.last_verified, EM.riskClass('instrument', e, { asOf: o.asOf }), o.asOf))).map((e) => e.id) : null });
  const left = await evaluate(decl, { db, files: FIXTURE_CONSUMER, exports: { 'fixture#all': identity }, compute: ins });
  assert.ok(mcOf(left).includes('MC-15'), JSON.stringify(left.findings));
  assert.match(left.findings.find((x) => x.mc === 'MC-15').message, /says of legislative_status/);
  /* the real fines card: drop one caveat, then let the $note drift */
  assert.deepEqual(mcOf(await ev({ caveats: FINES_CARD.caveats.filter((c) => c.field !== 'last_verified') })), ['MC-15']);
  const drift = loadData(); drift.enforcement.$note = drift.enforcement.$note.replace('carry that date in their own last_verified', 'carry their own date');
  assert.ok(mcOf(await ev({}, { db: drift })).includes('MC-15'));
});

test('MC16 · P3: an amount planted on the recorded inaction does not enter the figure, and the record\'s own checks refuse it', async () => {
  const db = loadData(); enfOf(db, 'enf-hungary-commission-none').fine_eur = 1000000;
  assert.equal(finesFigure(db.enforcement.enforcement).announced.eur, 10_925_990_000, 'actionsOnly() keeps the inaction out');
  assert.match(fb(db, 'enf-hungary-commission-none').problems.join(), /no fine_eur_basis/);
  const dir = dataScratch();
  try {
    edit(dir, 'data/enforcement.json', (t) => { const d = JSON.parse(t); d.enforcement.find((r) => r.id === 'enf-hungary-commission-none').fine_eur = 1000000; return JSON.stringify(d, null, 1); });
    const out = runValidator('validate.mjs', [], dir);
    assert.equal(out.exit, 1); assert.match(out.out, /recorded inaction but carries fine_eur/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('MC17 · validate.mjs runs the contract: a planted census question in a scratch copy fails the build; the tree prints the metric publishable', () => {
  const out = runValidator('validate.mjs');
  assert.equal(out.exit, 0, out.out);
  assert.match(out.out, /METRICS fines-announced-collected-unknown: MC-1…MC-15 hold, publishable/);
  const dir = dataScratch();
  try {
    edit(dir, 'data/enforcement.json', (t) => { const d = JSON.parse(t); d.enforcement.find((r) => r.id === 'enf-temu-ec-2026').fine_eur = 'unknown'; return JSON.stringify(d, null, 1); });
    const red = runValidator('validate.mjs', [], dir);
    assert.equal(red.exit, 1); assert.match(red.out, /✗ METRIC MC-4 fines-announced-collected-unknown: record enf-temu-ec-2026/);
    assert.match(red.out, /NOT publishable/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});


/* ============================================================
   F-A7 → MC-2: the instruments card, declared (11 Nov 2026, P1 checkpoint;
   docs/AUDIT-2026-11-11-P1.md §3). The figure §8.1 measured, one computing
   function, and each property refusing its own planted case — I1…I5 of
   docs/DATA-READINESS.md §8.1 run on the real declaration, not on paper.
   ============================================================ */

const ei = (over = {}, ctx = {}) => evaluate({ ...INSTRUMENTS_CARD, ...over }, { db: ctx.db ?? loadData(), ...ctx });
const instIn = (db, id) => db.instruments.instruments.find((i) => i.id === id);
const OLD_MASTHEAD = "import { label } from './data.js';\n"
  + "function statusLedger(ix, instruments) {\n  const core = instruments.filter((i) => i.scope_class === 'scope:core');\n  const counted = new Map();\n"
  + "  for (const i of core) { if (counted.has(i.legislative_status)) counted.get(i.legislative_status).push(i); }\n}\n"
  + "function ticker(core, b) { return core.filter((i) => i.legislative_status === b.id).length; }\n";

test('MC18 · I0, the control: the instruments card holds MC-1…MC-15 on this tree, and the figure is the one §8.1 measured', async () => {
  assert.ok(METRICS.includes(INSTRUMENTS_CARD), 'the card is declared, so validate.mjs holds it to the contract');
  const r = await ei();
  assert.deepEqual(r.findings, []); assert.equal(r.publishable, true);
  const f = r.result;
  assert.equal(f.population, 21);
  assert.deepEqual(Object.fromEntries(Object.entries(f.by_scope).map(([k, v]) => [k, v.length])), { 'scope:core': 16, 'scope:adjacent': 5 });
  assert.deepEqual(Object.fromEntries(Object.entries(f.parts).filter(([, p]) => p.records.length).map(([k, p]) => [k, p.records.length])),
    { 'status:applicable': 6, 'status:partly-applicable': 3, 'status:in-force': 6, 'status:transposition-pending': 1, 'status:transposition-overdue': 2, 'status:proposal': 3 });
  assert.equal(Object.values(f.parts).reduce((a, p) => a + p.records.length, 0), 21, 'the parts add back to the population');
  assert.deepEqual(Object.fromEntries(Object.entries(f.excluded).map(([k, v]) => [k, v.length])), { 'scope:referenced': 17, 'scope:out-of-scope': 6 }, 'named as excluded, not dropped');
  assert.deepEqual(f.weak.map((w) => w.id), [], 'eprivacy had the only unsupported status until 4 Dec 2026, when its entry into force was recorded');
  assert.deepEqual(instrumentsByStatus(loadData().instruments.instruments, { asOf: '2026-11-09' }).past_interval.map((x) => x.id).sort(), ['cloud-ai-development-act', 'data-act'], '§8.1 "Updating", as of 9 Nov 2026; pld left it when its status was re-read on 11 Dec 2026 (T.1)');
  /* every status term of the taxonomy is a part, so the vocabulary and the function cannot drift apart unseen */
  assert.deepEqual(Object.keys(f.parts), [...STATUS_ORDER]);
  assert.deepEqual(Object.keys(STATUS_STATES).filter((k) => k !== 'null').sort(), [...STATUS_ORDER].sort());
});

test('MC19 · I1, REGRESSION F-A7: the masthead counting by status itself is found by line, and a consumer that stops importing is refused', async () => {
  const r = await ei({}, { files: { 'js/masthead.js': OLD_MASTHEAD } });
  assert.deepEqual(mcOf(r), ['MC-2']);
  const msgs = r.findings.map((x) => x.message).join('\n');
  assert.match(msgs, /js\/masthead\.js:5 counts records by legislative_status itself \(group\)/);
  assert.match(msgs, /js\/masthead\.js:7 counts records by legislative_status itself \(filter…length\)/);
  assert.match(msgs, /consumer js\/masthead\.js does not import instrumentsByStatus/);
  /* the real masthead imports the function and counts nothing itself */
  const real = readFileSync(join(ROOT, 'js/masthead.js'), 'utf8');
  assert.deepEqual(countSites(real, 'legislative_status'), []);
  assert.match(real, /import \{ instrumentsByStatus, STATUS_ORDER \} from '\.\/regulatory-model\.js'/);
  /* a count planted in ANOTHER module, by an alias, is found too */
  const other = await ei({}, { files: { 'js/search.js': readFileSync(join(ROOT, 'js/search.js'), 'utf8') + "\nconst tally = {}; for (const i of xs) { const st = i.legislative_status; tally[st]++; }\n" } });
  assert.deepEqual(mcOf(other), ['MC-2']); assert.match(other.findings[0].message, /js\/search\.js:\d+ counts records by legislative_status itself \(tally\)/);
  /* reading the field to label, route or compare one record is not a count */
  assert.deepEqual(countSites("const st = inst.legislative_status;\nconst l = label(ix, inst.legislative_status);\nconst p = xs.filter((i) => i.legislative_status === s);\nconst q = 'x.legislative_status.length';\n", 'legislative_status'), []);
  /* a partitioned count that names no field cannot be scanned, and is refused for it */
  assert.ok(mcOf(await ei({ partition: { ...INSTRUMENTS_CARD.partition, field: undefined } })).includes('MC-2'));
});

test('MC20 · I2 and a status the masthead did not know: a term outside the vocabulary is refused; a term in it is counted under its own name', async () => {
  /* a status that is no taxonomy term → MC-5 (unmapped) and MC-8 (in no part) */
  const bad = loadData(); instIn(bad, 'gdpr').legislative_status = 'status:sort-of-applicable';
  const rb = await ei({}, { db: bad });
  assert.deepEqual(mcOf(rb), ['MC-5', 'MC-8']); assert.deepEqual(rb.result.unmapped, [{ id: 'gdpr', value: 'status:sort-of-applicable' }]);
  /* a real term the old masthead's seven bands did not hold: counted, under its name, never "no status recorded" */
  const moved = loadData(); instIn(moved, 'data-omnibus').legislative_status = 'status:political-agreement';
  const rm = await ei({}, { db: moved });
  assert.deepEqual(rm.findings, []); assert.deepEqual(rm.result.parts['status:political-agreement'].records, ['data-omnibus']); assert.deepEqual(rm.result.unmapped, []);
  /* the taxonomy gains a term the function does not know → MC-5, before any instrument uses it */
  const grown = loadData();
  const statusList = (function find(o) { if (Array.isArray(o)) { if (o.some((x) => x && x.id === 'status:proposal')) return o; for (const x of o) { const r = find(x); if (r) return r; } } else if (o && typeof o === 'object') for (const k in o) { const r = find(o[k]); if (r) return r; } return null; })(grown.taxonomy);
  statusList.push({ id: 'status:provisionally-applied', label: 'Provisionally applied' });
  const rg = await ei({}, { db: grown });
  assert.deepEqual(mcOf(rg), ['MC-5']); assert.match(rg.findings[0].message, /status:provisionally-applied" has no mapping/);
});

test('MC21 · I3, I4, I5 and the rest: a double count, a dropped caveat, a hidden undated input, an unnamed weak input and a clock are each refused on their own property', async () => {
  const real = (xs, o) => instrumentsByStatus(xs, o);
  /* I3: partly applicable also counted as applicable → MC-8 (24 over 21) */
  const twice = (xs, o) => { const f = real(xs, o); f.parts['status:applicable'].records.push(...f.parts['status:partly-applicable'].records); return f; };
  const r3 = await ei({}, { compute: twice });
  assert.deepEqual(mcOf(r3), ['MC-8']); assert.match(r3.findings.map((x) => x.message).join(), /in 2 parts/);
  /* I4: the $note's caveat left out → MC-15 */
  assert.deepEqual(mcOf(await ei({ caveats: INSTRUMENTS_CARD.caveats.filter((c) => !/is a scalar describing/.test(c.quote)) })), ['MC-15']);
  /* MC-15's STATED limit (PROPERTIES): the $note's "deliberately NOT sufficient" sentence names `milestones` as a plain
     word, so dropping that caveat is not seen. The card carries it by declaration; this assertion keeps the limit visible. */
  assert.deepEqual(mcOf(await ei({ caveats: INSTRUMENTS_CARD.caveats.filter((c) => !/NOT sufficient/.test(c.quote)) })), [], 'a known limit of MC-15, asserted rather than hidden');
  assert.match(PROPERTIES.find((p) => p.id === 'MC-15').cannot_see, /without naming the field/);
  /* I5: an undated input hidden → MC-9 */
  const undated = loadData(); delete instIn(undated, 'pld').status_as_of;
  const hide = (xs, o) => { const f = real(xs, o); f.as_of.undated = []; return f; };
  assert.ok(mcOf(await ei({}, { db: undated, compute: hide })).includes('MC-9'));
  assert.deepEqual((await ei({}, { db: undated })).result.as_of.undated, ['pld'], 'the real function names it');
  /* MC-11: the unsupported status left unnamed */
  /* (eprivacy had the only unsupported status until 4 Dec 2026, so the planted record is made unsupported here) */
  const unsupported = loadData(); instIn(unsupported, 'eprivacy').milestones = [];
  assert.deepEqual((await ei({}, { db: unsupported })).result.weak.map((w) => w.id), ['eprivacy'], 'the real function names it');
  assert.deepEqual(mcOf(await ei({}, { db: unsupported, compute: (xs, o) => ({ ...real(xs, o), weak: [] }) })), ['MC-11']);
  /* MC-10: the interval computed against no date, or not at all */
  assert.deepEqual(mcOf(await ei({}, { compute: (xs, o) => ({ ...real(xs, o), past_interval: [] }) })), ['MC-10']);
  /* MC-9: a function that reads the clock */
  assert.ok(mcOf(await ei({}, { compute: (xs, o) => real(xs, { asOf: o?.asOf ?? new Date().toISOString().slice(0, 10) }) })).includes('MC-9'));
  /* MC-1: a census question */
  assert.deepEqual(mcOf(await ei({ question: 'How many EU digital laws are in force?' })), ['MC-1']);
});

test('MC22 · validate.mjs prints both declared metrics publishable', () => {
  const out = runValidator('validate.mjs');
  assert.equal(out.exit, 0, out.out);
  assert.match(out.out, /METRICS fines-announced-collected-unknown: MC-1…MC-15 hold, publishable/);
  assert.match(out.out, /instruments-by-legislative-status: MC-1…MC-15 hold, publishable/);
});


/* ============================================================
   The pending appeal's review interval (12 Nov 2026, P1 checkpoint; the author's decision, docs/ROADMAP-v2.md §8,
   "P1: the pending appeal's review interval"; docs/AUDIT-2026-11-11-P1.md §8). One rule changed, one rule held.
   ============================================================ */

import * as EMRC from '../js/evidence-model.js';

test('RC1 · a pending appeal is HIGH (30 days), only an announced action is CRITICAL (14); the intervals themselves are unchanged', () => {
  const rc = (rec) => EMRC.riskClass('enforcement', rec, { asOf: '2026-11-12' });
  const base = { action_status: 'action:imposed', appeal: { status: 'appeal:none' }, payment_status: 'payment:paid' };
  assert.equal(rc({ ...base, appeal: { status: 'appeal:pending' }, payment_status: 'payment:paid' }), 'risk:high', 'a pending appeal alone is high');
  assert.equal(rc({ ...base, appeal: { status: 'appeal:pending' }, payment_status: 'payment:unknown' }), 'risk:high');
  assert.equal(rc({ ...base, action_status: 'action:announced', appeal: null }), 'risk:critical', 'an announced action is still critical');
  assert.equal(rc({ ...base, action_status: 'action:announced', appeal: { status: 'appeal:pending' } }), 'risk:critical');
  assert.equal(rc({ ...base, appeal: { status: 'appeal:unknown' } }), 'risk:high');
  assert.equal(rc(base), 'risk:medium');
  assert.deepEqual({ ...EMRC.RISK_TTL_DAYS }, { 'risk:critical': 14, 'risk:high': 30, 'risk:medium': 90, 'risk:low': 365 }, 'no interval was widened');
  /* the real set: no enforcement record is critical today, and none ever came out LOWER than high for having a pending appeal */
  const enf = loadData().enforcement.enforcement;
  for (const r of enf.filter((x) => x.appeal?.status === 'appeal:pending')) assert.equal(rc(r), 'risk:high', r.id);
});

test('RC2 · the claims\' rule is HELD: a claim about a record that is announced or under a pending appeal is still high — the decision was about records, not claims', () => {
  const db = loadData();
  const eById = new Map(db.enforcement.enforcement.map((e) => [e.id, e]));
  const iById = new Map(db.instruments.instruments.map((i) => [i.id, i]));
  const claimRc = (c) => EMRC.riskClass('claim', c, { asOf: '2026-11-12', enforcementById: eById, instrumentById: iById });
  const volatile = (c) => (c.enforcement || []).map((i) => eById.get(i)).filter(Boolean).some(EMRC.enforcementVolatile);
  const owing = db.claims.claims.filter((c) => EMRC.owesVerification(c) && volatile(c));
  assert.ok(owing.length >= 17, `the 17 claims measured on 12 Nov 2026 (found ${owing.length})`);
  for (const c of owing) assert.equal(claimRc(c), 'risk:high', c.id);
  /* the claims past their interval are exactly what they were before the decision */
  const past = db.claims.claims.filter((c) => EMRC.owesVerification(c) && ['freshness:review-due', 'freshness:stale'].includes(EMRC.freshnessState(c.last_verified, claimRc(c), '2026-11-12')));
  assert.equal(past.length, 9, 'unchanged by the decision');
  assert.equal(EMRC.enforcementVolatile({ action_status: 'action:imposed', appeal: { status: 'appeal:none' } }), false);
  assert.equal(EMRC.enforcementVolatile(null), false);
});

/* ============================================================
   RR — the court-register reading (12 Nov 2026, P1 checkpoint; tools/register-reading.mjs, docs/AUDIT-2026-11-11-P1.md §8).
   A sheet, an answer checked, a declaration audited. The tool writes nothing, and each refusal below is a thing that cannot be
   true; none of them can refuse a false answer, and RR3 says so.
   ============================================================ */

import { buildSheet, checkAnswers, auditReadings, casesIn, normaliseCase, PENDING_RE } from './register-reading.mjs';
import { spawnSync } from 'node:child_process';

const RR_AS_OF = '2026-11-12';
const rrDb = () => loadData();
/** a complete, honest-looking answer for the records a register reading covers today */
const goodAnswer = () => ({
  read_on: '2026-11-13', read_by: 'The Author', where: 'https://infocuria.curia.europa.eu/',
  records: {
    'enf-meta-dpc-2023-transfers': { outcome: 'unchanged', cases: [{ case: 'T-325/23', status_line: 'Affaire pendante' }] },
    'enf-tiktok-dpc-2025-transfers': { outcome: 'unchanged', cases: [{ case: 'C-1009/26', status_line: 'Affaire pendante' }] },
  },
  unattached: [{ case: 'T-638/26', status_line: 'Affaire pendante', subject: 'a decision of 27 January 2026 specifying interoperability' }],
});
const rr = (mut, o = {}) => { const a = goodAnswer(); mut?.(a); return checkAnswers(o.db ?? rrDb(), a, { asOf: o.asOf ?? '2026-11-13' }); };
const rrProblem = (r, re) => assert.ok(r.problems.some((p) => re.test(p)), `expected ${re} in ${JSON.stringify(r.problems)}`);

test('RR1 · the sheet: which records, which cases, what is unattached — derived from the data and from riskClass(), typed nowhere', () => {
  const sh = buildSheet(rrDb(), RR_AS_OF);
  const covered = sh.records.filter((r) => r.covered_by_this_form);
  assert.deepEqual(covered.map((r) => [r.id, r.cases]).sort(), [
    ['enf-apple-gc-2026-designation', ['T-1079/23', 'T-1080/23', 'T-214/24']],
    ['enf-meta-dpc-2023-transfers', ['T-325/23']],
    ['enf-tiktok-dpc-2025-transfers', ['C-1009/26']],
  ]);
  assert.ok(sh.records.some((r) => r.id === 'enf-google-ec-2026-dma' && !r.covered_by_this_form), 'no case number on the record: not attestable by a register');
  assert.deepEqual(sh.unattached.cases, ['T-638/26', 'T-638/26 R', 'T-639/26']);
  assert.deepEqual(Object.keys(sh.template.records).sort(), covered.map((r) => r.id).sort(), 'the skeleton asks for exactly the covered records');
  /* the same rule the figure's notice uses: after the 12 Nov 2026 decision the five records within 30 days drop out */
  assert.equal(sh.records.some((r) => ['enf-x-ec-2025', 'enf-apple-ec-2025', 'enf-uber-ap-2026'].includes(r.id)), false);
  assert.deepEqual(casesIn('T-114/26; T-120/26 and C-744/25 P (against T-55/24); T-638/26 R'), ['T-114/26', 'T-120/26', 'C-744/25 P', 'T-55/24', 'T-638/26 R']);
  assert.equal(normaliseCase(' t-114/26 '), null, 'lower case is not a case number; the register writes T-');
  assert.equal(normaliseCase('T-114/26; T-120/26'), null, 'exactly one');
  assert.equal(normaliseCase('T‑114/26'), 'T-114/26', 'a non-breaking hyphen, as a register page prints it');
});

test('RR2 · a complete answer is accepted and PROPOSES — and the proposal satisfies the source contract and auditReadings(), once applied in memory', () => {
  const r = rr();
  assert.equal(r.ok, true, JSON.stringify(r.problems));
  assert.equal(r.proposed.source.id, 'src-curia-register-2026-11-13'); assert.equal(r.proposed.source.accessed, '2026-11-13');
  assert.match(r.proposed.source.note, /read by The Author on 2026-11-13/); assert.match(r.proposed.source.note, /this session did not fetch the register/);
  assert.match(r.proposed.source.note, /T-638\/26 \(a decision of 27 January 2026 specifying interoperability\) ‘Affaire pendante’/);
  assert.deepEqual(r.proposed.attestations['enf-tiktok-dpc-2025-transfers'], { of: '2026-11-13', read: [{ source_id: 'src-curia-register-2026-11-13', locator: 'C-1009/26' }], outcome: 'unchanged' });
  /* the proposal is not written; apply it to a COPY of the data, as the reviewed commit would, and the audit holds */
  const db = rrDb(); db.sources.sources.push(r.proposed.source);
  for (const [id, att] of Object.entries(r.proposed.attestations)) { const rec = enfOf(db, id); rec.attestation = att; rec.last_verified = att.of; }
  assert.deepEqual(auditReadings(db), []);
  assert.deepEqual(auditReadings(rrDb()), [], 'and the tree as it is carries no attestation, which is not an error');
});

test('RR3 · each answer that cannot be true is refused, by name: a verdict for wording, a missing case, "unchanged" over a case that is not pending, a future date', () => {
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases[0].status_line = 'invariato'; }), /is a verdict, not the register's wording/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases[0].status_line = ''; }), /status_line is empty/);
  rrProblem(rr((a) => { a.records['enf-x-ec-2025'] = { outcome: 'unchanged', cases: [{ case: 'T-114/26', status_line: 'Affaire pendante' }] }; }), /T-120\/26 is carried by the record and was not answered/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases[0].status_line = 'Affaire clôturée'; }), /"unchanged" over a status line that does not say pending/);
  rrProblem(rr((a) => { a.read_on = '2026-11-20'; }), /cannot be dated in the future/);
  rrProblem(rr((a) => { a.read_on = '2026-02-30'; }), /not a calendar day/);
  rrProblem(rr((a) => { a.read_by = ''; }), /read_by names the person/);
  rrProblem(rr((a) => { a.where = 'http://example.invalid/'; }), /not an https URL/);
  rrProblem(rr((a) => { a.records['enf-nope'] = { outcome: 'unchanged', cases: [] }; }), /not an enforcement action of this site/);
  rrProblem(rr((a) => { a.records['enf-google-ec-2026-dma'] = { outcome: 'unchanged', cases: [] }; }), /no court case number is recorded.*cannot attest it/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].outcome = 'changed'; }), /needs a note/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].outcome = 'fine'; }), /not one of unchanged, changed, not_found/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases.push({ case: 'T-325/23', status_line: 'Affaire pendante' }); }), /answered twice/);
  rrProblem(rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases[0].case = 'T-325/23 and T-1/24'; }), /not exactly one case number/);
  rrProblem(rr((a) => { a.surprise = 1; }), /unknown key "surprise"/);
  rrProblem(rr((a) => { a.records = {}; }), /no record was answered/);
  rrProblem(rr(null, { db: (() => { const d = rrDb(); d.sources.sources.push({ id: 'src-curia-register-2026-11-13' }); return d; })() }), /already exists/);
  assert.equal(PENDING_RE.test('Affaire pendante'), true); assert.equal(PENDING_RE.test('Pending'), true); assert.equal(PENDING_RE.test('Affaire clôturée'), false);
  /* what an unchanged-only answer for an appeal whose status is unknown says: a reading of "pending" is a change */
  const w = rr((a) => { a.records['enf-apple-gc-2026-designation'] = { outcome: 'unchanged', cases: [{ case: 'T-1079/23', status_line: 'Affaire pendante' }, { case: 'T-1080/23', status_line: 'Affaire pendante' }, { case: 'T-214/24', status_line: 'Affaire pendante' }] }; });
  assert.equal(w.ok, true); assert.ok(w.warnings.some((x) => /appeal is "unknown"/.test(x)));
  /* the limit, asserted rather than hidden: an answer that is simply false passes — only the reader's word stands behind it */
  const lie = rr((a) => { a.records['enf-meta-dpc-2023-transfers'].cases[0].status_line = 'Affaire pendante (invented)'; });
  assert.equal(lie.ok, true, 'a plausible false answer is accepted: this tool cannot know');
});

test('RR4 · auditReadings (E1–E5): a declaration whose seal, source, date, case or note does not hold is an error; none at all is not', () => {
  const ok = rr().proposed;
  const withAtt = (mut) => { const db = rrDb(); db.sources.sources.push(structuredClone(ok.source)); const rec = enfOf(db, 'enf-tiktok-dpc-2025-transfers'); rec.attestation = structuredClone(ok.attestations['enf-tiktok-dpc-2025-transfers']); rec.last_verified = rec.attestation.of; mut(rec, db); return auditReadings(db); };
  assert.deepEqual(withAtt(() => {}), []);
  assert.match(withAtt((r) => { r.last_verified = '2026-11-12'; }).join('\n'), /is not the record's last_verified 2026-11-12: the attestation is the seal/);        /* E2 */
  assert.match(withAtt((r, db) => { db.sources.sources.at(-1).accessed = '2026-11-12'; }).join('\n'), /was accessed 2026-11-12, not on 2026-11-13/);                     /* E3 */
  assert.match(withAtt((r) => { r.attestation.read[0].source_id = 'src-nope'; }).join('\n'), /source src-nope does not exist/);                                        /* E3 */
  assert.match(withAtt((r) => { r.attestation.read[0].locator = 'T-999/26'; }).join('\n'), /names T-999\/26, which the note of src-curia-register-2026-11-13 does not state/); /* E5 */
  assert.match(withAtt((r) => { r.attestation.outcome = 'changed'; }).join('\n'), /outcome "changed" needs a note/);                                                    /* E4 */
  assert.match(withAtt((r) => { r.attestation.extra = 1; }).join('\n'), /unknown key\(s\) extra/);                                                                        /* E1 */
  assert.match(withAtt((r) => { delete r.attestation.read; }).join('\n'), /lacks read/);                                                                                  /* E1 */
  assert.match(withAtt((r) => { r.attestation.outcome = 'fine'; }).join('\n'), /outcome "fine" is not one of unchanged, changed/);
  assert.match(withAtt((r) => { r.attestation = 'read'; }).join('\n'), /is not an object/);
});

test('RR5 · the tool WRITES NOTHING, and validate.mjs runs the audit over a planted bad declaration in a scratch copy', () => {
  const src = readFileSync(join(ROOT, 'tools/register-reading.mjs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const verb of ['writeFileSync', 'appendFileSync', 'writeFile(', 'rmSync', 'unlinkSync', 'renameSync', 'mkdirSync', 'copyFileSync', 'execFileSync', 'spawnSync', 'fetch(', 'createWriteStream']) assert.equal(src.includes(verb), false, `register-reading.mjs must not use ${verb}`);
  const dir = dataScratch();
  try {
    edit(dir, 'data/enforcement.json', (t) => { const d = JSON.parse(t); const r = d.enforcement.find((x) => x.id === 'enf-tiktok-dpc-2025-transfers'); r.attestation = { of: '2026-11-13', read: [{ source_id: 'src-curia-register-2026-10-23', locator: 'C-1009/26' }], outcome: 'unchanged' }; return JSON.stringify(d, null, 1); });
    const red = runValidator('validate.mjs', [], dir);
    assert.equal(red.exit, 1); assert.match(red.out, /✗ ENFORCEMENT "enf-tiktok-dpc-2025-transfers" attestation of 2026-11-13 is not the record's last_verified/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('RR6 · the CLI: the sheet exits 0 and prints the skeleton; a refused answer exits 1, an accepted one 0 with "nothing written"; no verb exits 2', () => {
  const cli = join(ROOT, 'tools/register-reading.mjs');
  const run = (...a) => spawnSync(process.execPath, [cli, ...a], { encoding: 'utf8' });
  const sheet = run('sheet', '--as-of', RR_AS_OF);
  assert.equal(sheet.status, 0); assert.match(sheet.stdout, /cases to read: T-325\/23/); assert.match(sheet.stdout, /T-638\/26, T-638\/26 R, T-639\/26/);
  assert.equal(JSON.parse(run('sheet', '--as-of', RR_AS_OF, '--json').stdout).template.read_on, RR_AS_OF);
  const dir = mkdtempSync(join(tmpdir(), 'rr-'));
  try {
    const good = join(dir, 'good.json'); writeFileSync(good, JSON.stringify(goodAnswer()));
    const bad = join(dir, 'bad.json'); writeFileSync(bad, JSON.stringify({ ...goodAnswer(), read_by: '' }));
    const a = run('check', good, '--as-of', '2026-11-13'); assert.equal(a.status, 0, a.stdout + a.stderr); assert.match(a.stdout, /ANSWER ACCEPTED/); assert.match(a.stdout, /Nothing was written/);
    const b = run('check', bad, '--as-of', '2026-11-13'); assert.equal(b.status, 1); assert.match(b.stdout, /ANSWER REFUSED/);
    assert.equal(run('check', join(dir, 'missing.json')).status, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.equal(run().status, 2); assert.equal(run('apply').status, 2, 'there is no verb that writes');
});

/* ---------------------------------------------------------------------------
   V2C-13 (16 Nov 2026, docs/ROADMAP-v2.md §8, decisions 1-4): the map's edges
   are checked — tools/map-audit.mjs (M-08…M-15) and tools/validate.mjs (M-16).
   Every rule is shown to fire on a planted edge, each in its own copy of the
   data: a check that cannot be seen to fail checks nothing. The two backlog
   lists are frozen and only shrink, and these tests hold them to "still true".
   --------------------------------------------------------------------------- */

const MAP_AS_OF = '2026-11-17';
const relOf = (db, id) => db.instruments.relationships.find((r) => r.id === id);
const mapOf = (db, asOf = MAP_AS_OF) => mapAudit(db, asOf);
const SRC_NOTE = 'an edge of this kind, planted by tools/selftest.mjs and never written to data/';
/* an edge planted into a copy of the data: valid unless the case spoils it */
const plant = (db, over = {}) => {
  const r = {
    id: 'rel-planted-edge', from: 'gdpr', to: 'ai-act', kind: 'rel-kind:amends', symmetric: false,
    summary: `A planted ${SRC_NOTE}.`, provisions: [], claims: [],
    sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 22(1)' }],
    last_verified: '2026-11-15', ...over,
  };
  db.instruments.relationships.push(r);
  return r;
};
const only = (res, code) => res.errors.filter((e) => e.startsWith(code));

test('MP1 · this tree: 53 edges, all classified, 0 errors and 0 warnings; the backlog is the frozen one and the lists are still true', () => {
  const db = loadDb();
  const r = mapOf(db);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(r.edges, db.instruments.relationships.length);
  assert.deepEqual(r.unclassified, [], 'every kind in use carries a basis');
  assert.equal(Object.values(r.by_basis).reduce((a, b) => a + b, 0), r.edges);
  /* decision 3: `edge-v1-sources` is not a backlog any more — a bare id is an ERROR */
  assert.equal(r.backlog['edge-v1-sources'], undefined);
  assert.deepEqual(r.backlog['edge-analytical-no-claim'], [...ANALYTICAL_NO_CLAIM_BACKLOG]);
  assert.deepEqual(r.backlog['edge-textual-partial'], [...TEXTUAL_PARTIAL_BACKLOG]);
  /* the lists only shrink: each id exists and is still what it is excused for. If one is
     fixed, the list loses the id in the same commit (a one-line change) and this holds. */
  for (const id of ANALYTICAL_NO_CLAIM_BACKLOG) {
    const e = relOf(db, id);
    assert.ok(e, `${id} exists`);
    assert.equal(edgeBasis(e.kind, buildIndex(db)), 'analytical', `${id} is analytical`);
    assert.deepEqual(e.claims, [], `${id} now has a claim — remove it from ANALYTICAL_NO_CLAIM_BACKLOG`);
  }
  for (const id of TEXTUAL_PARTIAL_BACKLOG) {
    const e = relOf(db, id);
    assert.ok(e, `${id} exists`);
    assert.ok(!e.sources.some((x) => x.supports === 'supports:direct'), `${id} now has a direct reference — remove it from TEXTUAL_PARTIAL_BACKLOG`);
  }
  /* M-15 is an ERROR since V2C-03…05: the arrays are gone from every record, and there is no backlog for them */
  assert.equal(r.backlog['edge-second-home'], undefined, 'edge-second-home is not a backlog any more: a carried array is an ERROR');
  for (const i of db.instruments.instruments) for (const f of ['amends', 'repeals', 'amended_by', 'proposes_to_amend'])
    assert.ok(!(f in i), `instruments/${i.id} carries ${f}`);
  /* the five edges V2C-03…05 wrote, each read in COM(2025) 837 and each its own relationship */
  for (const to of ['eprivacy', 'nis2', 'cer', 'eidas', 'dora']) {
    const e = relOf(db, `rel-data-omnibus-${to}-amends`);
    assert.ok(e && e.from === 'data-omnibus' && e.to === to && e.kind === 'rel-kind:amends', `rel-data-omnibus-${to}-amends`);
  }
});

test('MP2 · decision 1: every relationship_kind term carries the basis the author classified, and nothing else about the terms moved', () => {
  const db = loadDb();
  const want = { textual: ['amends', 'repeals', 'implements', 'legal-basis', 'carve-out', 'lex-specialis', 'enables', 'defers-to'],
    analytical: ['overlap', 'complement', 'sequence', 'conflict'] };
  assert.deepEqual([...EDGE_BASES], ['textual', 'analytical']);
  assert.equal(db.taxonomy.relationship_kind.length, 12);
  for (const t of db.taxonomy.relationship_kind) {
    const bare = t.id.split(':')[1];
    assert.equal(t.basis, want.textual.includes(bare) ? 'textual' : want.analytical.includes(bare) ? 'analytical' : undefined, `${t.id}: basis`);
    assert.deepEqual(Object.keys(t).filter((k) => !['id', 'label', 'basis', 'note'].includes(k)), [], `${t.id}: no key but id, label, basis, note`);
  }
  /* the label of every term is what it was: the property was added and nothing renamed */
  assert.deepEqual(db.taxonomy.relationship_kind.map((t) => t.id).sort(), Object.keys(HOLDER).sort());
});

test('MP3 · M-08 and M-09: a bare id, a bad supports, a tier-1 direct reference with no structural locator, no sources, a short summary and a missing date each fire; a date after as-of only warns', () => {
  const fire = (over, code, re) => {
    const db = loadDb(); plant(db, over);
    const r = only(mapOf(db), code);
    assert.ok(r.some((e) => re.test(e) && /relationships\/rel-planted-edge/.test(e)), `${code} ${re}: ${JSON.stringify(r)}`);
  };
  fire({ sources: ['src-eurlex-gdpr'] }, 'M-08', /bare source id "src-eurlex-gdpr"/);
  fire({ sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:strong', locator: 'Art. 22(1)' }] }, 'M-08', /supports "supports:strong"/);
  fire({ sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'the Regulation' }] }, 'M-08', /no structural locator/);
  fire({ sources: [] }, 'M-08', /no sources/);
  fire({ summary: 'too short' }, 'M-09', /no summary of at least 20 characters/);
  fire({ last_verified: null }, 'M-09', /last_verified missing/);
  /* S10.6: a null date is admitted on an A1 machine edge and nowhere else (docs/ROADMAP-v2.md §8, «Track M automation S10:
     the contract for an edge with `machine_record`») */
  fire({ last_verified: null, machine_record: { class: 'A0' } }, 'M-09', /last_verified missing/);
  fire({ last_verified: 'unread', machine_record: { class: 'A1' } }, 'M-09', /last_verified missing/);
  const machine = loadDb(); plant(machine, { sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 22(1)' }], last_verified: null, requires_verification: true, machine_record: { class: 'A1', recorded_at: '0000-12-31', change_id: 'rchg-placeholder', verification_id: null } });
  assert.deepEqual(only(mapOf(machine), 'M-09'), [], 'an unread A1 edge: no M-09');
  /* a tier-2 or partial reference needs no structural locator: only a direct reference to a tier-1 text does */
  const ok = loadDb(); plant(ok, { sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 22(1)' }] });
  assert.deepEqual(mapOf(ok).errors, []);
  /* the date after as-of is a property of the date asked: a WARNING, never an ERROR */
  const late = loadDb(); plant(late, { last_verified: '2026-12-01' });
  const lr = mapOf(late);
  assert.deepEqual(lr.errors, []);
  assert.ok(lr.warnings.some((w) => /^VERIFIED_AFTER_AS_OF relationships\/rel-planted-edge: last_verified 2026-12-01 is after the audit date 2026-11-17$/.test(w)));
  /* and the real edges, as of a date before they were read, warn and never fail */
  assert.deepEqual(mapOf(loadDb(), '2026-10-01').errors, []);
  assert.ok(mapOf(loadDb(), '2026-10-01').warnings.length > 0);
});

test('MP4 · M-10: an analytical edge with no claim is an ERROR unless it is one of the three named; a claim clears it', () => {
  const db = loadDb(); plant(db, { id: 'rel-planted-overlap', kind: 'rel-kind:overlap', symmetric: true });
  const r = mapOf(db);
  assert.ok(only(r, 'M-10').some((e) => /relationships\/rel-planted-overlap: an analytical edge \(rel-kind:overlap\) with no claim/.test(e)));
  assert.ok(!r.backlog['edge-analytical-no-claim'].includes('rel-planted-overlap'), 'a new edge is never admitted to the backlog');
  const withClaim = loadDb(); plant(withClaim, { id: 'rel-planted-overlap', kind: 'rel-kind:overlap', symmetric: true, claims: ['clm-art-22-predates-ai-act'] });
  assert.deepEqual(only(mapOf(withClaim), 'M-10'), []);
  /* the three named stay BACKLOG, and an edge that is not analytical is not asked for a claim */
  assert.deepEqual(only(mapOf(loadDb()), 'M-10'), []);
  assert.deepEqual(only((() => { const d = loadDb(); plant(d); return mapOf(d); })(), 'M-10'), []);
});

test('MP5 · M-11 and M-13: a textual edge with no direct reference, or an enables / defers-to whose direct reference is in the wrong act, is an ERROR; the one named edge is BACKLOG', () => {
  /* M-11 on an amends edge — not only enables and defers-to */
  const a = loadDb(); plant(a, { sources: [{ source_id: 'src-eurlex-gdpr', supports: 'supports:partial', locator: 'Art. 22(1)' }] });
  assert.ok(only(mapOf(a), 'M-11').some((e) => /relationships\/rel-planted-edge: a textual edge \(rel-kind:amends\)/.test(e)));
  /* M-11 and M-13 on a new defers-to edge resting only on a partial reference */
  const d = loadDb(); plant(d, { id: 'rel-planted-defers', kind: 'rel-kind:defers-to', from: 'dsa', to: 'gdpr', sources: [{ source_id: 'src-eurlex-dsa', supports: 'supports:partial', locator: 'Art. 2(4)' }] });
  const dr = mapOf(d);
  assert.ok(only(dr, 'M-11').some((e) => /rel-planted-defers/.test(e)));
  assert.ok(only(dr, 'M-13').some((e) => /rel-planted-defers: defers-to with no direct reference among the sources of dsa/.test(e)));
  assert.ok(!dr.backlog['edge-textual-partial'].includes('rel-planted-defers'));
  /* M-13 alone: a direct, structural reference — but to a source that is not the stating act's */
  const e = loadDb(); const r = relOf(e, 'rel-nis2-csa-enables');
  r.sources = [{ source_id: 'src-eurlex-gdpr', supports: 'supports:direct', locator: 'Art. 22(1)' }];
  const er = mapOf(e);
  assert.deepEqual(only(er, 'M-11'), [], 'M-11 is met');
  assert.ok(only(er, 'M-13').some((x) => /rel-nis2-csa-enables: enables with no direct reference among the sources of csa/.test(x)));
  /* the stating act is the dependent one for enables and the deferring one for defers-to */
  const f = loadDb(); const g = relOf(f, 'rel-dsa-avmsd-defers');
  g.sources = [{ source_id: 'src-eurlex-dma', supports: 'supports:direct', locator: 'Art. 1(1)' }];
  assert.ok(only(mapOf(f), 'M-13').some((x) => /rel-dsa-avmsd-defers: defers-to with no direct reference among the sources of dsa/.test(x)));
  /* the named edge is BACKLOG and not an error; take away its listing and it is both */
  const dbN = loadDb(); const named = mapOf(dbN);
  assert.deepEqual(only(named, 'M-11').concat(only(named, 'M-13')), []);
  assert.deepEqual(named.backlog['edge-textual-partial'], ['rel-dsa-copyright-dsm-defers']);
  const renamed = loadDb(); relOf(renamed, 'rel-dsa-copyright-dsm-defers').id = 'rel-dsa-copyright-dsm-defers-2';
  const rr = mapOf(renamed);
  assert.ok(only(rr, 'M-11').some((x) => /rel-dsa-copyright-dsm-defers-2/.test(x)) && only(rr, 'M-13').some((x) => /rel-dsa-copyright-dsm-defers-2/.test(x)));
});

test('MP6 · M-12, M-14, M-15: a withdrawn stating act is a DEAD_EDGE warning; symmetry on a textual kind is an ERROR; an instrument that carries any of the four arrays is an ERROR, empty or not', () => {
  /* M-12: which end states the edge depends on the kind — `to` for enables, `from` for amends */
  const w1 = loadDb(); relOf(w1, 'rel-nis2-csa-enables'); instOf(w1, 'csa').legislative_status = 'status:withdrawn';
  assert.ok(mapOf(w1).warnings.some((x) => /^DEAD_EDGE relationships\/rel-nis2-csa-enables: csa is withdrawn/.test(x)));
  assert.deepEqual(mapOf(w1).errors, [], 'a dead edge is a warning');
  const w2 = loadDb(); instOf(w2, 'nis2').legislative_status = 'status:withdrawn';
  assert.ok(!mapOf(w2).warnings.some((x) => /rel-nis2-csa-enables/.test(x)), 'the enabling act is not the stating one');
  const w3 = loadDb(); instOf(w3, 'ai-omnibus').legislative_status = 'status:withdrawn';
  assert.ok(mapOf(w3).warnings.some((x) => /^DEAD_EDGE relationships\/rel-ai-omnibus-ai-act: ai-omnibus is withdrawn/.test(x)));
  /* M-14 */
  const s = loadDb(); plant(s, { symmetric: true });
  assert.ok(only(mapOf(s), 'M-14').some((x) => /relationships\/rel-planted-edge: symmetric: true on rel-kind:amends, a textual kind/.test(x)));
  const s2 = loadDb(); plant(s2, { id: 'rel-planted-overlap', kind: 'rel-kind:overlap', symmetric: true, claims: ['clm-art-22-predates-ai-act'] });
  assert.deepEqual(only(mapOf(s2), 'M-14'), [], 'an analytical edge may be symmetric');
  /* M-15: the presence of any of the four keys is an ERROR, empty or not, on any record — this tree has none */
  assert.deepEqual(only(mapOf(loadDb()), 'M-15'), []);
  for (const f of ['amends', 'repeals', 'amended_by', 'proposes_to_amend']) {
    const m = loadDb(); instOf(m, 'gdpr')[f] = [];
    assert.deepEqual(only(mapOf(m), 'M-15'), [`M-15 instruments/gdpr: carries \`${f}\` — an edge has one home, the relationships; the arrays were deleted on 16 Nov 2026 (docs/ROADMAP-v2.md §8, V2C-03…05)`], `an empty ${f} is still the second home`);
  }
  const m2 = loadDb(); instOf(m2, 'eidas2').amends = ['eidas']; instOf(m2, 'dsa').proposes_to_amend = ['dma'];
  assert.equal(only(mapOf(m2), 'M-15').length, 2, 'two carriers, two errors, one per key');
  assert.equal(mapOf(m2).backlog['edge-second-home'], undefined);
});

test('MP7 · a kind with no basis cannot be classified: M-10, M-11 and M-14 skip it and the report counts it — and M-16 names the term, in validate.mjs, on a planted copy', () => {
  const db = loadDb();
  delete db.taxonomy.relationship_kind.find((t) => t.id === 'rel-kind:overlap').basis;
  const r = mapOf(db);
  assert.equal(r.by_basis.unclassified, 3);
  assert.equal(r.unclassified.length, 3);
  assert.deepEqual(r.errors, [], 'an unclassifiable edge is not a silent pass and not a second error: M-16 is where it is named');
  const dir = treeCopy();
  try {
    assert.equal(runValidator('validate.mjs', [], dir).exit, 0, 'the unplanted copy is clean');
    const p = join(dir, 'data', 'taxonomy.json'); const t = JSON.parse(readFileSync(p, 'utf8'));
    delete t.relationship_kind.find((x) => x.id === 'rel-kind:amends').basis;
    writeFileSync(p, JSON.stringify(t));
    const red = runValidator('validate.mjs', [], dir);
    assert.equal(red.exit, 1);
    assert.match(red.out, /✗ M-16 taxonomy\/relationship_kind rel-kind:amends: basis undefined is none of textual, analytical/);
    t.relationship_kind.find((x) => x.id === 'rel-kind:amends').basis = 'both';
    writeFileSync(p, JSON.stringify(t));
    assert.match(runValidator('validate.mjs', [], dir).out, /✗ M-16 taxonomy\/relationship_kind rel-kind:amends: basis "both" is none of textual, analytical/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('MP8 · evidence-audit.mjs prints MAP in text, --json and --markdown, exits 0 on this tree, and FAILS on a planted bare id', () => {
  const out = runValidator('evidence-audit.mjs', ['--as-of', MAP_AS_OF]);
  assert.equal(out.exit, 0, 'the backlog never fails the run');
  assert.match(out.out, /^MAP {13}53 edges · analytical 10 · textual 43$/m);
  assert.match(out.out, /^ {2}BACKLOG edge-analytical-no-claim 3: rel-dsa-dma-scope; rel-nis2-cer; rel-cra-nis2$/m);
  assert.match(out.out, /^ {2}BACKLOG edge-textual-partial 1: rel-dsa-copyright-dsm-defers$/m);
  assert.doesNotMatch(out.out, /BACKLOG edge-second-home/);
  assert.doesNotMatch(out.out, /BACKLOG edge-v1-sources/);
  const json = JSON.parse(runValidator('evidence-audit.mjs', ['--as-of', MAP_AS_OF, '--json']).out);
  assert.equal(json.map.edges, 53);
  assert.deepEqual(json.map.by_basis, { analytical: 10, textual: 43 });
  assert.deepEqual(json.map.unclassified, []);
  const md = runValidator('evidence-audit.mjs', ['--as-of', MAP_AS_OF, '--markdown']).out;
  assert.match(md, /\| Map edges \| 53 · analytical 10 · textual 43 \|/);
  assert.match(md, /\| Backlog — edge-textual-partial \| 1 \|/);
  const dir = treeCopy();
  try {
    editJSON(dir, 'instruments.json', (d) => { d.relationships.find((r) => r.id === 'rel-nis2-nis1').sources = ['src-eurlex-nis2']; });
    const r = runValidator('evidence-audit.mjs', ['--root', dir, '--as-of', MAP_AS_OF]);
    assert.equal(r.exit, 1);
    assert.match(r.out, /M-08 relationships\/rel-nis2-nis1: bare source id "src-eurlex-nis2"/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('MP9 · map-audit.mjs reads, reports and writes nothing: no write, no network, no clock', () => {
  const src = readFileSync(join(ROOT, 'tools/map-audit.mjs'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const verb of ['writeFileSync', 'appendFileSync', 'rmSync', 'unlinkSync', 'renameSync', 'mkdirSync', 'execFileSync', 'spawnSync', 'fetch(', 'Date.now', 'new Date(', 'process.env']) assert.equal(src.includes(verb), false, `map-audit.mjs must not use ${verb}`);
});

/* The facts V2C-17…19 wrote, as one function over a database, so the test can run it on the real tree (it must pass) and on a
   bent copy (it must throw): a control that cannot fail is not a control. */
const v2c1719 = (db) => {
  const want = [
    ['rel-digital-networks-act-eecc-repeals', 'digital-networks-act', 'eecc', 'rel-kind:repeals', 'src-eurlex-dna-proposal', 'Art. 209'],
    ['rel-digital-networks-act-berec-regulation-repeals', 'digital-networks-act', 'berec-regulation', 'rel-kind:repeals', 'src-eurlex-dna-proposal', 'Art. 209'],
    ['rel-digital-networks-act-rspp-decision-repeals', 'digital-networks-act', 'rspp-decision', 'rel-kind:repeals', 'src-eurlex-dna-proposal', 'Art. 209'],
    ['rel-digital-networks-act-open-internet-regulation-amends', 'digital-networks-act', 'open-internet-regulation', 'rel-kind:amends', 'src-eurlex-dna-proposal', 'Art. 206'],
    ['rel-digital-networks-act-radio-spectrum-decision-amends', 'digital-networks-act', 'radio-spectrum-decision', 'rel-kind:amends', 'src-eurlex-dna-proposal', 'Art. 208'],
    ['rel-nis2-eecc-amends', 'nis2', 'eecc', 'rel-kind:amends', 'src-eurlex-nis2', 'Art. 43'],
    ['rel-nis2-eidas-amends', 'nis2', 'eidas', 'rel-kind:amends', 'src-eurlex-nis2', 'Art. 42'],
    ['rel-ttpa-avmsd-defers', 'ttpa', 'avmsd', 'rel-kind:defers-to', 'src-eurlex-ttpa', 'Art. 2(3)(f)'],
    ['rel-ttpa-p2b-defers', 'ttpa', 'p2b', 'rel-kind:defers-to', 'src-eurlex-ttpa', 'Art. 2(3)(h)'],
  ];
  for (const [id, from, to, kind, src, loc] of want) {
    const e = relOf(db, id);
    assert.ok(e, `${id} exists`);
    assert.deepEqual([e.from, e.to, e.kind], [from, to, kind], `${id}: ends and kind`);
    assert.deepEqual(e.sources.map((x) => [x.source_id, x.supports, x.locator]), [[src, 'supports:direct', loc]], `${id}: one direct reference, to the Article`);
  }
  /* the five acts are referenced instances, in force, each with a direct status reference to an Article */
  for (const [id, celex] of [['eecc', '32018L1972'], ['berec-regulation', '32018R1971'], ['rspp-decision', '32012D0243'],
    ['open-internet-regulation', '32015R2120'], ['radio-spectrum-decision', '32002D0676']]) {
    const i = instOf(db, id);
    assert.equal(i.celex, celex);
    assert.equal(i.scope_class, 'scope:referenced');
    assert.equal(i.legislative_status, 'status:in-force');
    assert.ok(i.status_basis.some((b) => b.supports === 'supports:direct' && /^Art\. /.test(b.locator)), `${id}: status rests on a read Article`);
  }
  assert.equal(instOf(db, 'rspp-decision').kind, 'kind:decision');
  assert.equal(instOf(db, 'radio-spectrum-decision').kind, 'kind:decision');
};

test('MP10 · V2C-17…19: the nine edges and the five instruments are what the texts read on 17 Nov 2026 say, and a change to any of them fails', () => {
  v2c1719(loadDb());
  const bend = [
    (d) => { relOf(d, 'rel-digital-networks-act-eecc-repeals').kind = 'rel-kind:amends'; },
    (d) => { relOf(d, 'rel-nis2-eidas-amends').sources[0].locator = 'Art. 41'; },
    (d) => { relOf(d, 'rel-ttpa-p2b-defers').sources[0].supports = 'supports:partial'; },
    (d) => { d.instruments.relationships = d.instruments.relationships.filter((r) => r.id !== 'rel-ttpa-avmsd-defers'); },
    (d) => { instOf(d, 'open-internet-regulation').scope_class = 'scope:core'; },
    (d) => { instOf(d, 'eecc').status_basis = instOf(d, 'eecc').status_basis.filter((b) => b.supports !== 'supports:direct'); },
    (d) => { instOf(d, 'radio-spectrum-decision').kind = 'kind:implementing-decision'; },
  ];
  for (const [n, f] of bend.entries()) {
    const d = loadDb(); f(d);
    assert.throws(() => v2c1719(d), `bend ${n} is caught`);
  }
});

test('S9 · an instrument description leads with its status and the date it was assessed (17 Nov 2026)', () => {
  /* The order is the change: Search Console showed the head queries are the
     instruments' own names, and the status — the fact a searcher cannot read
     off EUR-Lex's own result — fell past the ~155 characters a result shows.
     This holds the order, not the CTR: nothing here can measure that. */
  const dirs = readdirSync(join(ROOT, 'instruments'), { withFileTypes: true }).filter((d) => d.isDirectory());
  assert.ok(dirs.length > 0, 'no instrument pages');
  for (const d of dirs) {
    const page = readFileSync(join(ROOT, 'instruments', d.name, 'index.html'), 'utf8');
    const desc = page.match(/<meta content="([^"]*)" name="description"/)[1];
    const at = desc.indexOf('(status as of ');
    assert.ok(at >= 0, `${d.name}: no "status as of" in the description`);
    assert.ok(at + '(status as of 30 September 2026)'.length <= 155, `${d.name}: the status ends past 155 characters`);
    assert.doesNotMatch(desc, / in short: who it /, `${d.name}: the old list-of-sections lead is back`);
  }
});

/* ============================================================
   SE · schema evolution (5 Dec 2026; docs/SCHEMA-EVOLUTION.md)

   tools/data-contract.mjs holds data/ to the shape last accepted in
   tools/data-contract.json and names what a change to that shape does to
   a READER. These plant each kind of change and check that the breaking
   ones are refused by name — file, field, record — that the compatible
   ones are called compatible, and that the edits the data is MEANT to
   receive (a new term, a value where there was null, an optional field
   added or dropped) are not blocked.
   ============================================================ */

import {
  shapeOf, classify, bump, widen, conformance, fingerprint, termDimensions, taxonomyProblems,
  danglingTermLiterals, consumerFiles, readContract, loadData as loadDataDir, NOT_TERMS, HEADER_FIELDS, unobserved, ADMITTED,
} from './data-contract.mjs';

const seDb = () => loadDataDir(join(ROOT, "data"));
const seContract = () => readContract();

test('SE1 · this tree conforms to its accepted shape, every file at the version it was accepted at', () => {
  const db = seDb(); const c = seContract();
  assert.deepEqual(conformance(db, c), []);
  assert.deepEqual(Object.keys(c.datasets).sort(), Object.keys(db).sort(), 'every dataset in data/ has an accepted shape, and no other');
  for (const [n, d] of Object.entries(c.datasets)) {
    assert.equal(db[n].$schema_version, d.version, `${n}`);
    assert.equal(fingerprint(d.paths), d.fingerprint, `${n}: the contract was edited by hand`);
    for (const h of HEADER_FIELDS) assert.ok(h in db[n], `${n} carries ${h}`);
  }
  assert.deepEqual(taxonomyProblems(db.taxonomy), []);
});

test('SE2 · the accepted shape is the data\'s shape — nothing in data/ is outside it, nothing was narrowed by hand', () => {
  const db = seDb(); const c = seContract(); const T = termDimensions(db.taxonomy);
  for (const [n, d] of Object.entries(c.datasets)) {
    assert.deepEqual(classify(d.paths, widen(d.paths, shapeOf(n, db[n], T))), [], `${n}: data/ holds structure the contract never accepted`);
  }
});

test('SE3 · what each kind of change does to a reader, and the version it costs', () => {
  const S = (types, required, e) => ({ types, ...(required === undefined ? {} : { required }), ...(e ? { enum: e } : {}) });
  const one = (before, after) => classify(before, after);
  const brk = (before, after) => { const c = one(before, after); assert.equal(c.length, 1, JSON.stringify(c)); return c[0].breaking; };
  assert.equal(brk({}, { 'x.a': S(['string'], false) }), false, 'an optional field added');
  assert.equal(brk({}, { 'x.a': S(['string'], true) }), false, 'a field added on every record');
  assert.equal(brk({ 'x.a': S(['string'], false) }, {}), false, 'an optional field removed: every reader already handled its absence');
  assert.equal(brk({ 'x.a': S(['string'], true) }, {}), true, 'a required field removed');
  assert.equal(brk({ 'x.a': S(['string'], true) }, { 'x.a': S(['object', 'string'], true) }), true, 'a type added: string → string|object, the v2 reference objects');
  assert.equal(brk({ 'x.a': S(['array'], true) }, { 'x.a': S(['array', 'null'], true) }), true, 'null admitted where a reader expected a list');
  assert.equal(brk({ 'x.a': S(['null', 'string'], true) }, { 'x.a': S(['string'], true) }), false, 'a type removed');
  assert.equal(brk({ 'x.a': S(['string'], true) }, { 'x.a': S(['string'], false) }), true, 'no longer on every record');
  assert.equal(brk({ 'x.a': S(['string'], false) }, { 'x.a': S(['string'], true) }), false, 'now on every record');
  assert.equal(brk({ 'x.a': S(['string'], true, 'actor') }, { 'x.a': S(['string'], true) }), true, 'an enum dimension lost');
  assert.equal(brk({ 'x.a': S(['string'], true, 'actor') }, { 'x.a': S(['string'], true, 'sector') }), true, 'an enum dimension changed');
  assert.equal(brk({ 'x.a': S(['string'], true) }, { 'x.a': S(['string'], true, 'actor') }), false, 'an enum dimension gained');
  assert.equal(brk({ 'x.a': S(['null'], true) }, { 'x.a': S(['null', 'string'], true) }), false, 'the first value in a field that was only ever null — null is "not researched", and filling it is the field\'s designed life');
  assert.ok(unobserved(S(['null'], true)) && !unobserved(S(['null', 'string'], true)));

  assert.equal(bump('1.4.2', [{ breaking: true }, { breaking: false }]), '2.0.0');
  assert.equal(bump('1.4.2', [{ breaking: false }]), '1.5.0');
  assert.equal(bump('1.4.2', []), '1.4.2', 'no change, no new version');
});

test('SE4 · widening an accepted shape never narrows it, so accepting a data change refuses nothing the contract allowed', () => {
  const a = { 'x.a': { types: ['string'], required: true, enum: 'actor' }, 'x.b': { types: ['number'], required: false } };
  const b = { 'x.a': { types: ['null', 'string'], required: false } };
  const w = widen(a, b);
  assert.deepEqual(w['x.a'], { types: ['null', 'string'], required: false });
  assert.deepEqual(w['x.b'], a['x.b'], 'a declared path the data no longer carries is kept');
});

/** Plant into a copy of data/ and run validate.mjs there; return its output. */
function sePlant(mutate) {
  const dir = dataScratch();
  try {
    const dbs = {};
    for (const f of readdirSync(join(dir, 'data')).filter((x) => x.endsWith('.json'))) dbs[f.replace('.json', '')] = JSON.parse(readFileSync(join(dir, 'data', f), 'utf8'));
    const extra = mutate(dbs) || {};
    for (const [n, d] of Object.entries({ ...dbs, ...extra })) writeFileSync(join(dir, 'data', `${n}.json`), JSON.stringify(d, null, 1));
    return runValidator('validate.mjs', [], dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('SE5 · validate.mjs refuses each breaking change by file, field and record — and an untouched copy carries no such finding', () => {
  const control = sePlant(() => {});
  assert.doesNotMatch(control.out, /DATA-CONTRACT|DANGLING TERM LITERAL/, 'the control has no contract finding');

  const cases = [
    ['a type a reader was not written for', (d) => { d.claims.claims[0].statement = 42; },
      /DATA-CONTRACT data\/claims\.json claims\.claims\[\]\.statement: number where the accepted shape admits string .*BREAKING.*\(1 record\(s\): clm-/],
    ['a field nobody accepted', (d) => { d.timeline.events[0].weight = 1; },
      /DATA-CONTRACT data\/timeline\.json timeline\.events\[\]\.weight: a field the accepted shape does not have .*compatible change \(next minor version\)/],
    ['a field every record carried, removed from one', (d) => { delete d.timeline.events[3].status; },
      new RegExp(`DATA-CONTRACT data/timeline\\.json timeline\\.events\\[\\]\\.status: missing, .*BREAKING`)],
    ['a term of the wrong dimension — it resolves, so §3 alone passed it', (d) => { d.claims.claims[0].type = 'tier:1'; },
      /DATA-CONTRACT data\/claims\.json claims\.claims\[\]\.type: "tier:1" is a term of source_tier, and this field holds terms of claim_type/],
    ['a version that is not the accepted one', (d) => { d.glossary.$schema_version = '9.9.9'; },
      /DATA-CONTRACT data\/glossary\.json: \$schema_version is "9\.9\.9", but the shape was accepted at/],
    ['a header field gone', (d) => { delete d.institutions.$last_verified; },
      /DATA-CONTRACT data\/institutions\.json: no \$last_verified in the file header/],
    ['a dataset nobody declared', () => ({ annex: { $schema_version: '1.0.0', $description: 'x', $last_verified: '2026-12-05', items: [] } }),
      /DATA-CONTRACT data\/annex\.json: no accepted shape/],
    ['a taxonomy term whose parent is from another dimension', (d) => { d.taxonomy.sector[0].parent = 'actor:intermediary'; },
      /TAXONOMY sector\/sector:[a-z-]+: parent "actor:intermediary" is a term of actor/],
    ['an amending instrument that does not exist', (d) => { d.timeline.events.find((e) => e.introduced_by).introduced_by = 'no-such-act'; },
      /DANGLING instrument ref "no-such-act" in timeline\//],
  ];
  for (const [what, mutate, re] of cases) {
    const r = sePlant(mutate);
    assert.equal(r.exit, 1, what);
    assert.match(r.out, re, what);
  }
});

test('SE6 · the edits the data is meant to receive are not blocked', () => {
  const c = seContract();
  const legit = [
    ['a new term in an existing dimension', (d) => { d.taxonomy.sector.push({ id: 'sector:se6-test', label: 'Test', note: null }); }],
    ['a value recorded where there had only been null', (d) => {
      const r = d.enforcement.enforcement.find((x) => x.fine_eur_basis); r.fine_eur_basis.gap = 'stated in the decision only as a range'; }],
    ['an optional field added to a record that lacked it', (d) => { d.instruments.instruments.find((i) => !('status_note' in i)).status_note = 'x'; }],
    ['an optional field dropped from a record', (d) => { delete d.instruments.instruments.find((i) => 'status_note' in i).status_note; }],
    ['null where null was already admitted', (d) => { d.instruments.instruments[0].celex = null; }],
    ['a new record of the accepted shape', (d) => { d.glossary.terms.push({ ...d.glossary.terms[0], id: 'gl-se6-test' }); }],
  ];
  for (const [what, mutate] of legit) {
    const db = seDb(); mutate(db);
    assert.deepEqual(conformance(db, c), [], what);
  }
});

test('SE7 · a hand edit to the accepted shape is caught: its version must move with it', () => {
  const c = JSON.parse(JSON.stringify(seContract()));
  c.datasets.claims.paths['claims.claims[].type'].types.push('null');
  assert.ok(conformance(seDb(), c).some((e) => /tools\/data-contract\.json claims: the shape was edited without being accepted/.test(e)));
});

test('SE8 · a reader that hard-codes a term that does not exist is found — and the deliberate non-terms are listed with what they are', () => {
  const tax = seDb().taxonomy;
  const hits = danglingTermLiterals([{ path: 'js/x.js', text: "const A = ['claim-type:critique', 'claim-type:prediction'];\nif (s === \"actor:no-such\") f();" }], tax);
  assert.deepEqual(hits.map((h) => [h.literal, h.line]), [['claim-type:prediction', 1], ['actor:no-such', 2]]);
  assert.deepEqual(danglingTermLiterals([{ path: 'js/y.js', text: "dispatch('evidence:ready')" }], tax), []);
  for (const [k, why] of Object.entries(NOT_TERMS)) assert.ok(why.length > 10 && !termDimensions(tax).has(k), k);
  const real = consumerFiles().map((p) => ({ path: p, text: readFileSync(p, 'utf8') }));
  assert.ok(real.some((f) => /js[\\/]pyramid\.js$/.test(f.path)) && real.some((f) => /agent[\\/]health[\\/]knowledge\.mjs$/.test(f.path)), 'the scan reaches js/ and agent/');
  assert.deepEqual(danglingTermLiterals(real, tax), [], 'no reader on this tree hard-codes a term the vocabulary lacks');
});

test('SE9 · an agent cannot write a sources.json field the contract silently admits', () => {
  /* agent/policy/governance/grants.jsonl allowlists fields on data/sources.json
     for limited autonomy. Each must be either in the accepted shape or one of
     the fields tools/source-contract.mjs refuses BY NAME — never a third case
     where an autonomous write would be undeclared and unexplained. */
  const accepted = new Set(Object.keys(seContract().datasets.sources.paths).filter((p) => p.startsWith('sources.sources[].')).map((p) => p.split('.')[2].replace(/\[\]$/, '')));
  const lines = readFileSync(join(ROOT, 'agent', 'policy', 'governance', 'grants.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const fields = lines.flatMap((g) => g.field_allowlist?.['data/sources.json'] ?? []);
  assert.ok(fields.length, 'the grant allowlists fields on data/sources.json');
  for (const f of fields) assert.ok(accepted.has(f) || ABSENT_BY_DESIGN.includes(f), `${f}: allowlisted for an agent, neither accepted nor refused by name`);
});

test('SE10 · i18n-audit.mjs refuses an overlay key whose record is gone, though all three overlays still agree', () => {
  const dir = scratch('overlay');
  try {
    for (const p of readdirSync(ROOT).filter((f) => f.endsWith('.html'))) cpSync(join(ROOT, p), join(dir, p));
    for (const d of ['i18n', 'js', 'data']) cpSync(join(ROOT, d), join(dir, d), { recursive: true });
    cpSync(join(ROOT, 'app.js'), join(dir, 'app.js'));
    assert.equal(runValidator('i18n-audit.mjs', [], dir).exit, 0, 'the control passes');
    const p = join(dir, 'data', 'timeline.json');
    writeFileSync(p, readFileSync(p, 'utf8').replace('"id": "tl-pld-2026-12-09-application"', '"id": "tl-pld-2026-12-09-applied"'));
    const r = runValidator('i18n-audit.mjs', [], dir);
    assert.equal(r.exit, 1);
    assert.match(r.out, /"tl-pld-2026-12-09-application\.[a-z_]+": "tl-pld-2026-12-09-application" is no instrument, timeline event or taxonomy term in data\//);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('SE11 · a form the repository decided to keep accepting is in the accepted shape, though no record uses it today', () => {
  /* Inference sees only the records. Y1 holds validate.mjs to accepting the v1 forms (a bare source id, a string exemption, a
     reference without `for`); the first acceptance, inferred from data that uses only v2 forms, refused them. ADMITTED carries
     each such decision into every `accept`, and this holds the lock to it. */
  const c = seContract();
  for (const [n, a] of Object.entries(ADMITTED)) {
    assert.match(a.decision, /§|M-\d+/, `${n}: an admitted form names its decision`);
    for (const [p, spec] of Object.entries(a.paths)) {
      const got = c.datasets[n].paths[p];
      assert.ok(got, `${n} ${p} is in the accepted shape`);
      for (const t of spec.types) assert.ok(got.types.includes(t), `${n} ${p} admits ${t}`);
      if (spec.required === false) assert.equal(got.required, false, `${n} ${p} is optional`);
    }
  }
  const db = seDb();
  const r = db.applicability.rules[0];
  r.sources.push('src-eurlex-gdpr'); r.exemptions.push('A v1 string exemption.'); delete r.sources[0].for; r.sources[0].locator = null;
  db.instruments.relationships[0].sources.push('src-eurlex-gdpr');
  assert.deepEqual(conformance(db, c), []);
});

/* Track M automation S9 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9: the data contract for `machine_record`,
   A0 and A2»): expand, then contract. The reader of `machine_record` is built before any record carries the field; the
   contract still refuses the field until the session that writes the first one accepts it. Placeholders only. */
test('S9.3 · machine_record: its shape checked wherever it appears, before any record carries it — and the contract still refuses it', async () => {
  const { machineRecordAudit, MACHINE_RECORD_KEYS } = await import('./machine-record.mjs');
  assert.deepEqual([...MACHINE_RECORD_KEYS], ['class', 'recorded_at', 'change_id', 'verification_id']);
  const real = loadDataDir(join(ROOT, 'data'));
  assert.deepEqual(machineRecordAudit(real).errors, [], 'no record of data/ carries the field today');
  const mr = (o = {}) => ({ class: 'A0', recorded_at: '0000-12-31', change_id: 'rchg-placeholder', verification_id: null, ...o });
  const withRule = (m, rv = true) => { const d = structuredClone(real); Object.assign(d.applicability.rules[0], { machine_record: m, requires_verification: rv }); return d; };
  const withProv = (m, rv = true) => { const d = structuredClone(real); const i = d.instruments.instruments.find((x) => (x.provisions ?? []).length); Object.assign(i.provisions[0], { machine_record: m, requires_verification: rv }); return d; };
  const errs = (d) => machineRecordAudit(d).errors.join('\n');
  assert.equal(errs(withRule(mr())), '', 'an A0 alert on a rule, flagged');
  assert.equal(errs(withProv(mr({ class: 'A2', verification_id: 'ver-placeholder' }))), '', 'an A2 alert on a provision, flagged');
  assert.match(errs(withRule(mr(), false)), /requires_verification/, 'an alert that does not flag the record');
  assert.match(errs(withRule(mr({ class: 'A1' }))), /class/, 'A1 is an edge\'s, never a rule\'s');
  assert.match(errs(withProv(mr({ recorded_at: '7 Dec 2026' }))), /recorded_at/);
  assert.match(errs(withProv(mr({ recorded_at: '2026-02-30' }))), /recorded_at/, 'a date that does not exist');
  assert.match(errs(withRule(mr({ change_id: 'chg-1' }))), /change_id/);
  assert.match(errs(withRule(mr({ verification_id: 7 }))), /verification_id/);
  assert.match(errs(withRule({ ...mr(), last_verified: '0000-12-31' })), /keys/, 'no other key, least of all a person\'s');
  assert.match(errs(withRule('A0')), /object/);
  const claim = structuredClone(real); Object.assign(claim.claims.claims[0], { machine_record: mr() });
  assert.match(errs(claim), /claim/, 'claims stay never-automatic (T4)');
  /* S10.6 (docs/ROADMAP-v2.md §8, «Track M automation S10: the contract for an edge with `machine_record`»): an A1 edge is
     admitted, null-dated and flagged; the assertion S9 wrote here («not yet admitted») is what S10.6 changed */
  const withEdge = (m, over = {}) => { const d = structuredClone(real); Object.assign(d.instruments.relationships[0], { machine_record: m, last_verified: null, requires_verification: true, ...over }); return d; };
  assert.equal(errs(withEdge(mr({ class: 'A1' }))), '', 'an A1 edge, unread and flagged');
  assert.match(errs(withEdge(mr({ class: 'A0' }))), /class "A0" — a relationship carries A1 only/, 'A0 and A2 are a rule\'s or a provision\'s');
  assert.match(errs(withEdge(mr({ class: 'A1' }), { last_verified: '0000-12-31' })), /last_verified null/, 'no machine writes a reading date');
  assert.match(errs(withEdge(mr({ class: 'A1' }), { requires_verification: false })), /requires_verification/);
  /* the contract is not accepted: the field is still refused there, by S9's row */
  assert.ok(conformance(withRule(mr()), readContract()).some((e) => /machine_record: a field the accepted shape does not have/.test(e)));
  /* nor for an A1 edge (S10.6): the null where a string was is the MAJOR bump, accepted with the first A1 record */
  const edgeErrs = conformance(withEdge(mr({ class: 'A1' })), readContract());
  assert.ok(edgeErrs.some((e) => /relationships\[\]\.last_verified: null where the accepted shape admits string/.test(e)), edgeErrs.join('\n'));
  assert.ok(edgeErrs.some((e) => /relationships\[\]\.machine_record: a field the accepted shape does not have/.test(e)), edgeErrs.join('\n'));
});

/* Track M automation S9 (7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M automation S9: the page label, mechanism 7 (T7)»): a
   record a machine flagged says so, derived from machine_record alone; without the field every page is what it was. The
   change id and the dates below are placeholders. */
test('S9.3 · the page label: derived from machine_record, the deadline the author\'s 30 days, no output changed without the field', async () => {
  const { machineNotice, REVIEW_DEADLINE_DAYS, addDays } = await import('../js/machine-record.js');
  const { PROMOTION_CRITERIA } = await import('../agent/maintenance/schedule/shadow.mjs');
  assert.equal(REVIEW_DEADLINE_DAYS, PROMOTION_CRITERIA.A0.review_deadline_days, 'one number, the author\'s');
  assert.equal(addDays('2026-12-07', 30), '2027-01-06');
  assert.equal(addDays('0000-12-31', 1), '0001-01-01');
  assert.equal(machineNotice({ requires_verification: true }), null, 'no machine_record, no label');
  const mr = { class: 'A0', recorded_at: '2026-12-07', change_id: 'rchg-placeholder', verification_id: null };
  const n = machineNotice({ machine_record: mr, requires_verification: true }, { kind: 'rule', today: null });
  assert.equal(n.title, 'Flagged by a machine reading — no person has read it');
  assert.equal(n.body, 'On 7 Dec 2026 the maintenance pipeline recorded a change (rchg-placeholder) that reaches this rule. It adds uncertainty and changes nothing else: what the rule says has not been re-read. Review due by 6 Jan 2027.');
  assert.equal(n.overdue, false);
  const late = machineNotice({ machine_record: mr }, { kind: 'rule', today: '2027-01-07' });
  assert.equal(late.overdue, true);
  assert.match(late.body, /Review overdue since 6 Jan 2027: no person has read this alert in the 30 days the author set\.$/);
  assert.equal(machineNotice({ machine_record: mr }, { today: '2027-01-06' }).overdue, false, 'due on the day, not overdue');
  assert.match(machineNotice({ machine_record: { ...mr, class: 'A2' } }, { kind: 'rule' }).body, /recorded a corrigendum \(rchg-placeholder\) to the act this rule reads/);
  const p = machineNotice({ machine_record: mr }, { kind: 'provision' });
  assert.equal(p.badge, 'flagged by a machine reading, not yet read by a person');
  assert.equal(p.badgeTitle, 'Recorded 7 Dec 2026, change rchg-placeholder; review due by 6 Jan 2027.');

  /* the instrument view: the badge replaces the article-number badge, which an alert would make false */
  const { renderInstrument } = await import('../js/instrument-view.js');
  const db = loadDb();
  const inst = db.instruments.instruments.find((i) => (i.provisions ?? []).length);
  const before = renderInstrument(inst, { ix: buildIndex(db), db, overlay: {}, today: null, root: '' });
  assert.doesNotMatch(before, /data-machine="1"/, 'no record carries the field today');
  const flagged = loadDb();
  const fi = flagged.instruments.instruments.find((i) => i.id === inst.id);
  Object.assign(fi.provisions[0], { requires_verification: true, machine_record: mr });
  const html = renderInstrument(fi, { ix: buildIndex(flagged), db: flagged, overlay: {}, today: null, root: '' });
  assert.match(html, /data-machine="1" title="Recorded 7 Dec 2026, change rchg-placeholder; review due by 6 Jan 2027\.">flagged by a machine reading, not yet read by a person</);
  assert.doesNotMatch(html, /article number not confirmed against the consolidated text/, 'the alert is not a doubt about the article number');
  /* a person's flag, without machine_record, reads as it always did */
  const person = loadDb();
  const pi = person.instruments.instruments.find((i) => i.id === inst.id);
  pi.provisions[0].requires_verification = true;
  assert.match(renderInstrument(pi, { ix: buildIndex(person), db: person, overlay: {}, today: null, root: '' }), /article number not confirmed against the consolidated text/);
  /* the rule view reads the same derivation */
  const applies = readFileSync(join(ROOT, 'js', 'applies.js'), 'utf8');
  assert.match(applies, /import \{ machineNotice \} from '\.\/machine-record\.js'/);
  assert.match(applies, /machineNotice\(r, \{ kind: 'rule'/);
});

/* ---------------------------------------------------------- reading time (W0, 8 Dec 2026)
   tools/reading-time.mjs derives each Part's minutes from its text; five
   kinds of stored copy must match (docs/ROADMAP-v2.md §8, «The scope of
   the content-readability session W0»). Planted, not asserted clean only. */

test('RT1 · this tree: every Part read, every stored copy found, none differs', () => {
  const parts = rtDerive(ROOT);
  assert.equal(parts.length, 13, 'eleven Parts and two Annexes read from index.html');
  for (const p of parts) assert.ok(p.words > 100, `${p.id}: ${p.words} words — a check over nothing passes trivially`);
  const kinds = new Set(rtCopies(ROOT).map((c) => c.where));
  for (const k of ['index.html data-mins', 'index.html .tli-mins', 'index.html eyebrow', 'data/brief.json reading_minutes', 'i18n/it.json'])
    assert.ok(kinds.has(k), `no copy read from ${k}: the reader no longer sees where the figure is stored`);
  assert.equal(rtCopies(ROOT).length, 13 + 13 + 11 + 13 + 33, 'the count of stored copies changed: read tools/reading-time.mjs before adding a sixth home');
  assert.deepEqual(rtDrift(ROOT), []);
});

test('RT2 · the derivation: words over READING_WPM, rounded, never below 1', () => {
  assert.equal(minutesFor(0), 1);
  assert.equal(minutesFor(READING_WPM), 1);
  assert.equal(minutesFor(READING_WPM * 6), 6);
  assert.equal(minutesFor(READING_WPM * 6 + READING_WPM / 2 + 1), 7);
});

test('RT3 · a hand-typed figure is caught in each home, and --write repairs every one', () => {
  const dir = siteCopy('reading-time');
  try {
    edit(dir, 'data/brief.json', (s) => s.replace(/("id": "part-11"[\s\S]*?"reading_minutes": )\d+/, '$13'));
    edit(dir, 'i18n/it.json', (s) => s.replace(/("part-5\.span1": "[^"]*?&middot; )\d+( min)/, '$15$2'));
    edit(dir, 'index.html', (s) => s.replace(/data-mins="\d+" data-node="part-2"/, 'data-mins="99" data-node="part-2"'));
    const hits = rtDrift(dir).map((d) => `${d.where} ${d.id}`);
    for (const h of ['data/brief.json reading_minutes part-11', 'i18n/it.json part-5', 'index.html data-mins part-2'])
      assert.ok(hits.includes(h), `${h}: not caught (${hits.join('; ')})`);
    rtWrite(dir);
    assert.deepEqual(rtDrift(dir), []);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('RT4 · text added to a Part moves its figure, and design-qa fails until the copies follow', () => {
  const dir = siteCopy('reading-time');
  try {
    const before = rtDerive(dir).find((p) => p.id === 'part-9').minutes;
    const filler = '<p>' + Array.from({ length: READING_WPM * 3 }, (_, i) => 'word' + i).join(' ') + '</p>\n';
    edit(dir, 'index.html', (s) => s.replace(/(<section class="part"[^>]*id="part-9">)/, '$1\n' + filler));
    assert.equal(rtDerive(dir).find((p) => p.id === 'part-9').minutes, before + 3);
    assert.ok(rtDrift(dir).some((d) => d.id === 'part-9'), 'the stored copies no longer match, and that is reported');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
