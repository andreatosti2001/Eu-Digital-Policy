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
