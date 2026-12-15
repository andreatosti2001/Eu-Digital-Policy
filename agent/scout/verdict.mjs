/* ============================================================
   agent/scout/verdict.mjs — the automatic verdict on a Scout
   candidate's reliability (Track M — source reliability, automatic,
   piece 2; docs/ROADMAP-v2.md §8, «Source reliability, automatic: the
   scope», «… piece 1, the publisher register», «… piece 2, how the verdict
   establishes a document's type», «… where the hash of a downloaded
   document lives» and the correction that follows them)

   WHAT IT DECIDES, from a digest's candidate and nothing else:

     verified  the publisher is in the register (tools/source-contract.mjs
               PUBLISHER_REGISTER) so a ceiling is known; the Scout recorded a
               retrieval of the document, with its SHA-256 and its date; the
               document names a tracked instrument (`about`, the Scout's own
               match); and the Scout's tier estimate, if it made one, is not
               above the ceiling.
     held      one of those is not so, and the reason is said: the host is not
               registered or awaits the author (no tier is given, never a
               plausible one); no tracked instrument is named; the Scout's
               estimate is above the ceiling. A person decides.
     failed    there is no usable record of a retrieval: a candidate nobody read.

   THE CEILING is the highest tier the document may carry: the host's, and for
   tier:1 only when the CELEX in the address gives a type the corpus types as law
   or a judgment (typeOfUrl). Without one the type is «not established» and a
   portal's ceiling is tier:2.

   WHAT IT DOWNLOADS: nothing. The Scout already retrieved the document and
   recorded `retrieval.checksum` and `retrieval.retrieved_at`; the verdict carries
   them and reads no network. WHAT IT WRITES: nothing. Pure.

   WHAT IT DOES NOT SAY, and says so on every verdict (NOT_CHECKED): whether the
   source says what a claim says. `supports` is a person's, and no verdict here
   proposes a tier, a record or a claim — it says what the document MAY carry.
   A «verified» is the reliability of a publisher and of a retrieval, not the
   truth of a sentence (docs/AI-SAFE-BOUNDARIES.md §3).
   ============================================================ */

import { tierCeiling, tierRank, typeOfUrl } from '../../tools/source-contract.mjs';

export const VERDICTS = Object.freeze(['verified', 'held', 'failed']);

export const NOT_CHECKED = Object.freeze([
  'supports: whether the source says what a claim says — a person reads the document',
  'the document\'s text: the Scout\'s own match of tracked instruments (about) is reused, not re-read',
]);

const SHA256 = /^[0-9a-f]{64}$/;
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** The usable record of a retrieval, or null. */
function retrievalOf(candidate) {
  const r = candidate?.retrieval;
  if (!r || typeof r !== 'object') return null;
  if (typeof r.checksum !== 'string' || !SHA256.test(r.checksum)) return null;
  if (typeof r.retrieved_at !== 'string' || !ISO_INSTANT.test(r.retrieved_at) || Number.isNaN(Date.parse(r.retrieved_at))) return null;
  return { sha256: r.checksum, retrieved_at: r.retrieved_at };
}

/**
 * The verdict on one candidate.
 * @param {object} candidate  a digest's candidate: url, tier_estimate, about, retrieval
 * @returns {{verdict:string, reasons:string[], publisher:{host:string|null, publishers:string[]},
 *            type:{id:string|null, class:string|null, celex:string|null}, ceiling:string|null,
 *            retrieval:{sha256:string, retrieved_at:string}|null, not_checked:string[]}}
 */
export function verdictOf(candidate) {
  const url = candidate?.url;
  const type = typeOfUrl(url);
  const ceil = tierCeiling({ url, type: type.type ?? undefined });
  const retrieval = retrievalOf(candidate);
  const reasons = [];
  const out = (verdict) => ({
    verdict,
    reasons,
    publisher: { host: ceil.host, publishers: ceil.publishers },
    type: { id: type.type, class: type.class, celex: type.celex },
    ceiling: ceil.ceiling,
    retrieval,
    not_checked: [...NOT_CHECKED],
  });

  if (candidate === null || typeof candidate !== 'object') { reasons.push('no candidate: nothing to judge, and no retrieval of it'); return out('failed'); }
  if (retrieval === null) {
    reasons.push('no usable record of its retrieval (a SHA-256 and a date): a candidate with none was never read');
    return out('failed');
  }
  reasons.push(`retrieved ${retrieval.retrieved_at}, SHA-256 ${retrieval.sha256.slice(0, 12)}… recorded by the Scout`);

  let held = false;
  reasons.push(ceil.why.charAt(0).toUpperCase() + ceil.why.slice(1));
  if (ceil.ceiling === null) held = true;
  reasons.push(type.why.charAt(0).toUpperCase() + type.why.slice(1));

  const about = Array.isArray(candidate.about) ? candidate.about : [];
  if (about.length === 0) { reasons.push('The document names no tracked instrument'); held = true; }
  else reasons.push(`The document names ${about.length === 1 ? 'a tracked instrument' : `${about.length} tracked instruments`}: ${about.join(', ')}`);

  const est = candidate.tier_estimate;
  if (typeof est === 'string' && est !== '' && ceil.ceiling !== null) {
    if (tierRank(est) < tierRank(ceil.ceiling)) {
      reasons.push(`The Scout's estimate ${est} is above the ${ceil.ceiling} this host and type allow: the Scout's inference is not confirmed`);
      held = true;
    } else {
      reasons.push(`The Scout's estimate ${est} is within the ceiling ${ceil.ceiling}`);
    }
  }
  return out(held ? 'held' : 'verified');
}

