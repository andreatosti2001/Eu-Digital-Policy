/* ============================================================
   tools/source-contract.mjs — the one contract a source record
   satisfies, and the reason each field is in it

   THE PROBLEM THIS RESOLVES. Three layers described a source record
   and none of them was the contract:

     · `data/sources.json` carries 77 records and a `$note`. The `$note`
       explains what the three `url_status` values mean and says nothing
       about which fields a record must have.
     · `tools/validate.mjs` checked four fields — `tier`, `type`,
       `url_status`, `publisher` — and only that each RESOLVES to a
       taxonomy or institution id. A record missing `title`, `accessed`
       or `note` entirely passed every check in this repository.
     · `agent/policy/governance.mjs` allowlists EIGHT fields on this
       file for limited autonomy, and `agent/improve/reach.mjs` measured
       that SIX of them — `last_retrieved`, `retrieved_at`, `checksum`,
       `content_hash`, `recheck_interval`, `freshness_window` — exist on
       none of the 77 records, in no `$description` and in no `$note`.

   So the governance layer named a surface the data layer did not have,
   and the validator enforced neither. This module is the missing home:
   one contract, derived from what the 77 records ACTUALLY carry, with
   the reason each field exists written next to it.

   WHY THE SIX ABSENT FIELDS ARE NOT ADDED. They are retrieval
   bookkeeping — when a document was last fetched, what its bytes
   hashed to, how often to re-check. Nothing in this repository has ever
   fetched a URL: `tools/freshness.mjs` prints a SOURCE REACHABILITY
   heading and performs no network I/O, which is
   docs/AUDIT-2026-09-01.md F-12, and this environment's network policy
   refused all five endpoints when SESSION 25 tried. A `checksum` field
   written without fetching the document is a fabricated fact about
   evidence, which is the first prohibition in AGENTS.md. So the
   contract records them as ABSENT AND DELIBERATELY SO, rather than
   leaving the next session to infer that adding them would be helpful.

   A grant naming a field that does not exist is not a hazard —
   `agent/improve/reach.mjs` says why, and the safe direction is that a
   permission over nothing can do nothing. What was missing was anybody
   writing down which of the two lists is the data model. This one is.

   WHO MAY CHANGE IT. `tools/` is outside `AUTOMATIC_ELIGIBLE_PATHS` in
   `agent/policy/governance.mjs`, so no autonomous run can widen this
   contract. `tools/selftest.mjs` asserts its contents field by field,
   so a change here is a change to a test as well as to a check.
   ============================================================ */

/**
 * Every field a source record may carry, and nothing else.
 *
 * `required: true` means all 77 records have it today and a new record
 * without it is an error. `required: false` means it is written only
 * where it applies, and where it applies is stated.
 *
 * `written_by` and `read_by` are the two questions that make a schema a
 * contract rather than a list: a field nobody writes is dead, and a
 * field nobody reads is decoration.
 */
