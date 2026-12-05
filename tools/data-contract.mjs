#!/usr/bin/env node
/* ============================================================
   tools/data-contract.mjs — the declared shape of every dataset
   in data/, and what a change to it is called

   THE PROBLEM THIS RESOLVES (5 Dec 2026, P2 schema evolution;
   docs/SCHEMA-EVOLUTION.md is the policy, this is its check).

   docs/DATA-GOVERNANCE.md §4 has said since 1 Sep 2026 that every
   dataset carries `$schema_version` and that "a structural change
   bumps `$schema_version`". Nothing enforced either half. All ten
   files still said "1.0.0" on 5 Dec 2026, through the v2 reference
   objects, `scope_decision`, `status_basis`, `record_type`,
   `fine_eur_basis`, the attestation form and more — some of them
   changes a reader written for the old shape cannot survive (a
   string field that became "a string or an object"). And
   `tools/validate.mjs` resolved references but checked no field's
   TYPE and no field's PRESENCE outside data/sources.json, so the
   change that turned `fine_eur` into a string (docs/DATA-READINESS.md
   F-A5) passed every check until a rule was written for that one
   field.

   Who reads these files and cannot be upgraded with them:
     · the published site's own modules, cached by browsers for up to
       600 s while data/ is fetched with `cache: 'no-cache'` (js/data.js;
       docs/DEPLOYMENT.md, the Pages headers) — so for ten minutes after
       a deploy, OLD code reads NEW data;
     · anyone who downloaded a file from datasets.html, which says
       "every file can be opened and downloaded as it is" under CC BY 4.0,
       and shows each file's `$schema_version` beside it.

   WHAT THIS MODULE DOES.

     1. `shapeOf()` reads the structure the data ACTUALLY has: every
        field path, the JSON types seen there, whether every parent
        object carries it, and — where every value is a term of one
        taxonomy dimension — that dimension.
     2. tools/data-contract.json is the shape as last ACCEPTED, per
        dataset, with the version it was accepted at. It is written by
        `accept` below and by nothing else; a hand edit breaks its
        fingerprint and validate.mjs says so.
     3. `conformance()` checks the data against the accepted shape:
        no undeclared field, no type the contract does not admit, no
        required field missing, no enum value from another dimension,
        and `$schema_version` equal to the version accepted. It is
        reported by tools/validate.mjs, so CI and pages.yml enforce it.
     4. `classify()` names what a change to the contract does to a
        READER — compatible or breaking — and `bump()` turns that into
        the version: breaking → next major, compatible → next minor.

   WHAT IT DELIBERATELY DOES NOT DO.
     · It never writes data/. `accept` prints the `$schema_version`
       line a person sets; a tool rewriting a dataset would put a
       whole-file diff where a one-line one belongs
       (docs/AI-SAFE-BOUNDARIES.md §3, "Reformatting data/*.json").
     · It checks no value's MEANING. A field whose type stays a string
       while what the string asserts changes passes here; the policy
       calls that a semantic change and the review is a person's.
     · It does not re-implement a check that has a home: referential
       integrity is validate.mjs §3; a source record's field-by-field
       contract, with the reason for each field, is
       tools/source-contract.mjs; which fields an agent may act on is
       agent/detector/fields.mjs. This file adds TYPE, PRESENCE,
       DIMENSION and VERSION, which none of them had.

   Usage (from the repository root):
     node tools/data-contract.mjs              the check validate.mjs runs, alone
     node tools/data-contract.mjs diff [ds]    what accepting the data now would change, classified
     node tools/data-contract.mjs diff [ds] --from <rev>
                                               the same, against the shape the data had at a commit
     node tools/data-contract.mjs accept <ds|--all> [--exact]
                                               record the data's shape as the contract;
                                               prints the version to set in data/<ds>.json
   ============================================================ */

import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const CONTRACT_PATH = fileURLToPath(new URL('./data-contract.json', import.meta.url));
const REPO = fileURLToPath(new URL('..', import.meta.url));
/** A path as the repository names it, whatever the working directory. */
export const repoPath = (abs) => relative(REPO, abs).split('\\').join('/');