/**
 * The verdicts on every candidate of a digest, in its order, and their count.
 * @param {{digest_id?:string, mode?:string, candidates?:object[]}} digest
 */
export function verdictsOfDigest(digest) {
  const candidates = Array.isArray(digest?.candidates) ? digest.candidates : [];
  const counts = { verified: 0, held: 0, failed: 0 };
  const rows = candidates.map((c) => {
    const v = verdictOf(c);
    counts[v.verdict] += 1;
    return { candidate_id: c?.candidate_id ?? null, url: c?.url ?? null, title: c?.title ?? null, ...v };
  });
  return { digest_id: digest?.digest_id ?? null, mode: digest?.mode ?? null, counts, rows };
}

/* ---------------------------------------------------------- the draft record
   (piece 3; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 3, what
   the draft record in the digest contains»)

   For a candidate the verdict calls verified and that is not already in the
   bibliography, the part of its data/sources.json record the machine can
   establish without inventing anything, and the NAME of every field that stays
   a person's, with the reason. It is a draft in the digest — never a write to
   data/, never a record: a person reads the document, completes it and commits.

     composed  title and url as the Scout read them; tier at the register's
               ceiling; type when the CELEX in the address gives one; publisher
               and publisher_name when the register gives exactly one publisher.
     suggested an id — only a suggestion: an id is never renamed once merged.
     open      accessed (when a person last looked), url_status (tied to it),
               published (a date read off a page's markup can be wrong),
               language and note (in the words of whoever read it) — always — and
               title, type, publisher and publisher_name when not established.
   ============================================================ */

/** The fields a person writes after reading the document, whatever the machine knows. */
export const DRAFT_ALWAYS_OPEN = Object.freeze(['accessed', 'url_status', 'published', 'language', 'note']);

const WHY_OPEN = Object.freeze({
  accessed: 'by the contract, when a person last looked at the document: the machine\'s retrieval is not that',
  url_status: 'a stored assertion tied to the accessed date, which is a person\'s',
  published: 'read from the document by a person: a date taken from a page\'s markup can be the wrong one, and a precision must not be invented',
  language: 'which language edition the person read',
  note: 'what the record can and cannot support, in the words of whoever read the document',
});

const slug = (text, max) => String(text ?? '')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  .slice(0, max).replace(/-+$/g, '');

/**
 * The draft of a candidate's source record, or null when there is none to draft.
 * @param {object} candidate  a digest's candidate (url, title, tier_estimate, about, retrieval, matches_bibliography)
 * @param {{institutions?:object[], existingIds?:Set<string>}} ctx
 */
export function draftRecordOf(candidate, { institutions = [], existingIds = new Set() } = {}) {
  const v = verdictOf(candidate);
  if (v.verdict !== 'verified' || candidate.matches_bibliography) return null;

  const composed = { tier: v.ceiling };
  const open = [];
  if (v.type.id) composed.type = v.type.id;
  else open.push({ field: 'type', why: `${typeOfUrl(candidate.url).why}; the ceiling is ${v.ceiling}` });

  const ids = v.publisher.publishers;
  const inst = ids.length === 1 ? institutions.find((i) => i.id === ids[0]) : null;
  if (inst && typeof inst.full_name === 'string' && inst.full_name !== '') { composed.publisher = inst.id; composed.publisher_name = inst.full_name; }
  else {
    const why = ids.length === 1 ? `the register names ${ids[0]}, and data/institutions.json gives no full_name for it` : `the register gives ${v.publisher.host} ${ids.length} publisher ids (${ids.join(', ') || 'none'}): which one published this document is read from it`;
    open.push({ field: 'publisher', why }, { field: 'publisher_name', why });
  }

  if (typeof candidate.title === 'string' && candidate.title.trim() !== '') composed.title = candidate.title.trim();
  else open.push({ field: 'title', why: 'the Scout read no title from the document' });
  composed.url = candidate.url;

  for (const f of DRAFT_ALWAYS_OPEN) open.push({ field: f, why: WHY_OPEN[f] });

  const label = slug(ids.length === 1 ? ids[0] : v.publisher.host?.split('.')[0], 24) || 'source';
  let id = `src-${label}-${slug(candidate.title, 44) || slug(String(candidate.candidate_id ?? '').replace(/^cand-/, ''), 12) || 'document'}`;
  if (existingIds.has(id)) id = `${id}-${slug(String(candidate.candidate_id ?? '').replace(/^cand-/, ''), 8) || 'x'}`;
  return {
    composed,
    suggested: { id, note: 'a suggestion only: an id names the record for good and is never renamed once merged — choose it when you write the record' },
    open,
  };
}

/** The verdict as a digest carries it: no retrieval (the candidate has it) and no `not_checked` (said once, at the head). */
export function reliabilityOf(candidate) {
  const { verdict, reasons, ceiling, type, publisher } = verdictOf(candidate);
  return { verdict, reasons, ceiling, type, publisher };
}