export const SOURCE_FIELDS = Object.freeze({
  id: Object.freeze({
    required: true,
    shape: 'string matching ^src-[a-z0-9-]+$',
    why: 'The record\'s only name. claims, enforcement, timeline, instruments and institutions all reference a source by this and nothing else.',
    written_by: 'a person, once, when the source is first cited',
    read_by: 'tools/validate.mjs referential integrity; js/evidence.js; js/data.js indices',
    never_renamed: true,
  }),
  tier: Object.freeze({
    required: true,
    shape: 'a taxonomy id under tier:',
    why: 'What kind of authority the document carries. The evidence grade is DERIVED from this at render time and is never stored (docs/DATA-GOVERNANCE.md).',
    written_by: 'a person, against docs/SOURCE-POLICY.md',
    read_by: 'js/evidence.js grading; tools/validate.mjs',
  }),
  type: Object.freeze({
    required: true,
    shape: 'a taxonomy id under source-type:',
    why: 'What the document IS — a regulation, a judgment, a press release, commentary. A press release cannot support what a judgment supports.',
    written_by: 'a person',
    read_by: 'js/format.js citation rendering; tools/validate.mjs',
  }),
  publisher: Object.freeze({
    required: true,
    nullable: true,
    shape: 'an institution id, the literal "eu", or null where the publisher is not an EU institution',
    why: 'Competence and independence: who published a document bears on what it can be cited for. null is the 25 non-institutional publishers and is NOT unknown — publisher_name carries the name.',
    written_by: 'a person',
    read_by: 'tools/validate.mjs referential integrity',
  }),
  publisher_name: Object.freeze({
    required: true,
    shape: 'non-empty string',
    why: 'The name a reader sees. Present even where `publisher` is null, which is why null there is not a gap.',
    written_by: 'a person',
    read_by: 'js/format.js; the bibliography',
  }),
  title: Object.freeze({
    required: true,
    shape: 'non-empty string',
    why: 'A citation a reader cannot look up is not a citation.',
    written_by: 'a person, from the document',
    read_by: 'js/format.js; bibliography.html',
  }),
  url: Object.freeze({
    required: true,
    nullable: true,
    shape: 'an http(s) URL, or null',
    why: 'Where the reader goes. null means no citable URL has been located, and a null here REQUIRES `resolution` — an admitted gap, never a plausible substitute (AGENTS.md rule 2).',
    written_by: 'a person. In an enabled autonomy category a `source_url_correction` proposal may change it, and only where the proposal records `retrieved_and_read: true`.',
    read_by: 'js/format.js; tools/freshness.mjs SOURCE REACHABILITY',
  }),
  url_status: Object.freeze({
    required: true,
    shape: 'a taxonomy id under url:',
    why: 'What is known about the URL. `url:live` means it was seen on the accessed date — it is a STORED ASSERTION, not a measurement: no URL here has ever been fetched (docs/AUDIT-2026-09-01.md F-12).',
    written_by: 'a person',
    read_by: 'tools/freshness.mjs; agent/health/knowledge.mjs; tools/validate.mjs',
  }),
  published: Object.freeze({
    required: true,
    nullable: true,
    shape: 'YYYY-MM-DD, YYYY-MM, YYYY, or null',
    why: 'When the document was published. The three precisions are real: some documents carry only a month or a year, and padding one to a day would invent precision.',
    written_by: 'a person, from the document',
    read_by: 'js/format.js citation rendering',
  }),
  accessed: Object.freeze({
    required: true,
    shape: 'YYYY-MM-DD',
    why: 'When a person last looked at it. This is the only evidence the URL was ever reachable, and it is the field tools/freshness.mjs ages against EXPECTED.sources.',
    written_by: 'a person, when they read the document',
    read_by: 'tools/freshness.mjs; js/format.js',
  }),
  language: Object.freeze({
    required: true,
    shape: 'an ISO 639-1 code',
    why: 'Which language edition was read. EU instruments exist in 24 and they are equally authentic; a claim read in one is not automatically true of another.',
    written_by: 'a person',
    read_by: 'js/format.js',
  }),
  note: Object.freeze({
    required: true,
    nullable: true,
    shape: 'string, or null where there is nothing to say',
    why: 'What this record can and cannot support, in the words of whoever read it. This is where a correction surfaced during verification is recorded.',
    written_by: 'a person',
    read_by: 'tools/validate.mjs unverified-data report; bibliography.html',
  }),
  resolution: Object.freeze({
    required: false,
    required_when: 'url is null',
    shape: 'one of: url-not-located, publication-not-identified, self-reference',
    why: 'WHY there is no URL, because the three cases need different work and only one of them is findable by looking. tools/freshness.mjs reports them separately and treats a null url with no resolution as a defect in the record.',
    written_by: 'a person',
    read_by: 'tools/freshness.mjs SOURCE REACHABILITY',
  }),
  resolution_note: Object.freeze({
    required: false,
    shape: 'string',
    why: 'The sentence a reader needs about this particular record — why a tier:4 commentary is cited at all, or exactly what was and was not located. Written on 11 records; independent of `resolution`, which is a closed vocabulary.',
    written_by: 'a person',
    read_by: 'bibliography.html',
  }),
  reproduces: Object.freeze({
    required: false,
    shape: 'the id of a tier:1 source record — the canonical text this record reproduces',
    why: 'A privately published reproduction of a legal text is useful for reading and linking one article, but it is not the legal text. Naming the canonical record it reproduces keeps the two apart: tools/evidence-audit.mjs refuses a reproduction that carries tier 1 or 2, and js/evidence-model.js flags a claim of law whose only support for the text is a reproduction. Added 27 Sep 2026.',
    written_by: 'a person, from the reproduction\'s own statement that it is unofficial',
    read_by: 'js/evidence-model.js remediationCodes; tools/evidence-audit.mjs',
  }),
});

