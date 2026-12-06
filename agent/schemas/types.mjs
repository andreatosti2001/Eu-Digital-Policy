/* ============================================================
   agent/schemas/types.mjs — the vocabularies contracts resolve against

   Three sources of vocabulary, and the split matters:

   1. data/taxonomy.json is the enum authority for anything the
      SITE says about EU law — `supports`, `source_type`,
      `source_tier`, `claim_type`, `url_status`. This module reads
      those terms from the file rather than copying them, because a
      copy is a second home for a fact and two copies can disagree.
      A contract that invented its own word for "directly supports"
      would be unreconcilable with the bibliography.

   2. agent/observability/schema.mjs owns the vocabulary of a TRACE
      — risk, approval state, provenance role. Re-exported here, not
      redefined, for the same reason.

   3. This module owns only what neither of the other two has: the
      words for the AGENT LAYER itself — entity kinds, autonomy
      classes, epistemic status, verdicts, gap kinds. These are
      deliberately NOT added to data/taxonomy.json: that file is the
      site's legal vocabulary, and an agent's own bookkeeping has no
      business in the enum authority a reader's page resolves against.
   ============================================================ */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export { RISKS, APPROVAL_STATES, PROVENANCE_ROLES } from '../observability/schema.mjs';

export const CONTRACT_SCHEMA_VERSION = 1;

const HERE = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = join(HERE, '..', '..');

/* ---------------------------------------------------------- taxonomy */

let _taxonomy = null;

/** Read once, lazily. Zero dependencies; the file is the authority. */
export function taxonomy() {
  if (_taxonomy === null) {
    _taxonomy = JSON.parse(readFileSync(join(REPO_ROOT, 'data', 'taxonomy.json'), 'utf8'));
  }
  return _taxonomy;
}

/**
 * The IDs of one taxonomy dimension, e.g. taxonomyIds('supports') →
 * ['supports:direct','supports:partial','supports:context'].
 * Throws on an unknown dimension: a contract referring to a
 * vocabulary that does not exist must fail loudly at load, not
 * silently accept anything at validation time.
 */
export function taxonomyIds(dimension) {
  const t = taxonomy();
  const terms = t[dimension];
  if (!Array.isArray(terms)) throw new Error(`taxonomy has no dimension "${dimension}"`);
  return terms.map((x) => x.id);
}

/* ---------------------------------------------------------- epistemic status

   The four states every contract must be able to tell apart. This
   is the project's own discipline turned into a field: the site
   already refuses to render an interpretation as if it were law,
   and an agent handing another agent a record has to make the same
   distinction or the receiving agent cannot.                      */

export const EPISTEMIC_STATUS = ['fact', 'inference', 'interpretation', 'unresolved'];

/** What a field is CAPABLE of being, declared in the schema. A
 *  `structural` field — an id, a timestamp, a status flag — is
 *  bookkeeping and asserts nothing about the world, so it carries no
 *  evidence burden. Everything else does. */
export const FIELD_EPISTEMICS = ['structural', 'factual', 'inference', 'interpretation'];

/**
 * How an absence arose. `null` and `unknown` are different states
 * and must never be rendered alike (AI-SAFE-BOUNDARIES §0.3); a
 * missing rule is a third state and is never a negative finding
 * (§0.5). Naming them separately is what stops a downstream agent
 * from collapsing them.
 */
export const ABSENCE_KINDS = [
  'null_not_researched',        // nobody has looked
  'unknown_not_determinable',   // researched, not publicly determinable
  'no_rule_matched',            // NOT DETERMINED — never "probably not"
];

/** The sentinel value for researched-and-not-determinable. Same word
 *  the datasets already use (payment:unknown, remedy:unknown). */
export const UNKNOWN = 'unknown';

/* ---------------------------------------------------------- autonomy

   One class per tier of docs/AI-SAFE-BOUNDARIES.md. The names are
   about what the AGENT may do, and the mapping to the tier is
   recorded here so neither can drift from the other.              */

export const AUTONOMY_CLASSES = ['autonomous', 'review_required', 'human_only'];

export const AUTONOMY_TIER = {
  autonomous: 'green',        // §1 — failure mode is a broken build, not a false statement
  review_required: 'amber',   // §2 — an agent may prepare it; a human approves it
  human_only: 'red',          // §3 — an agent may propose only; a human authors the change
};