/** docs/DATA-GOVERNANCE.md §4: the three header fields every dataset carries. */
export const HEADER_FIELDS = Object.freeze(['$schema_version', '$description', '$last_verified']);

/** Objects whose KEYS are data, not field names: a member-state code, a
 *  threshold name, a taxonomy dimension. Their values are read under one
 *  path, `<path>{}`, so a new member state is not a new field. A new entry
 *  here is a change to this file, not to the data. */
export const MAP_PATHS = Object.freeze([
  'taxonomy',
  'instruments.instruments[].transposition.state',
  'applicability.rules[].conditions.thresholds',
  'applicability.rules[].threshold_basis',
]);
const MAPS = new Set(MAP_PATHS);

/** Forms this repository has DECIDED to accept that today's data happens
 *  not to use. Inference sees only the records; a decision a check already
 *  enforces is not in them. Every `accept` widens the shape by these, so a
 *  form a validator was told to keep accepting is never refused here. Each
 *  entry names the decision and the check that holds it. */
export const ADMITTED = Object.freeze({
  applicability: Object.freeze({
    decision: 'docs/ROADMAP-v2.md §8, v2 Session 13, 13.0 question 2: a bare source id and a string exemption are the v1 forms and "validate as they always did"; a reference\'s `for` is optional and its `locator` a string or null (tools/validate.mjs checkRuleV2; tools/selftest.mjs Y1)',
    paths: Object.freeze({
      'applicability.rules[].sources[]': { types: ['string'] },
      'applicability.rules[].sources[].for': { types: ['string'], required: false },
      'applicability.rules[].sources[].locator': { types: ['null'], required: true },
      'applicability.rules[].exemptions[]': { types: ['string'] },
      'applicability.rules[].exemptions[].basis[].for': { types: ['string'], required: false },
      'applicability.rules[].exemptions[].basis[].locator': { types: ['null'], required: true },
      'applicability.rules[].threshold_basis{}[].for': { types: ['string'], required: false },
      'applicability.rules[].threshold_basis{}[].locator': { types: ['null'], required: true },
    }),
  }),
  instruments: Object.freeze({
    decision: 'docs/V2-DATA-DESIGN.md M-08: a relationship\'s source is a reference object (v2) or a bare id, "the v1 form" (tools/validate.mjs §3, relationships)',
    paths: Object.freeze({
      'instruments.relationships[].sources[]': { types: ['string'] },
    }),
  }),
});

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;
/** A path that held only null when accepted: its type was never observed. */
export const unobserved = (spec) => spec.types.length === 1 && spec.types[0] === 'null';
const typeName = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const isElement = (p) => p.endsWith('[]') || p.endsWith('{}');

/** term id → dimension, from data/taxonomy.json. */
export function termDimensions(taxonomy) {
  const m = new Map();
  for (const [dim, terms] of Object.entries(taxonomy || {})) {
    if (dim.startsWith('$') || !Array.isArray(terms)) continue;
    for (const t of terms) if (t && typeof t.id === 'string') m.set(t.id, dim);
  }
  return m;
}

/* ---------------------------------------------------------- the shape */

/**
 * The structure one dataset actually has. Pure.
 * @returns {{[path:string]: {types:string[], required?:boolean, enum?:string}}}
 */
export function shapeOf(name, doc, terms = new Map()) {
  const seen = {};
  const at = (p) => (seen[p] ??= { types: new Set(), n: 0, objects: 0, dims: new Set(), other: false, strings: 0 });
  const visit = (v, p) => {
    const e = at(p);
    const t = typeName(v);
    e.n += 1; e.types.add(t);
    if (t === 'string') {
      e.strings += 1;
      const d = terms.get(v);
      if (d) e.dims.add(d); else if (v !== '*') e.other = true;
    } else if (t === 'array') {
      for (const x of v) visit(x, p + '[]');
    } else if (t === 'object') {
      e.objects += 1;
      if (MAPS.has(p)) for (const x of Object.values(v)) visit(x, p + '{}');
      else for (const [k, x] of Object.entries(v)) visit(x, p + '.' + k);
    }
  };
  const body = Object.fromEntries(Object.entries(doc || {}).filter(([k]) => !k.startsWith('$')));
  visit(body, name);

  const out = {};
  for (const p of Object.keys(seen).sort()) {
    if (p === name) continue; // the file itself
    const e = seen[p];
    const spec = { types: [...e.types].sort() };
    if (!isElement(p)) {
      const parent = seen[p.slice(0, p.lastIndexOf('.'))];
      spec.required = e.n === parent.objects;
    }
    /* not in the vocabulary itself: a term's parent is a term of ITS OWN
       dimension, which taxonomyProblems() checks, and inferring one
       dimension from today's parents would refuse the first parent in
       another (5 Dec 2026, actor was the only dimension with parents). */
    if (name !== 'taxonomy' && e.strings && !e.other && e.dims.size === 1) spec.enum = [...e.dims][0];
    out[p] = spec;
  }
  return out;
}