/** The three values `resolution` may take. Closed, because each names
 *  a different piece of work and "other" would erase the distinction. */
export const RESOLUTIONS = Object.freeze(['url-not-located', 'publication-not-identified', 'self-reference']);

/** The only document types that may be tier:1 ("Primary law and courts").
 *  AUDIT-2026-09-25 T-30/T-31: tier:1 is for legislation, acts in the
 *  Official Journal and judgments. A press release — the Commission's or
 *  a court's — a policy page, guidance or a report is tier:2 at most,
 *  because it describes the law rather than being it. Before this rule,
 *  22 such records were tier:1 and the bibliography's "Primary law" count
 *  was inflated by them. */
export const TIER1_TYPES = Object.freeze([
  'source-type:regulation', 'source-type:judgment',
  'source-type:legislative-document', 'source-type:decision',
]);

/* ---------------------------------------------------------- the publisher register
   (Track M — source reliability, automatic, piece 1; 15 Dec 2026;
   docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 1, the
   publisher register»)

   WHO MAY CARRY WHICH TIER. An exact host, the HIGHEST tier a document
   published there may carry, and the publisher ids the corpus gives it.
   It is read out of data/sources.json as the author decided it, not
   invented: a test holds the two equal — except the hosts of
   REGISTER_BY_DECISION, which the author entered by a row of §8. It states a CEILING, never a
   tier — a record may always sit below it (docs/SOURCE-POLICY.md §2:
   uncertainty flows down freely) — and says nothing about whether a
   document is true or supports a claim (`supports` stays a person's).

   A tier:1 ceiling holds only for a TIER1_TYPES type; for any other
   type the ceiling is tier:2. That is the rule the corpus already
   follows on the EU portals (the same host serves a regulation and a
   press release), kept in the one function below.

   A HOST NOT HERE GETS NO TIER. Not a plausible one, not the nearest:
   `tierCeiling()` answers null and says why. The exact host only — no
   wildcard, no suffix, a leading `www.` ignored — so a look-alike or a
   subdomain is a different, unregistered host.

   WHO MAY CHANGE IT. tools/ is on NEVER_AUTOMATIC_PATHS
   (agent/policy/governance.mjs): no autonomous run can add a host. Adding
   one is a person recognising a publisher, in a commit of their own.
   -------------------------------------------------------------------- */

const entry = (ceiling, publishers) => Object.freeze({ ceiling, publishers: Object.freeze([...publishers]) });