export const AUTONOMY_RANK = { autonomous: 0, review_required: 1, human_only: 2 };

/* ---------------------------------------------------------- entities

   What a contract record can be ABOUT. The first block is the legal
   record — every one of these is at least amber, because getting one
   wrong makes the site state something false. The second block is
   the machinery around it, where the failure mode is a broken page.  */

export const LEGAL_ENTITY_KINDS = [
  'instrument', 'provision', 'relationship', 'institution', 'competence',
  'source', 'claim', 'enforcement_action', 'timeline_event', 'glossary_term',
  'applicability_rule', 'taxonomy_term', 'brief_part', 'prose',
];

export const SYSTEM_ENTITY_KINDS = [
  'page', 'module', 'stylesheet', 'dataset', 'i18n_key', 'locale',
  'tool', 'document', 'skill', 'agent', 'contract', 'trace',
];

export const ENTITY_KINDS = [...LEGAL_ENTITY_KINDS, ...SYSTEM_ENTITY_KINDS];

/**
 * Targets that are red tier under AI-SAFE-BOUNDARIES §3 wherever
 * they appear. Matched as substrings against an affected entity's
 * `path` or `field`, so `js/format.js` and
 * `js/format.js:TIER_GRADE` both hit. The list is short on purpose:
 * it holds the things whose alteration changes what the whole
 * corpus is said to prove, plus the two statements the project may
 * never restate on the author's behalf.
 */
export const RED_TARGETS = [
  'js/format.js',            // TIER_GRADE — the evidence grading rules
  'js/pipeline.js',          // the enforcement pipeline derivation
  'tools/_footer.mjs',       // the legal footer generator, incl. BASE
  'claim_type',              // reclassifying fact as interpretation, or the reverse
  'licence',
  'license',
  'non-affiliation',
  'no-legal-advice',
  'known limitations',
];

/* ---------------------------------------------------------- authorities

   The issuing-authority hierarchy the Source Scout searches in.
   THE ARRAY ORDER IS THE PRIORITY ORDER — index 0 is searched and
   trusted first — so the ranking has one home rather than living
   both as a list and as a separate table of numbers that could
   disagree with it.

   This is a vocabulary about WHO PUBLISHED something, which is not
   the same question as what evidence tier the document sits in.
   A Commission legislative document and a Commission press release
   come from the same authority and do not carry the same weight, so
   the tier is estimated from the document type as well as the
   authority — see agent/scout/authorities.mjs — and is left null
   when neither settles it.                                        */

export const AUTHORITY_CLASSES = [
  'authority:eur-lex',            // 1 · EUR-Lex and the Official Journal
  'authority:commission',         // 2 · the European Commission
  'authority:edpb',               // 3 · European Data Protection Board
  'authority:edps',               // 4 · European Data Protection Supervisor
  'authority:enisa',              // 5 · EU Agency for Cybersecurity
  'authority:eu-agency',          // 6 · other EU agencies and bodies
  'authority:national-authority', // 7 · national competent authorities
  'authority:court',              // 8 · the CJEU, the General Court, national courts
  'authority:secondary-expert',   // 9 · everything else, and never presented as more
];

/** Anything at this class is secondary and must say so. The brief
 *  permits secondary sources to be discovered; it does not permit
 *  them to arrive unlabelled. */
export const SECONDARY_AUTHORITY = 'authority:secondary-expert';

/* ---------------------------------------------------------- evidence

   What a record is standing on. `absent` is a first-class kind, not
   an omission: a record that cannot support a statement must be able
   to say so in its own body, which is the same discipline as the
   asterisk in the running text.                                    */

export const EVIDENCE_KINDS = [
  'retrieved_document',   // something actually fetched and read
  'repository_file',      // a file in this repository, at a locator
  'dataset_record',       // an existing record in data/*.json
  'validator_output',     // what a tool in tools/ printed
  'measurement',          // something counted or timed in this run
  'agent_output',         // another agent's contract record
  'absent',               // there is nothing — and the record says so
];

/* ---------------------------------------------------------- verdicts */

export const VERIFICATION_VERDICTS = [
  'confirmed',             // the source states what the record says it states
  'partially_confirmed',   // it establishes part of it, or a narrower case
  'contradicted',          // the source says otherwise
  'not_determinable',      // researched; the source cannot settle it
  'source_unavailable',    // the document could not be retrieved
  'conflict',              // two authoritative sources disagree, and neither displaces the other
];