export function fingerprint(paths) {
  const canon = Object.keys(paths).sort().map((p) => [p, paths[p].types, paths[p].required ?? null, paths[p].enum ?? null]);
  return createHash('sha256').update(JSON.stringify(canon)).digest('hex');
}

/* ---------------------------------------------------------- evolution */

/**
 * What a change from one accepted shape to another does to a READER.
 * The repository never holds two shapes of a dataset at once — a commit's
 * data is wholly migrated — so the reader is the side that can lag: the
 * cached module, the downloaded file. (docs/SCHEMA-EVOLUTION.md §2.)
 * @returns {{path:string, change:string, breaking:boolean}[]}
 */
export function classify(before = {}, after = {}) {
  const out = [];
  const push = (path, change, breaking) => out.push({ path, change, breaking });
  for (const p of Object.keys(after).sort()) {
    if (!(p in before)) { push(p, `added (${after[p].types.join('|')}${after[p].required ? ', on every record' : ', optional'})`, false); continue; }
    const a = before[p], b = after[p];
    const widened = b.types.filter((t) => !a.types.includes(t));
    const narrowed = a.types.filter((t) => !b.types.includes(t));
    if (widened.length && unobserved(a)) push(p, `first value accepted: null → ${b.types.join('|')} — the field had only ever been null (not researched), so no reader was written for a type it never had`, false);
    else if (widened.length) push(p, `type widened: ${a.types.join('|')} → ${b.types.join('|')} — a reader written for ${a.types.join('|')} now receives ${widened.join('|')}`, true);
    if (narrowed.length && !widened.length) push(p, `type narrowed: ${a.types.join('|')} → ${b.types.join('|')}`, false);
    if (a.required && b.required === false) push(p, 'no longer on every record — a reader that relied on its presence now meets its absence', true);
    if (a.required === false && b.required) push(p, 'now on every record', false);
    if (a.enum && a.enum !== b.enum) push(p, b.enum ? `enum dimension changed: ${a.enum} → ${b.enum}` : `no longer confined to ${a.enum} — a reader that switches on its terms meets a value it does not know`, true);
    if (!a.enum && b.enum) push(p, `now confined to ${b.enum}`, false);
  }
  for (const p of Object.keys(before).sort()) {
    if (p in after) continue;
    push(p, before[p].required ? 'removed — it was on every record, so a reader may depend on it' : 'removed (it was optional, so every reader already handled its absence)', Boolean(before[p].required));
  }
  return out;
}

/** The version that follows `version` after `changes`. PATCH is not used. */
export function bump(version, changes) {
  const m = SEMVER.exec(String(version));
  if (!m) return '1.0.0';
  const [maj, min] = [Number(m[1]), Number(m[2])];
  if (changes.some((c) => c.breaking)) return `${maj + 1}.0.0`;
  if (changes.length) return `${maj}.${min + 1}.0`;
  return version;
}

/** Union of an accepted shape and an observed one: it only ever WIDENS,
 *  so accepting a data change never refuses a shape the contract allowed. */
export function widen(declared = {}, observed = {}) {
  const out = {};
  for (const p of new Set([...Object.keys(declared), ...Object.keys(observed)])) {
    const a = declared[p], b = observed[p];
    if (!a) { out[p] = b; continue; }
    if (!b) { out[p] = a; continue; }
    const spec = { types: [...new Set([...a.types, ...b.types])].sort() };
    if ('required' in a || 'required' in b) spec.required = Boolean(a.required && b.required);
    if (a.enum && a.enum === b.enum) spec.enum = a.enum;
    out[p] = spec;
  }
  return Object.fromEntries(Object.keys(out).sort().map((p) => [p, out[p]]));
}