export const PUBLISHER_REGISTER = Object.freeze({
  /* tier:1 */
  "data.europa.eu": entry("tier:1", ["eu"]),
  "ec.europa.eu": entry("tier:1", ["ec"]),
  "eur-lex.europa.eu": entry("tier:1", ["cjeu","ec","eu"]),
  "ja.public.lu": entry("tier:1", []),
  "publications.europa.eu": entry("tier:1", ["cjeu","ec","eu","gc"]),
  "ww2.courts.ie": entry("tier:1", []),
  "www2.courts.ie": entry("tier:1", []),

  /* tier:2 */
  "acn.gov.it": entry("tier:2", []),
  "aeur.eu": entry("tier:2", ["council"]),
  "api.oireachtas.ie": entry("tier:2", []),
  "autoriteitpersoonsgegevens.nl": entry("tier:2", []),
  "cnil.fr": entry("tier:2", []),
  "commission.europa.eu": entry("tier:2", ["ec"]),
  "competition-policy.ec.europa.eu": entry("tier:2", ["ec"]),
  "curia.europa.eu": entry("tier:2", ["cjeu","gc"]),
  "data.consilium.europa.eu": entry("tier:2", ["council"]),
  "dataprotection.ie": entry("tier:2", ["dpa-ie"]),
  "digital-markets-act.ec.europa.eu": entry("tier:2", ["ec"]),
  "digital-strategy.ec.europa.eu": entry("tier:2", ["ec"]),
  "edpb.europa.eu": entry("tier:2", ["edpb"]),
  "employment-social-affairs.ec.europa.eu": entry("tier:2", ["ec"]),
  "europarl.europa.eu": entry("tier:2", ["ep"]),
  "garanteprivacy.it": entry("tier:2", ["dpa-it"]),
  "gov.ie": entry("tier:2", []),
  "health.ec.europa.eu": entry("tier:2", ["ec"]),
  "infocuria.curia.europa.eu": entry("tier:2", ["cjeu"]),
  "justice.gov": entry("tier:2", []),
  "justice.public.lu": entry("tier:2", []),
  "oeil.europarl.europa.eu": entry("tier:2", ["ep"]),
  "oeil.secure.europarl.europa.eu": entry("tier:2", ["ep"]),
  "op.europa.eu": entry("tier:2", ["eu"]),
  "whitehouse.gov": entry("tier:2", []),

  /* tier:3 */
  "algorithmwatch.org": entry("tier:3", []),
  "cset.georgetown.edu": entry("tier:3", []),
  "enterprise.gov.ie": entry("tier:3", []),
  "eucrim.eu": entry("tier:3", []), /* by the author's row «… the two hosts left to the author»: its tier:4 record sits below the ceiling */
  "europeanlawblog.eu": entry("tier:3", []),
  "tandfonline.com": entry("tier:3", []),
  "techreg.org": entry("tier:3", []),

  /* tier:4 */
  "300polityka.pl": entry("tier:4", []),
  "agenceurope.eu": entry("tier:4", []),
  "artificialintelligenceact.eu": entry("tier:4", []),
  "biznes.interia.pl": entry("tier:4", []),
  "bruegel.org": entry("tier:4", []),
  "cispe.cloud": entry("tier:4", []),
  "cms.law": entry("tier:4", []),
  "csoonline.com": entry("tier:4", []),
  "dlapiper.com": entry("tier:4", []),
  "ecnl.org": entry("tier:4", []),
  "edri.org": entry("tier:4", []),
  "en.paperjam.lu": entry("tier:4", []),
  "enforcementtracker.com": entry("tier:4", []),
  "eu-data-act.com": entry("tier:4", []),
  "eu-digital-markets-act.com": entry("tier:4", []),
  "eu-digital-services-act.com": entry("tier:4", []),
  "euobserver.com": entry("tier:4", []),
  "euperspectives.eu": entry("tier:4", []),
  "euronews.com": entry("tier:4", []),
  "european-cyber-resilience-act.com": entry("tier:4", []),
  "hunton.com": entry("tier:4", []),
  "iapp.org": entry("tier:4", []),
  "judiciary.house.gov": entry("tier:4", []), /* by the same row: a party's own output; the one released Commission decision is REGISTER_EXCEPTIONS */
  "iccl.ie": entry("tier:4", []),
  "ieu-monitoring.com": entry("tier:4", []),
  "itif.org": entry("tier:4", []),
  "laweconcenter.org": entry("tier:4", []),
  "legiscope.com": entry("tier:4", []),
  "linari-law.lu": entry("tier:4", []),
  "matheson.com": entry("tier:4", []),
  "mlex.com": entry("tier:4", []),
  "nicfab.eu": entry("tier:4", []),
  "nis-2-directive.com": entry("tier:4", []),
  "noyb.eu": entry("tier:4", []),
  "ppc.land": entry("tier:4", []),
  "privacynext.eu": entry("tier:4", []),
  "rte.ie": entry("tier:4", []),
  "techpolicy.press": entry("tier:4", []),
  "thenextweb.com": entry("tier:4", []),
  "thestory.ie": entry("tier:4", []),
  "twobirds.com": entry("tier:4", []),

  /* tier:2 — entered BY DECISION, not from the corpus (REGISTER_BY_DECISION): no admitted source is on these hosts yet */
  "edps.europa.eu": entry("tier:2", ["edps"]),
  "enisa.europa.eu": entry("tier:2", ["enisa"]),
});