/* ---------------------------------------------------------- legal status

   The twelve states a legal act can be in, as SESSION 07's brief
   requires the Legal Verifier to tell them apart. Collapsing any two
   of these is the failure mode the whole contract exists to prevent:
   an act that has ENTERED INTO FORCE is not yet APPLICABLE, and a
   reader told otherwise may act two years early.

   SEVEN OF THE TWELVE ALREADY HAVE A HOME. data/taxonomy.json's
   `status` dimension is the site's own vocabulary for exactly this,
   and the mapping below points at it rather than copying its ids:
   one home per fact, and a renamed taxonomy term fails the suite
   instead of silently disagreeing with the agent layer.

   THE OTHER FIVE HAVE NONE, and the null says so. `corrected`,
   `annulled`, `under_judicial_review`, `guidance` and
   `non_binding_commentary` are distinctions the Verifier must draw
   and the site's vocabulary does not carry. They are NOT added to
   data/taxonomy.json here: that file is the enum authority a
   reader's page resolves against, changing it is data work, and this
   session is not scoped for it. A null is an honest finding —
   the term is missing — and never a licence to file the status
   under a taxonomy id that means something else.

   The keys are bare snake_case rather than `status:`-prefixed ids,
   deliberately: an agent-layer value that LOOKED like a taxonomy id
   would eventually be written into a dataset by something that did
   not check.                                                       */

export const LEGAL_STATUS_TAXONOMY = {
  proposed: 'status:proposal',
  adopted: 'status:adopted',
  published: 'status:published',
  entered_into_force: 'status:in-force',
  applicable: 'status:applicable',
  amended: 'status:amended',
  corrected: null,
  repealed: 'status:repealed',
  annulled: null,
  under_judicial_review: null,
  guidance: null,
  non_binding_commentary: null,
};

export const LEGAL_STATUSES = Object.keys(LEGAL_STATUS_TAXONOMY);

/**
 * What KIND of state each status is. Two statuses in the same kind
 * are refinements of one another; two in different kinds are
 * different things about the act, and an agent that finds signals
 * for both has found an ambiguity rather than a stronger answer.
 */
export const LEGAL_STATUS_KIND = {
  proposed: 'legislative_progress',
  adopted: 'legislative_progress',
  published: 'legislative_progress',
  entered_into_force: 'in_effect',
  applicable: 'in_effect',
  amended: 'modified',
  corrected: 'modified',
  repealed: 'terminated',
  annulled: 'terminated',
  under_judicial_review: 'contested',
  guidance: 'non_binding',
  non_binding_commentary: 'non_binding',
};

/** Neither of these can establish a binding obligation, however
 *  plainly it is worded. A proposition drawn from one is confirmed
 *  as WHAT THE SOURCE SAYS and never as what the law requires. */
export const NON_BINDING_STATUSES = LEGAL_STATUSES.filter((s) => LEGAL_STATUS_KIND[s] === 'non_binding');

/** The three outcomes SESSION 07's brief names. DERIVED from the
 *  verdict, never stored beside it — a second copy is a second thing
 *  to be wrong, and VerificationRecord forbids the field. */
export const VERIFICATION_OUTCOME_CLASSES = ['resolved', 'unresolved', 'conflict'];

export const QA_VERDICTS = ['pass', 'pass_with_findings', 'fail'];

export const GAP_KINDS = [
  'missing_source',            // the statement points at a publication nobody has located
  'unverified_record',         // recorded from general knowledge, not yet checked
  'source_conflict',           // two sources disagree and the model cannot hold it
  'not_publicly_determinable', // researched; the answer is not published
  'no_rule_matched',           // no applicability rule fires — NOT DETERMINED
  'coverage_gap',              // an area the corpus does not reach at all
  'stale_verification',        // checked once, past its stated interval
  'retrieval_blocked',         // the address is known, retrieval was attempted, and it failed
];

export const GAP_STATES = ['open', 'closed_by_verification', 'declared_unknown', 'withdrawn'];

export const CANDIDATE_STATES = ['proposed', 'accepted', 'rejected', 'duplicate'];

export const CHANGE_STATES = ['proposed', 'applied', 'reverted', 'abandoned'];

export const DEPLOYMENT_STATES = ['undeployed', 'pushed', 'published', 'rolled_back', UNKNOWN];

