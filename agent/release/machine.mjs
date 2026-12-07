/**
 * agent/release/machine.mjs — the machine decision path of mode 2, as the
 * release gate's C7 judges it.
 *
 * Track M automation S8, 7 Dec 2026: docs/ROADMAP-v2.md §8, «Track M
 * automation S8: T2, the machine decision path», amended by T6's row
 * («… the exception for A0–A2», docs/AI-SAFE-BOUNDARIES.md §0a). A commit
 * whose subject begins `maintenance-auto: ` is the maintenance pipeline's,
 * under a grant. No key signs it: the authority is the grant a person wrote
 * in agent/policy/governance/grants.jsonl, and this module checks that the
 * grant preceded the commit, held at its date, names the class's category
 * and `production`, and that the commit stayed inside it — paths and, for
 * data/, the shape of the change itself.
 *
 * What it is not: authentication. Which workflow pushed is branch
 * protection's (docs/DEPLOYMENT.md §3a). Nothing here switches anything on:
 * a grant does, and none names these categories.
 *
 * Pure functions of text: the gate reads git and passes the blobs.
 */
import { validateGrant } from '../policy/governance.mjs';
import { MACHINE_CLASS_CATEGORY, MACHINE_ENVIRONMENT, MACHINE_SUBJECT, MACHINE_TRAILERS } from './policy.mjs';

/** Is this commit message a machine commit's? Judged on the subject line only. */
export const isMachineCommit = (message) => typeof message === 'string' && message.startsWith(MACHINE_SUBJECT);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const byId = (arr) => arr.every((x) => isObj(x) && typeof x.id === 'string');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Every difference between two parsed JSON values, as paths. Arrays of
 *  records with ids are matched by id; anything else is compared whole. */
export function diffPaths(before, after, path = '$', out = []) {
  if (Array.isArray(before) && Array.isArray(after) && byId(before) && byId(after)) {
    const b = new Map(before.map((x) => [x.id, x]));
    const a = new Map(after.map((x) => [x.id, x]));
    for (const [id] of b) if (!a.has(id)) out.push({ kind: 'removed', path: `${path}[${id}]` });
    for (const [id, v] of a) if (!b.has(id)) out.push({ kind: 'added', path: `${path}[${id}]`, array: path, value: v });
    const kept = after.filter((x) => b.has(x.id)).map((x) => x.id);
    if (!same(kept, before.filter((x) => a.has(x.id)).map((x) => x.id))) out.push({ kind: 'reordered', path });
    for (const [id, v] of b) if (a.has(id)) diffPaths(v, a.get(id), `${path}[${id}]`, out);
    return out;
  }
  if (isObj(before) && isObj(after)) {
    for (const k of Object.keys(before)) if (!(k in after)) out.push({ kind: 'key-removed', path: `${path}.${k}`, key: k, owner: path });
    for (const k of Object.keys(after)) {
      if (!(k in before)) out.push({ kind: 'key-added', path: `${path}.${k}`, key: k, owner: path, value: after[k], holder: after });
      else diffPaths(before[k], after[k], `${path}.${k}`, out);
    }
    return out;
  }
  if (!same(before, after)) {
    const m = /^(.*)\.([^.[\]]+)$/.exec(path);
    out.push({ kind: 'changed', path, key: m?.[2] ?? null, owner: m?.[1] ?? null, from: before, to: after });
  }
  return out;
}

/** A machine_record as docs/SCHEMA-EVOLUTION.md §4 defines it, for this class. */
export function machineRecordProblem(rec, cls) {
  if (!isObj(rec)) return 'machine_record is missing or not an object';
  if (rec.class !== cls) return `machine_record.class is ${JSON.stringify(rec.class)}, not ${cls}`;
  if (!(typeof rec.recorded_at === 'string' && ISO_DATE.test(rec.recorded_at))) return 'machine_record.recorded_at is not a YYYY-MM-DD date';
  if (!(typeof rec.change_id === 'string' && rec.change_id.length)) return 'machine_record.change_id is missing';
  if (!(rec.verification_id === null || typeof rec.verification_id === 'string')) return 'machine_record.verification_id is neither a string nor null';
  const extra = Object.keys(rec).filter((k) => !['class', 'recorded_at', 'change_id', 'verification_id'].includes(k));
  if (extra.length) return `machine_record carries ${extra.join(', ')}, which the field does not have`;
  return null;
}

