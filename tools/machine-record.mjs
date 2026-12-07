/* ============================================================
   tools/machine-record.mjs — the reader of `machine_record`: its shape
   checked wherever it appears in data/ (Track M automation S9, S9.3;
   docs/ROADMAP-v2.md §8, «Track M automation S9: the data contract for
   `machine_record`, A0 and A2»; the field: docs/SCHEMA-EVOLUTION.md §4,
   T1's row; the exception it serves: docs/AI-SAFE-BOUNDARIES.md §0a)

   EXPAND, THEN CONTRACT. This reader exists before any record carries
   the field. The data contract (tools/data-contract.json) still refuses
   `machine_record` everywhere: accepting it — at the version the tool
   gives — and setting the two `$schema_version` lines lands in the same
   commit as the first machine record, in the session that switches the
   A0 stage on. Until then validate.mjs fails a record carrying it twice:
   here if its shape is wrong, and in the contract whatever its shape.

   What it checks, on every record of data/:
     · on an applicability rule or a provision: an object of exactly
       { class, recorded_at, change_id, verification_id }; class A0 or
       A2; recorded_at a calendar date YYYY-MM-DD; change_id an `rchg-`
       id; verification_id a string or null; and `requires_verification`
       true on the same record — an alert only ever adds uncertainty
     · on a claim: refused. data/claims.json is never-automatic (T4), so
       a claim an alert reaches is held for a person, never written
     · on a relationship (Track M automation S10, S10.6; docs/ROADMAP-v2.md
       §8, «Track M automation S10: the contract for an edge with
       `machine_record`»): the same four keys, class A1 only, with
       `last_verified: null` and `requires_verification: true` beside it
       — an edge a machine added and no person has read. tools/map-audit.mjs
       M-09 admits that null on such an edge and on no other. The data
       contract is still not accepted for it: the MAJOR bump (null where
       a string was) lands with the first A1 record
     · anywhere else: refused
   It reads values; it never reads a legal text, and it decides nothing
   about whether an alert is right — that is a person's, in the review
   ledger (agent/maintenance/review/).
   ============================================================ */

export const MACHINE_RECORD_KEYS = Object.freeze(['class', 'recorded_at', 'change_id', 'verification_id']);
/** Where a machine record may stand in S9, and the classes it may carry there. */
export const MACHINE_RECORD_HOMES = Object.freeze({ rule: Object.freeze(['A0', 'A2']), provision: Object.freeze(['A0', 'A2']), relationship: Object.freeze(['A1']) });

const arr = (x) => (Array.isArray(x) ? x : []);
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const CHANGE_ID = /^rchg-[A-Za-z0-9._-]+$/;

/** A real calendar date, or false. */
function isDate(s) {
  const m = DATE.exec(String(s));
  if (!m) return false;
  const [y, mo, d] = m.slice(1).map(Number);
  const t = new Date(0);
  t.setUTCFullYear(y, mo - 1, d); /* not Date.UTC: it maps years 0–99 to 1900–1999 */
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

/** The problems of one record's machine_record, where it stands. */
function shapeProblems(where, home, rec) {
  const m = rec.machine_record;
  const out = [];
  const say = (why) => out.push(`MACHINE-RECORD ${where}: ${why} (docs/SCHEMA-EVOLUTION.md §4)`);
  if (m === null || typeof m !== 'object' || Array.isArray(m)) { say('machine_record must be an object'); return out; }
  const keys = Object.keys(m);
  const extra = keys.filter((k) => !MACHINE_RECORD_KEYS.includes(k));
  const missing = MACHINE_RECORD_KEYS.filter((k) => !keys.includes(k));
  if (extra.length || missing.length) say(`machine_record has exactly the keys ${MACHINE_RECORD_KEYS.join(', ')}${extra.length ? `; not ${extra.join(', ')}` : ''}${missing.length ? `; missing ${missing.join(', ')}` : ''}`);
  if (!MACHINE_RECORD_HOMES[home].includes(m.class)) say(`class ${JSON.stringify(m.class)} — a ${home} carries ${MACHINE_RECORD_HOMES[home].join(' or ')} only`);
  if (!isDate(m.recorded_at)) say(`recorded_at ${JSON.stringify(m.recorded_at)} is not a calendar date YYYY-MM-DD`);
  if (typeof m.change_id !== 'string' || !CHANGE_ID.test(m.change_id)) say(`change_id ${JSON.stringify(m.change_id)} is not an rchg- id`);
  if (!(m.verification_id === null || typeof m.verification_id === 'string')) say(`verification_id ${JSON.stringify(m.verification_id)} is neither a string nor null`);
  if (rec.requires_verification !== true) say('a machine record only adds uncertainty: requires_verification must be true beside it');
  if (home === 'relationship' && rec.last_verified !== null) say(`an A1 edge carries last_verified null — no machine writes a reading date (docs/AI-SAFE-BOUNDARIES.md §0a); found ${JSON.stringify(rec.last_verified)}`);
  return out;
}

/**
 * Every machine_record in `db` (data/ as loaded: { applicability, instruments, claims, … }), checked.
 * @returns {{errors:string[], count:number}}
 */
export function machineRecordAudit(db) {
  const errors = [];
  let count = 0;
  for (const r of arr(db.applicability?.rules)) {
    if (!('machine_record' in r)) continue;
    count += 1;
    errors.push(...shapeProblems(`data/applicability.json rule ${r.id}`, 'rule', r));
  }
  for (const i of arr(db.instruments?.instruments)) {
    for (const p of arr(i.provisions)) {
      if (!('machine_record' in p)) continue;
      count += 1;
      errors.push(...shapeProblems(`data/instruments.json provision ${p.id}`, 'provision', p));
    }
    if ('machine_record' in i) errors.push(`MACHINE-RECORD data/instruments.json instrument ${i.id}: an instrument never carries machine_record — mode 2 changes no instrument's own fields (docs/AI-SAFE-BOUNDARIES.md §0a)`);
  }
  for (const e of arr(db.instruments?.relationships)) {
    if (!('machine_record' in e)) continue;
    count += 1;
    errors.push(...shapeProblems(`data/instruments.json relationship ${e.id}`, 'relationship', e));
  }
  for (const c of arr(db.claims?.claims)) {
    if ('machine_record' in c) errors.push(`MACHINE-RECORD data/claims.json claim ${c.id}: a claim never carries machine_record — data/claims.json is never-automatic (docs/ROADMAP-v2.md §8, «Track M automation S8: T4, the grants»)`);
  }
  return { errors, count };
}