export const ROLLBACK_METHODS = ['git_revert', 'inverse_edit', 'restore_from_commit', 'not_reversible'];

export const RUN_STATUSES = ['running', 'ok', 'failed', 'skipped', 'cancelled'];

/** The four validators. A proposal that touches data, markup, styles
 *  or scripts must name all four in its validation_requirements —
 *  AGENTS.md states it as a rule for humans; here it is checkable. */
export const REQUIRED_VALIDATORS = [
  'tools/validate.mjs',
  'tools/i18n-audit.mjs',
  'tools/design-qa.mjs',
  'tools/freshness.mjs',
];

/* ---------------------------------------------------------- data proposals

   SESSION 08's brief: "Any proposed factual modification must first
   become a proposal object", and "do not automatically merge
   substantive legal changes."

   None of the four proposal contracts could hold one. An
   EditorialProposal is about the brief's prose; an
   ImplementationProposal is about code and would have recorded a
   change to data/claims.json under `files` and `modules`, which is
   filing a legal change as a code change. So DataProposal was added
   as a fifteenth contract rather than routed around — the course
   SESSION 05 and SESSION 07 both took, and the reasoning is in
   docs/VERIFICATION-INTEGRATION.md.                                */

/**
 * What a proposal would do to a canonical record. Deliberately
 * narrow: each kind carries a different burden, and the contract
 * rules attach to the kind rather than to a free-text description
 * an agent could word its way past.
 */
export const DATA_OPERATION_KINDS = [
  'attach_evidence',       // add a source reference to an existing record's sources[]
  'create_source',         // a new data/sources.json record, for a document actually retrieved and read
  'create_claim',          // a new data/claims.json record, for a statement already present in the prose
  'amend_field',           // change the value a field carries on an existing record
  'annotate',              // add to a verification_note or a gap_note without changing any value
  'create_taxonomy_term',  // a new term in data/taxonomy.json's enum authority — SESSION 12
  'create_relationship',   // a new edge in data/instruments.json relationships[] — Track M automation S4
];

/**
 * SESSION 12 added `create_taxonomy_term`, and it is the one kind
 * here that does not describe a legal record at all.
 *
 * The brief's instruction is exact: **if a new taxonomy term appears
 * necessary, create a taxonomy proposal; do not silently create it.**
 * There was no way to say that. `amend_field` would have been a lie —
 * a term is not a field on an existing record, and filing it as one
 * would have put a change to the enum authority into the same shape
 * as a corrected date. Adding a nineteenth contract would have been
 * worse: the burden a taxonomy term carries is exactly DataProposal's
 * burden — find the existing term first, keep the id, never merge
 * automatically — and a second contract would have been a second set
 * of rules about the same thing.
 *
 * So it is a kind, and the rules attached to it in
 * `contracts/data-proposal.mjs` carry the instruction: the search
 * through the dimension's existing terms is mandatory, the class is
 * forced to human_only whatever the proposing agent thinks, and the
 * target must be a dimension that data/taxonomy.json actually has.
 * `data/taxonomy.json` is what every other dataset resolves against;
 * a term added quietly is a vocabulary change nobody reviewed.
 */
export const TAXONOMY_OPERATION_KIND = 'create_taxonomy_term';

/**
 * Track M automation S4 (6 Dec 2026) added `create_relationship`, on
 * the author's decision (docs/ROADMAP-v2.md §8, «Track M automation
 * S4: the operation kind of a machine-composed edge»).
 *
 * A relation the Publications Office's metadata report and the corpus
 * does not record becomes a proposed edge in data/instruments.json
 * `relationships[]` (docs/TRACK-M-AUTOMATION-ARCHITECTURE.md §C.2).
 * The six kinds before it had no word for that: an edge is a record
 * of its own, not a field on either act it joins, so `amend_field`
 * on one of them would have filed a new record as a change to a
 * different one — the dishonesty the DataProposal contract's header
 * names for a change to data/ filed as a change to code.
 *
 * Its burden is the contract's, as the taxonomy kind's is: the search
 * for an edge already there is mandatory, the record id is null
 * because nothing exists yet, the class is FORCED to human_only (an
 * edge says what the law does to an act — red tier), the dataset is
 * data/instruments.json and the record kind is `relationship`.
 */
export const RELATIONSHIP_OPERATION_KIND = 'create_relationship';