/* ---------------------------------------------------------- conformance */

/**
 * Every way the data in `db` departs from `contract`, as strings naming the
 * file, the record and the field. Grouped by (file, path, kind) so a change
 * that touches 187 records is one finding with a count, not 187 lines.
 */
export function conformance(db, contract, { files = Object.keys(db) } = {}) {
  const errors = [];
  const terms = termDimensions(db.taxonomy);
  const declared = contract?.datasets ?? {};

  for (const name of files) {
    const doc = db[name];
    const file = `data/${name}.json`;
    for (const h of HEADER_FIELDS) if (!(h in (doc || {}))) errors.push(`DATA-CONTRACT ${file}: no ${h} in the file header (docs/DATA-GOVERNANCE.md §4)`);
    const c = declared[name];
    if (!c) {
      errors.push(`DATA-CONTRACT ${file}: no accepted shape — a dataset nobody declared is checked by name only, and a new name by nothing (docs/DATA-GOVERNANCE.md §7). Run: node tools/data-contract.mjs accept ${name}`);
      continue;
    }
    if (fingerprint(c.paths) !== c.fingerprint) {
      errors.push(`DATA-CONTRACT tools/data-contract.json ${name}: the shape was edited without being accepted (its fingerprint no longer matches) — run node tools/data-contract.mjs accept ${name}, which classifies the change and gives the version`);
    }
    if (doc?.$schema_version !== c.version) {
      errors.push(`DATA-CONTRACT ${file}: $schema_version is ${JSON.stringify(doc?.$schema_version)}, but the shape was accepted at ${c.version} — set "$schema_version": "${c.version}" (docs/SCHEMA-EVOLUTION.md §3)`);
    }

    const found = new Map(); // key → {msg, where:[]}
    const report = (path, kind, msg, where) => {
      const k = `${path}|${kind}`;
      const f = found.get(k) ?? found.set(k, { msg, where: [] }).get(k);
      f.where.push(where);
    };
    const paths = c.paths;
    const requiredChildren = new Map(); // object path → [field names every such object carries]
    for (const [cp, cs] of Object.entries(paths)) {
      if (!cs.required) continue;
      const dot = cp.lastIndexOf('.');
      if (dot < 0) continue;
      const parent = cp.slice(0, dot);
      (requiredChildren.get(parent) ?? requiredChildren.set(parent, []).get(parent)).push(cp.slice(dot + 1));
    }
    const named = (x, fallback) => (x && typeof x === 'object' && !Array.isArray(x) && typeof x.id === 'string' ? `[id=${x.id}]` : fallback);
    /* A path the accepted data never filled — a field only ever null, an
       array only ever empty, an object never keyed — has no observed type
       to hold a value to. In this repository null means NOT RESEARCHED
       (docs/DATA-GOVERNANCE.md §2), and recording the researched value is
       the designed life of such a field, not a change to its shape. So it
       constrains nothing until a value is accepted (UNOBSERVED). */
    const parents = new Set(Object.keys(paths).map((q) => q.replace(/(\.[^.[\]{}]+|\[\]|\{\})$/, '')));
    const visit = (v, p, where) => {
      const spec = paths[p];
      if (!spec) {
        report(p, 'undeclared', `${file} ${p}: a field the accepted shape does not have — accepting it is a compatible change (next minor version): node tools/data-contract.mjs accept ${name}`, where);
        return;
      }
      if (unobserved(spec)) return;
      const t = typeName(v);
      if (!spec.types.includes(t)) {
        report(p, `type:${t}`, `${file} ${p}: ${t} where the accepted shape admits ${spec.types.join('|')} — a reader written for that shape is not written for this; if it is intended it is a BREAKING change (next major version), and its readers are checked first (docs/SCHEMA-EVOLUTION.md §4)`, where);
      }
      if (spec.enum && t === 'string' && v !== '*' && terms.get(v) !== spec.enum) {
        const other = terms.get(v);
        report(p, `enum:${v}`, `${file} ${p}: "${v}" is ${other ? `a term of ${other}` : 'no taxonomy term'}, and this field holds terms of ${spec.enum}`, where);
      }
      if (!parents.has(p)) return; // an array never filled or an object never keyed when accepted: UNOBSERVED
      if (t === 'array') v.forEach((x, i) => visit(x, p + '[]', where + named(x, `[${i}]`)));
      else if (t === 'object') {
        if (MAPS.has(p)) { for (const [k, x] of Object.entries(v)) visit(x, p + '{}', `${where}.${k}`); return; }
        for (const [k, x] of Object.entries(v)) visit(x, `${p}.${k}`, `${where}.${k}`);
        for (const k of requiredChildren.get(p) ?? []) {
          if (!(k in v)) report(`${p}.${k}`, 'missing', `${file} ${p}.${k}: missing, and every record carried it when the shape was accepted — a reader may depend on it; if its absence is intended that is a BREAKING change (next major version)`, where);
        }
      }
    };
    const body = Object.fromEntries(Object.entries(doc || {}).filter(([k]) => !k.startsWith('$')));
    for (const [k, x] of Object.entries(body)) {
      if (name === 'taxonomy') visit(x, 'taxonomy{}', k);
      else visit(x, `${name}.${k}`, k);
    }
    for (const k of requiredChildren.get(name) ?? []) {
      if (!(k in body)) report(`${name}.${k}`, 'missing', `${file} ${name}.${k}: missing from the file`, file);
    }
    for (const { msg, where } of found.values()) {
      const ids = where.map((w) => {
        const m = /\[id=([^\]]+)\]/g; let last = null, x;
        while ((x = m.exec(w))) last = x[1];
        return last ?? w;
      });
      const uniq = [...new Set(ids)];
      errors.push(`DATA-CONTRACT ${msg} (${uniq.length} record(s): ${uniq.slice(0, 3).join(', ')}${uniq.length > 3 ? ', …' : ''})`);
    }
  }
  for (const name of Object.keys(declared)) {
    if (!files.includes(name)) errors.push(`DATA-CONTRACT data/${name}.json: accepted in tools/data-contract.json but absent from data/ — removing a dataset is a breaking change for every reader of it`);
  }
  return errors;
}