/**
 * What a machine commit changed in one data/ file that it may not change.
 * A1: only edges added to the top-level `relationships[]`, each with
 * machine_record, last_verified null and requires_verification true.
 * A0, A2: only `requires_verification` set to true, with a machine_record
 * added on the same record. Everything else — a removal, a rename, a status,
 * a date, last_verified, attestation, a cleared flag, a reorder — is named.
 */
export function machineDataProblems(beforeText, afterText, cls, file = 'data') {
  let before; let after;
  try { before = beforeText == null ? null : JSON.parse(beforeText); } catch { return [`${file}: the file at the parent does not parse`]; }
  try { after = JSON.parse(afterText); } catch { return [`${file}: the file at the commit does not parse`]; }
  if (before === null) return [`${file}: the file is new; a machine commit only changes a file that exists`];
  const diffs = diffPaths(before, after);
  const added = diffs.filter((d) => d.kind === 'key-added' && d.key === 'machine_record');
  const flagged = new Set(added.map((d) => d.owner));
  const problems = [];
  for (const d of diffs) {
    if (cls === 'A1' && d.kind === 'added' && d.array === '$.relationships') {
      const v = d.value;
      const p = machineRecordProblem(v.machine_record, 'A1');
      if (p) problems.push(`${file}: ${d.path}: ${p}`);
      if (v.last_verified !== null) problems.push(`${file}: ${d.path}: an added edge's last_verified is ${JSON.stringify(v.last_verified)}, not null — no machine writes last_verified`);
      if (v.requires_verification !== true) problems.push(`${file}: ${d.path}: an added edge does not carry requires_verification: true`);
      if ('attestation' in v) problems.push(`${file}: ${d.path}: an added edge carries attestation — no machine writes it`);
      continue;
    }
    if ((cls === 'A0' || cls === 'A2') && d.kind === 'key-added' && d.key === 'machine_record') {
      const p = machineRecordProblem(d.value, cls);
      if (p) problems.push(`${file}: ${d.path}: ${p}`);
      continue;
    }
    if ((cls === 'A0' || cls === 'A2') && d.key === 'requires_verification' && (d.kind === 'key-added' ? d.value : d.to) === true && flagged.has(d.owner)) continue;
    const what = d.kind === 'changed' ? `changed from ${JSON.stringify(d.from)} to ${JSON.stringify(d.to)}` : d.kind;
    problems.push(`${file}: ${d.path}: ${what} — outside what class ${cls} may change`);
  }
  /* a record that gained machine_record must say it needs verification */
  if (cls === 'A0' || cls === 'A2') {
    for (const d of added) if (d.holder?.requires_verification !== true) problems.push(`${file}: ${d.owner}: machine_record added without requires_verification: true`);
  }
  return problems;
}

/** The generated pages an A1 commit may carry beside its edge (S10.5, 7 Dec 2026; docs/ROADMAP-v2.md §8, «Track M
 *  automation S10: the `instruments/` pages, and who regenerates them»): these two, and the instrument page of each end
 *  of an edge the commit adds. Their bytes are proved by CI's generator check, as every commit's are. */
export const A1_GENERATED_PAGES = Object.freeze(['network.html', 'datasets.html']);
const INSTRUMENT_PAGE = /^instruments\/([^/]+)\/index\.html$/;