/**
 * What becomes of a provenance field on the record a proposal
 * touches. There is deliberately NO `removed` and no bare
 * `replaced`: removing an asterisk, a reference gap, a
 * requires_verification flag or a verification_note is red tier
 * under AI-SAFE-BOUNDARIES §3, and a vocabulary that offered the
 * word would be an invitation to use it.
 *
 * `replaced_human_only` exists because a verification_note written
 * before the source was found does genuinely need rewriting once it
 * has been. It is not the same permission: the rules refuse it on
 * anything but a substantive, human_only proposal, and the operation
 * must carry the current text verbatim so the diff shows what is
 * being written over.
 */
export const PROVENANCE_DISPOSITIONS = [
  'unchanged',
  'extended',            // the existing text is kept and added to
  'set_first_time',      // the field was null and nobody had looked
  'replaced_human_only',
];

/* ---------------------------------------------------------- regulatory change

   SESSION 09's brief names fourteen kinds of change the Regulatory
   Change Detector must tell apart. They are the agent layer's own
   vocabulary and are deliberately NOT added to data/taxonomy.json:
   that file is the enum authority a reader's page resolves against,
   and "the detector noticed a document moved" is not something the
   site says about EU law.

   SEVEN OF THE FOURTEEN ARE A LEGAL STATUS ARRIVING. `amended`,
   `corrected`, `entered_into_force`, `applicable`, `repealed`,
   `annulled` and `guidance` are all in LEGAL_STATUSES above, and the
   detector reaches those kinds by comparing the status the corpus
   records against the status a verification read. The mapping is in
   agent/detector/classify.mjs and it is a table rather than a
   cascade of conditions, so a reviewer can read every transition it
   claims to know about — and so the ones it does NOT know about are
   visible as blanks rather than falling through to a default.

   The other seven are about the document or the record rather than
   about the act: something the corpus has no record of at all, a
   document that changed without changing what it says, a date that
   moved later, an enforcement axis that moved, a court deciding, a
   relationship between two instruments changing, and one document
   being replaced by another.                                       */

export const REGULATORY_CHANGE_KINDS = [
  'NEW',                  // the corpus has no record of this at all
  'UPDATED',              // the document changed; nothing it asserts did
  'AMENDED',              // an amending act has changed the act
  'CORRECTED',            // a corrigendum
  'DELAYED',              // a date the corpus records has moved LATER
  'ENTERED_INTO_FORCE',
  'APPLICABLE',
  'REPEALED',
  'ANNULLED',
  'GUIDANCE_UPDATED',     // a non-binding document the corpus cites has changed
  'ENFORCEMENT_UPDATED',  // an action, payment, remedy or appeal axis has moved
  'COURT_OUTCOME',        // a court has decided something the corpus records as open
  'RELATIONSHIP_CHANGED', // an edge between two instruments — amends, repeals, replaces
  'SOURCE_REPLACED',      // the corpus cites document A; the authority now publishes B
];

/**
 * What a change costs a reader, which is not the same question as
 * how large its diff is. Ordered, and the order is the order of
 * harm.
 *
 * `metadata_only` is the one that earns its place. A regulator
 * re-publishing a page with a new footer changes the bytes and
 * changes nothing a reader acts on, and a detector that reported it
 * at the same weight as a moved application date would train its
 * reader to ignore the list — which is the failure
 * tools/validate.mjs's own duplicate-fine warning was narrowed to
 * avoid.
 *
 * `reader_acts_on_it` is reserved for the values a person changes
 * their behaviour because of: the date an obligation begins, whether
 * an act binds them at all, whether a fine stands. It is not a
 * severity ladder for the agent's convenience; it is a statement
 * about somebody outside this repository.
 */
export const MATERIALITY_LEVELS = ['none', 'metadata_only', 'substantive', 'reader_acts_on_it'];

export const MATERIALITY_RANK = { none: 0, metadata_only: 1, substantive: 2, reader_acts_on_it: 3 };

/* ---------------------------------------------------------- snapshot comparisons

   Track M automation S3 (5 Dec 2026): the outcomes of S2's diff
   (agent/snapshots/diff.mjs, docs/SNAPSHOT-STORE.md §5), moved here
   when RegulatoryChange.source_snapshot began to carry one
   (docs/ROADMAP-v2.md §8, «Track M automation S3: the
   RegulatoryChange.source_snapshot extension»). One home: the diff
   re-exports this list as COMPARISONS rather than keeping its own. */