/**
 * The invariants the enum check rests on: every term of a dimension shares
 * one prefix, and no prefix belongs to two dimensions — so a term's id says
 * which vocabulary it is from; and a term's `parent`, which validate.mjs did
 * not resolve at all, is a term of the same dimension.
 */
export function taxonomyProblems(taxonomy) {
  const out = [];
  const owner = new Map();
  const dims = termDimensions(taxonomy);
  for (const [dim, terms] of Object.entries(taxonomy || {})) {
    if (dim.startsWith('$') || !Array.isArray(terms)) continue;
    const prefixes = new Set(terms.map((t) => String(t?.id).split(':')[0]));
    if (prefixes.size > 1) out.push(`TAXONOMY ${dim}: its terms use ${prefixes.size} prefixes (${[...prefixes].join(', ')}) — a dimension has one, so that a term's id names its vocabulary`);
    for (const p of prefixes) {
      if (owner.has(p) && owner.get(p) !== dim) out.push(`TAXONOMY prefix "${p}:" is used by both ${owner.get(p)} and ${dim}`);
      else owner.set(p, dim);
    }
    for (const t of terms) {
      if (t?.parent == null) continue;
      if (dims.get(t.parent) !== dim) out.push(`TAXONOMY ${dim}/${t.id}: parent "${t.parent}" is ${dims.has(t.parent) ? `a term of ${dims.get(t.parent)}` : 'no term'} — a term's parent is a term of its own dimension`);
    }
  }
  return out;
}

/* ---------------------------------------------------------- consumers */

/** Strings that look like a taxonomy term in code and are not one, each with
 *  what it is. A literal here is not checked; a new one is a visible diff. */
export const NOT_TERMS = Object.freeze({
  'evidence:ready': 'a DOM event name (js/main.js dispatches it)',
  'evidence:entries': 'a browser-check id (agent/browser/checks.mjs)',
  'evidence:self': 'a browser-check id (agent/browser/checks.mjs)',
  'evidence:grades': 'a browser-check id (agent/browser/checks.mjs)',
});