/** A record the author keeps ABOVE its host's ceiling, named one by one (docs/ROADMAP-v2.md §8, «Source reliability, automatic: the
 *  two hosts left to the author»). Each is pinned to the record's id, its exact address and its tier, and names the row that decides
 *  it: any other record from that host, this one at another address, or this one at another tier is judged by the ceiling. */
export const REGISTER_EXCEPTIONS = Object.freeze({
  'src-ec-x-decision-2025-house-release': Object.freeze({
    url: 'https://judiciary.house.gov/sites/evo-subsites/republicans-judiciary.house.gov/files/2026-01/ACT_part1.pdf',
    tier: 'tier:2',
    row: 'Source reliability, automatic: the two hosts left to the author',
    why: 'a Commission decision as released by a third party: the record\'s note says its tier describes the publisher of the decision, not the host that carries the copy',
  }),
});

/** Hosts that entered the register by a row of docs/ROADMAP-v2.md §8 and not from the corpus: host → the title of that row.
 *  A host may be here only with its row (a test reads §8 for it), so none is added without the author's decision. */
export const REGISTER_BY_DECISION = Object.freeze({
  'edps.europa.eu': 'Source reliability, automatic: EDPS and ENISA enter the register',
  'enisa.europa.eu': 'Source reliability, automatic: EDPS and ENISA enter the register',
});

/* ---------------------------------------------------------- the type of a document, from its CELEX
   (piece 2; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 2, how
   the verdict establishes a document's type»)

   The structural class of a CELEX — its sector digit and its descriptor letters,
   with the year and the number set aside — and the source type the corpus gives
   every record whose address carries one. THE MAP IS READ OUT OF
   data/sources.json, NOT FROM MEMORY: 12 classes, each pure (one type, one tier,
   no exception on 61 records), and a test holds it equal, so a class that stops
   being pure, or is never used, fails. The corpus's own vocabulary applies:
   «regulation» is also what it calls a directive or a decision of sector 3.

   A CELEX that gives no class — a corrigendum such as `32024L2853R(01)`, a
   consolidated text, a class the corpus has never carried — gives NO type, and the
   caller treats it as «not established»: the ceiling is then tier:2 (tierCeiling).
   An address with no CELEX (an ELI address, a court's own site) likewise.
   -------------------------------------------------------------------- */

export const TYPE_BY_CELEX_CLASS = Object.freeze({
  '3R': 'source-type:regulation',
  '3L': 'source-type:regulation',
  '3D': 'source-type:regulation',
  '5PC': 'source-type:legislative-document',
  '1E': 'source-type:legislative-document',
  '1M': 'source-type:legislative-document',
  '1P': 'source-type:legislative-document',
  '6CJ': 'source-type:judgment',
  '6TJ': 'source-type:judgment',
  '6CN': 'source-type:court-record',
  '6TN': 'source-type:court-record',
  '5DC': 'source-type:report',
});