export const SNAPSHOT_COMPARISONS = Object.freeze([
  'no_previous', 'identical', 'metadata_only',
  'text_changed', 'text_changed_outside_articles', 'text_changed_not_located',
  'rows_changed',
]);

/** What one Article did between two snapshots (agent/snapshots/diff.mjs articleChanges). */
export const ARTICLE_CHANGES = Object.freeze(['added', 'removed', 'text_changed']);

/* ---------------------------------------------------------- data depth

   SESSION 11's brief names thirteen things that can be missing from
   the structured representation. They are the Data Depth Agent's own
   vocabulary and, like the detector's change kinds above, they are
   deliberately NOT added to data/taxonomy.json: that file is the enum
   authority a reader's page resolves against, and "the model is
   thinner here than the corpus needs" is not something the site says
   about EU law.

   THE THIRTEEN ARE THE BRIEF'S THIRTEEN, ONE FOR ONE, AND THE ORDER
   IS THE BRIEF'S ORDER. A kind with no detector, or a detector
   claiming a kind that is not here, fails agent/depth/selftest.mjs.
   That is the check that keeps this list from becoming a wish list:
   naming a kind of gap and never looking for it would be a claim of
   coverage the code does not have.

   `missing_subordinate_instrument` is the brief's "missing
   implementation/delegated/technical instruments", named for what
   those three have in common — an act made under a parent act — so
   the kind does not have to be re-read as a list every time.       */

export const DEPTH_GAP_KINDS = [
  'missing_instrument',
  'missing_provision',
  'incomplete_timeline',
  'incomplete_applicability',
  'missing_institution',
  'missing_competence',
  'incomplete_enforcement',
  'unsupported_claim',
  'missing_source_relationship',
  'missing_instrument_relationship',
  'missing_glossary_concept',
  'missing_subordinate_instrument',
  'stale_record',
];

/**
 * What the ABSENCE costs, which is a different question from what a
 * CHANGE costs, and is deliberately not MATERIALITY_LEVELS.
 *
 * A change has a before and an after and can be weighed by how far
 * the value moved. An absence has neither. What can be weighed is
 * how a reader meets it: as nothing at all, as a view that renders
 * less than the corpus knows, as a hole where the site's own
 * structure implied something, or — the worst, and the one this
 * project names as its single most damaging failure — as a negative
 * finding, where absence of a rule reads as "probably not"
 * (AI-SAFE-BOUNDARIES §0.5).
 *
 * `representation_only` is the level that earns its place, for the
 * same reason `metadata_only` earns its place in the materiality
 * ladder: a model that is thinner than the corpus and that no view
 * and no reader ever reaches is a real observation and not a call to
 * act, and a list that weighs it alongside a missing enforcement
 * competence trains its reader to stop reading the list.
 *
 * Ordered, and the order is the order of harm to a reader.
 */
export const DEPTH_IMPACT_LEVELS = [
  'representation_only',
  'analysis_incomplete',
  'reader_finds_nothing',
  'reader_could_be_misled',
];

export const DEPTH_IMPACT_RANK = {
  representation_only: 0,
  analysis_incomplete: 1,
  reader_finds_nothing: 2,
  reader_could_be_misled: 3,
};

/**
 * What a candidate piece of evidence IS. Every one of these is
 * somewhere to look; none of them is a value, and none of them has
 * established anything.
 *
 * `none_identified` is the one that must exist. A gap for which the
 * corpus offers nowhere to look is the honest shape of some gaps,
 * and a vocabulary without the word would push an agent into
 * inventing a lead to fill the array — which is the substitute
 * prohibition (§0.2) arriving through a side door.
 */
export const CANDIDATE_EVIDENCE_KINDS = [
  'corpus_record',      // a record already in data/ that names the missing thing
  'cited_document',     // a document already in data/sources.json
  'official_register',  // a public register, database or portal to search
  'none_identified',    // nothing to point at — and the gap says so
];