/** What a machine commit's generated pages may not be: any for A0/A2; for A1, an instrument page of no added edge's end. */
export function generatedPageProblems(files, cls, instruments) {
  const pages = (files ?? []).filter((f) => f.startsWith('instruments/') || A1_GENERATED_PAGES.includes(f));
  if (!pages.length) return [];
  if (cls !== 'A1') return pages.map((f) => `${f}: a generated page — only an A1 commit carries the pages of the edge it adds`);
  const ends = new Set();
  try {
    if (instruments) {
      for (const d of diffPaths(JSON.parse(instruments.before), JSON.parse(instruments.after))) {
        if (d.kind === 'added' && d.array === '$.relationships') { ends.add(d.value.from); ends.add(d.value.to); }
      }
    }
  } catch { /* machineDataProblems names a file that does not parse */ }
  const out = [];
  for (const f of pages) {
    if (A1_GENERATED_PAGES.includes(f)) continue;
    const m = INSTRUMENT_PAGE.exec(f);
    if (!m) out.push(`${f}: not an instrument's page (instruments/<id>/index.html)`);
    else if (!ends.has(m[1])) out.push(`${f}: ${m[1]} is not an end of an edge this commit adds${ends.size ? ` (${[...ends].join(', ')})` : ' — it adds none'}`);
  }
  return out;
}

const parseLines = (text) => (text ?? '').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
const trailer = (message, name) => new RegExp(`^${name}:[ \\t]*(\\S+)`, 'mi').exec(message)?.[1] ?? null;

/**
 * C7's judgement of one machine commit. `grantsAtParent` is the grant
 * ledger's text at the commit's parent; `data` maps each data/*.json file
 * the commit changed to { before, after } texts.
 */
export function judgeMachineCommit(cm, { grantsAtParent, data = {}, agents = null }) {
  const problems = [];
  const grantId = trailer(cm.message, MACHINE_TRAILERS.grant);
  const cls = trailer(cm.message, MACHINE_TRAILERS.machineClass);
  if (!grantId) problems.push('a machine commit names no Grant');
  if (!(cls in MACHINE_CLASS_CATEGORY)) problems.push(`Machine-Class is ${JSON.stringify(cls)}, not one of ${Object.keys(MACHINE_CLASS_CATEGORY).join(', ')}`);
  if (!trailer(cm.message, MACHINE_TRAILERS.changeId)) problems.push('a machine commit names no Change-Id');
  if (problems.length) return problems;

  const lines = parseLines(grantsAtParent);
  const grant = lines.find((g) => g.grant_id === grantId && g.action === 'enable');
  if (!grant) return [`grant ${grantId} is not in the grant ledger as it stood at this commit's parent: a grant has to precede the change it authorises`];
  if (lines.some((g) => g.action === 'revoke' && g.revokes === grantId)) problems.push(`grant ${grantId} was revoked before this commit`);
  const at = new Date(cm.committedAt).toISOString();
  for (const r of validateGrant(grant, { now: at, agents: agents ? new Set(agents) : null })) problems.push(`grant ${grantId} does not hold at the commit's date (${r.rule}: ${r.why})`);
  const category = MACHINE_CLASS_CATEGORY[cls];
  if (!(grant.categories ?? []).includes(category)) problems.push(`grant ${grantId} does not name ${category}, the category of class ${cls}`);
  if (!(grant.environments ?? []).includes(MACHINE_ENVIRONMENT)) problems.push(`grant ${grantId} does not name the environment ${MACHINE_ENVIRONMENT}`);

  const allow = Array.isArray(grant.path_allowlist) ? grant.path_allowlist : [];
  const outside = (cm.files ?? []).filter((f) => !allow.some((a) => f === a || f.startsWith(a)));
  if (outside.length) problems.push(`${outside.length} file(s) outside the paths grant ${grantId} names (${allow.join(', ') || 'none'}): ${outside.slice(0, 4).join(', ')}${outside.length > 4 ? ', …' : ''}`);

  for (const [file, { before, after }] of Object.entries(data)) problems.push(...machineDataProblems(before, after, cls, file));
  problems.push(...generatedPageProblems(cm.files, cls, data['data/instruments.json'] ?? null));
  return problems;
}