/** Where a consumer of data/ hard-codes a term. Selftests and fixtures plant
 *  absent ids on purpose; run stores are not code. */
export const CONSUMER_ROOTS = Object.freeze(['js', 'tools', 'agent', '.control-room']);
const SKIP_DIRS = new Set(['node_modules', 'records', 'runs', 'digests', 'history', 'drafts', 'cycles', 'decisions', 'governance']);
const SKIP_FILE = /selftest|fixture/;

export function consumerFiles(root = REPO) {
  const out = [];
  const walk = (d) => {
    let entries = [];
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const p = join(d, e.name);
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p); }
      else if (/\.m?js$/.test(e.name) && !SKIP_FILE.test(e.name)) out.push(p);
    }
  };
  for (const r of CONSUMER_ROOTS) walk(join(root, r));
  return out.sort();
}

/**
 * A quoted literal in code shaped like a term of a taxonomy dimension that is
 * no term at all. Such a literal compares unequal to every record forever, so
 * the branch it guards is dead and no check notices: a renamed term leaves its
 * readers behind silently.
 * @param {{path:string, text:string}[]} sources
 */
export function danglingTermLiterals(sources, taxonomy) {
  const terms = termDimensions(taxonomy);
  const prefixes = [...new Set([...terms.keys()].map((id) => id.split(':')[0]))];
  if (!prefixes.length) return [];
  const re = new RegExp(`['"\`]((?:${prefixes.map((p) => p.replace(/[-]/g, '\\-')).join('|')}):[a-z0-9][a-z0-9_-]*)['"\`]`, 'g');
  const out = [];
  for (const { path, text } of sources) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      if (terms.has(m[1]) || m[1] in NOT_TERMS) continue;
      out.push({ path, line: text.slice(0, m.index).split('\n').length, literal: m[1] });
    }
  }
  return out;
}

/* ---------------------------------------------------------- the files */

export function readContract(path = CONTRACT_PATH) {
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** One path per line, so a diff of the contract reads as a diff of fields. */
export function serialise(contract) {
  const L = ['{'];
  L.push(`  "$description": ${JSON.stringify(contract.$description)},`);
  L.push(`  "$policy": ${JSON.stringify(contract.$policy)},`);
  L.push('  "datasets": {');
  const names = Object.keys(contract.datasets).sort();
  names.forEach((n, i) => {
    const d = contract.datasets[n];
    L.push(`    ${JSON.stringify(n)}: {`);
    L.push(`      "version": ${JSON.stringify(d.version)},`);
    L.push(`      "fingerprint": ${JSON.stringify(d.fingerprint)},`);
    L.push('      "paths": {');
    const ps = Object.keys(d.paths).sort();
    ps.forEach((p, j) => L.push(`        ${JSON.stringify(p)}: ${JSON.stringify(d.paths[p])}${j < ps.length - 1 ? ',' : ''}`));
    L.push('      }');
    L.push(`    }${i < names.length - 1 ? ',' : ''}`);
  });
  L.push('  }');
  L.push('}');
  return L.join('\n') + '\n';
}

export const CONTRACT_DESCRIPTION = 'The accepted shape of every dataset in data/: per field path, the JSON types admitted, whether every parent object carries it, and the taxonomy dimension its terms come from. Written ONLY by `node tools/data-contract.mjs accept`; checked by tools/validate.mjs. A path is the collection, then `.field`, `[]` for an array element and `{}` for the value of an object whose keys are data (MAP_PATHS).';
export const CONTRACT_POLICY = 'docs/SCHEMA-EVOLUTION.md. Breaking for a reader (next major): a type added to a path, a field no longer on every record, a required field removed, an enum dimension lost or changed. Compatible (next minor): a field added, a type removed, a field now on every record, an optional field removed. A dataset\'s $schema_version equals its version here.';

export function loadData(dir = 'data') {
  const db = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) db[f.replace(/\.json$/, '')] = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  return db;
}

/** Which files mention a field's name: the readers a breaking change names
 *  before it lands. A text search, so it over-reports and says so. */