/* ---------------------------------------------------------- gap routes

   SESSION 12's brief: extend Data Depth so that each identified gap
   can become a structured proposal — and it names three of the five
   answers itself. If a new taxonomy term appears necessary, propose
   it rather than creating it. If the item is interpretive, route it
   to Editorial. If the evidence is inadequate, route it to Verifier.

   THE FIFTH ANSWER IS THE ONE THE BRIEF DOES NOT NAME, and it has to
   exist. `stale_record`'s recommended home is a field no dataset has,
   across all ten of them. That is not a taxonomy term, not an
   interpretation and not a document anybody could read: it is a
   schema decision with the widest reach in the corpus, and
   docs/AGENT-ROLES.md §4 is explicit that structural change is never
   Class B. Folding it into one of the other four would have filed a
   decision for the repository owner as work for an agent.

   THE FIRST IS THE ONE THAT DOES THE SESSION'S ACTUAL WORK. A gap
   whose only honest edit asserts nothing about EU law — a note on a
   record that already carries a note field, stating what the CORPUS
   does — can become a DataProposal today, behind an ApprovalRequest,
   with no document read and no legal fact written.

   A route is never a merge. Two of the five author a proposal, two
   hand the gap to somebody who can do what this agent cannot, and one
   is a refusal. All five are recorded, and the run reports the
   refusals beside the proposals: a run that authored ten proposals
   and said nothing about the forty-seven gaps it could not touch
   would have told its reader something false about its own coverage. */

export const GAP_ROUTES = [
  'data_proposal',      // an edit exists that asserts nothing about EU law
  'taxonomy_proposal',  // closing it needs a term the enum authority does not have
  'editorial',          // the item is a reading, and a reading is the author's
  'verifier',           // a document has to be read before anything can be written
  'owner_decision',     // a schema decision, and never an agent's to take
];

/** Who each route hands the gap to. A route with no recipient is a
 *  finding filed in a drawer. `null` is the repository owner: not an
 *  agent, which is exactly why that route authors nothing. */
export const GAP_ROUTE_RECIPIENT = {
  data_proposal: 'human reviewer, through an ApprovalRequest',
  taxonomy_proposal: 'human reviewer, through an ApprovalRequest',
  editorial: 'editorial',
  verifier: 'legal-verifier',
  owner_decision: null,
};

/** The routes that author a proposal record here. The rest hand the
 *  gap on or refuse it, and say so. */
export const PROPOSING_ROUTES = ['data_proposal', 'taxonomy_proposal'];

/* ---------------------------------------------------------- editorial

   SESSION 14. The four distinctions the brief already draws, named
   so a machine can be held to them.

   THE SITE ALREADY DRAWS THEM, IN THREE PLACES, AND THIS IS NOT A
   FOURTH. `data/claims.json` types a claim law · fact ·
   interpretation · critique · forecast; `js/format.js` derives a
   grade from the type and the sources, and answers `unresolved`
   when no external source directly carries the claim; and the
   markup labels its own critique boxes. What none of them holds is
   the state of A SENTENCE — prose lives in `index.html` and in the
   six tool pages, and nothing in `data/` has a record for it.

   That is why this vocabulary is not a second home for the claim
   type. It is about the prose block, it is DERIVED at read time
   from the claim record where the block carries one, and where the
   block carries none the answer is `not_attributed` — a state no
   claim record could ever express, and a finding in its own right.  */

export const EDITORIAL_STATES = [
  'fact',            // a directly supported legal or institutional proposition
  'interpretation',  // a reasoned understanding of implications
  'critique',        // an analytical judgement
  'unresolved',      // evidence insufficient or conflicting
  'not_attributed',  // the block carries no claim record: which of the four it is
                     // cannot be derived, and guessing is how a reading becomes law
];

/** The three the editorial agent may produce, and the only three.
 *  The first may be DRAFTED — the agent composes the replacement by
 *  substituting one verified value for another inside the sentence
 *  that is already there. The other two carry a null `proposed`
 *  under every circumstance, because filling one in would be an
 *  agent writing the argument. */
export const EDITORIAL_PROPOSAL_KINDS = [
  'factual_update',
  'analytical_update',
  'editorial_recommendation',
];

/** The one that may be drafted. Named rather than indexed, so a
 *  fourth kind added later does not silently become draftable. */
export const DRAFTABLE_EDITORIAL_KIND = 'factual_update';