/** The CELEX in an address — its path `/resource/celex/<CELEX>` or its `uri=CELEX:<CELEX>` parameter — upper-cased, or null. */
export function celexOfUrl(url) {
  let u;
  try { u = new URL(String(url)); } catch { return null; }
  const path = /^\/resource\/celex\/([0-9A-Z()]+)\/?$/i.exec(u.pathname);
  if (path) return decodeURIComponent(path[1]).toUpperCase();
  const uri = u.searchParams.get('uri');
  const q = uri ? /^CELEX:([0-9A-Z()]+)$/i.exec(uri) : null;
  return q ? q[1].toUpperCase() : null;
}

/** The structural class of a plain CELEX (sector digit + descriptor letters), or null for any other form. */
export function celexClass(celex) {
  const m = /^(\d)(\d{4})([A-Z]{1,2})(\d{1,4})$/.exec(String(celex));
  return m ? `${m[1]}${m[3]}` : null;
}

/**
 * The document type an address establishes, from the CELEX in it.
 * @returns {{type:string|null, class:string|null, celex:string|null, why:string}}
 */
export function typeOfUrl(url) {
  const celex = celexOfUrl(url);
  if (celex === null) return { type: null, class: null, celex: null, why: 'the address carries no CELEX: the type is not established' };
  const cls = celexClass(celex);
  if (cls === null) return { type: null, class: null, celex, why: `${celex} gives no class (a corrigendum, a consolidated text or another form): the type is not established` };
  if (!Object.hasOwn(TYPE_BY_CELEX_CLASS, cls)) return { type: null, class: cls, celex, why: `CELEX class ${cls} is one the corpus has never carried: the type is not established` };
  return { type: TYPE_BY_CELEX_CLASS[cls], class: cls, celex, why: `CELEX class ${cls}, which the corpus types ${TYPE_BY_CELEX_CLASS[cls].replace('source-type:', '')}` };
}