export function readersOf(path, files = consumerFiles()) {
  const field = path.replace(/(\[\]|\{\})+$/, '').split('.').pop();
  if (!field || field.length < 3) return [];
  const re = new RegExp(`(\\.|['"\`])${field.replace(/[$]/g, '\\$')}\\b`);
  return files.filter((f) => re.test(readFileSync(f, 'utf8'))).map(repoPath);
}

/* ---------------------------------------------------------- CLI */

function main(argv) {
  const [cmd = 'check', ...rest] = argv;
  const db = loadData();
  const contract = readContract() ?? { datasets: {} };
  const terms = termDimensions(db.taxonomy);

  if (cmd === 'check') {
    const errs = [...conformance(db, contract), ...taxonomyProblems(db.taxonomy)];
    for (const e of errs) console.log('  ✗ ' + e);
    console.log(`\nDATA CONTRACT  ${Object.keys(contract.datasets).length} dataset(s) accepted · ${errs.length} error(s)`);
    return errs.length ? 1 : 0;
  }

  if (cmd === 'diff' || cmd === 'accept') {
    const exact = rest.includes('--exact');
    const all = rest.includes('--all');
    const fi = rest.indexOf('--from');
    const from = cmd === 'diff' && fi >= 0 ? rest[fi + 1] : null;
    if (fi >= 0 && !from) { console.log('usage: diff [dataset] --from <rev>'); return 2; }
    const args = rest.filter((a, i) => !a.startsWith('--') && !(fi >= 0 && i === fi + 1));
    const names = all || cmd === 'diff' && !args.length ? Object.keys(db) : args;
    /* --from: the shape a file had at a commit, read from git with that commit's taxonomy (read-only) */
    const atRev = (n) => {
      const show = (f) => { try { return JSON.parse(execFileSync('git', ['show', `${from}:data/${f}.json`], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })); } catch { return null; } };
      const doc = show(n);
      if (!doc) return null;
      return { version: doc.$schema_version ?? '(none)', paths: shapeOf(n, doc, termDimensions(show('taxonomy') ?? {})) };
    };
    if (!names.length) { console.log('usage: accept <dataset ...|--all> [--exact]'); return 2; }
    let changed = 0;
    for (const n of names) {
      if (!db[n]) { console.log(`no data/${n}.json`); return 2; }
      const before = from ? atRev(n) : contract.datasets[n];
      if (from && !before) { console.log(`\n${n}: no data/${n}.json at ${from}`); continue; }
      const observed = shapeOf(n, db[n], terms);
      const base = !before ? observed : exact || from ? observed : widen(before.paths, observed);
      const next = from ? base : widen(base, ADMITTED[n]?.paths ?? {});
      const changes = before ? classify(before.paths, next) : [];
      const version = before ? bump(before.version, changes) : (db[n].$schema_version ?? '1.0.0');
      if (!before || changes.length) changed += 1;
      console.log(`\n${n}: ${from ? `at ${from} (declared ${before.version})` : before ? before.version : '(none)'} → ${version}${before ? '' : ' — first acceptance, at the version the file declares'}`);
      for (const c of changes) {
        console.log(`  ${c.breaking ? 'BREAKING  ' : 'compatible'} ${c.path}: ${c.change}`);
        if (c.breaking) {
          const r = readersOf(c.path);
          console.log(`             readers to check (files naming "${c.path.replace(/(\[\]|\{\})+$/, '').split('.').pop()}"; a text search, it over-reports): ${r.length ? r.join(', ') : 'none found'}`);
        }
      }
      if (cmd === 'accept') {
        contract.datasets[n] = { version, fingerprint: fingerprint(next), paths: next };
        if (db[n].$schema_version !== version) console.log(`  → set "$schema_version": "${version}" in data/${n}.json`);
      }
    }
    if (cmd === 'accept') {
      contract.$description = CONTRACT_DESCRIPTION;
      contract.$policy = CONTRACT_POLICY;
      writeFileSync(CONTRACT_PATH, serialise(contract));
      console.log(`\nwrote ${relative(process.cwd(), CONTRACT_PATH)} (${changed} dataset(s) changed). data/ was not touched.`);
    }
    return 0;
  }

  console.log('usage: node tools/data-contract.mjs [check | diff [dataset] | accept <dataset|--all> [--exact]]');
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