/**
 * SESSION 15. Why this sentence is being reported, and the whole
 * point is that the two are different claims.
 *
 * `contradicted`   the value that moved is IN the sentence, quoted.
 *                  A reviewer can check the finding rather than take
 *                  it, and a substitution is well defined.
 * `possibly_stale` the sentence depends on the record that changed —
 *                  through the claim attached to it, or by naming the
 *                  entity — and does not state the value. Nothing here
 *                  can show it is wrong, and nothing may edit it.
 *
 * "This paragraph might be wrong" and "this paragraph says 25 May
 * 2018" are different claims, and nothing in this repository lets
 * the second stand in for the first (docs/REGULATORY-IMPACT-MAPPING
 * §5). A sentence the change does not reach is neither: it is a
 * no-change explanation, which is an AgentObservation and not a
 * proposal, because a proposal with no operations is a suggestion.
 */
export const EDITORIAL_STALENESS_KINDS = ['contradicted', 'possibly_stale'];

/** The three homes one English string can have. `legal-editorial`'s
 *  SKILL.md names them; this is the same list, in the form a record
 *  can carry, and `data/brief.json` is a home nothing fetches. */
export const PROSE_HOMES = ['markup', 'content_blob', 'brief_json'];

/* ---------------------------------------------------------- the interface

   SESSION 16. `UXProposal` has existed since SESSION 03 and had been
   produced by nothing, which is exactly where `EditorialProposal`
   stood before SESSION 14. It is extended here rather than joined by
   a nineteenth contract, for the reason SESSION 14 gave: a proposal
   about the interface already carries the burden a change to the
   interface carries, and a second contract because a new agent
   exists is the second home this architecture is built to prevent.

   What it could NOT carry is the shape SESSION 16 asks for — a
   FINDING. A proposal says what should change; a finding says what
   is wrong, on whose journey, how badly, and how anyone would know
   it had been fixed. Five fields close that gap, and each one exists
   because a rule had to be written against it.                     */

/**
 * What KIND of defect a finding is. The session's own seven, and no
 * eighth: an agent that could invent a category could file anything.
 *
 * The order is not alphabetical and is not a ranking of importance —
 * it is the order the classes are DERIVED in, from the most
 * mechanically checkable to the least. `enhancement` is last because
 * it is the only one that is not a defect at all, and the severity
 * model refuses to let it outrank one.
 */
export const UX_FINDING_CLASSES = [
  'accessibility_defect',    // a reader using a keyboard, a screen reader or no colour cannot get the meaning
  'usability_defect',        // the interface can be operated and still says the wrong thing to a reader
  'interaction_problem',     // the behaviour of a control, or two controls that behave differently
  'information_architecture',// where a thing lives, and what it is filed under
  'discoverability',         // it exists, it works, and nobody finds it
  'visual',                  // a treatment that is inconsistent, illegible, or breaks at a size
  'enhancement',             // nothing is wrong; something could be better. Never a defect.
];

/** The one class that is not a defect. Named rather than indexed so
 *  an eighth class added later does not silently become one. */
export const UX_NON_DEFECT_CLASS = 'enhancement';

/**
 * How bad it is, DERIVED rather than assigned — `agent/ux/severity.mjs`
 * computes it from the class, the journey it sits on and how many
 * surfaces carry it, and records the computation as a decision.
 *
 * `critical` is reserved for one thing, and it is this project's own
 * thesis turned on its interface: an absence of knowledge that reads
 * as a negative finding. A reader who takes "no rule matched" for
 * "no obligation" may act on it, and that is not a usability
 * complaint — it is the failure the whole site exists to prevent
 * (AGENTS.md rule 6, docs/AI-SAFE-BOUNDARIES.md §0.5).
 */
export const UX_SEVERITIES = ['critical', 'high', 'medium', 'low'];

export const UX_SEVERITY_RANK = { critical: 0, high: 1, medium: 2, low: 3 };

/**
 * SESSION 16 produces findings; SESSION 17 turns the worst of them
 * into testable proposals. Both are `UXProposal` records and the
 * kind is what tells them apart — the same move SESSION 14 made with
 * `EditorialProposal.proposal_kind`, for the same reason: a rule
 * cannot be written against a convention.
 *
 * A `finding` NEVER carries a drafted value. Every operation on one
 * has `proposed: null`, exactly as `agent/architect/` does, because
 * SESSION 16's brief is explicit that the agent observes and
 * proposes and does not redesign the website.
 */
export const UX_PROPOSAL_KINDS = ['finding', 'testable_proposal'];

/** The kind that may name a concrete change. Named, not indexed. */
export const UX_DRAFTABLE_KIND = 'testable_proposal';
