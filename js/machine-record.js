/* ============================================================
   js/machine-record.js — what a reader is told about a record a
   machine flagged and no person has read: mechanism 7 of mode 2
   (Track M automation S9; docs/ROADMAP-v2.md §8, «Track M automation
   S9: the page label, mechanism 7 (T7)»; the field:
   docs/SCHEMA-EVOLUTION.md §4; the exception: docs/AI-SAFE-BOUNDARIES.md §0a)

   Derived from `machine_record` alone, at render time. Nothing here is
   stored: whether the record was read is `last_verified`'s, the review
   deadline is `recorded_at` + REVIEW_DEADLINE_DAYS. With no
   `machine_record` every function returns null, and the renderers'
   output is exactly what it was.

   It says what the pipeline recorded and that no person has read it —
   never what the change means in law. Strings are returned plain; the
   renderer escapes them.
   ============================================================ */

/** Mechanism 8's deadline, the author's: docs/ROADMAP-v2.md §8, «Track M automation S7: the promotion criteria of the A0 stage».
 *  tools/selftest.mjs holds it equal to agent/maintenance/schedule/shadow.mjs PROMOTION_CRITERIA.A0.review_deadline_days. */
export const REVIEW_DEADLINE_DAYS = 30;

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** YYYY-MM-DD + n days, or null. */
export function addDays(iso, n) {
  const m = DATE.exec(String(iso || ''));
  if (!m) return null;
  const t = new Date(0);
  t.setUTCFullYear(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + n);
  return `${String(t.getUTCFullYear()).padStart(4, '0')}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`;
}

/** «7 Dec 2026». */
export function dayText(iso) {
  const m = DATE.exec(String(iso || ''));
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : String(iso || '');
}

/**
 * What the reader is told about one record, or null when it carries no machine_record.
 * `today` (YYYY-MM-DD) decides only whether the review is overdue; null (a pre-rendered page) says the deadline alone.
 * @returns {null|{title:string, body:string, overdue:boolean, due:string|null, badge:string, badgeTitle:string}}
 */
export function machineNotice(rec, { kind = 'rule', today = null } = {}) {
  const m = rec && rec.machine_record;
  if (!m || typeof m !== 'object') return null;
  const at = dayText(m.recorded_at);
  const due = addDays(m.recorded_at, REVIEW_DEADLINE_DAYS);
  const overdue = !!(today && due && String(today).slice(0, 10) > due);
  const what = m.class === 'A2'
    ? `recorded a corrigendum (${m.change_id}) to the act this ${kind} reads`
    : `recorded a change (${m.change_id}) that reaches this ${kind}`;
  const body = `On ${at} the maintenance pipeline ${what}. It adds uncertainty and changes nothing else: what the ${kind} says has not been re-read. ` +
    (overdue
      ? `Review overdue since ${dayText(due)}: no person has read this alert in the ${REVIEW_DEADLINE_DAYS} days the author set.`
      : `Review due by ${dayText(due)}.`);
  return {
    title: 'Flagged by a machine reading — no person has read it',
    body,
    overdue,
    due,
    badge: 'flagged by a machine reading, not yet read by a person',
    badgeTitle: `Recorded ${at}, change ${m.change_id}; ${overdue ? `review overdue since ${dayText(due)}` : `review due by ${dayText(due)}`}.`,
  };
}