/** 1 for tier:1 … 4 for tier:4; anything else is weaker than all of them. */
export function tierRank(tier) {
  const m = /^tier:([1-4])$/.exec(String(tier));
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

const hostOf = (url) => {
  try {
    const u = new URL(String(url));
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.hostname.toLowerCase().replace(/^www\./, '');
  } catch { return null; }
};

/** The register key of a URL, or null when its host is not registered (exact host, no wildcard). */
export function registeredHost(url) {
  const h = hostOf(url);
  return h !== null && Object.hasOwn(PUBLISHER_REGISTER, h) ? h : null;
}

/**
 * The highest tier a document may carry, from where it is published and what it is.
 * @param {{url:string, type?:string}} a
 * @returns {{ceiling:string|null, host:string|null, publishers:string[], why:string}}
 *   `ceiling` null: no tier is given — the address is not a web address, or its host is not registered.
 */
export function tierCeiling({ url, type }) {
  const raw = hostOf(url);
  if (raw === null) return { ceiling: null, host: null, publishers: [], why: 'not a web address: no publisher to read' };
  const host = registeredHost(url);
  if (host === null) return { ceiling: null, host: null, publishers: [], why: `${raw} is not registered as a publisher: no tier is given, however plausible` };
  const e = PUBLISHER_REGISTER[host];
  if (e.ceiling === 'tier:1' && !TIER1_TYPES.includes(type)) {
    return { ceiling: 'tier:2', host, publishers: [...e.publishers], why: `${host} may carry tier:1 only for ${TIER1_TYPES.map((t) => t.replace('source-type:', '')).join(', ')}; ${type ? `a ${String(type).replace('source-type:', '')}` : 'a document of unknown type'} is tier:2 at most` };
  }
  return { ceiling: e.ceiling, host, publishers: [...e.publishers], why: `${host} is registered with ceiling ${e.ceiling}` };
}

/**
 * What the register and the CELEX class say against one source record — offline, no request, the same answer on every run
 * (piece 4; docs/ROADMAP-v2.md §8, «Source reliability, automatic: piece 4, the check on every source record»).
 *
 *   errors    1. a host not in the register, declaring tier:1 or tier:2: nobody has recognised it as an
 *                official publisher, so a person registers it first. tier:3 and tier:4 pass: they can never give a grade of
 *                primary law or of an official source (docs/SOURCE-POLICY.md §3).
 *             2. a registered host declaring a tier above its ceiling for the declared type.
 *             3. a type that differs from the one the CELEX class in the address gives (any host).
 *   warnings  a `publisher` that is not among those the register gives the host.
 *
 * A record with no address is not this check's (its `resolution` is). A record named in REGISTER_EXCEPTIONS, pinned to its address and
 * its tier, is exempt from 2.
 * @param {object} rec
 * @returns {{errors:string[], warnings:string[]}}
 */
export function reliabilityViolations(rec) {
  const out = { errors: [], warnings: [] };
  if (!rec || typeof rec !== 'object' || typeof rec.url !== 'string' || rec.url === '') return out;
  const raw = hostOf(rec.url);
  const t = typeOfUrl(rec.url);
  if (t.type !== null && rec.type !== t.type) {
    out.errors.push(`type ${rec.type} differs from what its address says: the CELEX class ${t.class} (${t.celex}) is typed ${t.type.replace('source-type:', '')} in the corpus (tools/source-contract.mjs TYPE_BY_CELEX_CLASS)`);
  }
  if (raw === null) return out;
  const host = registeredHost(rec.url);
  if (host === null) {
    if (tierRank(rec.tier) <= 2) {
      out.errors.push(`${rec.tier} on ${raw}, which is not in PUBLISHER_REGISTER: nobody has recognised it as an official publisher, so it cannot carry ${rec.tier}. A person registers the host first, with a row of docs/ROADMAP-v2.md §8 (tier:3 and tier:4 need no registration)`);
    }
    return out;
  }
  const { ceiling } = tierCeiling({ url: rec.url, type: rec.type });
  const ex = Object.hasOwn(REGISTER_EXCEPTIONS, rec.id) ? REGISTER_EXCEPTIONS[rec.id] : null;
  const excepted = ex !== null && ex.url === rec.url && ex.tier === rec.tier;
  if (!excepted && ceiling !== null && tierRank(rec.tier) < tierRank(ceiling)) {
    out.errors.push(`${rec.tier} is above the ceiling ${ceiling} that ${host} has for ${String(rec.type).replace('source-type:', '') || 'an unknown type'} (tools/source-contract.mjs PUBLISHER_REGISTER)`);
  }
  const known = PUBLISHER_REGISTER[host].publishers;
  if (rec.publisher != null && known.length > 0 && !known.includes(rec.publisher)) {
    out.warnings.push(`publisher ${rec.publisher} is not among those the register gives ${host}: ${known.join(', ')}`);
  }
  return out;
}

/**
 * Retrieval-bookkeeping fields `agent/policy/governance.mjs` allowlists
 * for limited autonomy on this dataset and which the dataset does not
 * have.
 *
 * THIS LIST IS NOT A TODO. Every one of them asserts something about a
 * document having been FETCHED, and nothing in this repository has ever
 * fetched one. Writing a `checksum` or a `last_retrieved` without
 * retrieving the document would be a fabricated fact about evidence.
 * They are named here so that the disagreement between the two layers
 * is recorded in the data layer's own contract rather than only in
 * `agent/improve/reach.mjs`, and so that a session which reads the
 * grant does not conclude the fields are simply missing.
 */
export const ABSENT_BY_DESIGN = Object.freeze([
  'last_retrieved', 'retrieved_at', 'checksum', 'content_hash', 'recheck_interval', 'freshness_window',
]);

export const REQUIRED_FIELDS = Object.freeze(
  Object.entries(SOURCE_FIELDS).filter(([, f]) => f.required).map(([k]) => k));
export const OPTIONAL_FIELDS = Object.freeze(
  Object.entries(SOURCE_FIELDS).filter(([, f]) => !f.required).map(([k]) => k));

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const PUBLISHED = /^\d{4}(-\d{2}(-\d{2})?)?$/;

/**
 * Every way one source record can fail the contract.
 *
 * Returns a list of plain strings. Enum membership — that `tier`,
 * `type` and `url_status` resolve to real taxonomy ids and `publisher`
 * to a real institution — is NOT re-checked here: `tools/validate.mjs`
 * §3 owns referential integrity and a second copy of that rule would be
 * the second home this project's first principle forbids.
 *
 * @param {object} rec
 * @returns {string[]}
 */
export function violations(rec) {
  const out = [];
  if (!rec || typeof rec !== 'object') return ['not an object'];

  for (const name of REQUIRED_FIELDS) {
    if (!(name in rec)) { out.push(`missing required field \`${name}\` — ${SOURCE_FIELDS[name].why}`); continue; }
    const spec = SOURCE_FIELDS[name];
    if (rec[name] === null && !spec.nullable) out.push(`\`${name}\` is null, and null is not one of its values`);
  }

  for (const name of Object.keys(rec)) {
    if (name in SOURCE_FIELDS) continue;
    out.push(ABSENT_BY_DESIGN.includes(name)
      ? `carries \`${name}\`, which is retrieval bookkeeping this repository cannot honestly write: no URL here has ever been fetched (AUDIT F-12). See ABSENT_BY_DESIGN in tools/source-contract.mjs.`
      : `carries \`${name}\`, which is not in the contract. Add it to SOURCE_FIELDS with its reason, who writes it and who reads it, or remove it.`);
  }

  if (typeof rec.id === 'string' && !/^src-[a-z0-9-]+$/.test(rec.id)) out.push(`id "${rec.id}" is not of the form src-[a-z0-9-]+`);
  for (const name of ['publisher_name', 'title']) {
    if (name in rec && (typeof rec[name] !== 'string' || !rec[name].trim())) out.push(`\`${name}\` must be a non-empty string`);
  }
  if (rec.url != null && !/^https?:\/\//.test(String(rec.url))) out.push(`\`url\` is not an http(s) URL: ${rec.url}`);
  if (rec.url == null && !rec.resolution) {
    out.push('has no url and no `resolution`, so it is not recorded WHY it cannot be linked. The three reasons need different work and only one is findable by looking.');
  }
  if (rec.url != null && rec.url_status === 'url:none') out.push('`url_status` is url:none but a url is present');
  if (rec.url == null && rec.url_status !== 'url:none') out.push(`has no url but \`url_status\` is ${rec.url_status}`);
  if ('resolution' in rec && rec.resolution != null && !RESOLUTIONS.includes(rec.resolution)) {
    out.push(`\`resolution\` is "${rec.resolution}", which is not one of ${RESOLUTIONS.join(', ')}`);
  }
  if (rec.accessed != null && !ISO_DAY.test(String(rec.accessed))) out.push(`\`accessed\` is not YYYY-MM-DD: ${rec.accessed}`);
  if (rec.published != null && !PUBLISHED.test(String(rec.published))) out.push(`\`published\` is not YYYY, YYYY-MM or YYYY-MM-DD: ${rec.published}`);
  if (rec.language != null && !/^[a-z]{2}$/.test(String(rec.language))) out.push(`\`language\` is not an ISO 639-1 code: ${rec.language}`);
  if ('reproduces' in rec && !/^src-[a-z0-9-]+$/.test(String(rec.reproduces))) out.push(`\`reproduces\` must name a source id, not "${rec.reproduces}"`);
  if (rec.reproduces && (rec.tier === 'tier:1' || rec.tier === 'tier:2')) out.push(`reproduces ${rec.reproduces} but is itself ${rec.tier}: an unofficial reproduction takes no tier from the text it copies`);
  if (rec.tier === 'tier:1' && !TIER1_TYPES.includes(rec.type)) {
    out.push(`is tier:1 but its type is ${rec.type}; tier:1 is only for ${TIER1_TYPES.join(', ')}. A press release, guidance or report describes the law and is tier:2 at most.`);
  }

  return out;
}
